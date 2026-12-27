"use client"

import { Suspense, useState } from "react"
import { Download } from "lucide-react"

import { readView, writeView } from "@/lib/claim-list"
import type { DealDocument } from "@/lib/documents"
import { exportFindingsToExcel } from "@/lib/export"
import { formatPeriod, knownText, sortFindings, summarize } from "@/lib/findings"
import type { CheckResponse } from "@/lib/types"
import { UrlWatcher, useUrlParams } from "@/lib/url-state"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Workspace, type WorkspaceView } from "./workspace"

interface DealProps {
  name: string
  ticker?: string | null
  response: CheckResponse
  documents?: DealDocument[]
  /** Facts the reader needs before trusting what is on screen. */
  notes?: React.ReactNode[]
  mocksExplained?: boolean
}

/** A checked deal, filling the screen: its name, the count of each answer, and the documents side by side. */
export function Deal({ name, ticker, response, documents, notes = [], mocksExplained }: DealProps) {
  const [params, setParams] = useUrlParams()
  const view: WorkspaceView = params.get("view") === "list" ? "list" : "documents"
  // Rows arrive one after another when the reader opens the list, not when a link loads it.
  const [switched, setSwitched] = useState(false)
  const [exported, setExported] = useState<"idle" | "working" | "done" | "failed">("idle")
  const summary = summarize(response.findings)
  const meta = [knownText(response.company), formatPeriod(knownText(response.period)), ticker].filter(
    // "Kestrel Cold Storage" already says "Kestrel Cold Storage, Inc."
    (value) => value && !value.toLowerCase().startsWith(name.toLowerCase())
  )

  function setView(next: WorkspaceView) {
    if (next === view) return
    if (next === "list") params.set("view", "list")
    else params.delete("view")
    setSwitched(true)
    setParams(params, { push: true })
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
        "mx-auto flex w-full max-w-[1520px] flex-1 flex-col gap-5 px-4 pt-5 pb-8 sm:px-6",
        view === "documents" && "lg:h-[calc(100dvh-5.5rem)] lg:min-h-[36rem] lg:flex-none lg:pb-5"
      )}
    >
      <Suspense>
        <UrlWatcher />
      </Suspense>
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">{name}</h1>
          {meta.length > 0 && <p className="mt-0.5 text-sm text-muted-foreground">{meta.join(", ")}</p>}
        </div>
        <Tally summary={summary} />
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="View" className="groove flex gap-0.5 p-1">
            {(["documents", "list"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => setView(option)}
                className={cn(
                  "h-9 rounded-full px-3.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  view === option ? "raised raised-light" : "text-muted-foreground transition-colors hover:text-foreground"
                )}
              >
                {option === "list" ? "List" : "Documents"}
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={exportToExcel} disabled={exported === "working"} className="h-11 gap-2 px-4">
            <Download aria-hidden />
            {exported === "working" ? "Exporting..." : "Export to Excel"}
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
        onListViewChange={(next) => setParams(writeView(next, params))}
        rowsArrive={switched}
        mocksExplained={mocksExplained}
        className={view === "documents" ? "flex-1" : undefined}
      />

      {notes.length > 0 && (
        <ul className="flex flex-col gap-1 text-[13px] leading-relaxed text-muted-foreground">
          {notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Tally({ summary }: { summary: ReturnType<typeof summarize> }) {
  const counts = [
    { label: "contradicted", value: summary.no, className: "text-no" },
    { label: "need review", value: summary.needsReview, className: "text-review" },
    { label: "backed", value: summary.yes, className: "text-yes" },
  ]
  return (
    <dl className="flex gap-6 sm:gap-8">
      {counts.map(({ label, value, className }) => (
        <div key={label} className="flex items-baseline gap-1.5">
          <dt className="order-2 text-sm text-muted-foreground">{label}</dt>
          <dd className={cn("num text-2xl leading-none font-bold", className)}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
