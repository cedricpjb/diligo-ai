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

A near-black desk with white documents on it. Anything white and large is a document, or a place to put one.

It should feel like a tool for people who check numbers for a living: quiet, credible, fast. Two references guide it.
Koyfin, for how a dense financial tool behaves. DIXI's
[10 rules for investment dashboards](https://www.dixi.agency/blog/investment-dashboard-design), for how data is ranked
and shown. Borrow how they work, not their colors, logos or layouts.

## Color

| Token | Value | Use |
| --- | --- | --- |
| `background` | `#09090B` (near black) | The desk |
| `surface` | `#18181B` | Panels on the desk, used rarely |
| `surface-raised` | `#27272A` | A panel under the pointer |
| `foreground` | `#FAFAFA` | Text on the desk, the main button, focus rings |
| `muted-foreground` | `#A1A1AA` | Secondary text on the desk |
| `paper` | `#FAFAFA` | Documents and drop areas |
| `ink` | `#18181B` | Text on paper |
| `ink-soft` | `#52525B` | Speaker names and notes on paper |
| `brand` | `#F97316` (orange) | The selected claim, its evidence and the line between them. Nothing else. |

## Verdict colors

They appear only on verdicts and on the accuracy chart, always with the word and an icon. Never color alone.

| Decision | Solid shapes | Text on the desk | Text on paper |
| --- | --- | --- | --- |
| `YES` | `#16A34A` | `#22C55E` | `#15803D` |
| `NO` | `#DC2626` | `#F87171` | `#B91C1C` |
| `NEEDS_REVIEW` | `#D97706` | `#FBBF24` | `#92400E` |

Text needs its own steps. `#DC2626` on near black is 4.1 to 1, below the 4.5 to 1 that text must reach, and `#D97706`
is too close to the orange of a selected claim.

## Type

- **Inter** for words.
- **JetBrains Mono** for figures, with the `num` class. Digits, commas and signs line up from row to row.
- Both fonts are bundled, so nothing is fetched from another site.

## Numbers

- Right-aligned in tables, with one decimal style per column.
- The dollar gap is the strongest number in a claim. The figures behind it are quieter.
- A short amount such as `-$3.5M` may lead, but the exact amount is always on the same screen.
- A missing figure says so in words. It is never shown as 0.
- Every figure shows which document it came from.

## Motion

- The line between a claim and its evidence draws in 200 ms. A new verdict fades in over 150 ms. That is all.
- Nothing moves on page load or on scroll. No spinners and no skeleton screens: say what is happening in words.
- Reduced motion is respected.

## Avoid

- A second way to mark evidence. There is the thread, the ring and the dashed outline, and that is all.
- Boxes around things that are not documents.
- A row of identical stat cards.
- Gradients, glass, illustration, emoji and decoration that does not help the analyst.
- Animation libraries: GSAP, Motion, Magic UI, Three.js and p5.js.
