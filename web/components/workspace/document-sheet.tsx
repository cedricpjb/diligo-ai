"use client"

import { useLayoutEffect, useRef } from "react"

import { formatTimestamp } from "@/lib/findings"
import type { CellTarget, Line, Part, Sheet } from "@/lib/documents"
import type { Decision, Finding } from "@/lib/types"
import { cn } from "@/lib/utils"

interface DocumentSheetProps {
  /** What this side of the desk is, e.g. "What they said". */
  title: string
  sheets: Sheet[]
  active: string | null
  onActivate: (name: string) => void
  findings: Map<string, Finding>
  selectedId: string | null
  onSelect: (id: string) => void
  /** Enter on a passage: carry on to the other side of the same claim. */
  onEnter?: (id: string) => void
  /**
   * Answer review: the figure the answer was checked against, what to call it, and the figure that was asked for.
   * Marks are then plain text, with no verdict colour and nothing to click, because there is only one claim.
   */
  review?: { checked: CellTarget | null; checkedLabel: string; asked: CellTarget | null }
  /** Changes when the sheet comes into view, so it opens at the selected passage. */
  shown?: boolean
  className?: string
}

const DECISION_WORD: Record<Decision, string> = {
  YES: "backed",
  NO: "contradicted",
  NEEDS_REVIEW: "needs review",
}

/** One side of the desk: a white document, with the passages findings quote marked in place. */
export function DocumentSheet({
  title,
  sheets,
  active,
  onActivate,
  findings,
  selectedId,
  onSelect,
  onEnter,
  review,
  shown = true,
  className,
}: DocumentSheetProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const sheet = sheets.find((item) => item.name === active) ?? sheets[0]

  // Bring the selected passage into view inside this sheet only. The page itself never moves.
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const mark = selectedId ? scroller?.querySelector(`[data-finding~="${CSS.escape(selectedId)}"]`) : null
    if (!scroller || !mark) return
    const box = scroller.getBoundingClientRect()
    const rect = mark.getBoundingClientRect()
    if (rect.top < box.top + 24 || rect.bottom > box.bottom - 24) {
      scroller.scrollTop += rect.top - box.top - (box.height - rect.height) / 2
    }
  }, [selectedId, sheet?.name, shown])

  return (
    <section aria-label={title} className={cn("flex min-h-0 min-w-0 flex-col", className)}>
      <div className="flex min-h-10 flex-wrap items-end justify-between gap-x-4 gap-y-1 pb-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {sheets.length > 1 ? (
          <div role="group" aria-label={`${title}: documents`} className="groove flex min-w-0 flex-wrap gap-0.5 p-0.5">
            {sheets.map((item) => (
              <button
                key={item.name}
                type="button"
                aria-pressed={item === sheet}
                onClick={() => onActivate(item.name)}
                className={cn(
                  "h-11 max-w-full truncate rounded-full px-3.5 lg:h-7 lg:px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  item === sheet
                    ? "raised raised-light"
                    : "text-muted-foreground transition-colors hover:text-foreground"
                )}
              >
                {item.name}
              </button>
            ))}
          </div>
        ) : (
          sheet && <p className="min-w-0 truncate text-[13px] text-muted-foreground">{sheet.name}</p>
        )}
      </div>
      <div
        ref={scrollRef}
        data-sheet
        tabIndex={0}
        role="region"
        aria-label={sheet ? `${title}: ${sheet.name}` : title}
        className="sheet min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 text-[15px] leading-[1.65] outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-7"
      >
        {!sheet || sheet.lines.length === 0 ? (
          <p className="text-sm text-ink-soft">No passage from the proof was used.</p>
        ) : (
          <>
            {sheet.excerptOnly && (
              <p className="mb-5 border-b border-paper-line pb-3 text-[13px] leading-snug text-ink-soft">
                Only the passages that were quoted. The full text of this file is not kept in the browser.
              </p>
            )}
            {sheet.lines.map((line) => (
              <SheetLine
                key={line.key}
                line={line}
                findings={findings}
                selectedId={selectedId}
                onSelect={onSelect}
                onEnter={onEnter}
                review={review}
              />
            ))}
          </>
        )}
      </div>
    </section>
  )
}

interface MarkProps {
  findings: Map<string, Finding>
  selectedId: string | null
  onSelect: (id: string) => void
  onEnter?: (id: string) => void
  review?: DocumentSheetProps["review"]
}

function markProps(ids: string[], label: string, { findings, selectedId, onSelect, onEnter, review }: MarkProps) {
  if (review) return { "data-finding": ids.join(" ") }
  const selected = selectedId !== null && ids.includes(selectedId)
  const id = selected ? selectedId : ids[0]!
  const decision = findings.get(id)?.decision ?? "NEEDS_REVIEW"
  // Clicking a passage that several findings share steps through them.
  const choose = () => onSelect(selected ? ids[(ids.indexOf(id) + 1) % ids.length]! : id)
  return {
    role: "button",
    tabIndex: 0,
    "aria-pressed": selected,
    "aria-label": `${label} (${DECISION_WORD[decision]})`,
    "data-finding": ids.join(" "),
    "data-decision": decision,
    onClick: choose,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return
      event.preventDefault()
      if (event.key === "Enter" && onEnter) onEnter(id)
      else choose()
    },
  }
}

function SheetLine({ line, ...marks }: { line: Line } & MarkProps) {
  if (line.kind === "gap") {
    return (
      <p className="my-4 border-y border-paper-line py-1.5 text-center text-xs text-ink-soft">
        {line.count} {line.count === 1 ? "line" : "lines"} not quoted by any finding
      </p>
    )
  }

  if (line.kind === "row") {
    // A header row has no label, so all of its cells line up over the numbers.
    const header = line.ids.length === 0 && line.cells.every((cell, index) => /\d/.test(cell) || (index === 0 && !cell))
    const [label, ...values] = header && line.cells[0] ? ["", ...line.cells] : line.cells
    const { review } = marks
    const checked = review?.checked?.key === line.key ? review.checked.cell : null
    const asked = review?.asked?.key === line.key ? review.asked.cell : null
    const tag = checked !== null ? review!.checkedLabel : asked !== null ? "You asked for this" : null
    const content = (
      <>
        <span className="min-w-0 flex-1">
          {label}
          {tag && <span className="block text-[13px] leading-snug font-semibold text-ink">{tag}</span>}
        </span>
        {values.map((value, index) => (
          <span
            key={index}
            className={cn(
              "w-[4.6rem] shrink-0 num self-start text-right text-sm sm:w-24",
              checked === index + 1 && "cell-checked",
              asked === index + 1 && "cell-asked"
            )}
          >
            {value}
          </span>
        ))}
      </>
    )
    const row = "-mx-1.5 flex gap-2 border-b border-paper-line px-1.5 py-1.5 leading-snug"
    return line.ids.length > 0 ? (
      <div className={cn(row, marks.review ? "mark-review-row" : "mark")} {...markProps(line.ids, line.cells.join(", "), marks)}>
        {content}
      </div>
    ) : (
      <div className={cn(row, header && "text-sm text-ink-soft")}>{content}</div>
    )
  }

  if (line.kind === "heading") {
    return <p className="mt-6 mb-1 text-sm font-semibold first:mt-0">{line.parts[0]!.text}</p>
  }

  return (
    <div className="mb-3.5 [overflow-wrap:anywhere]">
      {(line.speaker || line.time !== undefined) && (
        <p className="text-[13px] leading-snug font-semibold text-ink-soft">
          {line.speaker}
          {line.time !== undefined && (
            <span className="ml-2 font-normal tabular-nums">{formatTimestamp(line.time)}</span>
          )}
        </p>
      )}
      <p>
        {line.parts.map((part, index) => (
          <Passage key={index} part={part} {...marks} />
        ))}
      </p>
    </div>
  )
}

function Passage({ part, ...marks }: { part: Part } & MarkProps) {
  if (part.ids.length === 0) return part.text
  return (
    <span className={marks.review ? "mark-review" : "mark"} {...markProps(part.ids, part.text, marks)}>
      {part.text}
    </span>
  )
}
