// Scores the decision engine on evals/cases.mjs and compares it with a simple number lookup.
//
//   cd api && npm ci && npm run build && cd .. && node evals/run.mjs           prints the scores
//   node evals/run.mjs --write                                                 also writes evals/results.json and the web app's copy
//
// No keys and no network: extraction is scripted per case, Jev is the placeholder, everything else is the real engine.
import { writeFile } from 'node:fs/promises'
import { checkClaims } from '../api/dist/src/check.js'
import { createClaude } from '../api/dist/src/claude.js'
import { createClaimExtractor } from '../api/dist/src/extract.js'
import { createMockJev } from '../api/dist/src/jev.js'
import { AMOUNT_PATTERN, parseMoney, unitFromText } from '../api/dist/src/money.js'
import { cases } from './cases.mjs'

async function engine({ claim, extraction, proof }) {
  const scripted = { json: async (schema, instructions, data, maxTokens, label) =>
    label?.startsWith('extract') ? { claims: [extraction] } : null }
  const source = (name, text) => ({ name, text, mocked: false })
  const { findings } = await checkClaims([source('claims.txt', claim)],
    [proof].flat().map((text, index) => source(`proof-${index + 1}.txt`, text)), createMockJev(),
    { extractor: createClaimExtractor(scripted, () => {}), claude: createClaude(), diagnostics: () => {} })
  if (findings.length > 1) throw new Error('Expected at most one finding per case.')
  return findings[0]?.decision ?? 'DROPPED'
}

// What a quick script would do: is the claimed number anywhere in the proof? YES if so, NO if not.
function numberLookup({ extraction, proof }) {
  const numbers = (text, scale = 1n) => [...text.matchAll(new RegExp(AMOUNT_PATTERN, 'gi'))].flatMap(match => {
    try { return [parseMoney(match[0], scale)] } catch { return [] }
  })
  if (extraction.type === 'contract') return /signed/i.test([proof].flat().join('\n')) ? 'YES' : 'NO'
  const stated = extraction.type === 'money' ? `${extraction.amount} ${extraction.unit}`.trim()
    : /\d+(?:\.\d+)?(?=%)/.exec(extraction.quote)?.[0]
  if (!stated) return 'NO'
  const claimed = parseMoney(stated)
  return [proof].flat().some(document => numbers(document, extraction.type === 'money' ? unitFromText(document
    .split('\n').find(line => unitFromText(line)) ?? '') ?? 1n : 1n).some(found =>
    (found.cents * 2n + claimed.quantum) / (2n * claimed.quantum) * claimed.quantum === claimed.cents)) ? 'YES' : 'NO'
}

function score(answers) {
  const wrong = answers.filter(({ expected, actual }) => expected !== actual)
  return {
    correct: answers.length - wrong.length,
    // The costly mistake: telling the analyst a claim is backed when it is not.
    falseYes: wrong.filter(({ actual }) => actual === 'YES').map(({ id }) => id),
    falseNo: wrong.filter(({ actual }) => actual === 'NO').map(({ id }) => id),
    // A safe miss: a person has to look, but nothing false is stated.
    sentToReview: wrong.filter(({ actual }) => actual === 'NEEDS_REVIEW').map(({ id }) => id),
    dropped: wrong.filter(({ actual }) => actual === 'DROPPED').map(({ id }) => id),
  }
}

const summary = ({ correct, falseYes, falseNo, sentToReview }) =>
  ({ correct, falseYes: falseYes.length, falseNo: falseNo.length, sentToReview: sentToReview.length })

const answers = []
for (const item of cases) answers.push({ id: item.id, category: item.category, expected: item.expected,
  actual: await engine(item), lookup: numberLookup(item) })
const categories = [...new Set(cases.map(item => item.category))].map(name => {
  const rows = answers.filter(item => item.category === name)
  return { name, cases: rows.length, correct: rows.filter(item => item.expected === item.actual).length,
    lookupCorrect: rows.filter(item => item.expected === item.lookup).length }
})
const results = { cases: cases.length, engine: score(answers),
  lookup: score(answers.map(item => ({ ...item, actual: item.lookup }))), categories, answers }

console.table(categories)
console.log('engine', results.engine)
console.log('lookup', results.lookup)
if (process.argv.includes('--write')) {
  const save = (path, value) => writeFile(new URL(path, import.meta.url), `${JSON.stringify(value, null, 2)}\n`)
  await save('./results.json', results)
  await save('../web/lib/eval-results.json', { cases: results.cases, categories,
    engine: summary(results.engine), lookup: summary(results.lookup) })
}
