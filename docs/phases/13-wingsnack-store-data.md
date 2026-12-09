# Phase 13 — Wingsnack store: data and delivery rules

Status: Done (December 8, 2026). Ross reviewed the draft catalog and approved it with no changes. Ships in TestFlight build 4.

What was built, and where it differs from the plan below:

- **The catalog** lives in `src/data/wingsnack/catalog.ts`. It has 43 items and 2 bundles, and that file is the one to edit. `syncWingsnackStore` (`src/data/sqlite/seed-wingsnack.ts`) writes it on every launch, so edits reach phones with the next build. An item removed from the catalog is deleted unless a cart or a past order still points at it.
- **The store row** is a `fixtures` row with `kind = 'store'`. The repositories select `source = ? OR kind = 'store'` (`IN_CATALOG` in `catalog-scope.ts`), so the store appears with either catalog source.
- **Pick time** is kept in `prep_minutes` rather than a new `pickMinutes` column. The catalog and cart repositories read the trip's gate and add the train and walk time (`withGateDelivery`), so every screen and the ordering window see the real minutes. `useCatalog` reloads when the gate changes.
- **Database version 8** adds `restaurants.kind`, `menu_items.department` and `menu_items.tax_category`.
- **The delivery rule** is `wingsnackRoute` and `wingsnackMinutes` in `src/domain/wingsnack.ts`. Hubs and gate counts are in `src/config/airport.ts`.
- **Tax:** `priceCart` taxes each category on its discounted total (food 8%, merchandise 4%).
- **Until Phase 14,** Wingsnack's featured items appear in Home's "Featured items", including non-food ones. Phase 14 moves them to the Originals band.

Depends on [12-brand.md](12-brand.md).

## Goal

Wingsnack is the app's own store. It is the only store that sells both food and non-food items: branded drinks and snacks, Wingsnack food boxes, and comfort and travel items. It is served from three hubs inside security, so any gate gets a delivery in under 10 minutes.

## Decisions (stakeholder, December 8, 2026)

- **Three hubs**, each at a concourse's center point (its Plane Train station):

  | Hub | Covers | Gates |
  | --- | --- | --- |
  | Hub 1: Concourse A | T, A, B | T1–T21, A1–A34, B1–B36 |
  | Hub 2: Concourse C | B, C, D | C1–C57, D1–D46 |
  | Hub 3: Concourse E | E, F | E1–E37, F1–F14 |

  The stated travel time is 0–2 min on the Plane Train, plus a 3–6 min walk to the far gates.
- **No stock tracking** in the demo. Every item is always available.
- **One size** for every item, shoes and slippers included. No size or color options yet.
- **Photos:** plain product photos with no logos, and real brand names in the text (for example "Coca-Cola 20 oz" over an unbranded bottle).
- **Tax:** 8% on food, 4% on merchandise. Food covers food boxes, drinks, snacks and candy. Merchandise covers newsstand, travel gear, shoes and tech.
- **Catalog:** Claude drafts a starter catalog. Ross edits it.

## Model

- **Wingsnack is a store row in `restaurants`**, with id `wingsnack`, initials `WS`, and a new `kind` column (`restaurant` or `store`). Reusing the table keeps the cart, orders, Browse search and the courier view working without a second code path. It is seeded in both catalog sources, fixtures and Places.
- **Items gain:**
  - `department`: `food`, `snacks`, `drinks`, `candy`, `newsstand`, `travel_gear`, `shoes` or `tech`.
  - `taxCategory`: `food` or `merchandise`.
  - `pickMinutes`: replaces the fixed `prepMinutes` for store items, usually 1 to 2.
- **Hubs live in `src/config/airport.ts`** next to the concourses, so another airport only means a config edit.

## Delivery time

A new domain function `wingsnackMinutes(gate)` returns the minutes from order to gate:

`pick minutes + train minutes + walk minutes`

- **Hub:** the hub that covers the gate's concourse. B is covered by both Hub 1 and Hub 2. Use the faster one, and Hub 1 on a tie.
- **Train:** 0 when the hub is in the gate's concourse. Otherwise 2 minutes per concourse traveled, so Hub 1 to T or B is 2 minutes.
- **Walk:** 3 to 6 minutes, scaled by how far the gate is from the concourse's middle gate.
- **Unknown or typed gate the airport config doesn't recognize:** use 10 minutes, the promised maximum.

The ordering window uses this number just as it uses a restaurant's prep time: `now + wingsnackMinutes(gate) <= deliverBy`. When the trip's gate changes, the time changes with it.

Unit tests cover A1 (fastest), T21, B18, C57, F14 and an unknown gate, and check that each result is 10 minutes or less.

## Starter catalog (draft for the stakeholder)

About 40 items. Prices are typical airport prices.

| Department | Examples |
| --- | --- |
| Food boxes (Wingsnack brand) | Flight Box (sandwich, chips, drink), Breakfast Box, Snack Box, Kids Box, Veggie Wrap Box |
| Drinks | Coca-Cola 20 oz, Diet Coke, Sprite, Dasani water 1 L, Starbucks Frappuccino bottle, Red Bull |
| Snacks | Doritos Nacho Cheese, Lay's Classic, Pringles, Planters trail mix, Clif Bar, beef jerky |
| Candy | Sour gummy mix (Wingsnack brand), Snickers, M&M's, Reese's cups, Skittles, Altoids |
| Newsstand | Magazines (People, Time, Sports Illustrated), a bestseller paperback, crossword book |
| Travel gear | Memory-foam neck pillow, eye mask, earplugs, compression socks, blanket, travel-size toiletries kit |
| Shoes | Airplane slippers, travel flip-flops |
| Tech | USB-C and Lightning cables, 10,000 mAh power bank, wired earbuds, wall charger |

The brand names are text only. The photos show no logos.

## Pricing change

`src/domain/pricing.ts` taxes food only today. Change it to tax each line at its `taxCategory` rate: `food` at 8% and `merchandise` at 4%. Discounts apply before tax, as now. The gate fee and tip stay untaxed. The cart math check from `plan.md` ($26.60) must still pass, and a new test covers a mixed cart.

## Photos

Use the same approach as Phase 11: licensed stock, bundled, picked per item, with no visible logos. Until a photo is picked, the colored box with the "Product photo" caption shown in the mock is acceptable.

## Done when

- Wingsnack and its catalog load in both catalog sources.
- `wingsnackMinutes` is tested and drives the ordering window.
- Tax follows each item's category.
- Lint, typecheck and tests pass.

## Open

- **Catalog review.** Done: Ross approved the list and prices as drafted.
