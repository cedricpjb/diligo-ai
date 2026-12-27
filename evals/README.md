# Accuracy tests

Two separate suites. This one scores single claims. [The second](#does-it-answer-the-question) scores whole drafts
against a question. Their numbers should never be added together.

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
| Diligo | 39 | 6 | 0 | 0 |
| Number lookup | 24 | 0 | 3 | 18 |

## What it gets wrong

**Six NEEDS_REVIEW** where an analyst could have answered:

- **Four synonyms.** "Top line", "sales", "operating profit" and "borrowings" are not matched to revenue, operating income
  and debt.
- **A unit note at the top of the report.** "($ in thousands)" is not carried past the next section heading.
- **A growth rate.** "Revenue grew 12%" is not worked out from two quarters.

## What it does not tell you

- The cases are short and written by someone who had read the engine's code. Real filings are messier. The
  first 40 cases missed five failures that later probing found: GAAP and non-GAAP wording, another company's name, proof
  that never states its basis, and "reported" used as a verb. They are the "Company and basis" cases, and are now fixed.
- Claude's extraction and Jev's scores are not tested here. Both need keys and a labelled set of real transcripts.
- The first 40 labels were written before the first run. The last five were added after probing found the failures. No label
  has been changed since it was written. Add a case when you find a miss, even if
  the score goes down.

## Does it answer the question?

[`request/cases.json`](request/cases.json) holds 25 drafts, each with a question, a proof excerpt and the expected support,
fit, action and reasons. `api/test` checks every one of them too.

```sh
node evals/request/run.mjs
```

| | Right action | False approvals | Good drafts passed |
| --- | --- | --- | --- |
| With the question | 25 of 25 | 0 of 20 | 5 of 5 |
| Source check only | 14 of 25 | 11 of 20 | 5 of 5 |
| Always ask a person | 12 of 25 | 0 of 20 | 0 of 5 |

- **False approvals** are drafts that passed and should not have, out of the drafts that should not pass.
- **Good drafts passed** keeps that honest. Always asking a person never approves a bad draft, or a good one.

Read these as rule checks, not as accuracy. The drafts were built to separate the rules, nearly all from one table, by the
same author as the code, so 25 of 25 is the least it should score. The 11 false approvals do not mean a source check fails
that often in practice. Nothing here measures how often a real model makes these mistakes: that needs saved model answers,
several companies, and labels from someone else.
