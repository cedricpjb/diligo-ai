import type { Metadata } from "next"

import { FILING } from "@/lib/answer"
import { AnswerReview } from "@/components/answer/answer-review"

export const metadata: Metadata = {
  title: "Demo",
  description: "An AI answer that quotes a real number from JPMorgan Chase's filing, and still gets the question wrong.",
}

export default function DemoPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col gap-8 px-4 pt-6 pb-8 sm:px-6">
      <h1 className="sr-only">Check an AI answer against the filing and the question</h1>
      <AnswerReview />
      <SourceNote />
    </div>
  )
}

function SourceNote() {
  return (
    <p className="max-w-xl text-[13px] leading-relaxed text-pretty text-muted-foreground">
      The figures are real, from{" "}
      <a
        href={FILING.source}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        JPMorgan Chase’s Q4 2024 earnings release
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      . The AI answers are made up for this demo, and the bank made no error. Every result was computed by the real engine.
    </p>
  )
}
