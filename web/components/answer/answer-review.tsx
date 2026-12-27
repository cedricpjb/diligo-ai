"use client"

import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Check, CircleHelp, Undo2, X } from "lucide-react"

import {
  correctedAnswer,
  describe,
  billionsFromCents,
  EXPERIMENTS,
  factLabel,
  FILING,
  formatBillions,
  lookUp,
  type Answered,
  type AnswerId,
  type Basis,
  type Period,
  type Question,
} from "@/lib/answer"
import { buildSheets, findCell } from "@/lib/documents"
import type { Finding } from "@/lib/types"
import { toCents } from "@/lib/money"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DocumentSheet } from "@/components/workspace/document-sheet"
import { Threads } from "@/components/workspace/threads"

interface State {
  answer: AnswerId
  question: Question
  previewing: boolean
  /** The answer before the fix was applied, so it can be undone. */
  before: AnswerId | null
}

const START: State = { answer: "managed-q4", question: { basis: "reported", period: "2024-Q4" }, previewing: false, before: null }

/** One AI answer, checked twice: against the filing, and against the question that was asked. */
export function AnswerReview({ className }: { className?: string }) {
  const [state, setState] = useState<State>(START)
  const { answer: id, question } = state
  const { response, review, text } = lookUp(id, question)
  const finding = response.findings[0]!
  const verdict = describe(id, question)
  const stated = review.claims[0]!.stated

  const sheets = buildSheets(response, [
    { name: "ai-answer.txt", role: "claim", text },
    { name: FILING.name, role: "proof", text: FILING.text },
  ])
  const filing = sheets.find((sheet) => sheet.role === "proof")
  const target = lookUp(correctedAnswer(question), question).response.findings[0]!
  const checked = finding.proof_source && stated.period ? findCell(filing, finding.proof_source.quote, stated.period) : null
  const asked = findCell(filing, target.proof_source!.quote, question.period)
  const met = checked !== null && checked.key === asked?.key && checked.cell === asked.cell
  const marks = {
    checked,
    checkedLabel:
      finding.decision !== "YES" ? "Checked against this"
      : stated.basis === null ? "The same number is here"
      : met ? "The figure you asked for"
      : "The answer uses this",
    asked,
  }
  const byId = new Map<string, Finding>([[finding.id, finding]])

  const ask = (change: Partial<Question>) =>
    setState((prev) => ({ ...prev, question: { ...prev.question, ...change }, previewing: false, before: null }))
  const tryAnswer = (answer: AnswerId) => setState((prev) => ({ ...prev, answer, previewing: false, before: null }))
  const experiment = EXPERIMENTS.find((item) => item.id === id)
  const changed = id !== START.answer || question.basis !== START.question.basis || question.period !== START.question.period

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <QuestionBar question={question} onChange={ask} />

      <div className="relative grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,0.8fr)_19rem_minmax(0,1.1fr)] lg:gap-10 xl:gap-14">
        <div className="flex min-w-0 flex-col gap-6">
          <DocumentSheet
            title="AI answer"
            sheets={sheets.filter((sheet) => sheet.role === "claim")}
            active="ai-answer.txt"
            onActivate={() => {}}
            findings={byId}
            selectedId={finding.id}
            onSelect={() => {}}
            review={marks}
          />
          <Experiments
            active={id}
            note={state.before ? "You applied the suggested fix." : experiment?.change}
            onTry={tryAnswer}
            onReset={changed ? () => setState(START) : null}
          />
        </div>
        <VerdictPanel
          finding={finding}
          verdict={verdict}
          action={review.action}
          cites={factLabel(stated.basis, stated.period)}
          asks={factLabel(question.basis, question.period)}
          askedAmount={target.proof_usd}
          suggestion={review.facts[0]!.suggestion ? lookUp(correctedAnswer(question), question).response.findings[0]!.claim : null}
          previewing={state.previewing}
          canUndo={state.before !== null}
          onPreview={(previewing) => setState((prev) => ({ ...prev, previewing }))}
          onApply={() => setState((prev) => ({ ...prev, answer: correctedAnswer(prev.question), before: prev.answer, previewing: false }))}
          onUndo={() => setState((prev) => ({ ...prev, answer: prev.before ?? prev.answer, before: null }))}
        />
        <DocumentSheet
          title="JPMorgan Chase filing"
          sheets={sheets.filter((sheet) => sheet.role === "proof")}
          active={FILING.name}
          onActivate={() => {}}
          findings={byId}
          selectedId={finding.id}
          onSelect={() => {}}
          review={marks}
        />
        <Threads selectedId={finding.id} documentKey={`${id} ${question.basis} ${question.period}`} />
      </div>
    </div>
  )
}

/** Edits to the answer that a plain fact check would miss. They sit under the answer because that is what they change. */
function Experiments({
  active,
  note,
  onTry,
  onReset,
}: {
  active: AnswerId
  note: string | undefined
  onTry: (id: AnswerId) => void
  onReset: (() => void) | null
}) {
  return (
    <section aria-label="Try to fool it" className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Try to fool it</h2>
      <div className="flex flex-wrap gap-2">
        {EXPERIMENTS.map((item) => (
          <Button
            key={item.id}
            variant="outline"
            aria-pressed={item.id === active}
            onClick={() => onTry(item.id)}
            className={cn(
              "h-10 px-3 lg:h-9",
              item.id === active &&
                "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background dark:bg-foreground dark:hover:bg-foreground/90"
            )}
          >
            {item.label}
          </Button>
        ))}
        {onReset && (
          <Button variant="ghost" onClick={onReset} className="h-10 px-3 lg:h-9">
            Start over
          </Button>
        )}
      </div>
      <p className="min-h-10 text-sm leading-snug text-muted-foreground" aria-live="polite">
        {note}
      </p>
    </section>
  )
}

function QuestionBar({ question, onChange }: { question: Question; onChange: (change: Partial<Question>) => void }) {
  return (
    <section aria-label="The question" className="text-xl leading-[2.35] font-semibold tracking-tight text-pretty sm:text-2xl sm:leading-[1.9]">
      What was JPMorgan Chase’s{" "}
      <Choice<Basis>
        label="Accounting basis"
        value={question.basis}
        options={[["reported", "reported"], ["managed", "managed"]]}
        onChange={(basis) => onChange({ basis })}
      />{" "}
      net revenue in{" "}
      <span className="whitespace-nowrap">
        <Choice<Period>
          label="Quarter"
          value={question.period}
          options={[["2024-Q4", "Q4 2024"], ["2024-Q3", "Q3 2024"]]}
          onChange={(period) => onChange({ period })}
        />
        ?
      </span>
    </section>
  )
}

/** A native select set inside the sentence, so changing the question reads as editing it. */
function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className="h-10 cursor-pointer rounded-md border border-input bg-surface px-2 font-semibold text-foreground outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {options.map(([option, name]) => (
        <option key={option} value={option}>
          {name}
        </option>
      ))}
    </select>
  )
}

const ACTION = {
  pass: { label: "PASS", classes: "text-yes", icon: Check },
  revise: { label: "REVISE", classes: "text-no", icon: X },
  review: { label: "ASK A PERSON", classes: "text-review", icon: CircleHelp },
} as const

const MARK: Record<Answered, { word: string; classes: string; icon: typeof Check }> = {
  yes: { word: "Yes", classes: "text-yes", icon: Check },
  no: { word: "No", classes: "text-no", icon: X },
  unclear: { word: "Unclear", classes: "text-review", icon: CircleHelp },
}

interface VerdictPanelProps {
  finding: Finding
  verdict: ReturnType<typeof describe>
  action: keyof typeof ACTION
  cites: string
  asks: string
  askedAmount: string | null
  /** The corrected sentence, when the filing settles it. */
  suggestion: string | null
  previewing: boolean
  canUndo: boolean
  onPreview: (previewing: boolean) => void
  onApply: () => void
  onUndo: () => void
}

function VerdictPanel(props: VerdictPanelProps) {
  const { finding, verdict, suggestion, previewing, canUndo } = props
  const { label, classes, icon: Icon } = ACTION[props.action]
  const same = finding.claimed_usd === props.askedAmount
  const actionsRef = useRef<HTMLDivElement>(null)
  // Each action swaps its own button for the next one, so keyboard focus is handed on instead of lost.
  const act = (change: () => void) => {
    flushSync(change)
    actionsRef.current?.querySelector("button")?.focus()
  }
  return (
    <section aria-label="Result" className="flex min-h-0 min-w-0 flex-col gap-5 lg:min-h-[34rem] lg:pt-1">
      <div aria-live="polite">
        <div key={verdict.title} className="verdict-in">
        <p className={cn("flex items-center gap-1.5 text-sm font-bold", classes)}>
          <Icon className="size-4" strokeWidth={3} aria-hidden />
          {label}
        </p>
        <h2 className="mt-1.5 text-2xl leading-[1.15] font-bold tracking-tight text-balance">{verdict.title}</h2>
        </div>
      </div>

      <dl className="border-y text-sm">
        <CheckRow question="Does the filing back it?" answer={verdict.inFiling} />
        <CheckRow question="Does it answer the question?" answer={verdict.answersQuestion} last />
      </dl>

      <table className="w-full text-sm">
        <caption className="sr-only">The figure the answer gives and the figure that was asked for</caption>
        <tbody>
          <tr data-anchor="both">
            <th scope="row" className="py-1 text-left font-normal">
              The answer says
              <span className="block text-muted-foreground">{props.cites}</span>
            </th>
            <td className="py-1 num text-right align-top">{formatBillions(finding.claimed_usd)}</td>
          </tr>
          <tr>
            <th scope="row" className="py-1 text-left font-normal">
              You asked for
              <span className="block text-muted-foreground">{props.asks}</span>
            </th>
            <td className="py-1 num text-right align-top">{formatBillions(props.askedAmount)}</td>
          </tr>
          {!same && (
            <tr className="border-t border-foreground/50">
              <th scope="row" className="pt-2 text-left font-normal">Difference</th>
              <td className="num pt-2 text-right text-lg leading-none font-bold">{difference(finding.claimed_usd, props.askedAmount)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{verdict.detail}</p>

      <div ref={actionsRef} className="empty:hidden">
        {canUndo && (
          <Button variant="outline" onClick={() => act(props.onUndo)} className="h-10 gap-2 self-start px-4">
            <Undo2 aria-hidden />
            Undo the fix
          </Button>
        )}
        {!canUndo && suggestion && !previewing && (
          <Button onClick={() => act(() => props.onPreview(true))} className="h-10 self-start px-4">
            Preview a fix
          </Button>
        )}
        {!canUndo && suggestion && previewing && (
          <div className="flex flex-col gap-3 border-l-2 border-foreground/50 pl-4">
            <p className="text-sm leading-relaxed">
              <span className="block text-muted-foreground">The answer would become</span>
              <span className="text-base">{suggestion}</span>
            </p>
            <div className="flex gap-2">
              <Button onClick={() => act(props.onApply)} className="h-10 px-4">Apply</Button>
              <Button variant="outline" onClick={() => act(() => props.onPreview(false))} className="h-10 px-4">Cancel</Button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function CheckRow({ question, answer, last = false }: { question: string; answer: Answered; last?: boolean }) {
  const { word, classes, icon: Icon } = MARK[answer]
  return (
    <div className={cn("flex items-center justify-between gap-3 py-2.5", !last && "border-b")}>
      <dt>{question}</dt>
      <dd className={cn("flex items-center gap-1.5 font-semibold", classes)}>
        <Icon className="size-4" strokeWidth={2.5} aria-hidden />
        {word}
      </dd>
    </div>
  )
}

function difference(a: string | null, b: string | null): string | null {
  const [from, to] = [toCents(a), toCents(b)]
  // Whole cents all the way through, never floats.
  return from === null || to === null ? null : billionsFromCents(Math.abs(from - to))
}
