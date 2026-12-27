"use client"

import { useEffect, useRef } from "react"
import { ArrowDown, ArrowRight, ArrowUp, Check, Flag, Search, X } from "lucide-react"

import {
  listClaims,
  missingWords,
  sortBy,
  VERDICT_FILTERS,
  type ClaimRow,
  type ListView,
  type SortKey,
  type VerdictFilter,
} from "@/lib/claim-list"
import { formatTimestamp, type ReviewState } from "@/lib/findings"
import { formatCents, formatShort, formatUsd } from "@/lib/money"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DecisionBadge, MockedBadge } from "./decision-badge"

const FILTER_LABEL: Record<VerdictFilter, string> = { all: "All", NO: "NO", NEEDS_REVIEW: "NEEDS REVIEW", YES: "YES" }

interface ClaimListProps {
  rows: ClaimRow[]
  view: ListView
  onViewChange: (view: ListView) => void
  reviews: Record<string, ReviewState | undefined>
  showMocked: boolean
  /** Bring the rows in one after another. */
  arrive: boolean
  onOpen: (id: string) => void
}

/** Every claim in one table that can be searched, filtered and sorted. Opening a row shows it in the documents. */
export function ClaimList({ rows: all, view, onViewChange, reviews, showMocked, arrive, onOpen }: ClaimListProps) {
  const { rows, counts } = listClaims(all, view)
  const sort = (key: SortKey) => onViewChange(sortBy(view, key))

  return (
    <section aria-label="Claims" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <SearchBox value={view.search} onChange={(search) => onViewChange({ ...view, search })} />
        <div role="group" aria-label="Show verdicts" className="flex flex-wrap gap-1.5 sm:gap-2">
          {VERDICT_FILTERS.map((verdict) => (
            <Button
              key={verdict}
              variant="outline"
              aria-pressed={view.verdict === verdict}
              onClick={() => onViewChange({ ...view, verdict })}
              className="h-11 gap-2 px-3 sm:px-4"
            >
              {verdict === "NEEDS_REVIEW" ? (
                <span>
                  <span className="max-sm:sr-only">NEEDS </span>REVIEW
                </span>
              ) : (
                FILTER_LABEL[verdict]
              )}
              <span className="num font-normal opacity-75">{counts[verdict]}</span>
            </Button>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {rows.length} of {all.length} claims shown
      </p>

      {rows.length === 0 ? (
        <NothingFound view={view} found={counts.all} onViewChange={onViewChange} />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <table className="w-full table-fixed text-sm">
            <caption className="sr-only">Claims and what the documents show. Choose a claim to open it in the documents.</caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <Heading sortKey="claim" view={view} onSort={sort} className="pl-2 lg:pl-3">Claim</Heading>
                <Heading sortKey="verdict" view={view} onSort={sort} className="w-[6.75rem] lg:w-44">Verdict</Heading>
                <th scope="col" className="w-40 px-3 text-right font-semibold max-lg:hidden">Claimed</th>
                <th scope="col" className="w-48 px-3 text-right font-semibold max-lg:hidden">Document shows</th>
                <Heading sortKey="gap" view={view} onSort={sort} alignEnd className="w-[5.75rem] pr-2 lg:w-44 lg:pr-0">Gap</Heading>
                <th scope="col" className="w-48 pl-5 font-semibold max-lg:hidden">Source</th>
                <th scope="col" className="w-12 max-lg:hidden">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <Row
                  key={row.finding.id}
                  row={row}
                  review={reviews[row.finding.id]}
                  showMocked={showMocked}
                  arrive={arrive ? Math.min(index, 12) : null}
                  onOpen={onOpen}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function Heading({
  sortKey,
  view,
  onSort,
  alignEnd = false,
  className,
  children,
}: {
  sortKey: SortKey
  view: ListView
  onSort: (key: SortKey) => void
  alignEnd?: boolean
  className?: string
  children: string
}) {
  const active = view.sort === sortKey
  const Icon = view.direction === "asc" ? ArrowUp : ArrowDown
  return (
    <th
      scope="col"
      aria-sort={active ? (view.direction === "asc" ? "ascending" : "descending") : undefined}
      className={cn("h-12 p-0 font-semibold", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "group/sort flex h-11 w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset lg:px-3",
          alignEnd && "flex-row-reverse justify-start",
          active && "text-foreground"
        )}
      >
        {children}
        <Icon
          className={cn("size-3.5 shrink-0 transition-opacity", active ? "opacity-100" : "opacity-0 group-hover/sort:opacity-50")}
          aria-hidden
        />
      </button>
    </th>
  )
}

function Row({
  row,
  review,
  showMocked,
  arrive,
  onOpen,
}: {
  row: ClaimRow
  review: ReviewState | undefined
  showMocked: boolean
  arrive: number | null
  onOpen: (id: string) => void
}) {
  const { finding, said, proof, gapCents } = row
  const missing = missingWords(row)
  return (
    <tr
      onClick={() => onOpen(finding.id)}
      style={{ "--i": arrive ?? 0 } as React.CSSProperties}
      className={cn("row cursor-pointer border-b align-top last:border-b-0", arrive !== null && "arrive")}
    >
      <th scope="row" className="py-3.5 pr-2 pl-4 text-left font-normal lg:pl-6">
        <button
          type="button"
          aria-label={`Open in the documents: ${finding.claim}`}
          className="-m-1.5 block w-full cursor-pointer rounded-lg p-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="line-clamp-3 leading-snug font-semibold text-pretty">
            {/* Its own block: Safari ignores first-letter on the clamped element. */}
            <span className="block first-letter:uppercase">{finding.claim}</span>
          </span>
          {said?.speaker && <span className="mt-0.5 block leading-snug text-muted-foreground">{said.speaker}</span>}
        </button>
        {(review || (finding.mocked && showMocked)) && (
          <span className="mt-1.5 flex flex-wrap gap-2">
            <ReviewChip state={review} />
            {finding.mocked && showMocked && <MockedBadge />}
          </span>
        )}
      </th>
      <td className="px-2 py-3.5 lg:px-3">
        <DecisionBadge decision={finding.decision} compact />
      </td>
      <td className="px-3 py-3.5 text-right max-lg:hidden">
        <Amount value={formatUsd(finding.claimed_usd)} missing={missing.claimed} />
      </td>
      <td className="px-3 py-3.5 text-right max-lg:hidden">
        <Amount value={formatUsd(finding.proof_usd)} missing={missing.shown} />
      </td>
      <td className="py-3.5 pr-4 pl-1 text-right lg:pr-3 lg:pl-3">
        {gapCents === null ? (
          <Missing>{missing.gap}</Missing>
        ) : gapCents === 0 ? (
          <span className="font-semibold">No gap</span>
        ) : (
          <>
            <span className="num block text-base leading-snug font-bold lg:text-lg">{formatShort(gapCents, { signed: true })}</span>
            <span className="num block text-xs text-muted-foreground max-lg:sr-only">{formatCents(gapCents, { signed: true })}</span>
          </>
        )}
      </td>
      <td className="py-3.5 pl-5 max-lg:hidden">
        {proof ? (
          <>
            <span className="block truncate" title={proof.name}>{proof.name}</span>
            {(proof.line !== null || proof.time !== null) && (
              <span className="block text-muted-foreground">
                {proof.line !== null ? `Line ${proof.line}` : `At ${formatTimestamp(proof.time!)}`}
              </span>
            )}
          </>
        ) : (
          <Missing>None found</Missing>
        )}
      </td>
      <td className="py-4 pr-4 max-lg:hidden">
        <ArrowRight className="row-arrow size-4 text-brand" aria-hidden />
      </td>
    </tr>
  )
}

function Amount({ value, missing }: { value: string | null; missing: string }) {
  return value ? <span className="num">{value}</span> : <Missing>{missing}</Missing>
}

function Missing({ children }: { children: string }) {
  return <span className="text-[13px] leading-snug text-muted-foreground">{children}</span>
}

function NothingFound({ view, found, onViewChange }: { view: ListView; found: number; onViewChange: (view: ListView) => void }) {
  const search = view.search.trim()
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-16 text-center">
      <p className="max-w-md leading-relaxed [overflow-wrap:anywhere]">
        {found === 0 && search ? (
          <>Nothing matches <strong className="font-semibold">{search}</strong>. Try part of the claim, a name, an amount or a file name.</>
        ) : (
          <>
            {found === 1
              ? `The one claim ${search ? "that matches your search" : "here"} is not`
              : `None of the ${found} claims ${search ? "that match your search " : ""}are`}{" "}
            marked {FILTER_LABEL[view.verdict]}.
          </>
        )}
      </p>
      {found === 0 && search ? (
        <Button onClick={() => onViewChange({ ...view, search: "" })} className="h-11 px-5">Clear the search</Button>
      ) : (
        <Button onClick={() => onViewChange({ ...view, verdict: "all" })} className="h-11 px-5">Show all verdicts</Button>
      )}
    </div>
  )
}

function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return
      event.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <div className="groove flex h-11 min-w-0 flex-1 basis-72 items-center gap-2.5 pr-1.5 pl-4 focus-within:ring-2 focus-within:ring-ring sm:max-w-md">
      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        aria-label="Search claims"
        placeholder="Claim, speaker, amount or file"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return
          if (value) onChange("")
          else event.currentTarget.blur()
        }}
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear the search"
          onClick={() => {
            onChange("")
            inputRef.current?.focus()
          }}
          className="raised grid size-8 shrink-0 cursor-pointer place-items-center outline-none"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : (
        <kbd aria-hidden className="num mr-1.5 grid size-6 shrink-0 place-items-center rounded-md border text-xs text-muted-foreground pointer-coarse:hidden">
          /
        </kbd>
      )}
    </div>
  )
}

export function ReviewChip({ state, className }: { state: ReviewState | undefined; className?: string }) {
  if (!state) return null
  const Icon = state === "reviewed" ? Check : Flag
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border border-border px-2.5 text-xs font-semibold whitespace-nowrap text-foreground",
        className
      )}
    >
      <Icon className="size-3" aria-hidden />
      {state === "reviewed" ? "Reviewed" : "Needs follow-up"}
    </span>
  )
}
