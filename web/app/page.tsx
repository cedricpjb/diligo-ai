import Link from "next/link"
import { ArrowRight } from "lucide-react"

import evalResults from "@/lib/eval-results.json"
import { DEMO } from "@/lib/demo"
import { AnswerReview } from "@/components/answer/answer-review"
import { Accuracy } from "@/components/home/accuracy"
import { cn } from "@/lib/utils"
import { REPO_URL } from "@/components/shell/nav"
import { buttonVariants } from "@/components/ui/button"
import { Workspace } from "@/components/workspace/workspace"

const JOBS: { job: string; who: string; why: string }[] = [
  { job: "Turn the recording into text", who: "AI (ElevenLabs)", why: "Every word keeps its time, so a claim can be played back." },
  { job: "Find each claim and copy its words", who: "AI (Claude)", why: "People phrase things in endless ways. Rules cannot keep up." },
  { job: "Check that the words were really said", who: "Code", why: "A quote that is not in the source, word for word, is thrown out." },
  { job: "Match the figure and do the arithmetic", who: "Code", why: "Same period, unit and currency, in whole cents. The AI never calculates." },
  { job: "Judge wording that has no number in it", who: "AI (Jev), within limits", why: "It can support a YES. It can never say NO by itself." },
  { job: "Settle anything unclear", who: "A person", why: "Missing or conflicting evidence is flagged, not guessed at." },
]

const LIMITS = [
  ["Questions", "It can check quarterly revenue for a whole company, reported or managed. Other questions come later."],
  ["Other wording", "It knows a few synonyms, such as “top line” for revenue. Wording it does not know goes to a person."],
  ["Scanned PDFs", "There is no text recognition yet, so a PDF needs real text in it."],
  ["Other currencies", "Only US dollar amounts are compared."],
]

const SECTION = "mx-auto w-full max-w-[1520px] px-4 pt-16 sm:px-6 lg:pt-20"
const H2 = "text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl"
const LEAD = "mt-2 max-w-2xl leading-relaxed text-pretty text-muted-foreground"
const NOTE = "mt-4 max-w-xl text-[13px] leading-relaxed text-pretty text-muted-foreground"

export default function HomePage() {
  const { cases, engine, lookup } = evalResults
  return (
    <>
      <section className="mx-auto w-full max-w-[1520px] px-4 pt-6 sm:px-6 lg:pt-8">
        <div className="grid items-end gap-x-16 gap-y-3 border-b pb-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl xl:text-6xl">
            Right number, wrong question.
          </h1>
          <p className="max-w-md leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            An AI can quote a real figure and still mislead you. Diligo checks the answer against the filing, and against what
            you asked.
          </p>
        </div>
        <AnswerReview className="mt-4" />
        <p className={NOTE}>
          Real figures from JPMorgan Chase’s Q4 2024 earnings release. The AI answers are made up, and the bank made no error.
        </p>
      </section>

      <section className={SECTION}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 className={H2}>It checks whole calls too</h2>
            <p className={LEAD}>
              Every claim is marked where it was said, and tied to the line that backs it up or breaks it.
            </p>
          </div>
          <Link href="/demo/kestrel" className={cn(buttonVariants({ variant: "outline" }), "h-11 gap-2 px-5")}>
            Open the full deal
            <ArrowRight className="nudge" aria-hidden />
          </Link>
        </div>
        <div className="mt-6">
          <Workspace response={DEMO.response} documents={DEMO.documents} mocksExplained className="lg:h-[40rem]" />
          <p className={NOTE}>
            {DEMO.dealName} is a fictional company. The answers come from the real engine.
            <span className="pointer-coarse:hidden"> Press the left and right arrow keys to move between claims.</span>
          </p>
        </div>
      </section>

      <section id="how" className={SECTION}>
        <h2 className={H2}>The AI reads. Code decides.</h2>
        <p className={LEAD}>A chatbot can invent a quote or slip a digit, and sound just as sure. So the AI only gets the jobs it is good at.</p>
        <table className="mt-6 block w-full overflow-hidden rounded-2xl border bg-card sm:table">
          <caption className="sr-only">Who does each job, and why</caption>
          <thead className="sr-only sm:not-sr-only sm:table-header-group">
            <tr className="border-b text-left text-sm text-muted-foreground">
              <th scope="col" className="py-3 pr-6 pl-6 font-semibold">Job</th>
              <th scope="col" className="py-3 pr-6 font-semibold">Who does it</th>
              <th scope="col" className="py-3 pr-6 font-semibold">Why</th>
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {JOBS.map(({ job, who, why }) => (
              <tr key={job} className="block border-b px-4 py-3.5 text-[15px] last:border-b-0 sm:table-row sm:p-0">
                <th scope="row" className="block text-left font-semibold sm:table-cell sm:w-[34%] sm:py-3 sm:pr-6 sm:pl-6">{job}</th>
                <td className="block sm:table-cell sm:w-[20%] sm:py-3 sm:pr-6">{who}</td>
                <td className="block text-muted-foreground sm:table-cell sm:py-3 sm:pr-6">{why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="accuracy" className={SECTION}>
        <h2 className={H2}>
          {engine.falseYes === 0
            ? `${engine.correct} of ${cases} test cases right, and no claim wrongly backed`
            : `In ${cases} test cases, it wrongly backed ${engine.falseYes}`}
        </h2>
        <p className={LEAD}>
          A false YES is the expensive mistake. A plain number lookup made {lookup.falseYes} of them on the same cases.{" "}
          {engine.sentToReview === cases - engine.correct
            ? `Diligo made none, and sent ${engine.sentToReview} to a person.`
            : `Of Diligo’s ${cases - engine.correct} misses, ${engine.sentToReview} went to a person.`}
        </p>
        <div className="mt-8">
          <Accuracy />
        </div>
      </section>

      <section id="limits" className={`${SECTION} pb-16 lg:pb-20`}>
        <h2 className={H2}>What it cannot do yet</h2>
        <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {LIMITS.map(([name, detail]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="mt-1 text-[15px] leading-relaxed text-pretty text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-[1520px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted-foreground sm:px-6">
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
