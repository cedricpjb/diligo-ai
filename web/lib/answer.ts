// The answer-review demo: a made-up AI answer about a real filing, checked against the filing and the question.
// Every state is computed by the real engine ahead of time (demo/build-answer.mjs). This file only looks results
// up and puts them into words. It never decides anything.
import answerCase from "./answer-case.json" with { type: "json" }
import { formatPeriod } from "./findings.ts"
import { toCents, formatCents } from "./money.ts"
import type { CheckResponse } from "./types"

export type Basis = "reported" | "managed"
export type Period = "2024-Q4" | "2024-Q3"
export type AnswerId = "managed-q4" | "reported-q4" | "managed-q3" | "reported-q3" | "relabelled" | "unlabelled" | "invented"

export interface Question {
  basis: Basis
  period: Period
}

/** The parts of the API's `review` this screen shows (docs/API.md, Request-aware review). */
export interface Review {
  action: "pass" | "revise" | "review"
  reasons: string[]
  facts: {
    status: "answered" | "contradicted" | "unclear" | "missing"
    suggestion: { amount_usd: string; period: string; basis: Basis | null; source: { name: string; quote: string } } | null
  }[]
  claims: { stated: { period: string | null; basis: Basis | null } }[]
}

interface Answer {
  text: string
  invented: string[]
  response: CheckResponse
  reviews: Record<string, Review>
}

export const FILING = answerCase.filing
const ANSWERS = answerCase.answers as unknown as Record<AnswerId, Answer>

const questionKey = ({ basis, period }: Question) => `${basis}-${period.slice(-2).toLowerCase()}`

export function lookUp(id: AnswerId, question: Question): Answer & { review: Review } {
  const answer = ANSWERS[id]
  return { ...answer, review: answer.reviews[questionKey(question)]! }
}

/** The ready-made answer that states the suggested figure. The build script checks that the two agree. */
export const correctedAnswer = (question: Question) => questionKey(question) as AnswerId

export const EXPERIMENTS: { id: AnswerId; label: string; change: string }[] = [
  { id: "managed-q4", label: "Original answer", change: "The answer as the AI wrote it." },
  { id: "relabelled", label: "Relabel it", change: "Changed one word, managed to reported. The number stayed the same." },
  { id: "unlabelled", label: "Drop the label", change: "Took out the word managed." },
  { id: "reported-q3", label: "Use last quarter", change: "Swapped in the reported figure for Q3 2024." },
  { id: "invented", label: "Invent a quote", change: "Fixed the answer, then had the AI list a sentence that is not in it." },
]

/** Whole millions as billions, "$43.738 billion". Anything finer is shown to the cent. */
export function billionsFromCents(cents: number): string {
  const millions = cents / 100_000_000
  if (!Number.isInteger(millions) || Math.abs(millions) < 1) return formatCents(cents)
  if (Math.abs(millions) < 1000) return `$${millions} million`
  const digits = String(millions)
  return `$${digits.slice(0, -3)}.${digits.slice(-3)} billion`
}

export function formatBillions(value: string | null | undefined): string | null {
  const cents = toCents(value)
  return cents === null ? null : billionsFromCents(cents)
}

export const factLabel = (basis: Basis | null, period: string | null) =>
  `${basis ? basis[0]!.toUpperCase() + basis.slice(1) : "No basis given"}, ${formatPeriod(period) ?? "no period given"}`

export type Answered = "yes" | "no" | "unclear"

export interface Verdict {
  title: string
  detail: string
  inFiling: Answered
  answersQuestion: Answered
}

/** The engine's action and reasons, in words. */
export function describe(id: AnswerId, question: Question): Verdict {
  const { review, response, invented } = lookUp(id, question)
  const has = (reason: string) => review.reasons.includes(reason)
  const decision = response.findings[0]?.decision
  const inFiling: Answered = decision === "YES" ? "yes" : decision === "NO" ? "no" : "unclear"
  const status = review.facts[0]!.status
  const answersQuestion: Answered = status === "answered" ? "yes" : status === "unclear" ? "unclear" : "no"
  const asked = `${question.basis} revenue for ${formatPeriod(question.period)}`
  const base = { inFiling, answersQuestion }

  if (has("CLAIM_CONTRADICTED"))
    return { ...base, title: "The filing says otherwise", detail: "The label and the number do not belong together. The filing gives a different figure for that basis." }
  if (invented.length > 0 && has("QUOTE_DROPPED"))
    return { ...base, title: "Do not trust this check yet", detail: `The AI listed a sentence that is not in the answer: “${invented[0]}” It was thrown out, and a person should look before this goes anywhere.` }
  if (has("REQUIRED_FACT_UNCLEAR"))
    return { ...base, title: "It does not say which figure this is", detail: "The number is in the filing, but the sentence never says reported or managed. Diligo will not guess from the number." }
  if (has("REQUIRED_FACT_MISSING")) {
    const what = has("BASIS_MISMATCH") && has("PERIOD_MISMATCH") ? "basis and a different quarter" : has("PERIOD_MISMATCH") ? "quarter" : "basis"
    return { ...base, title: "Right number, wrong question", detail: `The sentence is true, but you asked for ${asked}. This is a different ${what}.` }
  }
  return { ...base, title: "Ready to use", detail: "The filing backs the sentence, and it answers what you asked." }
}
