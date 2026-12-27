# Accuracy test

40 labelled cases for the decision engine, compared with a plain number lookup.

```sh
cd api && npm ci && npm run build && cd ..
node evals/run.mjs            # print the scores
node evals/run.mjs --write    # also save results.json and the copy the home page reads
```

It needs no keys and no network.

## What is measured

Each case in [`cases.mjs`](cases.mjs) is a short claim, a proof document, and the answer a careful analyst would give:
YES, NO, NEEDS_REVIEW, or DROPPED for a quote nobody said. The engine is the real one from `api/`. Only the claim
extraction is scripted, one perfect claim per case.

The **number lookup** answers YES when the claimed figure appears anywhere in the proof, and NO otherwise. It stands for
the obvious quick script, and shows which cases are actually hard.

| | Right | Sent to a person | Wrong NO | Wrong YES |
| --- | --- | --- | --- | --- |
| Diligo | 34 | 6 | 0 | 0 |
| Number lookup | 23 | 0 | 3 | 14 |

## What it gets wrong

All six misses are NEEDS_REVIEW where an analyst could have answered:

- **Four synonyms.** "Top line", "sales", "operating profit" and "borrowings" are not matched to revenue, operating income
  and debt.
- **A unit note at the top of the report.** "($ in thousands)" is not carried past the next section heading.
- **A growth rate.** "Revenue grew 12%" is not worked out from two quarters.

## What it does not tell you

- The cases are fictional, short, and written by someone who had read the engine's code. Real filings are messier.
- Claude's extraction and Jev's scores are not tested here. Both need keys and a labelled set of real transcripts.
- The labels were written before the first run and have not been changed since. Add a case when you find a miss, even if
  the score goes down.
