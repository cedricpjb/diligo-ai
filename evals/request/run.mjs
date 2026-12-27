// Scores the request-aware review on evals/request/cases.json: does the draft answer the question that was asked?
//
//   cd api && npm ci && npm run build && cd .. && node evals/request/run.mjs     prints the scores, fails on any miss
//   node evals/request/run.mjs --case managed-for-reported                       prints one full review
//
// No keys and no network. Claim extraction is scripted per case; every decision comes from api/src.
import { readFile } from 'node:fs/promises'
import { checkClaims } from '../../api/dist/src/check.js'
import { createClaimExtractor } from '../../api/dist/src/extract.js'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
const { cases } = JSON.parse(await read('./cases.json'))
const noJev = { ask: async () => { throw new Error('These cases never need Jev.') } }

async function run({ draft, claims, proof, request }) {
  const claude = { json: async (schema, instructions, data) =>
    data.text === undefined ? null : schema.parse({ claims: claims.map(claim => ({ type: 'money', unit: '', ...claim })) }) }
  return checkClaims([{ name: 'draft.txt', text: draft, mocked: false }], [{ name: proof, text: await read(`./${proof}`), mocked: false }],
    noJev, { claude, extractor: createClaimExtractor(claude, () => {}), request, diagnostics: () => {} })
}

const only = process.argv.indexOf('--case')
if (only > 0) {
  const item = cases.find(({ id }) => id === process.argv[only + 1])
  if (!item) throw new Error(`Unknown case. Try one of: ${cases.map(({ id }) => id).join(', ')}`)
  const { findings, review } = await run(item)
  console.log(JSON.stringify({ question: item.request.facts, draft: item.draft, findings, review }, null, 2))
  process.exit()
}

const ACTIONS = ['pass', 'revise', 'review']
const rows = []
for (const item of cases) {
  const { findings, review } = await run(item)
  rows.push({ id: item.id, expected: item.expect.action, got: review.action,
    // What the checker alone would do: approve when it found something and nothing was wrong or unsettled.
    supportOnly: !findings.length ? 'review' : findings.some(f => f.decision === 'NO') ? 'revise' : findings.some(f => f.decision === 'NEEDS_REVIEW') ? 'review' : 'pass',
    alwaysReview: 'review', reasons: JSON.stringify(review.reasons) === JSON.stringify(item.expect.reasons) })
}
const shouldPass = rows.filter(row => row.expected === 'pass').length
const score = key => {
  const falsePass = rows.filter(row => row[key] === 'pass' && row.expected !== 'pass').length
  const rightPass = rows.filter(row => row[key] === 'pass' && row.expected === 'pass').length
  return { 'right action': `${rows.filter(row => row[key] === row.expected).length} of ${rows.length}`,
    // Both are needed. Sending everything to a person never approves a bad draft, and never approves a good one.
    'false approvals': `${falsePass} of ${rows.length - shouldPass}`, 'good drafts passed': `${rightPass} of ${shouldPass}`,
    'sent to a person': `${rows.filter(row => row[key] === 'review').length} of ${rows.length}` }
}
console.table({ 'With the question': score('got'), 'Source check only': score('supportOnly'), 'Always ask a person': score('alwaysReview') })
console.log('Rows: expected action. Columns: action given.')
console.table(Object.fromEntries(ACTIONS.map(expected => [expected, Object.fromEntries(ACTIONS.map(got =>
  [got, rows.filter(row => row.expected === expected && row.got === got).length]))])))
const missed = rows.filter(row => row.got !== row.expected || !row.reasons)
for (const row of missed) console.log(`MISS ${row.id}: expected ${row.expected}, got ${row.got}${row.reasons ? '' : ' (reasons differ)'}`)
process.exitCode = missed.length ? 1 : 0
