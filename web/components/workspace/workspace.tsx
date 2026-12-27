"use client"

import { ArrowLeft } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"

import { buildRows, DEFAULT_VIEW, type ListView } from "@/lib/claim-list"
import { buildSheets, readingOrder, type DealDocument } from "@/lib/documents"
import { sortFindings, type ReviewState } from "@/lib/findings"
import type { CheckResponse, Finding } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ClaimList } from "@/components/results/claim-list"
import { DocumentSheet } from "./document-sheet"
import { FindingPanel } from "./finding-panel"
import { Threads } from "./threads"

export type WorkspaceView = "documents" | "list"

/** On a phone, the document being read. Null shows the verdict. Wide screens show all three at once. */
export type ReadingSide = "claim" | "proof" | null

interface WorkspaceProps {
  response: CheckResponse
  documents?: DealDocument[]
  view?: WorkspaceView
  /** The list sends the analyst back to the documents when a finding is chosen. */
  onViewChange?: (view: WorkspaceView) => void
  listView?: ListView
  onListViewChange?: (view: ListView) => void
  rowsArrive?: boolean
  /** The selected claim and the open side, when the page keeps them in its address. Otherwise they are kept here. */
  claimId?: string | null
  onClaimChange?: (id: string) => void
  side?: ReadingSide
  onSideChange?: (side: ReadingSide) => void
  /** Set when the page itself explains which steps were stand-ins, so findings carry no badge. */
  mocksExplained?: boolean
  className?: string
}

export function Workspace({
  response,
  documents,
  view = "documents",
  onViewChange,
  listView = DEFAULT_VIEW,
  onListViewChange = () => {},
  rowsArrive = false,
  claimId,
  onClaimChange,
  side: givenSide,
  onSideChange,
  mocksExplained = false,
  className,
}: WorkspaceProps) {
  const sorted = useMemo(() => sortFindings(response.findings), [response.findings])
  const byId = useMemo(() => new Map<string, Finding>(sorted.map((finding) => [finding.id, finding])), [sorted])
  const sheets = useMemo(() => buildSheets(response, documents), [response, documents])
  const rows = useMemo(() => buildRows(sorted, sheets), [sorted, sheets])
  const order = useMemo(() => readingOrder(sheets), [sheets])
  const claimSheets = useMemo(() => sheets.filter((sheet) => sheet.role === "claim"), [sheets])
  const proofSheets = useMemo(() => sheets.filter((sheet) => sheet.role === "proof"), [sheets])

  // Opens on the finding that matters most. Review marks are local to this screen: no storage, no server.
  const [ownId, setOwnId] = useState<string | null>(null)
  const [ownSide, setOwnSide] = useState<ReadingSide>(null)
  const asked = onClaimChange ? claimId : ownId
  // A link can name a claim that is not in this deal.
  const selectedId = asked && byId.has(asked) ? asked : sorted[0]?.id ?? null
  const side = onSideChange ? givenSide ?? null : ownSide
  const setSelectedId = onClaimChange ?? setOwnId
  const setSide = onSideChange ?? setOwnSide
  const [reviews, setReviews] = useState<Record<string, ReviewState | undefined>>({})
  const selected = selectedId === null ? undefined : byId.get(selectedId)
  const selectedRow = rows.find((row) => row.finding.id === selectedId)

  const deskRef = useRef<HTMLDivElement>(null)

  // The open document follows the selection until the analyst opens another one by hand.
  const [opened, setOpened] = useState<{ claim?: string; proof?: string }>({})
  const claimName = opened.claim ?? selected?.claim_source.name ?? claimSheets[0]?.name ?? null
  const proofName = opened.proof ?? selected?.proof_source?.name ?? proofSheets[0]?.name ?? null

  function select(id: string) {
    setSelectedId(id)
    setOpened({})
  }

  /** Selects a claim and puts the keyboard on its words, or on its proof. With no proof, on the panel that says so. */
  function moveTo(id: string, toSide: "claim" | "proof") {
    flushSync(() => select(id))
    const desk = deskRef.current
    const sheet = desk?.querySelectorAll<HTMLElement>("[data-sheet]")[toSide === "claim" ? 0 : 1]
    const target = sheet?.querySelector<HTMLElement>(`[data-finding~="${CSS.escape(id)}"]`)
    // On a phone the other side is not on screen until it is chosen.
    if (target && !target.offsetParent) flushSync(() => setSide(side && toSide))
    ;(target ?? desk?.querySelector<HTMLElement>("[data-panel]"))?.focus({ preventScroll: true })
  }

  function step(by: 1 | -1) {
    if (order.length === 0) return
    const at = selectedId === null ? -1 : order.indexOf(selectedId)
    const next = order[(at + by + order.length) % order.length]!
    // When the keyboard is on a passage, it moves along with the selection.
    if (document.activeElement?.closest("[data-finding]")) moveTo(next, "claim")
    else select(next)
  }

  // Opening a claim from the list lands on its words in the document, so the keyboard carries on from there.
  const landRef = useRef(false)
  useEffect(() => {
    if (view !== "documents" || !landRef.current || selectedId === null) return
    landRef.current = false
    deskRef.current?.querySelector<HTMLElement>(`[data-finding~="${CSS.escape(selectedId)}"]`)?.focus({ preventScroll: true })
  }, [view, selectedId])

  const stepRef = useRef(step)
  useEffect(() => {
    stepRef.current = step
  })
  useEffect(() => {
    if (view !== "documents") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      if (event.target instanceof Element && event.target.closest("input, textarea, select, audio")) return
      if (event.key === "ArrowRight") stepRef.current(1)
      else if (event.key === "ArrowLeft") stepRef.current(-1)
      else return
      event.preventDefault()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [view])

  function mark(id: string, next: ReviewState) {
    setReviews((prev) => ({ ...prev, [id]: prev[id] === next ? undefined : next }))
  }

  // When every finding is mocked, one notice above says so instead of a badge on each.
  const showMocked = !mocksExplained && sorted.some((finding) => !finding.mocked)

  if (view === "list") {
    return (
      <ClaimList
        rows={rows}
        view={listView}
        onViewChange={onListViewChange}
        arrive={rowsArrive}
        reviews={reviews}
        showMocked={showMocked}
        onOpen={(id) => {
          select(id)
          landRef.current = true
          onViewChange?.("documents")
        }}
      />
    )
  }

  if (!selected || !selectedRow) return <p className="py-10 text-muted-foreground">There are no claims to show.</p>

  return (
    <div
      ref={deskRef}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !(event.target instanceof Element)) return
        const [said] = event.currentTarget.querySelectorAll("[data-sheet]")
        // Back from the evidence to the words it answers.
        if (!said?.contains(event.target)) moveTo(selected.id, "claim")
      }}
      className={cn(
        "relative grid min-h-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_17rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_19rem_minmax(0,1fr)] xl:gap-14",
        className
      )}
    >
      {side && (
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <Button variant="outline" onClick={() => setSide(null)} className="h-11 gap-2 pr-4 pl-3">
            <ArrowLeft aria-hidden />
            Verdict
          </Button>
          <div role="group" aria-label="Document" className="groove flex gap-0.5 p-1">
            {(["claim", "proof"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={side === option}
                onClick={() => setSide(option)}
                className={cn(
                  "h-11 rounded-full px-3.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  side === option ? "raised raised-light" : "text-muted-foreground"
                )}
              >
                {option === "claim" ? "They said" : "Proof"}
              </button>
            ))}
          </div>
        </div>
      )}
      <DocumentSheet
        title="What they said"
        sheets={claimSheets}
        active={claimName}
        onActivate={(claim) => setOpened((prev) => ({ ...prev, claim }))}
        findings={byId}
        selectedId={selectedId}
        onSelect={select}
        onEnter={(id) => moveTo(id, "proof")}
        shown={side === "claim"}
        className={cn("h-[calc(100dvh-10.5rem)] min-h-80 lg:h-auto", side !== "claim" && "max-lg:hidden")}
      />
      <FindingPanel
        row={selectedRow}
        position={Math.max(order.indexOf(selected.id), 0) + 1}
        total={sorted.length}
        review={reviews[selected.id]}
        showMocked={showMocked}
        onStep={step}
        onReview={mark}
        onRead={() => setSide(selected.proof_source ? "proof" : "claim")}
        className={side ? "max-lg:hidden" : undefined}
      />
      <DocumentSheet
        title="What the documents show"
        sheets={proofSheets}
        active={proofName}
        onActivate={(proof) => setOpened((prev) => ({ ...prev, proof }))}
        findings={byId}
        selectedId={selectedId}
        onSelect={select}
        shown={side === "proof"}
        className={cn("h-[calc(100dvh-10.5rem)] min-h-80 lg:h-auto", side !== "proof" && "max-lg:hidden")}
      />
      <Threads selectedId={selectedId} documentKey={`${claimName}\n${proofName}`} />
    </div>
  )
}
