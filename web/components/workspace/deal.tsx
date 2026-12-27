"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import { Check, Download, Link2 } from "lucide-react"

import { readView, writeView } from "@/lib/claim-list"
import type { DealDocument } from "@/lib/documents"
import { exportFindingsToExcel } from "@/lib/export"
import { formatPeriod, knownText, sortFindings, summarize } from "@/lib/findings"
import type { CheckResponse } from "@/lib/types"
import { currentLink, UrlWatcher, useUrlParams } from "@/lib/url-state"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Workspace, type ReadingSide, type WorkspaceView } from "./workspace"

interface DealProps {
  name: string
  ticker?: string | null
  response: CheckResponse
  documents?: DealDocument[]
  /** Facts the reader needs before trusting what is on screen. */
  notes?: React.ReactNode[]
  mocksExplained?: boolean
  /** True when anyone with the link sees the same deal. A check made from your own files stays in this tab. */
  shareable?: boolean
}

/** A checked deal, filling the screen: its name, the count of each answer, and the documents side by side. */
export function Deal({ name, ticker, response, documents, notes = [], mocksExplained, shareable = false }: DealProps) {
  const [params, changeParams] = useUrlParams()
  const view: WorkspaceView = params.get("view") === "list" ? "list" : "documents"
  // Rows arrive one after another when the reader opens the list, not when a link loads it.
  const [switched, setSwitched] = useState(false)
  const [exported, setExported] = useState<"idle" | "working" | "done" | "failed">("idle")
  const summary = summarize(response.findings)
  const meta = [knownText(response.company), formatPeriod(knownText(response.period)), ticker].filter(
    // "Kestrel Cold Storage" already says "Kestrel Cold Storage, Inc."
    (value) => value && !value.toLowerCase().startsWith(name.toLowerCase())
  )

  const sideParam = params.get("side")
  const side: ReadingSide = view === "documents" && (sideParam === "claim" || sideParam === "proof") ? sideParam : null

  function setSide(next: ReadingSide) {
    // Opening the documents is a step to come back from. Turning from one to the other is not.
    changeParams((current) => (next ? current.set("side", next) : current.delete("side")), { push: side === null })
  }

  function setView(next: WorkspaceView) {
    if (next === view) return
    setSwitched(true)
    changeParams(
      (current) => {
        current.delete("side")
        if (next === "list") current.set("view", "list")
        else current.delete("view")
      },
      { push: true }
    )
  }

  async function exportToExcel() {
    setExported("working")
    try {
      await exportFindingsToExcel(sortFindings(response.findings), name)
      setExported("done")
    } catch {
      setExported("failed")
    }
  }

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1520px] flex-1 flex-col gap-4 px-4 pt-4 lg:gap-5 lg:pt-5 pb-8 sm:px-6",
        view === "documents" && "lg:h-[calc(100dvh-5.5rem)] lg:min-h-[36rem] lg:flex-none lg:pb-5"
      )}
    >
      <Suspense>
        <UrlWatcher />
      </Suspense>
      <header className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-3 lg:gap-y-4", side && "max-lg:hidden")}>
        <div className="min-w-0 max-sm:flex max-sm:w-full max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-3">
          <h1 className="text-2xl leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">{name}</h1>
          {meta.length > 0 && <p className="mt-0.5 text-sm text-muted-foreground">{meta.join(", ")}</p>}
        </div>
        <Tally summary={summary} />
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          <div role="group" aria-label="View" className="groove flex gap-0.5 p-1 max-sm:mr-auto">
            {(["documents", "list"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={cn(
                  "h-11 rounded-full px-4 text-sm lg:h-9 lg:px-3.5 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  view === option ? "raised raised-light" : "text-muted-foreground transition-colors hover:text-foreground"
                )}
              >
                {option === "list" ? (
                  "List"
                ) : (
                  <>
                    <span className="lg:hidden">Claim</span>
                    <span className="max-lg:hidden">Documents</span>
                  </>
                )}
              </button>
            ))}
          </div>
          {shareable && <CopyLink />}
          <Button
            variant="outline"
            onClick={exportToExcel}
            disabled={exported === "working"}
            className="h-11 gap-2 px-4 max-sm:size-12 max-sm:p-0"
          >
            <Download aria-hidden />
            <span className="max-sm:sr-only">{exported === "working" ? "Exporting..." : "Export to Excel"}</span>
          </Button>
        </div>
      </header>

      {exported === "done" && <p role="status" className="text-sm text-muted-foreground">Your browser is saving the Excel file.</p>}
      {exported === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          The Excel file could not be made. Try again, or reload this page.
        </p>
      )}

      <Workspace
        response={response}
        documents={documents}
        view={view}
        onViewChange={setView}
        listView={readView(params)}
        onListViewChange={(next) => changeParams((current) => writeView(next, current))}
        claimId={params.get("claim")}
        onClaimChange={(id) => changeParams((current) => current.set("claim", id))}
        side={side}
        onSideChange={setSide}
        rowsArrive={switched}
        mocksExplained={mocksExplained}
        className={view === "documents" ? "flex-1" : undefined}
      />

      {notes.length > 0 && (
        <ul className={cn("flex flex-col gap-1 text-[13px] leading-relaxed text-muted-foreground", side && "max-lg:hidden")}>
          {notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Copies the link to exactly what is on screen: the claim, the list and its filters. */
function CopyLink() {
  const [state, setState] = useState<{ status: "idle" | "copied" } | { status: "failed"; link: string }>({ status: "idle" })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    const link = currentLink()
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(link)
      setState({ status: "copied" })
      timer.current = setTimeout(() => setState({ status: "idle" }), 2500)
    } catch {
      setState({ status: "failed", link })
    }
  }

  const copied = state.status === "copied"
  return (
    <>
      <Button variant="outline" onClick={copy} className="h-11 gap-2 px-4 max-sm:h-12">
        {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
        {copied ? "Link copied" : "Copy link"}
      </Button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
      {state.status === "failed" && (
        <label className="order-last w-full text-sm">
          <span className="text-muted-foreground">The browser would not copy it. Copy this link yourself:</span>
          <input
            readOnly
            autoFocus
            value={state.link}
            onFocus={(event) => event.currentTarget.select()}
            className="groove mt-1.5 h-11 w-full px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      )}
    </>
  )
}

function Tally({ summary }: { summary: ReturnType<typeof summarize> }) {
  const counts = [
    { label: "contradicted", value: summary.no, className: "text-no" },
    { label: "need review", value: summary.needsReview, className: "text-review" },
    { label: "backed", value: summary.yes, className: "text-yes" },
  ]
  return (
    <dl className="flex gap-4 sm:gap-8">
      {counts.map(({ label, value, className }) => (
        <div key={label} className="flex items-baseline gap-1.5">
          <dt className="order-2 text-sm text-muted-foreground">{label}</dt>
          <dd className={cn("num text-2xl leading-none font-bold", className)}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
