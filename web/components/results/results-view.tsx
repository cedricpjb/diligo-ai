"use client"

import Link from "next/link"

import { hasApi } from "@/lib/api"
import { summarize } from "@/lib/findings"
import { buttonVariants } from "@/components/ui/button"
import { Deal } from "@/components/workspace/deal"
import { useInvestigation } from "./use-investigation"

export function ResultsView() {
  const state = useInvestigation()

  if (state.status === "loading") {
    return (
      <p role="status" className="px-4 py-10 text-sm text-muted-foreground sm:px-6">
        Loading the results…
      </p>
    )
  }
  if (state.status === "empty") return <EmptyResults />

  const { investigation, persisted } = state
  const { mockedCount } = summarize(investigation.response.findings)
  const total = investigation.response.findings.length

  return (
    <Deal
      // A new check is a new desk: selection and review marks start over.
      key={investigation.createdAt}
      name={investigation.dealName.trim() || "Untitled deal"}
      ticker={investigation.ticker}
      response={investigation.response}
      documents={investigation.documents}
      notes={[
        mockedCount > 0 &&
          `${mockedCount === total ? "Every finding" : `${mockedCount} of ${total} findings`} used a stand-in for an AI service, because the server has no key for it. Check ${mockedCount === 1 ? "it" : "them"} by hand.`,
        !persisted &&
          "The browser would not store this result, so it is gone when you close or reload this tab. Export it to keep it.",
      ].filter((note): note is string => Boolean(note))}
    />
  )
}

function EmptyResults() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24">
      <h1 className="text-3xl leading-tight font-bold tracking-tight">No results in this tab yet</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        {hasApi
          ? "Results appear here after you check your own files, and stay until you close the tab."
          : "This online copy cannot read your own files, so there is nothing to show here."}{" "}
        To see how a finished check looks, open the full deal.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        {/* A hosted copy cannot read files, so it leads with what works. */}
        {hasApi && (
          <Link href="/new" className={buttonVariants({ className: "h-11 px-5" })}>
            Check your files
          </Link>
        )}
        <Link
          href="/demo/kestrel"
          className={buttonVariants({ variant: hasApi ? "outline" : "default", className: "h-11 px-5" })}
        >
          Open the full deal
        </Link>
      </div>
    </div>
  )
}
