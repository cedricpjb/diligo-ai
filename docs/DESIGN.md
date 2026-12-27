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

The reader should feel like they are handling something solid: controls you can press, panels that sit on top of the
page, and documents that lie on a desk. The finish is soft and layered, never glassy. Nothing is see-through.

References, for how they work and never for their logos, wording, pictures or page layouts:
Koyfin, for how a dense financial tool behaves. DIXI, for the feel of its menus and buttons and for its
[10 rules for investment dashboards](https://www.dixi.agency/blog/investment-dashboard-design).

## Two looks

Light is the default. Dark is near black. A button in the header switches, and the choice is remembered. Every screen has
to work in both. Use the tokens in `web/app/globals.css` and never a fixed color in a component.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#F7F7F9` | `#09090B` | The desk |
| `surface` | `#F1F1F4` | `#18181B` | Tiles inside a panel, grooves, a row under the pointer |
| `surface-raised` | `#FFFFFF` | `#1F1F23` | Cards, and an icon tile that is lit |
| `panel` | `#FEFEFF` | `#141417` | The floating header and menus. Always solid |
| `foreground` | `#0C0C0E` | `#FAFAFA` | Text and focus rings |
| `muted-foreground` | `#5A5A64` | `#A1A1AA` | Secondary text |
| `paper` | `#FFFFFF` | `#FAFAFA` | Documents and drop areas, in both looks |
| `brand` (orange) | `#EA580C` | `#F97316` | Where you are: the selected claim, its evidence, the line between them, and the row under the pointer |

## The finish

These classes live in `globals.css`. Use them instead of making a new shadow or button.

| Class | What it is | How it behaves |
| --- | --- | --- |
| `raised` | A pill-shaped control, lit from above, on a soft shadow | The shadow deepens under the pointer in 180 ms. It sinks 1 px when pressed or open |
| `raised-solid` | The main action, or a control that is switched on | Same. One main action per screen |
| `groove` | A shallow track that raised controls sit in | Used for switches between two or three views |
| `floating` | A panel over the page | The header becomes one as soon as the page scrolls |
| `row` with `icon-tile` and `row-arrow` | A line in a menu | The row tints, its icon lights up with an orange rim, and an arrow steps in. 130 ms |
| `nudge` | An arrow inside a button | Moves 3 px when the button is under the pointer |
| `menu-popup` with `arrive` | Any menu or drop-down | Fades in over 200 ms, its rows 35 ms apart. Leaves in 70 ms |

Corners: controls are full pills, menus 28 px, documents and tiles 14 to 16 px.

Menus use Base UI, so they open on hover, click, tap or Enter, close on Escape and give focus back. Never use the
browser's own drop-down.

## Phones

Below 1024 px a deal is not a smaller desk. It is three jobs, one at a time:

1. **Check a verdict.** The claim, the verdict and the gap fit on the first screen.
2. **Read the evidence.** One button opens the proof at the right line, one switch turns to what was said, and "Verdict"
   or the browser's Back goes back. The orange line is not drawn, because only one side is on screen.
3. **Share.** One button copies the link to exactly this view.

The claim list keeps three columns: claim, verdict and gap. Touch targets are at least 44 px. Controls sink when touched,
and hover effects are left out where there is nothing to hover with.

## Verdict colors

They appear only on verdicts and on the accuracy chart, always with the word and an icon. Never color alone.

| Decision | Solid shapes | Text in light, and on paper | Text in dark |
| --- | --- | --- | --- |
| `YES` | `#16A34A` | `#15803D` | `#22C55E` |
| `NO` | `#DC2626` | `#B91C1C` | `#F87171` |
| `NEEDS_REVIEW` | `#D97706` | `#92400E` | `#FBBF24` |

Text must reach 4.5 to 1 against what is behind it. That is why it has its own steps.

## Type

- **Inter** for words.
- **JetBrains Mono** for figures, with the `num` class. Digits, commas and signs line up from row to row.
- Both fonts are bundled, so nothing is fetched from another site.

## Numbers

- Right-aligned in tables, with one decimal style per column.
- The dollar gap is the strongest number in a claim: what the document shows minus what was claimed, with its sign.
  The figures behind it are quieter.
- A short amount such as `-$3.5M` may lead, but the exact amount is always on the same screen.
- A missing figure says so in words. It is never shown as 0.
- Every figure shows which document it came from.

## Motion

- Movement only ever answers the reader: pointing, pressing, opening or selecting. Timings are in the table above.
- The line between a claim and its evidence draws in 200 ms. A new verdict fades in over 150 ms.
- Nothing moves on page load or on scroll. No spinners and no skeleton screens: say what is happening in words.
- With reduced motion switched on, everything appears at once.

## Avoid

- A second way to mark evidence. There is the thread, the ring and the dashed outline, and that is all.
- Boxes inside boxes, outside of menus.
- A row of identical stat cards.
- See-through or blurred panels.
- Color gradients (the gray shading of a raised control is the one exception), illustration, emoji and decoration that does not help the analyst.
- Animation libraries: GSAP, Motion, Magic UI, Three.js and p5.js.
