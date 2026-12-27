"use client"

import { BookOpenText, Check, ChevronLeft, ChevronRight, Flag } from "lucide-react"

import { missingWords, type ClaimRow } from "@/lib/claim-list"
import type { Place } from "@/lib/documents"
import { decidedBy, formatTimestamp, type ReviewState } from "@/lib/findings"
import { formatCents, formatPct, formatShort, formatUsd } from "@/lib/money"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ClipPlayer } from "@/components/results/clip-player"
import { DecisionBadge, MockedBadge } from "@/components/results/decision-badge"
import { claimWords } from "./claim-words"

interface FindingPanelProps {
  row: ClaimRow
  position: number
  total: number
  review: ReviewState | undefined
  /** False when every finding is mocked: one notice says so instead of a badge on each. */
  showMocked: boolean
  onStep: (by: 1 | -1) => void
  onReview: (id: string, state: ReviewState) => void
  /** Phones: open the documents, which wide screens already show on both sides. */
  onRead: () => void
  className?: string
}

/** What sits between the two documents: the verdict, the gap, the two sides of it, and what to do next. */
export function FindingPanel({ row, position, total, review, showMocked, onStep, onReview, onRead, className }: FindingPanelProps) {
  const { finding, gapCents } = row
  const words = claimWords(finding)
  return (
    <section
      aria-label="Selected claim"
      tabIndex={-1}
      data-panel
      className={cn(
        "flex min-h-0 min-w-0 flex-col rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring lg:-mx-3 lg:overflow-y-auto lg:overscroll-contain lg:px-3",
        className
      )}
    >
      <div className="flex min-h-10 items-center justify-between gap-2 pb-2">
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {total === 1 ? "The only claim" : `Claim ${position} of ${total}`}
        </p>
        {total > 1 && (
          <div className="flex gap-1.5">
            <Button variant="outline" aria-label="Previous claim" onClick={() => onStep(-1)} className="size-11 p-0 lg:size-8">
              <ChevronLeft aria-hidden />
            </Button>
            <Button variant="outline" aria-label="Next claim" onClick={() => onStep(1)} className="size-11 p-0 lg:size-8">
              <ChevronRight aria-hidden />
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5 lg:pt-2 lg:pb-3">
        <div key={`verdict-${finding.id}`} className="verdict-in flex flex-col items-start">
          {/* Wide screens show the claim marked in its document, right beside this. */}
          <blockquote className="mb-4 lg:hidden">
            <p className="line-clamp-4 text-lg leading-snug font-semibold text-pretty">
              {/* Its own block: Safari ignores first-letter on the clamped element. */}
              <span className="block first-letter:uppercase">{finding.claim_source.quote}</span>
            </p>
            {row.said?.speaker && <footer className="mt-1 text-sm text-muted-foreground">{row.said.speaker}</footer>}
          </blockquote>
          <div className="flex flex-wrap gap-2">
            <DecisionBadge decision={finding.decision} />
            {finding.mocked && showMocked && <MockedBadge />}
          </div>
          {gapCents !== null && gapCents !== 0 && (
            <>
              <p className="num mt-4 text-[2.75rem] leading-none font-bold">{formatShort(gapCents, { signed: true })}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="num">{formatCents(gapCents, { signed: true })}</span>
                {finding.gap_pct !== null && (
                  <>
                    , <span className="num">{formatPct(finding.gap_pct)}</span> of the claim
                  </>
                )}
              </p>
            </>
          )}
          <h3 className="mt-4 text-xl leading-snug font-bold tracking-tight text-balance">{words.lead}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-pretty">{words.what}</p>
        </div>

        <Sides row={row} />

        <Button onClick={onRead} className="h-12 gap-2 px-5 text-base lg:hidden">
          <BookOpenText aria-hidden />
          Read it in the documents
        </Button>

        <dl className="flex flex-col gap-3 text-sm leading-relaxed">
          <div>
            <dt className="font-semibold">Next step</dt>
            <dd className="text-pretty">{words.next}</dd>
          </div>
          <div>
            <dt className="font-semibold">Decided by</dt>
            <dd className="text-pretty text-muted-foreground">{decidedBy(finding)}</dd>
          </div>
        </dl>

        <ClipPlayer key={`clip-${finding.id}`} finding={finding} />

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

/** The two sides of the gap, each with the document it came from. The threads attach here. */
function Sides({ row }: { row: ClaimRow }) {
  const { finding, said, proof } = row
  const claimed = formatUsd(finding.claimed_usd)
  const shown = formatUsd(finding.proof_usd)
  return (
    <dl className="flex flex-col border-y text-sm">
      <Side
        anchor="claim"
        label="They said"
        amount={claimed}
        // Without an amount, the words themselves are the thing to compare.
        words={claimed ? null : finding.claim_source.quote}
        place={said}
      />
      <Side
        anchor="proof"
        label="Document shows"
        amount={shown}
        words={shown ? null : finding.proof_source ? asWords(finding.proof_source.quote) : missingWords(row).shown}
        place={proof}
      />
    </dl>
  )
}

function Side({
  anchor,
  label,
  amount,
  words,
  place,
}: {
  anchor: "claim" | "proof"
  label: string
  amount: string | null
  words: string | null
  place: Place | null
}) {
  return (
    <div data-anchor={anchor} className="py-3 not-last:border-b">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <dt className="text-muted-foreground">{label}</dt>
        {amount && <dd className="num text-base">{amount}</dd>}
      </div>
      {words && <dd className="mt-0.5 line-clamp-3 leading-snug [overflow-wrap:anywhere]">{words}</dd>}
      {place && (
        <dd className="mt-0.5 text-[13px] leading-snug [overflow-wrap:anywhere] text-muted-foreground">
          {place.name}
          {place.line !== null && `, line ${place.line}`}
          {place.time !== null && `, at ${formatTimestamp(place.time)}`}
          {place.unplaced && ". These words were not found in the file, so there is no line to show."}
        </dd>
      )}
    </div>
  )
}

/** A table row as a sentence would list it: "Gross margin, 41.2%, 41.5%". */
const asWords = (quote: string) => quote.split(/\s*[|\t]\s*/).filter(Boolean).join(", ")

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
    <Button variant="outline" aria-pressed={pressed} onClick={onClick} className="h-11 flex-1 gap-2 px-3 lg:h-10">
      <Icon aria-hidden />
      {children}
    </Button>
  )
}
