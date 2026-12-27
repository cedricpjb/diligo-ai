// The claim list as a watchlist: search, filter and sort, and a view that can be kept in a link.
// Everything here is a plain function of the findings and the view. It never changes a verdict.
import { placeOf, type Place, type Sheet } from "./documents.ts"
import { sortFindings } from "./findings.ts"
import { formatCents, formatShort, signedGapCents, toCents } from "./money.ts"
import type { Decision, Finding } from "./types.ts"

export type VerdictFilter = "all" | Decision
export type SortKey = "verdict" | "gap" | "claim"
export type Direction = "asc" | "desc"

export interface ListView {
  search: string
  verdict: VerdictFilter
  sort: SortKey
  direction: Direction
}

export interface ClaimRow {
  finding: Finding
  said: Place | null
  proof: Place | null
  /** What the document shows minus what was claimed, in cents. Null when either amount is missing. */
  gapCents: number | null
}

/** The direction a column starts in: the biggest gap first, everything else from the top. */
export const FIRST_DIRECTION: Record<SortKey, Direction> = { verdict: "asc", gap: "desc", claim: "asc" }

export const DEFAULT_VIEW: ListView = { search: "", verdict: "all", sort: "verdict", direction: "asc" }

/** The order the filters are shown in, worst news first. */
export const VERDICT_FILTERS: VerdictFilter[] = ["all", "NO", "NEEDS_REVIEW", "YES"]

export function buildRows(findings: Finding[], sheets: Sheet[]): ClaimRow[] {
  return findings.map((finding) => ({
    finding,
    said: placeOf(finding, "claim", sheets),
    proof: placeOf(finding, "proof", sheets),
    gapCents: signedGapCents(finding.claimed_usd, finding.proof_usd),
  }))
}

/** The rows to show, and how many each filter would show for the same search. */
export function listClaims(rows: ClaimRow[], view: ListView): { rows: ClaimRow[]; counts: Record<VerdictFilter, number> } {
  const words = normalize(view.search).split(" ").filter(Boolean)
  const found = words.length === 0 ? rows : rows.filter((row) => matches(row, words))
  const count = (decision: Decision) => found.filter((row) => row.finding.decision === decision).length
  const shown = view.verdict === "all" ? found : found.filter((row) => row.finding.decision === view.verdict)
  return {
    rows: sortRows(shown, view.sort, view.direction),
    counts: { all: found.length, NO: count("NO"), NEEDS_REVIEW: count("NEEDS_REVIEW"), YES: count("YES") },
  }
}

/** Choosing a column sorts by it. Choosing it again turns it around. */
export function sortBy(view: ListView, sort: SortKey): ListView {
  const direction = view.sort === sort ? (view.direction === "asc" ? "desc" : "asc") : FIRST_DIRECTION[sort]
  return { ...view, sort, direction }
}

function sortRows(rows: ClaimRow[], sort: SortKey, direction: Direction): ClaimRow[] {
  const turn = direction === "asc" ? 1 : -1
  if (sort === "verdict") {
    const byFinding = new Map(rows.map((row) => [row.finding, row]))
    const ordered = sortFindings(rows.map((row) => row.finding)).map((finding) => byFinding.get(finding)!)
    return turn === 1 ? ordered : ordered.reverse()
  }
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      if (sort === "claim") {
        return a.row.finding.claim.localeCompare(b.row.finding.claim, "en", { sensitivity: "base", numeric: true }) * turn || a.index - b.index
      }
      const [x, y] = [a.row.gapCents, b.row.gapCents]
      // No gap is not a small gap. Those rows stay last whichever way the column runs.
      if (x === null || y === null) return x === y ? a.index - b.index : x === null ? 1 : -1
      return (Math.abs(x) - Math.abs(y)) * turn || a.index - b.index
    })
    .map(({ row }) => row)
}

/** What to write where a figure does not exist. Every entry says why, and none of them is a zero. */
export function missingWords({ finding }: ClaimRow): { claimed: string; shown: string; gap: string } {
  return {
    claimed: "Not a dollar claim",
    shown: finding.proof_source ? "No dollar amount" : "No matching proof found",
    gap: finding.claimed_usd === null ? "Nothing to subtract" : "Nothing to compare with",
  }
}

/** Lower case, without the "$" and "," that people leave out, so "48,200,000" and "$48200000" are the same search. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[$,]/g, "").replace(/[\u2212\u2013]/g, "-").replace(/\s+/g, " ").trim()
}

/** Every word has to appear somewhere in the claim, its speaker, its documents or its amounts. */
function matches({ finding, said, proof, gapCents }: ClaimRow, words: string[]): boolean {
  const amounts = [toCents(finding.claimed_usd), toCents(finding.proof_usd), gapCents].flatMap((cents) =>
    cents === null ? [] : [formatCents(cents), formatShort(cents)]
  )
  const text = normalize([finding.claim, said?.speaker, said?.name, proof?.name, ...amounts].filter(Boolean).join(" "))
  return words.every((word) => text.includes(word))
}

const VERDICT_PARAM: Record<Exclude<VerdictFilter, "all">, string> = { NO: "no", NEEDS_REVIEW: "review", YES: "yes" }
const PARAMS = ["q", "verdict", "sort", "dir"]
const SEARCH_LIMIT = 200

/** Reads a view from a link. Anything unknown or broken falls back to the default for that part. */
export function readView(params: URLSearchParams): ListView {
  const verdict = Object.entries(VERDICT_PARAM).find(([, value]) => value === params.get("verdict"))?.[0] as Decision | undefined
  const asked = params.get("sort")
  const sort: SortKey = asked === "gap" || asked === "claim" ? asked : "verdict"
  const direction = params.get("dir")
  return {
    search: (params.get("q") ?? "").slice(0, SEARCH_LIMIT),
    verdict: verdict ?? "all",
    sort,
    direction: direction === "asc" || direction === "desc" ? direction : FIRST_DIRECTION[sort],
  }
}

/** Writes a view into a link. Defaults are left out, and other parameters are kept. */
export function writeView(view: ListView, params: URLSearchParams = new URLSearchParams()): URLSearchParams {
  const next = new URLSearchParams(params)
  PARAMS.forEach((name) => next.delete(name))
  if (view.search.trim()) next.set("q", view.search.trim().slice(0, SEARCH_LIMIT))
  if (view.verdict !== "all") next.set("verdict", VERDICT_PARAM[view.verdict])
  if (view.sort !== "verdict") next.set("sort", view.sort)
  if (view.direction !== FIRST_DIRECTION[view.sort]) next.set("dir", view.direction)
  return next
}
