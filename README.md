# smallcase Partner Platform — Prototype

An interactive, click-through prototype of the **Partner Platform** for dealers and
relationship managers (RMs), built from the PRD. It's a single-page app with **no build
step** — open it in any modern browser.

## Run it

Run a tiny local server (the app loads `app.jsx` and the `assets/*.svg` illustrations as
separate files, which browsers block over `file://` — so double-clicking `index.html` won't work):

```bash
cd partner-platform-prototype
python3 -m http.server 4173
# visit http://127.0.0.1:4173
```

(React, Tailwind and Babel load from CDNs, so it needs internet on first load.)

## How to explore

Pick a demo account on the login screen (or type any other email to see the *ineligible* state):

| Email | Role |
|---|---|
| `dealer@zerodha.com` | Dealer |
| `rm@zerodha.com` | Relationship Manager |
| `business@smallcase.com` | Admin · Smallboard |

You can also switch persona any time using the **Dealer / RM / Admin** toggle in the top bar.
The **broker chip** in the top bar toggles a normal vs. `-mtf` broker to demo FR22.

> Note: it's a front-end prototype with mock data. Flows that would hit the broker / email /
> WhatsApp / TCS terminal are simulated, and state resets on page reload.

## What's covered (mapped to the PRD)

| Area | PRD | In the prototype |
|---|---|---|
| Magic-link auth | FR9, FR10 | Eligibility check, "link sent" + single-use link, ineligible error |
| Dealer dashboard | FR11, FR14 | Portfolio overview, client table, search, column sort, expandable rows |
| RM dashboard | FR12, FR13 | Attributed-only book, Client-ID search of broker base (+ not-found error) |
| Portfolio overview | 3.4.1 | Clients, **AUM split by product** (Equity/MF/MTF), Subscriptions with **custom date-range** picker, pending-actions breakdown by R-type |
| Second fold | 3.4.1 | Per-smallcase metrics (value, returns, realized, dividends, XIRR…); **multiple pending actions per smallcase** — values shown once, every action listed with its own CTA + pending-since |
| Priority ranking | FR15 | "Priority sort" (highest-priority action, then AUM) + fresh-action priority menu |
| ISCID handling | FR16–FR18 | Valid / Pending Repair / Order Placed states; hard-block of non-renewal actions |
| Assisted subscription | FR19 | Widget form, "Assisted by", PAN auto-fill, Share link via Email + WhatsApp, status |
| Order flow (Dealer) | FR20 | Consent → generate config → send to TCS → **execution status** (Placing → Filled / Partially filled / Unfilled, with official illustrations); pending count updates per outcome |
| Order flow (RM) | FR21 | Deep-link emailed to client; action stays pending with "Link sent" status |
| Start SIP gating | FR22 | Start SIP / Edit SIP hidden for `-mtf` brokers |
| Collaterals (partner) | FR23 | Grid with name/smallcase/manager filters, preview + download |
| Partner access (admin) | FR1–FR6 | Broker/role lists, single + **real CSV** bulk add/remove, unique-append, invalid-file error |
| Collateral manager (admin) | FR7, FR8 | Upload (name required, optional tags, format check), list, search, delete |
| Daily digest | §8.4 | "Today's focus" banner + email-preview modal: subject line, renewals expiring with countdown, by-R-type counts, top-priority clients — every row is an **actionable** CTA |
| Multi-product | §2.3 | Equity smallcases, **MF smallcases & MTF baskets** in the book, with product chips + AUM-by-product split |

## Files
- `index.html` — page shell + CDN imports + Tailwind theme (brand tokens)
- `app.jsx` — the entire application (config → data → components → app root)
- `assets/` — official smallcase order-flow illustrations (`placingOrders`, `ordersUnfilled`, `ordersPartiallyFilled`, `ordersFilled`)
- `BRAND.md` — brand guidelines (palette, illustration system, typography)

## Brand
The UI follows smallcase's **deep indigo + signature cyan** identity (with coral/gold accents),
extracted from the official order-flow illustrations — see [BRAND.md](BRAND.md). The four
illustrations drive the dealer order-execution states and success screens.

## A few interpretation notes / open questions for review
- **FR17 (invalid ISCID):** the literal text blocks *all* actions except renewal. The prototype
  also keeps **Repair** actionable, since Repair is what resolves the invalid state. Other
  pending actions and fresh actions are hard-blocked. Worth confirming the intended behaviour.
- **Fresh actions** (Subscribe / Buy-new) are offered at the client level regardless of an
  existing smallcase's ISCID state, since they create a new position/ISCID.
- **Recon (5th R)** is intentionally out of scope per the PRD (pending sessionless holdings).
