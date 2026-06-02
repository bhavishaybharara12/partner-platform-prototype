# smallcase Partner Platform — Brand Guidelines

Derived from smallcase's official order-flow illustrations. The system is **deep indigo + signature cyan**, with **coral** and **gold** as warm support accents. (This supersedes the earlier placeholder green `#0E8C7F`.)

---

## 1. Logo

- Rounded-square **"s"** mark filled with the brand gradient (indigo → cyan, 135°), white glyph, weight 800.
- Wordmark: **smallcase** in bold, followed by a lighter-weight context label — *Partner* (broker-facing) or *Smallboard* (internal).
- Clear space ≥ the height of the mark. Never recolor the glyph or stretch the mark.

```
mark gradient:  linear-gradient(135deg, #2D3486, #02DCF8)
```

## 2. Color

### Primary — Indigo (`brand`)
The structural color: primary buttons, active nav, links, headings-on-light, dark surfaces.

| Token | Hex | Use |
|---|---|---|
| brand-50 | `#EEF1FC` | tints, soft button bg, active-nav bg |
| brand-100 | `#D8DEF7` | hover tints, step bubbles |
| brand-500 | `#3D49AE` | mid |
| **brand-600** | **`#2D3486`** | **primary** — buttons, links, active states |
| brand-700 | `#262C6E` | primary hover, emphasis text |
| brand-900 | `#101E51` | darkest navy, `ink`, hero gradient start |

### Signature accent — Cyan (`cyan`)
The energy/brand-recognition color. Use for the logo gradient, hero glow, focus/progress highlights, and decorative accents — **not** as the default button color.

| Token | Hex | Use |
|---|---|---|
| **cyan-500** | **`#02DCF8`** | signature accent, gradient end, highlights |
| cyan-600 | `#0CB7DF` | accent on light, hero gradient stop |
| cyan-300 | `#5FE3FA` | soft glow / tints |

### Warm support — Coral & Gold
Sparingly, for warm emphasis and within illustrations. Avoid for primary CTAs.

| Token | Hex |
|---|---|
| coral-500 | `#FE825E` |
| gold-500 | `#F3C541` |

### Object blues (illustration / data-viz)
`royal #26479B` · `periwinkle #4B64BF` · `cornflower #668BDD` · `sky #75A8F2`

### Ink & surfaces
`ink #101E51` · `ink-soft #475467` · `ink-faint #98A2B3` · page `#F3F5F8` · card `#FFFFFF` · hairline `slate-200`.

### Semantic status — the 5R pending actions
Each pending-action type owns a tone (used for chips, dots, CTAs):

| Action | Tone | | Order execution | Tone |
|---|---|---|---|---|
| Renewal · Grace | red/rose | | Filled (success) | emerald/green |
| Renewal · Resubscribe | orange | | Partially filled | amber |
| Repair | amber | | Unfilled / Placed | red |
| Rebalance | blue (sky) | | Placing (in-progress) | blue |
| Invest More | violet | | | |

### Gradients
- **Hero:** `from-brand-900 via-brand-700 to-cyan-600` (135°)
- **Mark:** `from-brand-600 to-cyan-500`

## 3. Typography
- **Inter** (400, 500, 600, 700, 800).
- Headings 700–800 in `ink`; body 400–500 in `ink-soft`; labels/eyebrows 600 uppercase in `ink-faint`.
- Numbers use **tabular-nums** (`.tabular`). IDs in system monospace.

## 4. Illustration system — order execution states

Four official portrait (300×400) illustrations, built from the navy/cyan/coral/gold palette, represent a batch order's execution lifecycle. They are the canonical art for the dealer order flow and for success states.

| File (`assets/`) | State | Meaning | Pair with |
|---|---|---|---|
| `placingOrders.svg` | Placing | Orders sent to the broker/TCS terminal, awaiting the execution callback | blue "Placing orders…" pill, `animate-pulse` |
| `ordersUnfilled.svg` | Unfilled | No fills (rejected / market closed); stays pending for retry | red pill |
| `ordersPartiallyFilled.svg` | Partial | Some instruments executed, remainder queued | amber pill |
| `ordersFilled.svg` | Filled | Fully executed — action complete (celebratory) | green pill, success toast |

**Rules:** never recolor or stretch; render `object-contain`; show one illustration per state, centered, paired with a status pill + one-line description. Keep generous whitespace around them.

## 5. UI application
- **Primary action / active nav / links →** `brand-600` (hover `brand-700`).
- **Signature accent →** `cyan-500` for the logo, hero glow, focus highlights, progress/energy.
- **Coral / gold →** small warm emphasis and illustration accents only.
- **Surfaces →** page `#F3F5F8`; white cards with `slate-200` hairlines and `shadow-card`; pills are tonal with a `ring-1 ring-inset`.

## 6. Do / Don't
- ✅ Indigo for structure, cyan for the spark, coral/gold as seasoning.
- ✅ Keep indigo-600-on-white and ink text at WCAG AA or better.
- ❌ Don't reintroduce the old green, don't recolor the official illustrations, and don't promote coral/gold to a primary CTA.
