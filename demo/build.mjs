// Runs the fictional Kestrel deal through the real decision engine and saves the result for the web app.
// Only the model is scripted (extraction.json). Quote checks, evidence matching, money math and every
// YES / NO / NEEDS REVIEW come from api/src, compiled to api/dist.
//
//   cd api && npm ci && npm run build && cd .. && node demo/build.mjs          writes web/lib/demo-case.json
//   node demo/build.mjs --check                                                fails if that file is out of date
import { readFile, writeFile } from 'node:fs/promises'
import { checkClaims } from '../api/dist/src/check.js'
import { createClaude } from '../api/dist/src/claude.js'
import { createClaimExtractor } from '../api/dist/src/extract.js'
import { createMockJev } from '../api/dist/src/jev.js'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')
const source = async name => ({ name, text: (await read(`./deal/${name}`)).replace(/\r\n/g, '\n'), mocked: false })
const OUTPUT = new URL('../web/lib/demo-case.json', import.meta.url)

const { claims } = JSON.parse(await read('./extraction.json'))
const scripted = { json: async (schema, instructions, data, maxTokens, label) =>
  label?.startsWith('extract') ? { claims } : null }

let note
const call = await source('management-call.txt')
const proof = [await source('finance-report.txt'), await source('contract-register.txt')]
const response = await checkClaims([call], proof, createMockJev(), {
  extractor: createClaimExtractor(scripted, value => { note = value }),
  claude: createClaude(), // No key: explanations use the engine's fixed wording.
  diagnostics: () => {},
})

// The placeholder score behind the contracts answer never decides it, so it is not shown as if it were a real one.
for (const finding of response.findings) finding.jev_probability = null

const output = `${JSON.stringify({
  dealName: 'Kestrel Cold Storage',
  extraction: { returned: note.claims_returned, dropped: note.dropped_claims,
    droppedQuotes: claims.map(claim => claim.quote).filter(quote => !call.text.includes(quote)) },
  documents: [{ ...call, role: 'claim' }, ...proof.map(document => ({ ...document, role: 'proof' }))]
    .map(({ name, text, role }) => ({ name, role, text })),
  response,
}, null, 2)}\n`

if (process.argv.includes('--check')) {
  if ((await readFile(OUTPUT, 'utf8')).replace(/\r\n/g, '\n') !== output) {
    console.error('web/lib/demo-case.json is out of date. Run: node demo/build.mjs')
    process.exit(1)
  }
  console.log('demo case: up to date')
} else {
  await writeFile(OUTPUT, output)
  console.log(`demo case: ${response.findings.length} findings, ${note.dropped_claims} dropped`)
}
