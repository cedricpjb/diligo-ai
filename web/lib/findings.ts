import { toCents } from "./money.ts"
import type { Decision, Finding, Priority } from "./types.ts"

export const DECISION_LABEL: Record<Decision, string> = {
  YES: "YES",
  NO: "NO",
  NEEDS_REVIEW: "NEEDS REVIEW",
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

/** The order the Findings list uses, shown above it. Keep in step with sortFindings. */
export const FINDINGS_SORT_NOTE = "Sorted by decision, then priority or Jev score."

const DECISION_RANK: Record<Decision, number> = { NO: 0, YES: 1, NEEDS_REVIEW: 2 }

/**
 * Decision group first (NO, YES, NEEDS REVIEW, the order the filters use). Inside NO and YES:
 * priority (high to low), then the larger dollar gap. Inside NEEDS REVIEW: Jev probability,
 * highest first, with no score last, since those still wait on a human read of the wording.
 * Each comparison applies one rule to one group, so the order does not depend on input order.
 */
export function sortFindings(findings: Finding[]): Finding[] {
  return findings
    .map((finding, index) => ({
      finding,
      index,
      group: DECISION_RANK[finding.decision] ?? 3,
      priority: PRIORITY_RANK[finding.priority] ?? 3,
      gap: Math.abs(toCents(finding.gap_usd) ?? 0),
      jev: finding.jev_probability ?? -1,
    }))
    .sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group
      if (a.group === DECISION_RANK.NEEDS_REVIEW) {
        return b.jev - a.jev || a.index - b.index
      }
      return a.priority - b.priority || b.gap - a.gap || a.index - b.index
    })
    .map((entry) => entry.finding)
}

export interface Summary {
  yes: number
  no: number
  needsReview: number
  mockedCount: number
}

export function summarize(findings: Finding[]): Summary {
  const count = (decision: Decision) => findings.filter((finding) => finding.decision === decision).length
  return {
    yes: count("YES"),
    no: count("NO"),
    needsReview: count("NEEDS_REVIEW"),
    mockedCount: findings.filter((finding) => finding.mocked).length,
  }
}

/** True when a finding has nothing to compare against: no proof quote and no proof amount. */
export function hasNoProof(finding: Finding): boolean {
  return finding.proof_source === null && finding.proof_usd === null
}

/** At this many findings the list gets filter chips. */
export const MANY_FINDINGS = 30

export { knownText } from "./known-text.ts"

/** The engine repeats both quotes after some explanations. They are already on screen, so they are left off here. */
export function plainExplanation(finding: Finding): string {
  const text = finding.explanation.split(/ Claim: "/)[0]!.trim()
  return text && !/[.!?]$/.test(text) ? `${text}.` : text
}

/** Who made the call, in words an analyst can repeat. Follows the decision rules in docs/API.md. */
export function decidedBy(finding: Finding): string {
  if (finding.decision === "NEEDS_REVIEW") return "Nobody yet. Without clear evidence, Diligo does not guess."
  if (finding.gap_usd !== null) return "Code, which compared the two amounts to the cent."
  if (finding.decision === "NO") return "Code, from a direct contradiction. The AI alone can never say NO."
  const score = formatProbability(finding.jev_probability)
  return score
    ? `Jev, a model that scored how well the passage supports the wording: ${score}. YES needs 80%.`
    : "Code, which found the same figure for the same period."
}

/** The engine's "2026-Q3" as people write it, "Q3 2026". Anything else is left alone. */
export function formatPeriod(period: string | null): string | null {
  return period?.replace(/^(\d{4})-(Q[1-4])$/, "$2 $1").replace(/^FY(\d{4})$/, "FY $1") ?? null
}

/** Seconds into the audio as m:ss.t, e.g. 4.2 becomes "0:04.2". */
export function formatTimestamp(seconds: number): string {
  const tenths = Math.round(seconds * 10)
  const minutes = Math.floor(tenths / 600)
  const rest = (tenths % 600) / 10
  return `${minutes}:${rest.toFixed(1).padStart(4, "0")}`
}

/** Milliseconds as m:ss, rounded outward (start down, end up) so the range covers the quote. */
export function formatClipRange(startMs: number, endMs: number): string {
  const clock = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
  return `${clock(Math.floor(startMs / 1000))} to ${clock(Math.ceil(endMs / 1000))}`
}

/** Jev's probability as a whole percent. This is a probability, not money. */
export function formatProbability(probability: number | null): string | null {
  if (probability === null || Number.isNaN(probability)) return null
  return `${Math.round(Math.min(Math.max(probability, 0), 1) * 100)}%`
}

/** Links come from uploaded documents, so only http(s) ones are ever made clickable. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null
  } catch {
    return null
  }
}

export type ReviewState = "reviewed" | "follow-up"
