import evalResults from "@/lib/eval-results.json"

type Score = typeof evalResults.engine

const OUTCOMES = [
  { key: "right", label: "Right", color: "var(--status-yes)" },
  { key: "sent", label: "Sent to a person", color: "var(--status-review)" },
  { key: "wrong", label: "Wrong", color: "var(--status-no)" },
] as const

const outcomes = (score: Score) => ({
  right: score.correct,
  sent: score.sentToReview,
  wrong: score.falseYes + score.falseNo,
})

/** The accuracy test, straight from evals/run.mjs: one bar each for the engine and a plain number lookup. */
export function Accuracy() {
  const { cases, engine, lookup, categories } = evalResults
  const rows = [
    { name: "Diligo", score: engine },
    { name: "Number lookup", score: lookup },
  ]

  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
      <figure className="flex flex-col gap-7">
        {rows.map(({ name, score }) => {
          const counts = outcomes(score)
          return (
            <div key={name}>
              <p className="mb-2 font-semibold">{name}</p>
              <div
                role="img"
                aria-label={`${name}: ${OUTCOMES.map(({ key, label }) => `${label} ${counts[key]}`).join(", ")}, of ${cases}`}
                className="flex gap-0.5"
              >
                {OUTCOMES.filter(({ key }) => counts[key] > 0).map(({ key, label, color }) => (
                  <div
                    key={key}
                    title={`${label}: ${counts[key]} of ${cases}`}
                    className="flex min-w-8 flex-col gap-1.5"
                    style={{ flex: `${counts[key]} 1 0%` }}
                  >
                    <div className="h-7 rounded-[2px]" style={{ background: color }} />
                    <span className="text-sm leading-snug">
                      <span className="font-semibold tabular-nums">{counts[key]}</span> {label.toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
        <figcaption className="text-sm leading-relaxed text-muted-foreground">
          {cases} short cases, made up for this project and labelled by hand. Five were added after we found the engine
          getting them wrong. The number lookup says YES when the claimed
          figure appears anywhere in the proof. These cases test the decisions, not how well the AI pulls claims out of a
          long call.
        </figcaption>
      </figure>

      <table className="w-full self-start text-sm">
        <caption className="sr-only">Correct answers by kind of case</caption>
        <thead>
          <tr className="border-b border-foreground/40 text-left">
            <th scope="col" className="py-2 pr-3 font-semibold">Right answers by kind of case</th>
            <th scope="col" className="px-3 py-2 text-right font-semibold">Diligo</th>
            <th scope="col" className="py-2 pl-3 text-right font-semibold">Lookup</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {categories.map((category) => (
            <tr key={category.name} className="border-b">
              <th scope="row" className="py-2 pr-3 text-left font-normal">{category.name}</th>
              <td className="px-3 py-2 text-right">{category.correct} of {category.cases}</td>
              <td className="py-2 pl-3 text-right text-muted-foreground">{category.lookupCorrect} of {category.cases}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
