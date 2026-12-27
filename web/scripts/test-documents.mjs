// Checks how quotes are placed on the document sheets. Run with: npm test
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { buildSheets, readingOrder } from "../lib/documents.ts"

const demo = JSON.parse(readFileSync(new URL("../lib/demo-case.json", import.meta.url), "utf8"))
const markedText = (sheet, id) =>
  sheet.lines.flatMap((line) =>
    line.kind === "row" ? (line.ids.includes(id) ? [line.cells.join(" | ")] : [])
      : line.kind === "gap" ? [] : line.parts.filter((part) => part.ids.includes(id)).map((part) => part.text)
  ).join("")

// Every demo quote is marked word for word on the document it came from.
const sheets = buildSheets(demo.response, demo.documents)
for (const finding of demo.response.findings) {
  for (const [role, source] of [["claim", finding.claim_source], ["proof", finding.proof_source]]) {
    if (!source) continue
    const sheet = sheets.find((item) => item.role === role && item.name === source.name)
    assert.equal(markedText(sheet, finding.id), source.quote)
  }
}
assert.equal(readingOrder(sheets).length, demo.response.findings.length)
assert.equal(readingOrder(sheets)[0], "f-revenue")

const finding = (id, quote, extra = {}) => ({
  id, claim: quote, decision: "NO", proof_source: null,
  claim_source: { name: "call.txt", quote, timestamp_start: null, timestamp_end: null, speaker: null, ...extra },
})
const response = (findings, transcript = null) => ({ company: "", period: "", sources: [], findings, transcript })
const doc = (text) => [{ name: "call.txt", role: "claim", text }]

// The same words said twice are two places.
const [twice] = buildSheets(response([finding("a", "cash was $1"), finding("b", "cash was $1")]), doc("cash was $1\nlater, cash was $1"))
assert.deepEqual(twice.lines.map((line) => line.parts.flatMap((part) => part.ids)), [["a"], ["b"]])

// Overlapping quotes both keep a mark.
const [overlap] = buildSheets(response([finding("a", "one two"), finding("b", "two three")]), doc("one two three"))
assert.equal(markedText(overlap, "a"), "one two")
assert.equal(markedText(overlap, "b"), "two three")

// Without the text, the quote itself is shown and the sheet says so.
const [excerpt] = buildSheets(response([finding("a", "cash was $1")]))
assert.equal(excerpt.excerptOnly, true)
assert.equal(markedText(excerpt, "a"), "cash was $1")

// Audio: the finding goes to the segment the API names, and carries its speaker and time.
const segments = [
  { source: "call.txt", start: 0, end: 2, speaker: "speaker_0", text: "cash was $1" },
  { source: "call.txt", start: 9, end: 11, speaker: "speaker_1", text: "yes, cash was $1" },
]
const [audio] = buildSheets(response([finding("a", "cash was $1", { timestamp_start: 9 })], { segments }))
assert.deepEqual(audio.lines[1].parts.map((part) => part.ids), [[], ["a"]])
assert.equal(audio.lines[1].time, 9)

// Long documents keep only the lines near a quote.
const long = Array.from({ length: 900 }, (_, index) => `line ${index}`).join("\n")
const [short] = buildSheets(response([finding("a", "line 450")]), doc(long))
assert.equal(short.lines.filter((line) => line.kind === "text").length, 13)
assert.equal(short.lines.filter((line) => line.kind === "gap").reduce((sum, line) => sum + line.count, 0), 887)

console.log("documents: all checks passed")
