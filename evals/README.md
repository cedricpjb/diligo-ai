# Accuracy test

45 labelled cases for the decision engine, compared with a plain number lookup.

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
| Diligo | 34 | 6 | 1 | 4 |
| Number lookup | 24 | 0 | 3 | 18 |

## What it gets wrong

**Four wrong YES and one wrong NO**, all in "Company and basis":

- **GAAP and non-GAAP.** The engine knows "reported" and "managed", but not that GAAP and non-GAAP mean the same split. It
  accepts whichever row equals the number.
- **The company.** It never checks whose figure it is.
- **Unlabelled proof.** A "reported" claim is backed by a figure whose basis the document never states.
- **"Reported" as a verb.** "JPMorgan Chase reported net revenue of..." is read as a claim about the reported basis.

**Six NEEDS_REVIEW** where an analyst could have answered:

- **Four synonyms.** "Top line", "sales", "operating profit" and "borrowings" are not matched to revenue, operating income
  and debt.
- **A unit note at the top of the report.** "($ in thousands)" is not carried past the next section heading.
- **A growth rate.** "Revenue grew 12%" is not worked out from two quarters.

## What it does not tell you

- The cases are short and written by someone who had read the engine's code. Real filings are messier. That is how the
  first 40 cases missed the five failures above.
- Claude's extraction and Jev's scores are not tested here. Both need keys and a labelled set of real transcripts.
- The first 40 labels were written before the first run. The last five were added after probing found the failures. No label
  has been changed since it was written. Add a case when you find a miss, even if
  the score goes down.
