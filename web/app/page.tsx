import Link from "next/link"
import { ArrowRight } from "lucide-react"

import evalResults from "@/lib/eval-results.json"
import { DEMO } from "@/lib/demo"
import { AnswerReview } from "@/components/answer/answer-review"
import { Accuracy } from "@/components/home/accuracy"
import { REPO_URL } from "@/components/shell/nav"
import { buttonVariants } from "@/components/ui/button"
import { Workspace } from "@/components/workspace/workspace"

const JOBS: { job: string; who: string; why: string }[] = [
  {
    job: "Turn the recording into text",
    who: "AI (ElevenLabs)",
    why: "Every word keeps its time, so a claim can be played back.",
  },
  {
    job: "Find each claim and copy its words",
    who: "AI (Claude)",
    why: "People phrase things in endless ways. Rules cannot keep up.",
  },
  {
    job: "Check that the words were really said",
    who: "Code",
    why: "A quote that is not in the source, word for word, is thrown out.",
  },
  {
    job: "Match the figure, period, unit and currency",
    who: "Code",
    why: "The right number from the wrong quarter is a wrong number.",
  },
  {
    job: "Do the arithmetic",
    who: "Code",
    why: "Money is whole cents from start to finish. The AI never calculates.",
  },
  {
    job: "Judge wording that has no number in it",
    who: "AI (Jev), within limits",
    why: "It can support a YES. It can never say NO by itself.",
  },
  {
    job: "Settle anything unclear",
    who: "A person",
    why: "Missing or conflicting evidence is flagged, not guessed at.",
  },
]

const LIMITS = [
  "Questions: it can check quarterly revenue for a whole company, reported or managed. Other questions come later.",
  "Synonyms: if the call says “top line” and the report says “revenue”, the claim goes to a person.",
  "Scanned PDFs: there is no text recognition yet, so a PDF needs real text in it.",
  "Other currencies: only US dollar amounts are compared.",
]

const SECTION = "mx-auto w-full max-w-[1200px] px-4 sm:px-6"
const H2 = "max-w-2xl text-3xl leading-tight font-bold tracking-tight text-balance"
const LEAD = "mt-3 max-w-2xl leading-relaxed text-pretty text-muted-foreground"

export default function HomePage() {
  const { cases, engine, lookup } = evalResults
  return (
    <>
      <section className="mx-auto w-full max-w-[1520px] px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <h1 className="text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-6xl xl:text-7xl">
            Right number, wrong question.
          </h1>
          <div>
            <p className="max-w-md text-lg leading-relaxed text-pretty text-muted-foreground">
              An AI can quote a real figure from a filing and still mislead you. Diligo checks the answer twice: against the
              filing, and against what you asked.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/demo" className={buttonVariants({ className: "h-12 gap-2 px-6 text-base" })}>
                Open the demo
                <ArrowRight className="nudge" aria-hidden />
              </Link>
              <Link href="/demo/kestrel" className={buttonVariants({ variant: "outline", className: "h-12 gap-2 px-6 text-base" })}>
                See a full deal
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t pt-7">
          <AnswerReview />
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-pretty text-muted-foreground">
            Real figures from JPMorgan Chase’s Q4 2024 earnings release. The AI answers are made up, and the bank made no
            error.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1520px] px-4 pt-24 sm:px-6 sm:pt-32">
        <h2 className="max-w-4xl text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
          Management said $48.2&nbsp;million. The report says $44.7&nbsp;million.
        </h2>
        <p className={LEAD}>
          It checks whole calls too. Every claim is marked where it was said, and tied to the line that backs it up or breaks
          it.
        </p>
        <div className="mt-10">
          <Workspace response={DEMO.response} documents={DEMO.documents} mocksExplained className="lg:h-[37rem]" />
          <p className="mt-5 max-w-xl text-[13px] leading-relaxed text-pretty text-muted-foreground">
            Select any marked passage<span className="pointer-coarse:hidden">, or press the left and right arrow keys</span>.{" "}
            {DEMO.dealName} is a fictional company. The answers come from the real engine.
          </p>
        </div>
      </section>

      <section id="how" className={`${SECTION} pt-24 sm:pt-32`}>
        <h2 className={H2}>The AI reads. Code decides.</h2>
        <p className={LEAD}>
          Ask a chatbot to check a deal and it can invent a quote or slip a digit, and sound just as sure. So the AI here
          only gets the jobs it is good at.
        </p>
        <table className="mt-10 block w-full sm:table">
          <caption className="sr-only">Who does each job, and why</caption>
          <thead className="sr-only sm:not-sr-only sm:table-header-group">
            <tr className="border-b border-foreground/40 text-left text-sm">
              <th scope="col" className="py-2.5 pr-6 font-semibold">Job</th>
              <th scope="col" className="py-2.5 pr-6 font-semibold">Who does it</th>
              <th scope="col" className="py-2.5 font-semibold">Why</th>
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {JOBS.map(({ job, who, why }) => (
              <tr key={job} className="block border-b py-4 sm:table-row sm:py-0">
                <th scope="row" className="block text-left font-semibold sm:table-cell sm:w-[36%] sm:py-3.5 sm:pr-6">{job}</th>
                <td className="block sm:table-cell sm:w-[20%] sm:py-3.5 sm:pr-6">{who}</td>
                <td className="block text-muted-foreground sm:table-cell sm:py-3.5">{why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="accuracy" className={`${SECTION} pt-24 sm:pt-32`}>
        <h2 className={H2}>
          {engine.falseYes === 0
            ? `${engine.correct} of ${cases} test cases right, and no claim wrongly backed`
            : `In ${cases} test cases, it wrongly backed ${engine.falseYes}`}
        </h2>
        <p className={LEAD}>
          In diligence, a false YES is the expensive mistake. A plain number lookup made {lookup.falseYes} of them on the
          same cases.{" "}
          An earlier Diligo made four: real figures for the wrong company or accounting basis. Each one is now a permanent
          test.{" "}
          {engine.sentToReview === cases - engine.correct
            ? `All ${engine.sentToReview} of today’s misses went to a person.`
            : `Of its ${cases - engine.correct} misses today, ${engine.sentToReview} went to a person.`}
        </p>
        <div className="mt-10">
          <Accuracy />
        </div>
      </section>

      <section id="limits" className={`${SECTION} pt-24 pb-24 sm:pt-32`}>
        <h2 className={H2}>What it cannot do yet</h2>
        <ul className="mt-6 flex max-w-2xl flex-col gap-3 leading-relaxed text-muted-foreground">
          {LIMITS.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </section>

      <footer className="border-t">
        <div className={`${SECTION} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted-foreground`}>
          <p>Diligo.ai supports an analyst’s review. It does not replace one.</p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Built by cedricpjb. View the code
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </footer>
    </>
  )
}
