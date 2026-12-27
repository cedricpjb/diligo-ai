"use client"

import { useLayoutEffect, useRef } from "react"

interface ThreadsProps {
  selectedId: string | null
  /** Changes when either sheet shows another document. */
  documentKey: string
}

/**
 * The orange line from the words that were said, through the finding, to the passage that settles it.
 * Positions are measured from the page and written straight to the SVG, so scrolling never re-renders React.
 */
export function Threads({ selectedId, documentKey }: ThreadsProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const claimRef = useRef<SVGPathElement>(null)
  const proofRef = useRef<SVGPathElement>(null)

  useLayoutEffect(() => {
    // The desk this is drawn over. Its ref is not set yet when a child effect first runs, the DOM parent is.
    const container = svgRef.current?.parentElement
    if (!container || !selectedId) return
    const [claimSheet, proofSheet] = [...container.querySelectorAll<HTMLElement>("[data-sheet]")]
    const mark = (sheet: HTMLElement | undefined) =>
      sheet?.querySelector<HTMLElement>(`[data-finding~="${CSS.escape(selectedId)}"]`)
    let frame = 0

    const draw = () => {
      frame = 0
      const origin = container.getBoundingClientRect()
      const anchor = (name: string) =>
        container.querySelector(`[data-anchor="${name}"], [data-anchor="both"]`)?.getBoundingClientRect()
      connect(claimRef.current, claimSheet, mark(claimSheet), anchor("claim"), "right", origin)
      connect(proofRef.current, proofSheet, mark(proofSheet), anchor("proof"), "left", origin)
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(draw)
    }

    draw()
    const resize = new ResizeObserver(schedule)
    resize.observe(container)
    container.addEventListener("scroll", schedule, { capture: true, passive: true })
    void document.fonts?.ready.then(schedule)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      container.removeEventListener("scroll", schedule, { capture: true })
    }
  }, [selectedId, documentKey])

  return (
    <svg
      ref={svgRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 hidden size-full overflow-visible lg:block"
    >
      {/* Keyed by finding, so each new selection draws its line once. */}
      <g key={selectedId} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinecap="round">
        <path ref={claimRef} pathLength={1} className="thread-in" />
        <path ref={proofRef} pathLength={1} className="thread-in" />
      </g>
    </svg>
  )
}

function connect(
  path: SVGPathElement | null,
  sheet: HTMLElement | undefined,
  mark: HTMLElement | null | undefined,
  anchor: DOMRect | undefined,
  /** The side of the sheet that faces the finding. */
  side: "left" | "right",
  origin: DOMRect
) {
  if (!path) return
  // On a phone one part shows at a time. A hidden passage has no boxes, and there is nothing to tie together.
  const boxes = mark ? [...mark.getClientRects()] : []
  if (!sheet || !mark || !anchor || boxes.length === 0) {
    path.setAttribute("d", "")
    return
  }
  const paper = sheet.getBoundingClientRect()
  // A quote that wraps is tied at the line that ends nearest the finding, so the thread crosses the least text.
  const rect = boxes.reduce((best, next) => (side === "right" ? next.right > best.right : next.left < best.left) ? next : best)
  // When the passage is scrolled out of sight, the line waits at the edge of the paper.
  // Beside a sentence it runs under the neighbouring words, never through them. A table row is met head on.
  const height = mark.tagName === "SPAN" ? rect.bottom + 1 : rect.top + rect.height / 2
  const y = Math.min(Math.max(height, paper.top + 6), paper.bottom - 6)
  const hidden = rect.bottom < paper.top || rect.top > paper.bottom
  const edge = side === "right" ? paper.right : paper.left
  const from = hidden ? edge : side === "right" ? rect.right - 1 : rect.left - 2
  const to = side === "right" ? anchor.left - 8 : anchor.right + 8
  const toY = Math.min(Math.max(anchor.top + anchor.height / 2, origin.top + 6), origin.bottom - 6)
  const bend = (to - edge) * 0.55
  const x = (value: number) => (value - origin.left).toFixed(1)
  const yy = (value: number) => (value - origin.top).toFixed(1)
  path.setAttribute(
    "d",
    `M${x(from)} ${yy(y)} L${x(edge)} ${yy(y)} C${x(edge + bend)} ${yy(y)} ${x(to - bend)} ${yy(toY)} ${x(to)} ${yy(toY)}`
  )
}
