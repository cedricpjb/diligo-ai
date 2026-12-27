// Checks the claim list: search, filters, sorting, links, signed gaps and line numbers. Run with: npm test
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { buildRows, DEFAULT_VIEW, listClaims, readView, sortBy, writeView } from "../lib/claim-list.ts"
import { buildSheets, placeOf } from "../lib/documents.ts"
import { sortFindings } from "../lib/findings.ts"
import { formatShort, signedGapCents, toCents } from "../lib/money.ts"

const demo = JSON.parse(readFileSync(new URL("../lib/demo-case.json", import.meta.url), "utf8"))
const sheets = buildSheets(demo.response, demo.documents)
const rows = buildRows(demo.response.findings, sheets)
const ids = (view, from = rows) => listClaims(from, { ...DEFAULT_VIEW, ...view }).rows.map((row) => row.finding.id)

// Signed gaps: what the document shows minus what was claimed.
assert.equal(signedGapCents("48200000.00", "44730000.00"), -347_000_000)
assert.equal(signedGapCents("6.00", "10.50"), 450)
assert.equal(signedGapCents("6.00", "6.00"), 0)
assert.equal(signedGapCents("-6.00", "-7.00"), -100)
for (const pair of [[null, "1.00"], ["1.00", null], [undefined, undefined], ["n/a", "1.00"]]) assert.equal(signedGapCents(...pair), null)
// The size always agrees with the engine's own gap.
for (const { finding, gapCents } of rows) assert.equal(gapCents === null ? null : Math.abs(gapCents), toCents(finding.gap_usd), finding.id)

// Short amounts.
const short = (dollars, options) => formatShort(toCents(dollars), options)
for (const [dollars, expected] of [
  ["-3470000.00", "-$3.5M"], ["48200000.00", "$48.2M"], ["25000.00", "$25.0K"], ["1000.00", "$1.0K"], ["999.99", "$999.99"],
  ["999949.99", "$999.9K"], ["999950.00", "$1.0M"], ["-999950.00", "-$1.0M"], ["999950000.00", "$1.0B"], ["1250000000.00", "$1.3B"],
  ["1050.00", "$1.1K"], ["-1050.00", "-$1.1K"], ["1049.99", "$1.0K"], ["1234000000000.00", "$1,234.0B"], ["0.00", "$0.00"],
]) assert.equal(short(dollars), expected, dollars)
assert.equal(short("25000.00", { signed: true }), "+$25.0K")
assert.equal(short("12.50", { signed: true }), "+$12.50")
assert.equal(formatShort(null), null)

// Search: claim words, speaker, amounts however they are typed, and document names.
for (const search of ["48.2", "$48.2 million", "48,200,000", "$48.2M", "-$3.5M", "\u2212$3.5m", "REVENUE WAS"]) {
  assert.ok(ids({ search }).includes("f-revenue"), search)
}
assert.deepEqual(ids({ search: "$48.2 million" }), ["f-revenue"])
assert.deepEqual(ids({ search: "david osei" }).sort(), ["f-cash", "f-contracts", "f-debt"])
assert.deepEqual(ids({ search: "contract-register" }), ["f-contracts"])
assert.deepEqual(ids({ search: "osei finance" }).sort(), ["f-cash", "f-debt"])
assert.deepEqual(ids({ search: "ebitda" }), [])
assert.equal(ids({ search: "   " }).length, 10)

// Counts follow the search, whichever filter is on.
const osei = listClaims(rows, { ...DEFAULT_VIEW, search: "osei", verdict: "YES" })
assert.deepEqual(osei.counts, { all: 3, NO: 2, NEEDS_REVIEW: 0, YES: 1 })
assert.deepEqual(osei.rows.map((row) => row.finding.id), ["f-debt"])
assert.deepEqual(listClaims(rows, DEFAULT_VIEW).counts, { all: 10, NO: 4, NEEDS_REVIEW: 3, YES: 3 })
assert.deepEqual(listClaims([], DEFAULT_VIEW), { rows: [], counts: { all: 0, NO: 0, NEEDS_REVIEW: 0, YES: 0 } })

// Sorting. Claims without a gap stay last both ways.
const usual = sortFindings(demo.response.findings).map((finding) => finding.id)
assert.deepEqual(ids({}), usual)
assert.deepEqual(ids({ direction: "desc" }), [...usual].reverse())
assert.deepEqual(ids({ sort: "gap", direction: "desc" }).slice(0, 4), ["f-revenue", "f-cash", "f-debt", "f-other-money"])
assert.deepEqual(ids({ sort: "gap", direction: "asc" }).slice(0, 4), ["f-other-money", "f-debt", "f-cash", "f-revenue"])
assert.deepEqual(ids({ sort: "gap", direction: "asc" }).slice(4), ids({ sort: "gap", direction: "desc" }).slice(4))
assert.equal(ids({ sort: "claim" })[0], "f-contracts")
assert.deepEqual(ids({ sort: "claim", direction: "desc" }), ids({ sort: "claim" }).reverse())
assert.deepEqual(demo.response.findings.map((finding) => finding.id), rows.map((row) => row.finding.id), "sorting must not reorder the input")
assert.deepEqual(sortBy(DEFAULT_VIEW, "gap"), { ...DEFAULT_VIEW, sort: "gap", direction: "desc" })
assert.equal(sortBy(sortBy(DEFAULT_VIEW, "gap"), "gap").direction, "asc")
assert.equal(sortBy(DEFAULT_VIEW, "verdict").direction, "desc")

// Links: every view survives a round trip, defaults stay out, other parameters are kept, and broken values are ignored.
for (const search of ["", "$48.2 million & more", "é ? #"]) for (const verdict of ["all", "NO", "NEEDS_REVIEW", "YES"])
  for (const sort of ["verdict", "gap", "claim"]) for (const direction of ["asc", "desc"]) {
    const view = { search, verdict, sort, direction }
    assert.deepEqual(readView(new URLSearchParams(writeView(view).toString())), view)
  }
assert.equal(writeView(DEFAULT_VIEW).toString(), "")
assert.equal(writeView(DEFAULT_VIEW, new URLSearchParams("view=list&q=old&sort=gap")).toString(), "view=list")
assert.deepEqual(readView(new URLSearchParams("verdict=MAYBE&sort=__proto__&dir=sideways&q=")), DEFAULT_VIEW)
assert.deepEqual(readView(new URLSearchParams("verdict=constructor&dir=")), DEFAULT_VIEW)
assert.equal(readView(new URLSearchParams({ q: "x".repeat(5000) })).search.length, 200)

// Places: the document, the line as an editor counts it, and who said it.
const place = (id, role) => placeOf(demo.response.findings.find((finding) => finding.id === id), role, sheets)
for (const { finding, said, proof } of rows) {
  for (const [role, spot, source] of [["claim", said, finding.claim_source], ["proof", proof, finding.proof_source]]) {
    if (!source) { assert.equal(spot, null); continue }
    const text = demo.documents.find((document) => document.name === source.name && document.role === role).text
    assert.ok(text.split(/\r\n|\r|\n/)[spot.line - 1].includes(source.quote), `${finding.id} ${role} line ${spot.line}`)
  }
}
assert.equal(place("f-cash", "claim").speaker, "David Osei, CFO")
assert.equal(place("f-text-3", "proof"), null)

const finding = (quote, extra = {}) => ({
  id: "a", claim: quote, decision: "NO", claimed_usd: null, proof_usd: null, gap_usd: null, proof_source: null,
  claim_source: { name: "call.txt", quote, timestamp_start: null, timestamp_end: null, speaker: null, ...extra },
})
const placed = (item, text, transcript = null) =>
  placeOf(item, "claim", buildSheets({ findings: [item], transcript }, text === null ? [] : [{ name: "call.txt", role: "claim", text }]))
assert.equal(placed(finding("cash was $1"), "one\r\n\r\ntwo\r\ncash was $1").line, 4)
assert.equal(placed(finding("not in the text"), "one\ntwo").line, null)
assert.equal(placed(finding("not in the text"), "one\ntwo").unplaced, true)
assert.equal(placed(finding("not in the text"), null).unplaced, false)
assert.equal(placed(finding("cash was $1"), null).line, null)
const audio = placed(
  finding("cash was $1", { timestamp_start: 4.2 }), null,
  { segments: [{ source: "call.txt", start: 0, end: 4.2, speaker: "A", text: "hello" }, { source: "call.txt", start: 4.2, end: 7, speaker: "B", text: "cash was $1" }] }
)
assert.deepEqual(audio, { name: "call.txt", line: null, time: 4.2, speaker: "B", unplaced: false })
console.log("claim list: all checks passed")
