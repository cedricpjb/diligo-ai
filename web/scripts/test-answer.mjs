// Checks the words on the answer-review demo against the engine's saved results. Run with: npm test
import assert from "node:assert/strict"
import { billionsFromCents, correctedAnswer, describe, EXPERIMENTS, FILING, lookUp } from "../lib/answer.ts"
import { buildSheets, columnPeriod, findCell } from "../lib/documents.ts"

const asked = { basis: "reported", period: "2024-Q4" }
const questions = ["reported", "managed"].flatMap((basis) => ["2024-Q4", "2024-Q3"].map((period) => ({ basis, period })))

const shown = Object.fromEntries(
  EXPERIMENTS.map(({ id }) => {
    const { title, inFiling, answersQuestion } = describe(id, asked)
    return [id, [lookUp(id, asked).review.action, title, inFiling, answersQuestion]]
  })
)
assert.deepEqual(shown, {
  "managed-q4": ["revise", "Right number, wrong question", "yes", "no"],
  relabelled: ["revise", "The filing says otherwise", "no", "no"],
  unlabelled: ["review", "It does not say which figure this is", "yes", "unclear"],
  "reported-q3": ["revise", "Right number, wrong question", "yes", "no"],
  invented: ["review", "Do not trust this check yet", "yes", "yes"],
})

// "Ready to use" appears exactly when the engine says pass, whatever is asked.
for (const question of questions) {
  for (const id of [...EXPERIMENTS.map((item) => item.id), "reported-q4", "managed-q3"]) {
    assert.equal(describe(id, question).title === "Ready to use", lookUp(id, question).review.action === "pass", `${id} ${JSON.stringify(question)}`)
  }
  assert.equal(lookUp(correctedAnswer(question), question).review.action, "pass")
}

// Each figure is outlined in its own cell: right row, right quarter.
const { response, text } = lookUp("managed-q4", asked)
const filing = buildSheets(response, [
  { name: "ai-answer.txt", role: "claim", text },
  { name: FILING.name, role: "proof", text: FILING.text },
]).find((sheet) => sheet.role === "proof")
const valueAt = (target) => filing.lines.find((line) => line.key === target.key).cells[target.cell]
for (const [question, value] of [[questions[0], "$ 42,768"], [questions[1], "$ 42,654"], [questions[2], "43,738"], [questions[3], "43,315"]]) {
  const quote = lookUp(correctedAnswer(question), question).response.findings[0].proof_source.quote
  assert.equal(valueAt(findCell(filing, quote, question.period)), value)
}
assert.equal(findCell(filing, response.findings[0].proof_source.quote, "2023-Q4"), null)
assert.equal(findCell(filing, "Not a row", "2024-Q4"), null)
assert.deepEqual(["4Q24", "Q3 2024", "3Q2024", "FY24", "24"].map(columnPeriod), ["2024-Q4", "2024-Q3", "2024-Q3", null, null])

assert.deepEqual([4_376_800_000_000 - 2, 97_000_000_000, 4_373_800_000_000, 100_000_000_000].map(billionsFromCents), [
  "$43,767,999,999.98", "$970 million", "$43.738 billion", "$1.000 billion",
])
console.log("answer: all checks passed")
