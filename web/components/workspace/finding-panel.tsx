"use client"

import { Check, ChevronLeft, ChevronRight, Flag } from "lucide-react"

import { decidedBy, plainExplanation, type ReviewState } from "@/lib/findings"
import { formatPct, formatUsd } from "@/lib/money"
import type { Decision, Finding } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ClipPlayer } from "@/components/results/clip-player"
import { DecisionBadge, MockedBadge } from "@/components/results/decision-badge"

const HEADLINE: Record<Decision, string> = {
  YES: "The documents back this up",
  NO: "The documents contradict this",
  NEEDS_REVIEW: "A person has to decide this",
}

interface FindingPanelProps {
  finding: Finding
  position: number
  total: number
  review: ReviewState | undefined
  /** False when every finding is mocked: one notice says so instead of a badge on each. */
  showMocked: boolean
  onStep: (by: 1 | -1) => void
  onReview: (id: string, state: ReviewState) => void
}

/** What sits between the two documents: the verdict, the subtraction, and what to do next. */
export function FindingPanel({ finding, position, total, review, showMocked, onStep, onReview }: FindingPanelProps) {
  return (
    <section aria-label="Selected claim" className="flex min-h-0 min-w-0 flex-col lg:overflow-y-auto lg:overscroll-contain">
      <div className="flex min-h-10 items-center justify-between gap-2 pb-2">
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          Claim {position} of {total}
        </p>
        <div className="flex gap-1">
          <Button variant="outline" aria-label="Previous claim" onClick={() => onStep(-1)} className="size-10 p-0 lg:size-8">
            <ChevronLeft aria-hidden />
          </Button>
          <Button variant="outline" aria-label="Next claim" onClick={() => onStep(1)} className="size-10 p-0 lg:size-8">
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:pt-3">
        <div key={finding.id} className="verdict-in flex flex-col items-start gap-3">
          <div className="flex flex-wrap gap-2">
            <DecisionBadge decision={finding.decision} />
            {finding.mocked && showMocked && <MockedBadge />}
          </div>
          <h3 className="text-xl leading-snug font-bold tracking-tight text-balance">{HEADLINE[finding.decision]}</h3>
        </div>

        <Subtraction finding={finding} />

        <p className="text-sm leading-relaxed text-pretty">{plainExplanation(finding)}</p>

        <dl className="flex flex-col gap-3 text-sm leading-relaxed">
          <div>
            <dt className="font-semibold">Decided by</dt>
            <dd className="text-muted-foreground">{decidedBy(finding)}</dd>
          </div>
          <div>
            <dt className="font-semibold">Next step</dt>
            <dd className="text-muted-foreground">{finding.next_action}</dd>
          </div>
        </dl>

        <ClipPlayer key={finding.id} finding={finding} />

        <div className="flex flex-wrap gap-2">
          <ReviewButton icon={Check} pressed={review === "reviewed"} onClick={() => onReview(finding.id, "reviewed")}>
            Reviewed
          </ReviewButton>
          <ReviewButton icon={Flag} pressed={review === "follow-up"} onClick={() => onReview(finding.id, "follow-up")}>
            Follow up
          </ReviewButton>
        </div>
      </div>
    </section>
  )
}

/** Claimed minus shown, set out the way it would be worked by hand. The threads attach to its two rows. */
function Subtraction({ finding }: { finding: Finding }) {
  const claimed = formatUsd(finding.claimed_usd)
  const proof = formatUsd(finding.proof_usd)
  const gap = formatUsd(finding.gap_usd)
  if (!claimed) return <span data-anchor="both" className="h-px w-full bg-border" />

  return (
    <dl className="flex flex-col text-sm">
      <div data-anchor="claim" className="flex items-baseline justify-between gap-3 py-1.5">
        <dt className="text-muted-foreground">They said</dt>
        <dd className="num text-base">{claimed}</dd>
      </div>
      <div data-anchor="proof" className="flex items-baseline justify-between gap-3 py-1.5">
        <dt className="text-muted-foreground">Document shows</dt>
        <dd className={proof ? "num text-base" : "text-muted-foreground"}>{proof ?? "Nothing to compare"}</dd>
      </div>
      {gap && (
        <div className="mt-1 border-t border-foreground/50 pt-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">{finding.decision === "YES" ? "Difference" : "Gap"}</dt>
            <dd className="num text-2xl leading-none font-bold">{gap}</dd>
          </div>
          <p className="mt-1.5 text-right text-muted-foreground"><span className="num">{formatPct(finding.gap_pct)}</span> of the claimed amount</p>
        </div>
      )}
    </dl>
  )
}

function ReviewButton({
  icon: Icon,
  pressed,
  onClick,
  children,
}: {
  icon: typeof Check
  pressed: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      variant="outline"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("h-10 flex-1 gap-2 px-3 lg:h-9", pressed && "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background dark:bg-foreground dark:hover:bg-foreground/90")}
    >
      <Icon aria-hidden />
      {children}
    </Button>
  )
}
