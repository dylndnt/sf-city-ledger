# City Ledger visual system

## Reference and intent

The [ElevenLabs homepage](https://elevenlabs.io/) is the main layout reference, inspected on 2026-11-28. Its opening uses a centered 1180 px canvas, a plain black wordmark, regular-weight headline opposite a short explanation, white space, black and white pill controls, and one pale neutral demonstration surface. Inside that surface, a white active tab sits above the colorful interactive object. The [official brand guide](https://elevenlabs.io/brand) describes a black, white, and neutral visual approach for ElevenAPI, while other products use color as their distinguishing element. These are observations; the rules below adapt them for public finance data.

The ledger uses monochrome for its interface and retains color within the money flow, where it distinguishes sources and routes. The Sankey chart type, figures, categories, vendors, and measures remain unchanged. Do not copy ElevenLabs logos, orbs, gradients, or product imagery.

## Page composition

1. Center the page in a 1180 px canvas. Use a plain bold project wordmark and a quiet place label, separated from the body by white space.
2. Split the introduction into equal columns on wide screens: a regular-weight title on the left, and the instruction, data date, and source on the right. Stack these in reading order on mobile.
3. Give the fund selector and help disclosure a compact header inside the same pale surface as the chart. The selected fund control is white, rounded, and free of a dark outline.
4. Place the revenue → funds → spending diagram immediately below that header. The neutral surface supports the chart instead of competing with its ribbons and labels. Keep the three column labels and all amounts.
5. When a spending area is chosen, scroll the chart surface into view and transform it into a focused Sankey. A rail shows all siblings in their original order and marks the selection. Its spending total fans into every category at the next level as proportional ribbons. Repeat this through the detailed cost level. Keep breadcrumbs and prior-year values in the chart header.
6. At the last cost level, lead to named payees and vouchers below the flow. These payment records have a different accounting basis; do not draw a proportional ribbon from spending to vendors. Show related department outcomes and the category list below the chart, with the category list available in a disclosure.

## Tokens

| Role | Value | Use |
| --- | --- | --- |
| Page | `#ffffff` | Clean canvas. |
| Demonstration surface | `#f4f3f2` | Chart and classification workspace. |
| Primary ink | `#171717` | Titles, values, controls, and selected text. |
| Fund blocks | `#252525` | Dark anchors in the chart. |
| Chart colors | Existing teal and rust scale | Encode ribbons and spending nodes only. |
| Active fill | `#ffffff` | Selected hierarchy row inside the neutral workspace. |
| Muted ink | `#777777` | Dates, provenance, and supporting text. |
| Hairline | `#e3e3e3` | Row division only. |

Use Arial or a close neutral sans throughout, with tabular numerals for amounts. The page title uses 34–48 px and weight 400; selected category titles use 28–40 px and weight 400; column titles and primary row names use 14–16 px and weight 600; comparison and provenance text use 11–12 px. Avoid all-caps text except the compact chart column labels and existing footer. The spacing scale is 4, 8, 12, 20, 32, 48, and 64 px.

## Surfaces, borders, and controls

An outer border, shadow, or repeated outlined card must not define the chart, adjustment, hierarchy column, or measure list. Use white space and the neutral workspace to establish hierarchy. A hairline may separate adjacent data rows, never surround each row. Avoid decorative gradients and icon badges.

The fund selector uses a white pill on the neutral surface, like an active tab. The current breadcrumb is stronger black text rather than a filled chip. The selected hierarchy row is white within the neutral workspace; siblings remain legible and in the same order. Hover adds only a small tonal shift. Links remain underlined. Keyboard focus has a visible outline even though resting controls do not.

The signed adjustment is a compact reading strip below the opening diagram, inside the chart surface. Show positive amount, signed adjustment, and recorded amount as a simple equation, with the signed value in rust. Keep the prior-year comparison adjacent. Do not make a separate bordered accounting card.

## Motion and mobile

Motion serves navigation only: a new Sankey depth fades and slides no more than 8 px within 220 ms, the page smoothly scrolls to the focused surface, and rows or ribbons change tone within 160 ms. Rows do not reorder or lift on hover. `prefers-reduced-motion` removes these transitions and uses immediate scrolling. At 390 px the introduction stacks. The opening chart has three visible stage controls for revenue, funds, and spending; tapping them moves the diagram to that stage. Deeper splits use a separate phone-width Sankey drawing, so their category choices require no sideways scrolling. A button moves down to the next categories, and the selected sibling stays in view. The page itself has no horizontal overflow.

## Acceptance

- The opening chart has no visible rectangular outline or card shadow.
- The page has one clear visual starting point: the money flow.
- Every spending level is represented by a Sankey split with all its categories, until the vendor payment boundary.
- Selected and unselected spending areas are distinguishable without relying only on color.
- The adjustment, payee, and outcome sections read as part of the page instead of nested boxes.
- Desktop and 390 px mobile preserve the spending path, source links, prior-year values, keyboard focus, and reduced-motion behavior. Mobile category choices are discoverable without a swipe.
