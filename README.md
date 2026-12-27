# Diligo.ai

**Right number, wrong question.**

**[Live demo](https://diligo-ai.vercel.app/demo)**: try to fool it in one minute.

An AI can quote a real figure from a real filing and still mislead you. Diligo.ai checks a financial answer twice: does the
filing back it, and does it answer what was asked? AI reads the language. Plain, tested code makes every decision.

![Asked for reported revenue, an AI answered with managed revenue, $43.738 billion. A line ties the answer to the managed row of JPMorgan Chase's filing. A dashed outline marks the figure that was asked for, $42.768 billion. The result says: right number, wrong question.](docs/screens/answer.png)

<sub>The figures are real, from JPMorgan Chase's Q4 2024 earnings release. The AI answer is made up, and the bank made no
error. The list of claims an AI would pull from it is scripted. Every decision comes from the real engine.</sub>

To run it yourself: `cd web && npm ci && npm run dev`, then open <http://localhost:3000/demo>. No server and no keys needed.

It checks whole management calls as well. Give it a recording or summary with the finance reports and contract registers,
and it returns one finding per claim, **YES**, **NO** or **NEEDS REVIEW**, with the exact quotes and the dollar gap behind
each one.

![A management call on the left and the finance report on the right. A line runs from the CEO's revenue claim, through a gap of $3,470,000, to the revenue row that contradicts it.](docs/screens/demo.png)

<sub>The full deal, at `/demo/kestrel`. The company is fictional, and the answers come from the real engine.</sub>

## The problem

In due diligence, management makes dozens of claims on calls and in decks. An analyst then has to find each one in the
reports, check the number, and note where it came from. Asking an AI model to do it all is risky: it can invent a quote
or get the arithmetic wrong, and either mistake looks as confident as a right answer.

Diligo.ai lets AI read the language and leaves the numbers, quotes and contract status to ordinary, tested code.

## How it works

```mermaid
flowchart TD
    A["Claims<br/>text, PDF, audio"] --> B["Transcribe audio<br/>ElevenLabs"]
    B --> C["Extract claims<br/>Claude"]
    C --> D{"Quote found word<br/>for word in source?"}
    D -- no --> X["Dropped"]
    D -- yes --> E["Match evidence<br/>code"]
    P["Proof<br/>text, PDF, CSV"] --> E
    E -- "amounts, percentages" --> F["Compare<br/>code"]
    E -- "contract status" --> H["Read register<br/>code"]
    E -- "wording" --> G["Score support<br/>Jev"]
    F --> I["Finding<br/>YES / NO / NEEDS REVIEW"]
    H --> I
    G --> I
```

1. **Upload.** The browser sends the claims and the proof to one endpoint, `POST /api/check`. You can also record a call
   in the browser.
2. **Transcription.** Audio becomes text with word timings and speakers, so a finding can point to the moment a claim was
   spoken.
3. **Claim extraction.** Claude splits the text into single claims and copies the quote for each one.
4. **Quote verification.** Code searches the source for each quote. If it is not there word for word, the claim is dropped.
5. **Evidence matching.** Code finds the same metric, for the same period, in the proof. If nothing matches, the answer is
   NEEDS REVIEW, never a guess.
6. **Finding.** Code compares amounts and reads contract status. Jev, a model from TypeSafe that returns a probability,
   is used for wording. Claude then writes a short explanation, which never affects the decision.

## Design choices that matter

- **Every AI quote is checked against its source.** A claim whose quote does not appear in the document is dropped before
  any checking, and both quotes in a finding are checked again before it is returned.
  ([`extract.ts`](api/src/extract.ts), [`check.ts`](api/src/check.ts))
- **The AI never does money math.** Amounts are parsed, scaled, compared and rounded in code as `BigInt` integer cents, so
  there is no floating-point drift. `$1.25M` is compared at the precision it was stated.
  ([`money.ts`](api/src/money.ts))
- **AI alone cannot say NO.** A NO needs a hard contradiction found by code: a different amount, a different percentage or
  an unsigned contract. A low Jev score only gives NEEDS REVIEW.
- **Failed Claude calls retry, then fall back.** A failed call is retried once. If it fails again, that chunk of the
  document goes to a simpler rule-based extractor and its findings are marked `mocked`. Output that gets cut off is split
  into smaller pieces instead. ([`claude.ts`](api/src/claude.ts))
- **Unclear means review.** Different periods, unknown currencies, conflicting figures and unreadable units all go to a
  person.

## How often it is right

[`evals/`](evals) holds 70 labelled cases: rounding, wrong quarters, euros, segments, conflicting files, unsigned
contracts, forecasts, planted instructions, an invented quote, synonyms, and the wrong company or accounting basis.

| | Right | Sent to a person | Wrong NO | Wrong YES |
| --- | --- | --- | --- | --- |
| **Diligo** | **68 of 70** | 2 | 0 | **0** |
| Diligo before the latest fix | 52 of 70 | 10 | 1 | 7 |
| Plain number lookup | 30 of 70 | 0 | 6 | 34 |

A wrong YES is the expensive mistake in diligence, so that is the number to watch. The first 40 cases showed none. Later
probing found two kinds, both a real figure used for the wrong thing: one that belongs to another company or accounting
basis, and one for the whole line used to back part of it, such as total revenue for "deferred revenue" or for "revenue in
Europe". Each became a permanent case, and the engine was fixed. There are surely more kinds that nobody has tried yet.

The cases are short and written for this project. They score the decisions, not how well Claude pulls claims out of a long
call.

## Right number, wrong question

A claim can be backed by the filing and still not answer what was asked. JPMorgan Chase's Q4 2024 release gives two valid
net revenue figures: $42.768 billion reported, and $43.738 billion managed. Ask for the first, get the second, and every
citation checks out.

Send a question with the check (`request` in [`docs/API.md`](docs/API.md)) and Diligo reviews the whole draft: does the
proof support each claim, does one of them answer the question, and was anything skipped? It answers pass, revise or review,
with a suggested figure quoted from the proof. The `/demo` screen shows this with every result worked out ahead of time by
the engine. The upload page does not take a question yet. To run it yourself:

```bash
cd api && npm ci && npm run build && cd ..
node evals/request/run.mjs --case managed-for-reported    # one full review
node evals/request/run.mjs                                # all 25 cases
```

## Mock mode: no API keys needed

**Without API keys, the app runs in mock mode.** Each missing key swaps one service for a stand-in, and the results page
says which findings used one.

| Missing key | What runs instead |
| --- | --- |
| `ANTHROPIC_API_KEY` | Rule-based extraction (revenue, cash, debt, signed contracts) and fixed explanations |
| `JEV_API_KEY` | Fixed placeholder probabilities |
| `ELEVENLABS_API_KEY` | A fixed demo transcript. It does **not** describe the audio you uploaded |

The money comparison, quote checks and contract checks are the same real code in both modes.

## Run it

You need Node 22 (22.13 or newer). Use two terminals.

```sh
# Terminal 1: the API on http://localhost:3001
cd api
npm ci
npm run dev
```

Create a file named `web/.env.local` with this line, so the web app uses the API:

```sh
NEXT_PUBLIC_API_URL=http://127.0.0.1:3001
```

```sh
# Terminal 2: the web app on http://localhost:3000
cd web
npm ci
npm run dev -- --port 3000
```

Open <http://localhost:3000/new> and try the starter case in [`api/test/fixtures/`](api/test/fixtures): type any deal
name, put `management-summary.txt` under **What they said**, and `finance-report.txt` and `contract-register.txt` under
**The proof**, then press **Analyze**.

If you skip `NEXT_PUBLIC_API_URL`, the home page and both demos still work, and the upload page explains that it needs
the API. That is also how a hosted copy behaves: `web/` builds to static pages, so any Next.js host can serve it.

To use the real services, put any of the three keys above in `api/.env`. That file is git-ignored, and the browser never
sees the keys. Optional settings are in [`api/README.md`](api/README.md).

## Tests

```sh
cd api && npm test                              # 168 tests
cd web && npm test && npm run lint              # frontend checks
cd web && npm run typecheck
node evals/request/run.mjs                      # the 25 question cases
node evals/run.mjs                              # the 70 labelled cases (build api/ first)
node demo/build.mjs --check                     # both demos still match the engine
node demo/build-answer.mjs --check
```

The API tests cover money rounding, period matching, quote checks, contract registers, retries and fallback, upload
limits, and clip playback. They use stand-ins for the outside services, so they need no keys and make no paid calls. The
[integration page](docs/challenge-1-integration.md) shows the starter case run through the real UI.

## Tech stack

| Part | Built with |
| --- | --- |
| `web/` | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Base UI, SheetJS for Excel export |
| `api/` | Node 22's built-in HTTP server, TypeScript, Zod, pdf-parse, ffmpeg (optional, for audio clips) |
| AI services | Claude (extraction, explanations), ElevenLabs Scribe (speech to text), Jev by TypeSafe (wording support) |

The contract between the two halves is in [`docs/API.md`](docs/API.md).

## Known limits

- The API runs locally. It has no sign-in or rate limiting.
- Scanned PDFs are not supported, because there is no OCR. PDFs are capped at 100 pages.
- It compares US dollars only and does not convert currencies.
- Entering a ticker labels the deal. It does not fetch SEC filings.
- Evidence for wording claims is found by word overlap, not by meaning, so it can miss a paraphrase.
- For PDFs, the document view shows the quoted passages, not the whole page.
- The 80% Jev threshold for YES is a starting point and has not been validated.
- Uploads and recordings stay in the API's memory and are never written to disk, so audio clips are gone after an hour or
  a restart.
- It supports an analyst's review and does not replace one.
