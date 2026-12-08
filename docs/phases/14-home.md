# Phase 14 — Home redesign

Status: Planned. Ships in TestFlight build 4.

Depends on [13-wingsnack-store-data.md](13-wingsnack-store-data.md).

## Goal

Home matches `artboards/home/Home · Wingsnack store@1x.png`, except for two parts:

- **The active-order strip and floating pill** come in [16-active-order.md](16-active-order.md).
- **The Check flight tab** comes in [17-check-flight.md](17-check-flight.md).

Until then, the trip card keeps its deliver-by strip.

## Changes, top to bottom

1. **Header:** the logo and wordmark from Phase 12. The cart button keeps its item count. The mock leaves it out, but the count is useful.
2. **Trip card:** the title becomes "{NAME}'S TRIP" instead of "YOUR TRIP".
3. **"What do you need, {name}?"** A 4 × 2 grid of category tiles:

   | Tile | Subtitle | Opens |
   | --- | --- | --- |
   | Meals | "{n} PLACES" | All restaurants filtered to meals, with Wingsnack food boxes included |
   | Coffee | "{n} PLACES" | All restaurants filtered to coffee |
   | Candy | WINGSNACK | Wingsnack store, Candy |
   | Newsstand | WINGSNACK | Wingsnack store, Newsstand |
   | Travel gear | WINGSNACK | Wingsnack store, Travel gear |
   | Shoes | WINGSNACK | Wingsnack store, Shoes |
   | Tech | WINGSNACK | Wingsnack store, Tech |
   | Wingsnack (highlighted yellow) | FOOD + MORE | Wingsnack store, everything |

   `{n}` counts the places that fit the delivery window, Wingsnack included. The tiles use outline icons from `@expo/vector-icons`.
4. **Restaurants row:** Wingsnack comes first. Each tile shows only its time, with no name under it, as in the mock. Wingsnack's time comes from `wingsnackMinutes(trip.gate)`.
5. **Wingsnack Originals:** a full-width yellow band.
   - Title "Wingsnack Originals" and a "Shop all" link.
   - Subtitle: "Grab-and-go meals, snacks, reads and travel gear from our {hub} hub · {min}–{max} min". `{hub}` is the hub serving the trip's gate (for example "Concourse A"). The minutes come from the delivery rule.
   - Product cards show a time badge, photo, name, price, and a + button that adds the item to the cart, like Featured.
   - The cards show a set of Wingsnack items flagged `featured`.
6. **"Featured food"** replaces "Featured items" on Home. It mixes restaurant dishes with Wingsnack food boxes. Non-food Wingsnack items stay out of it.
7. **Specials & bundles:** the description line reads "{restaurant} · {description}".

Labels elsewhere in the app ("Featured items" in Browse) stay as they are unless the stakeholder asks.

## Done when

- Home matches the mock apart from the parts deferred to Phases 16 and 17.
- Every tile and link opens the right list.
- Too-late rules still apply to Wingsnack items.
- Lint, typecheck and tests pass.
