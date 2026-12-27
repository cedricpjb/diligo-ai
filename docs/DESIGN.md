# Design system

## Brand

- Name: **Diligo.ai**
- Tagline: **Every claim. Verified by evidence.**
- Mark: two documents and the thread that ties a claim to its proof.

## The idea

The documents are the interface. What was said is on the left, what the documents show is on the right, and an orange
thread joins the exact words on each side through the gap between them. Everything else stays quiet.

On the answer-review screen the left document is an AI's answer, and the question sits above both. The thread runs to the
figure the answer was checked against. The figure that was asked for gets a dashed ink outline and **no thread**. The
distance between the two is the point of the screen. The thread means "this is where it came from", never "this is right",
so a true number that answers the wrong question is not marked red on the document.

A dark desk with white documents on it. Anything white is a document, or a place to put one.

## Color

| Token | Value | Use |
| --- | --- | --- |
| `background` | `#0B1220` (deep navy) | The desk |
| `surface` | `#121B2C` | Panels on the desk, used rarely |
| `foreground` | `#EEF2F7` | Text on the desk |
| `muted-foreground` | `#A3AFC0` | Secondary text on the desk |
| `paper` | `#FBFCFE` | Documents and drop areas |
| `ink` | `#17202E` | Text on paper |
| `ink-soft` | `#566377` | Speaker names and notes on paper |
| `brand` | `#F97316` (orange) | The thread, the selected passage, the main button, focus rings. Nothing else. |

## Status colors

Status colors appear only on findings and on the accuracy chart. Each has a darker step for paper.

| Decision | Label shown | On the desk | On paper |
| --- | --- | --- | --- |
| `YES` | YES | `#4FC985` | `#14713F` |
| `NO` | NO | `#FF7A6E` | `#BD2A1C` |
| `NEEDS_REVIEW` | NEEDS REVIEW | `#F2BD4B` | `#855800` |

Always give the answer in words too. Never use color alone.

## Type

- **Instrument Sans** is Diligo speaking: headings, labels, explanations.
- **Source Serif 4** is only ever text copied from a document. If it is serif, someone else wrote it.
- Tabular numbers for money.
- Both fonts are bundled, so nothing is fetched from another site.

## Motion

- The thread draws itself once when a claim is selected. That is the one animated moment.
- Nothing moves on page load or on scroll. Reduced motion is respected.

## Avoid

- A second way to mark evidence. There is the thread, the ring and the dashed outline, and that is all.
- Boxes around things that are not documents.
- A row of identical stat cards.
- Gradients, glass and decoration that does not help the analyst.
