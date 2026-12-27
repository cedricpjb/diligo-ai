// Checks that the short words in the evidence panel still match the reasons the engine gives. Run with: npm test
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { claimWords, REASONS } from "../components/workspace/claim-words.ts"

const engine = readFileSync(new URL("../../api/src/check.ts", import.meta.url), "utf8").replace(/\\'/g, "'")
for (const start of Object.keys(REASONS)) {
  // The one reason put together from two parts.
  const text = start === "This claim is forward-looking" ? "'forward-looking, not verifiable" : start
  assert.ok(engine.includes(text), `the engine no longer says: ${start}`)
}
// No two entries may both fit one reason.
const starts = Object.keys(REASONS)
for (const a of starts) assert.deepEqual(starts.filter((b) => b.startsWith(a)), [a])

const demo = JSON.parse(readFileSync(new URL("../lib/demo-case.json", import.meta.url), "utf8")).response.findings
const lead = (id) => claimWords(demo.find((finding) => finding.id === id)).lead
assert.equal(lead("f-revenue"), "The documents contradict this")
assert.equal(lead("f-text-2"), "The percentages differ")
assert.equal(lead("f-contracts"), "Not every contract is signed")
assert.equal(lead("f-text-3"), "No proof found")
assert.equal(lead("f-text-4"), "An opinion or a forecast")
assert.equal(lead("f-text"), "The percentages match")

const finding = (extra) => ({ decision: "NO", explanation: "", next_action: "", claimed_usd: null, proof_usd: null, ...extra })
assert.match(claimWords(finding({ claimed_usd: "1.00", proof_usd: "2.00" })).what, /shows more than/)
assert.match(claimWords(finding({ claimed_usd: "2.00", proof_usd: "1.00" })).what, /shows less than/)
assert.match(claimWords(finding({ decision: "YES", claimed_usd: "2.00", proof_usd: "2.00" })).what, /same amount/)
assert.match(claimWords(finding({ explanation: "The register marks A, B as unsigned, contradicting the claim." })).next, /these contracts are/)
assert.deepEqual(claimWords(finding({ decision: "NEEDS_REVIEW", explanation: "Something new", next_action: "Look." })), {
  lead: "A person has to decide this", what: "Something new.", next: "Look.",
})
// An amount that needs review is never described as a match or a contradiction.
assert.equal(claimWords(finding({ decision: "NEEDS_REVIEW", claimed_usd: "1.00", proof_usd: "2.00", explanation: "Jev found no support in the proof" })).lead, "The passage does not settle it")
// Every claim says something in all three places.
for (const item of demo) for (const words of Object.values(claimWords(item))) assert.ok(words.length > 5, item.id)
console.log("claim words: all checks passed")
