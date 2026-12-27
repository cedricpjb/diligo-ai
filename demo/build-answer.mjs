// Runs every state of the answer-review demo through the real engine and saves the results for the web app.
// The filing excerpt is real (link below). The AI answers are made up, and the list of claims a model would
// return is scripted. Support, fit, the recommended action and the suggested figure all come from api/src.
//
//   cd api && npm ci && npm run build && cd .. && node demo/build-answer.mjs   writes web/lib/answer-case.json
//   node demo/build-answer.mjs --check                                         fails if that file is out of date
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { checkClaims } from '../api/dist/src/check.js'
import { createClaimExtractor } from '../api/dist/src/extract.js'

const OUTPUT = new URL('../web/lib/answer-case.json', import.meta.url)
const FILING = 'jpmorgan-4q24-excerpt.txt'
const filing = (await readFile(new URL(`./answer/${FILING}`, import.meta.url), 'utf8')).replace(/\r\n/g, '\n')

const say = (basis, period, amount) =>
  ({ quote: `JPMorgan Chase’s ${basis ? `${basis} ` : ''}net revenue in ${period} was ${amount}.`, amount, period })
const answers = {
  'managed-q4': [say('managed', 'Q4 2024', '$43.738 billion')],
  'reported-q4': [say('reported', 'Q4 2024', '$42.768 billion')],
  'managed-q3': [say('managed', 'Q3 2024', '$43.315 billion')],
  'reported-q3': [say('reported', 'Q3 2024', '$42.654 billion')],
  relabelled: [say('reported', 'Q4 2024', '$43.738 billion')],
  unlabelled: [say('', 'Q4 2024', '$43.738 billion')],
  // The right answer, plus a sentence the model lists but nobody wrote.
  invented: [say('reported', 'Q4 2024', '$42.768 billion'), { ...say('reported', 'Q3 2024', '$42.654 billion'), invented: true }],
}
const requests = ['reported', 'managed'].flatMap(basis => ['2024-Q4', '2024-Q3'].map(period => ({ basis, period })))
const keyOf = ({ basis, period }) => `${basis}-${period.slice(-2).toLowerCase()}`

const output = { filing: { name: FILING, text: filing,
  source: 'https://www.sec.gov/Archives/edgar/data/19617/000001961725000040/a4q24erfexhibit991narrative.htm' }, answers: {} }
for (const [id, claims] of Object.entries(answers)) {
  const text = `${claims.filter(claim => !claim.invented).map(claim => claim.quote).join(' ')}\nSource: JPMorgan Chase earnings release, firmwide results.`
  const reviews = {}
  let shared
  for (const request of requests) {
    const claude = { json: async (schema, instructions, data) => data.text === undefined ? null
      : schema.parse({ claims: claims.map(({ quote, amount, period }) => ({ type: 'money', unit: '', quote, amount, period })) }) }
    const { review, ...response } = await checkClaims([{ name: 'ai-answer.txt', text, mocked: false }], [{ name: FILING, text: filing, mocked: false }],
      { ask: async () => { throw new Error('This demo never needs Jev.') } },
      { claude, extractor: createClaimExtractor(claude, () => {}), diagnostics: () => {},
        request: { version: 1, facts: [{ id: 'q1', issuer: 'JPMorgan Chase', metric: 'revenue', scope: 'firmwide', ...request }] } })
    // Asking another question must never change what the filing supports, so the findings are stored once.
    if (shared) assert.deepEqual(response, shared)
    shared = response
    reviews[keyOf(request)] = review
    // A suggested figure must be the one the matching ready-made answer states.
    const suggestion = review.facts[0].suggestion
    if (suggestion) assert.equal(answers[keyOf(request)][0].amount, `$${Number(suggestion.amount_usd) / 1e9} billion`)
  }
  output.answers[id] = { text, invented: claims.filter(claim => claim.invented).map(claim => claim.quote), response: shared, reviews }
}

const json = `${JSON.stringify(output, null, 2)}\n`
if (process.argv.includes('--check')) {
  if ((await readFile(OUTPUT, 'utf8')).replace(/\r\n/g, '\n') !== json) {
    console.error('web/lib/answer-case.json is out of date. Run: node demo/build-answer.mjs')
    process.exit(1)
  }
  console.log('answer demo: up to date')
} else {
  await writeFile(OUTPUT, json)
  for (const [id, { reviews }] of Object.entries(output.answers)) console.log(id.padEnd(12), Object.entries(reviews).map(([key, review]) => `${key}:${review.action}`).join('  '))
}
