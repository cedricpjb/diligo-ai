// What the panel says about a claim: a short lead, what happened, and what to do next.
// The verdict and the reason are the engine's. This only puts its fixed reasons into fewer, plainer words.
// scripts/test-claim-words.mjs checks that every reason below still exists in api/src/check.ts.
import { plainExplanation } from "../../lib/findings.ts"
import { signedGapCents } from "../../lib/money.ts"
import type { Finding } from "../../lib/types.ts"

export interface ClaimWords {
  lead: string
  what: string
  next: string
}

const NOTHING_TO_DO = "Nothing to do."

/** Keyed by how the engine's reason starts. */
export const REASONS: Record<string, ClaimWords> = {
  "The proof does not address this claim": {
    lead: "No proof found",
    what: "Nothing in these documents covers this claim.",
    next: "Ask for a document that does.",
  },
  "Subjective statement, not verifiable from the proof": {
    lead: "An opinion or a forecast",
    what: "No document can prove this today.",
    next: "Ask what it is based on.",
  },
  "This claim is forward-looking": {
    lead: "This has not happened yet",
    what: "It is about a future period, so there is no reported figure to check.",
    next: "Check it once that period is reported.",
  },
  "The claim period could not be determined unambiguously": {
    lead: "The period is unclear",
    what: "The claim does not say clearly which quarter or year it means.",
    next: "Ask which period the number is for.",
  },
  "The amount has a scale word that could not be parsed": {
    lead: "The amount could not be read",
    what: "The sentence uses a size word Diligo does not know, so it did not guess.",
    next: "Read the sentence and check the amount by hand.",
  },
  "The amount could not be read safely as US dollars": {
    lead: "The amount could not be read",
    what: "It is not clear that this is an amount in US dollars.",
    next: "Read the sentence and check the amount by hand.",
  },
  "The proof has an amount for this metric and period, but it is not clearly in US dollars": {
    lead: "Not clearly US dollars",
    what: "The document has a figure for this, but does not clearly say it is in US dollars.",
    next: "Check the currency in the original document.",
  },
  "The proof row for this metric has a unit that cannot be told": {
    lead: "The unit is unclear",
    what: "The document does not say clearly what unit this row is in.",
    next: "Check the unit in the original document.",
  },
  "This claim states a change": {
    lead: "A change, not an amount",
    what: "The claim says how much something moved, not what it was.",
    next: "Work out the change from the two periods in the document.",
  },
  "The claimed amount matches this metric in a different section of the proof": {
    lead: "Which part of the business?",
    what: "The amount matches one section of the document, and the claim does not say which section it means.",
    next: "Ask which part of the business the number is for.",
  },
  "The only matching amounts for this metric and period are in a different section": {
    lead: "Only another section has this",
    what: "The documents give this figure for a different part of the business than the claim names.",
    next: "Find the figure for the part the claim names.",
  },
  "The only matching amounts for this metric and period are on a different reporting basis": {
    lead: "Only the other basis was found",
    what: "The documents give this figure on a different accounting basis, reported or managed, than the claim names.",
    next: "Find the figure on the same basis.",
  },
  "The claim names a reporting basis (reported or managed), but": {
    lead: "The basis is not stated",
    what: "The claim says reported or managed. The document’s figure does not say which it is.",
    next: "Check which basis the document uses.",
  },
  "The claim names a company that the matching document never mentions": {
    lead: "Another company’s figure",
    what: "The claim names a company that this document never mentions.",
    next: "Add a document from that company.",
  },
  "A quoted passage could not be verified word for word": {
    lead: "The quote could not be confirmed",
    what: "A quoted passage is not in its source word for word.",
    next: "Read the source before you use this.",
  },
  "Matching proof documents contain conflicting amounts": {
    lead: "The documents disagree",
    what: "They give different amounts for the same thing.",
    next: "Find out which document is right.",
  },
  "Matching proof documents contain conflicting percentages": {
    lead: "The documents disagree",
    what: "They give different percentages for the same thing.",
    next: "Find out which document is right.",
  },
  "The register contains contracts with unknown signing status": {
    lead: "Some signatures are unknown",
    what: "The register does not say whether every contract is signed.",
    next: "Ask for the signed copies.",
  },
  "Jev found no support in the proof": {
    lead: "The passage does not settle it",
    what: "The closest passage does not clearly support this wording.",
    next: "Read the passage and decide.",
  },
  "The proof states a different percentage": {
    lead: "The percentages differ",
    what: "The document gives a different percentage for the same period.",
    next: "Ask management to explain the difference.",
  },
  "The proof states the same percentage": {
    lead: "The percentages match",
    what: "The document gives the same percentage for the same period.",
    next: NOTHING_TO_DO,
  },
  "The supplied contract register supports the signed-contracts claim": {
    lead: "Every listed contract is signed",
    what: "The register marks all of them as signed.",
    next: NOTHING_TO_DO,
  },
}

const HEADLINE = {
  YES: "The documents back this up",
  NO: "The documents contradict this",
  NEEDS_REVIEW: "A person has to decide this",
} as const

export function claimWords(finding: Finding): ClaimWords {
  const reason = plainExplanation(finding)
  const gap = signedGapCents(finding.claimed_usd, finding.proof_usd)
  const readAs = asRead(reason)

  if (gap !== null && finding.decision !== "NEEDS_REVIEW") {
    if (finding.decision === "NO") {
      return {
        lead: HEADLINE.NO,
        what: `The document shows ${gap < 0 ? "less" : "more"} than they said, for the same period.${readAs}`,
        next: "Ask management to explain the difference.",
      }
    }
    return {
      lead: HEADLINE.YES,
      what: (gap === 0 ? "The document shows the same amount." : "The difference is only rounding.") + readAs,
      next: NOTHING_TO_DO,
    }
  }

  const known = Object.entries(REASONS).find(([start]) => reason.startsWith(start))?.[1]
  if (known) return known

  const narrower = /^The claim is about "(.+?)", which is not the same as the whole line/.exec(reason)?.[1]
  if (narrower) {
    return {
      lead: "Not the same line",
      what: `The claim is about “${narrower}”. The documents have no figure for exactly that.`,
      next: "Ask for a document that gives this figure.",
    }
  }
  const [, said, means] = /^The claim says "(.+?)", which can mean only part of (.+?), so/.exec(reason) ?? []
  if (said) {
    return {
      lead: "The words may not match",
      what: `The document gives a different figure for ${means}, but “${said}” can leave part of that out.`,
      next: `Ask what “${said}” covers here.`,
    }
  }

  const unsigned = /^The register marks (.+) as unsigned/.exec(reason)?.[1]
  if (unsigned) {
    const many = unsigned.includes(",")
    return {
      lead: "Not every contract is signed",
      what: `The register marks ${unsigned} as unsigned.`,
      next: `Get the signed ${many ? "copies, or confirm that these contracts are" : "copy, or confirm that this contract is"} not material.`,
    }
  }
  // A reason written by the AI for this claim. It is shown as it is.
  return { lead: HEADLINE[finding.decision], what: reason, next: finding.next_action }
}

/** When the two sides use different words, the panel says how they were matched. */
function asRead(reason: string): string {
  if (reason.includes("a part of revenue cannot be larger than all of it")) return " It is only part of revenue, and a part cannot be larger than the whole."
  const [, said, means] = / The claim says "(.+?)", which was read as (.+?)\.$/.exec(reason) ?? []
  return said ? ` Diligo read “${said}” as ${means}.` : ""
}
