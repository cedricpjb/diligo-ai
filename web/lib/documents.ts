// Turns documents and findings into sheets the workspace can draw: lines of text, with the exact
// passages each finding quotes marked in place.
//
// The API guarantees that a quote appears word for word in its source (docs/API.md), so marks are found by
// plain search, never by fuzzy matching. When the browser does not hold a document's text (a PDF, or a reload
// that could not store it), the sheet lists the quoted passages instead, and says so.

import type { CheckResponse, Finding, TranscriptSegment } from "./types.ts"

export type DocumentRole = "claim" | "proof"

export interface DealDocument {
  name: string
  role: DocumentRole
  text: string
}

export interface Part {
  text: string
  /** Findings that quote this text, in the order they were placed. */
  ids: string[]
}

/** `number` is the line in the file, counted from 1 with blank lines, as an editor shows it. Recordings have none. */
export type Line =
  | { kind: "text"; key: string; number?: number; parts: Part[]; speaker?: string; time?: number }
  | { kind: "heading"; key: string; number?: number; parts: Part[] }
  /** One table row. The first cell is a label unless `header` rows have none. */
  | { kind: "row"; key: string; number?: number; cells: string[]; ids: string[] }
  /** Lines left out of a long document. */
  | { kind: "gap"; key: string; count: number }

export interface Sheet {
  name: string
  role: DocumentRole
  lines: Line[]
  /** True when only the quoted passages are shown, because the full text is not in the browser. */
  excerptOnly: boolean
  /** Findings marked on this sheet, in reading order. */
  ids: string[]
}

interface Range {
  id: string
  from: number
  to: number
}

/** Longer documents show only the lines around a quote. */
const FULL_TEXT_LINES = 400
const CONTEXT_LINES = 6

/** "Elena Marsh, CEO: ". The Company, Period and Currency lines the engine reads are not speakers. */
const SPEAKER = /^(?!(?:Company|Period|Currency):)([A-Z][A-Za-z .,'’&-]{1,60}):\s+/
const HEADING = /^[A-Z][A-Z0-9 &,.'/-]{5,}(?:\s*\([A-Z0-9]{2,8}\))?$/

export function buildSheets(response: CheckResponse, documents: DealDocument[] = []): Sheet[] {
  const names = (role: DocumentRole) => {
    const known = documents.filter((document) => document.role === role).map((document) => document.name)
    const cited = response.findings.flatMap((finding) =>
      role === "claim" ? [finding.claim_source.name] : finding.proof_source ? [finding.proof_source.name] : []
    )
    return [...new Set([...known, ...cited])]
  }

  return (["claim", "proof"] as const).flatMap((role) =>
    names(role).map((name) => {
      const quotes = response.findings.flatMap((finding) => {
        const source = role === "claim" ? finding.claim_source : finding.proof_source
        return source?.name === name ? [{ finding, quote: source.quote }] : []
      })
      const segments = role === "claim" ? transcriptOf(response, name) : []
      const text = segments.length > 0
        ? segments.map((segment) => segment.text).join("\n")
        : documents.find((document) => document.name === name && document.role === role)?.text
      return buildSheet(name, role, text ?? null, quotes, segments)
    })
  )
}

function transcriptOf(response: CheckResponse, name: string): TranscriptSegment[] {
  return response.transcript?.segments.filter((segment) => segment.source === name) ?? []
}

function buildSheet(
  name: string,
  role: DocumentRole,
  text: string | null,
  quotes: { finding: Finding; quote: string }[],
  segments: TranscriptSegment[]
): Sheet {
  const placed: Range[] = []
  const missing: { finding: Finding; quote: string }[] = []
  for (const item of quotes) {
    const range = text === null ? null : place(text, item.quote, item.finding, placed, segments, role)
    if (range) placed.push(range)
    else missing.push(item)
  }

  const lines = text === null ? [] : splitLines(text, placed, segments, /\.csv$/i.test(name))
  // A quote that could not be found in the text is still shown, never dropped silently.
  for (const { finding, quote } of missing) {
    lines.push({ kind: "text", key: `quote-${finding.id}`, parts: [{ text: quote, ids: [finding.id] }] })
  }

  return {
    name,
    role,
    lines,
    excerptOnly: text === null,
    ids: [
      ...placed.sort((a, b) => a.from - b.from || a.to - b.to).map((range) => range.id),
      ...missing.map(({ finding }) => finding.id),
    ],
  }
}

/** Where a quote sits. Two claims with the same words take successive places; proof lines may be shared. */
function place(
  text: string,
  quote: string,
  finding: Finding,
  placed: Range[],
  segments: TranscriptSegment[],
  role: DocumentRole
): Range | null {
  if (!quote) return null
  const first = text.indexOf(quote)
  if (first < 0) return null
  const range = (from: number): Range => ({ id: finding.id, from, to: from + quote.length })
  if (role === "proof") return range(first)

  // For audio, prefer the segment the API names over an earlier sentence with the same words.
  let start = 0
  for (const segment of segments) {
    if (segment.start === finding.claim_source.timestamp_start) {
      const at = segment.text.indexOf(quote)
      if (at >= 0) return range(start + at)
    }
    start += segment.text.length + 1
  }
  for (let from = first; from >= 0; from = text.indexOf(quote, from + 1)) {
    if (!placed.some((other) => other.from === from && other.to === from + quote.length)) return range(from)
  }
  return range(first)
}

function splitLines(text: string, ranges: Range[], segments: TranscriptSegment[], csv: boolean): Line[] {
  const starts = new Map<number, TranscriptSegment>()
  let segmentStart = 0
  for (const segment of segments) {
    starts.set(segmentStart, segment)
    segmentStart += segment.text.length + 1
  }

  const all: { line: Line; marked: boolean }[] = []
  let number = 1
  let counted = 0
  for (const match of text.matchAll(/[^\r\n]+/g)) {
    const raw = match[0]
    number += text.slice(counted, match.index).match(/\r\n|\r|\n/g)?.length ?? 0
    counted = match.index + raw.length
    const numbered = segments.length > 0 ? {} : { number }
    if (!raw.trim()) continue
    const from = match.index
    const to = from + raw.length
    const key = `line-${from}`
    const inside = ranges.filter((range) => range.from < to && range.to > from)
    const marked = inside.length > 0
    const cells = csv && !raw.includes('"') ? raw.split(",") : raw.split(raw.includes("\t") ? "\t" : "|")
    if (cells.length > 1 && segments.length === 0) {
      all.push({ marked, line: { kind: "row", key, ...numbered, cells: cells.map((cell) => cell.trim()), ids: inside.map((range) => range.id) } })
      continue
    }
    if (HEADING.test(raw.trim()) && !marked) {
      all.push({ marked, line: { kind: "heading", key, ...numbered, parts: [{ text: raw.trim(), ids: [] }] } })
      continue
    }
    const segment = starts.get(from)
    // A speaker label is lifted out only when no finding quotes it.
    const label = segment ? null : SPEAKER.exec(raw)
    const bodyFrom = label && !inside.some((range) => range.from < from + label[0].length) ? from + label[0].length : from
    all.push({
      marked,
      line: {
        kind: "text",
        key,
        ...numbered,
        parts: splitParts(text, bodyFrom, to, inside),
        ...(bodyFrom > from ? { speaker: label![1] } : {}),
        ...(segment ? { speaker: segment.speaker ?? undefined, time: segment.start } : {}),
      },
    })
  }

  if (all.length <= FULL_TEXT_LINES) return all.map(({ line }) => line)
  return aroundMarks(all)
}

/** Cuts [from, to) at every range edge, so overlapping quotes each keep their own mark. */
function splitParts(text: string, from: number, to: number, ranges: Range[]): Part[] {
  const cuts = [...new Set([from, to, ...ranges.flatMap((range) => [range.from, range.to])])]
    .filter((cut) => cut >= from && cut <= to)
    .sort((a, b) => a - b)
  return cuts.slice(1).map((end, index) => {
    const start = cuts[index]!
    return {
      text: text.slice(start, end),
      ids: ranges.filter((range) => range.from <= start && range.to >= end).map((range) => range.id),
    }
  })
}

function aroundMarks(all: { line: Line; marked: boolean }[]): Line[] {
  const keep = new Set<number>()
  all.forEach(({ marked }, index) => {
    if (!marked) return
    for (let near = index - CONTEXT_LINES; near <= index + CONTEXT_LINES; near++) keep.add(near)
  })
  const lines: Line[] = []
  let hidden = 0
  all.forEach(({ line }, index) => {
    if (keep.has(index)) {
      if (hidden > 0) lines.push({ kind: "gap", key: `gap-${index}`, count: hidden })
      hidden = 0
      lines.push(line)
    } else hidden++
  })
  if (hidden > 0) lines.push({ kind: "gap", key: "gap-end", count: hidden })
  return lines
}

/** Where one figure sits on a sheet: the row's key and the cell's place in it. */
export interface CellTarget {
  key: string
  cell: number
}

/** "4Q24" as "2024-Q4", the way the API writes periods. Null for anything else. */
export function columnPeriod(cell: string): string | null {
  const match = /^(?:([1-4])Q(?:20)?(\d{2})|Q([1-4]) (?:20)?(\d{2}))$/.exec(cell.trim())
  return match ? `20${match[2] ?? match[4]}-Q${match[1] ?? match[3]}` : null
}

/** The cell a quoted table row holds for a period, read from the nearest header row above it. */
export function findCell(sheet: Sheet | undefined, quote: string, period: string): CellTarget | null {
  const wanted = quote.split(quote.includes("\t") ? "\t" : "|").map((cell) => cell.trim()).join("\t")
  let header: string[] = []
  for (const line of sheet?.lines ?? []) {
    if (line.kind !== "row") continue
    if (line.cells.some((cell) => columnPeriod(cell))) header = line.cells
    if (line.cells.join("\t") !== wanted) continue
    // Counted from the right, because a header row may leave out the empty cell over the labels.
    const fromRight = header.length - header.findIndex((cell) => columnPeriod(cell) === period)
    return fromRight > header.length ? null : { key: line.key, cell: line.cells.length - fromRight }
  }
  return null
}

/** Where a passage sits: its document, who said it, and the line or the time when they are known. */
export interface Place {
  name: string
  line: number | null
  time: number | null
  speaker: string | null
  /** True when the file's text is here but the words are not in it. */
  unplaced: boolean
}

/** Where a finding was said, or where its proof is. Null when there is no such passage. */
export function placeOf(finding: Finding, role: DocumentRole, sheets: Sheet[]): Place | null {
  const source = role === "claim" ? finding.claim_source : finding.proof_source
  if (!source) return null
  const sheet = sheets.find((item) => item.role === role && item.name === source.name)
  const line = sheet?.lines.find((item) =>
    item.kind === "row" ? item.ids.includes(finding.id) : item.kind !== "gap" && item.parts.some((part) => part.ids.includes(finding.id))
  )
  const text = line?.kind === "text" ? line : null
  return {
    name: source.name,
    line: (line && line.kind !== "gap" && line.number) || null,
    time: text?.time ?? null,
    unplaced: line?.key === `quote-${finding.id}` && !sheet!.excerptOnly,
    speaker: role === "claim" ? text?.speaker ?? finding.claim_source.speaker ?? null : null,
  }
}

/** Findings in the order they are said: the order Previous and Next follow. */
export function readingOrder(sheets: Sheet[]): string[] {
  return sheets.filter((sheet) => sheet.role === "claim").flatMap((sheet) => sheet.ids)
}

/** The text of the uploads the browser can read itself. PDFs and audio come back from the API as quotes. */
export async function readDocuments(claims: File[], proof: File[]): Promise<DealDocument[]> {
  const read = (files: File[], role: DocumentRole) =>
    files
      .filter((file) => /\.(txt|csv)$/i.test(file.name))
      .map(async (file) => ({ name: file.name, role, text: await file.text() }))
  return Promise.all([...read(claims, "claim"), ...read(proof, "proof")])
}
