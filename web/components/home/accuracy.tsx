import evalResults from "@/lib/eval-results.json"

type Score = typeof evalResults.engine

const OUTCOMES = [
  { key: "right", label: "Right", color: "var(--fill-yes)" },
  { key: "sent", label: "Sent to a person", color: "var(--fill-review)" },
  { key: "wrong", label: "Wrong", color: "var(--fill-no)" },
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
              >
                <div className="flex gap-0.5">
                  {OUTCOMES.filter(({ key }) => counts[key] > 0).map(({ key, label, color }) => (
                    <div
                      key={key}
                      title={`${label}: ${counts[key]} of ${cases}`}
                      className="h-8 min-w-3 rounded-lg"
                      style={{ background: color, flex: `${counts[key]} 1 0%` }}
                    />
                  ))}
                </div>
                {/* Labels sit in their own row, so a small count never squeezes its words. */}
                <div className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm leading-snug">
                  {OUTCOMES.filter(({ key }) => counts[key] > 0).map(({ key, label, color }) => (
                    <span key={key} className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="size-2 rounded-full" style={{ background: color }} />
                      <span className="num font-semibold">{counts[key]}</span> {label.toLowerCase()}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
        <figcaption className="text-sm leading-relaxed text-muted-foreground">
          {cases} short cases, made up for this project. Many are traps, and some were added after an earlier Diligo got
          them wrong. The number lookup says YES when the claimed figure appears anywhere in the proof. These cases test
          the decisions, not how well the AI pulls claims out of a long call.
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
        <tbody>
          {categories.map((category) => (
            <tr key={category.name} className="border-b">
              <th scope="row" className="py-2 pr-3 text-left font-normal">{category.name}</th>
              <td className="num px-3 py-2 text-right whitespace-nowrap">{category.correct} of {category.cases}</td>
              <td className="num py-2 pl-3 text-right whitespace-nowrap text-muted-foreground">{category.lookupCorrect} of {category.cases}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
