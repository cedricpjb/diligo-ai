# Challenge 1 UI integration test

**Result: PASS.** All four starter claims return the expected decision through the real UI and API.

Last run on 2026-12-26 against `64850a6` (main), using Node 22.24.0 and Playwright with Chrome. No API keys were set, so
the services ran in mock mode and all four findings are marked Mocked.

| Claim | Expected | Actual | Check |
| --- | --- | --- | --- |
| Revenue | NO; $75,000.00 / 6.00% | NO; $75,000.00 / 6.00% | PASS |
| Cash | NO; $70,000.00 / 14.58% | NO; $70,000.00 / 14.58% | PASS |
| Debt | YES | YES; $0.00 / 0.00% | PASS |
| Contracts | NO; CT-102 unsigned | NO; "The register marks CT-102 as unsigned, contradicting the claim." | PASS |

The browser posted to `http://127.0.0.1:3001/api/check` and received HTTP 200. The contracts finding quotes the original
register line and names `contract-register.txt` as the proof. The browser console showed no errors or warnings. No
responses were intercepted or replaced.

## Run it yourself

1. Start the API and the web app as described in the [main README](../README.md#run-it), with `NEXT_PUBLIC_API_URL` set
   and no `api/.env`.
2. Open <http://localhost:3000/new> and enter `Target 01 - Challenge 1` as the deal name.
3. From `api/test/fixtures/`, upload `management-summary.txt` under **What they said**, then `finance-report.txt` and
   `contract-register.txt` under **The proof**.
4. Click **Analyze**, then open the contracts finding.

## What changed since the first run

The first run, on 2026-11-07 against `efa124a`, failed on one claim. Contracts returned NEEDS REVIEW because the extractor
read only the first contract on a line that listed three, and did not understand "as of September 30, 2026".

Commit `a2ad4f3` (PR #4) fixed both: every entry on the line is read, and a register dated on the last day of a quarter
matches that quarter. Regression tests in `api/test/all.test.ts` cover this exact register.

## Not covered here

Live service calls, audio, PDF uploads and Excel export were outside this run.
