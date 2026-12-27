"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { buildRows, DEFAULT_VIEW, type ListView } from "@/lib/claim-list"
import { buildSheets, readingOrder, type DealDocument } from "@/lib/documents"
import { sortFindings, type ReviewState } from "@/lib/findings"
import type { CheckResponse, Finding } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ClaimList } from "@/components/results/claim-list"
import { DocumentSheet } from "./document-sheet"
import { FindingPanel } from "./finding-panel"
import { Threads } from "./threads"

export type WorkspaceView = "documents" | "list"

interface WorkspaceProps {
  response: CheckResponse
  documents?: DealDocument[]
  view?: WorkspaceView
  /** The list sends the analyst back to the documents when a finding is chosen. */
  onViewChange?: (view: WorkspaceView) => void
  listView?: ListView
  onListViewChange?: (view: ListView) => void
  rowsArrive?: boolean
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
  const [selectedId, setSelectedId] = useState<string | null>(sorted[0]?.id ?? null)
  const [reviews, setReviews] = useState<Record<string, ReviewState | undefined>>({})
  const selected = selectedId === null ? undefined : byId.get(selectedId)

  // The open document follows the selection until the analyst opens another one by hand.
  const [opened, setOpened] = useState<{ claim?: string; proof?: string }>({})
  const claimName = opened.claim ?? selected?.claim_source.name ?? claimSheets[0]?.name ?? null
  const proofName = opened.proof ?? selected?.proof_source?.name ?? proofSheets[0]?.name ?? null

  function select(id: string) {
    setSelectedId(id)
    setOpened({})
  }

  function step(by: 1 | -1) {
    if (order.length === 0) return
    const at = selectedId === null ? -1 : order.indexOf(selectedId)
    select(order[(at + by + order.length) % order.length]!)
  }

  // Opening a claim from the list lands on its words in the document, so the keyboard carries on from there.
  const deskRef = useRef<HTMLDivElement>(null)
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

  if (!selected) return null

  return (
    <div
      ref={deskRef}
      className={cn(
        "relative grid min-h-0 grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_17rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_19rem_minmax(0,1fr)] xl:gap-14",
        className
      )}
    >
      <DocumentSheet
        title="What they said"
        sheets={claimSheets}
        active={claimName}
        onActivate={(claim) => setOpened((prev) => ({ ...prev, claim }))}
        findings={byId}
        selectedId={selectedId}
        onSelect={select}
        className="h-[23rem] lg:h-auto"
      />
      <FindingPanel
        finding={selected}
        position={Math.max(order.indexOf(selected.id), 0) + 1}
        total={sorted.length}
        review={reviews[selected.id]}
        showMocked={showMocked}
        onStep={step}
        onReview={mark}
      />
      <DocumentSheet
        title="What the documents show"
        sheets={proofSheets}
        active={proofName}
        onActivate={(proof) => setOpened((prev) => ({ ...prev, proof }))}
        findings={byId}
        selectedId={selectedId}
        onSelect={select}
        className="h-[23rem] lg:h-auto"
      />
      <Threads selectedId={selectedId} documentKey={`${claimName}\n${proofName}`} />
    </div>
  )
}
