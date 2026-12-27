# Accuracy tests

Two separate suites. This one scores single claims. [The second](#does-it-answer-the-question) scores whole drafts
against a question. Their numbers should never be added together.

70 labelled cases for the decision engine, compared with a plain number lookup.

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
| Diligo | 68 | 2 | 0 | 0 |
| Diligo before synonyms and the narrower-claim fix | 52 | 10 | 1 | 7 |
| Number lookup | 30 | 0 | 6 | 34 |

On the 45 cases that were here before, Diligo went from 39 right and 6 sent to a person to 43 and 2. Most of the 25 newer
cases are traps, so the lookup does worse on them by design.

## What it gets wrong

**Two NEEDS_REVIEW** where an analyst could have answered:

- **A unit note at the top of the report.** "($ in thousands)" is not carried past the next section heading.
- **A growth rate.** "Revenue grew 12%" is not worked out from two quarters.

## Synonyms

A short, fixed list in [`filing.ts`](../api/src/filing.ts). No fuzzy matching and no model. The finding always says how the
word was read. If the proof uses the word in a row of its own, that row decides and the synonym is not used.

| The claim says | Read as | When the figures differ |
| --- | --- | --- |
| top line | revenue | NO |
| operating profit | operating income | NO |
| sales | revenue | NO only when the claim is larger. Sales can leave out part of revenue, so a smaller figure goes to a person |
| borrowings | debt | Goes to a person. Companies draw the line around borrowings differently |

Left out, because each can mean two things: net sales, gross sales, turnover, bottom line, profit, earnings, EBIT, loans,
liabilities, and cash and cash equivalents.

## What it does not tell you

- The cases are short and written by someone who had read the engine's code. Real filings are messier. The
  first 40 cases missed five failures that later probing found: GAAP and non-GAAP wording, another company's name, proof
  that never states its basis, and "reported" used as a verb. They are the first five "Company and basis" cases.
- The first 45 missed another kind. A figure for the whole line backed a claim about something narrower: "deferred
  revenue", "net debt", "revenue in Europe", "we repaid $31 million of debt". Seven of the nine "Narrower claims" cases got
  a wrong YES at the time, and one a wrong NO. All are fixed, but the rule reads English wording, so there will be others.
- Claude's extraction and Jev's scores are not tested here. Both need keys and a labelled set of real transcripts.
- The first 40 labels were written before the first run. The next five, and the nine
  "Narrower claims", were added after probing found the failures. The twelve "Synonym traps" and four about whose figure
  it is were labelled before the synonyms ran on them. No label has been changed since it was written. Add a case when you find a miss, even if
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
