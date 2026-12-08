# Phase 14 — Home redesign

Status: Done in code (December 8, 2026), checked on web. Ships in TestFlight build 4.

What was built, and where it differs from the plan below:

- **Restaurant names stay under the tiles.** The mock drops them, but the TestFlight build shows Google photos of storefronts rather than initials, and photos alone don't say which restaurant it is. To match the mock exactly, remove the name line in `RestaurantTile`.
- **Store tiles and Shop all** open the Wingsnack menu (`/restaurant/wingsnack?tab=category:Candy`) until Phase 15 adds the store screens.
- **Meals** is a new `meals` category, opened only from Home and not shown as a Browse card. It counts every restaurant except coffee, juice and dessert places, and counts Wingsnack for its food boxes.
- **The grid's counts** only include places that can deliver before the passenger boards.
- **Product cards** follow the existing card layout: the "Product photo" caption sits at the top and the time badge at the bottom, which is the reverse of the mock.
- **When the gate changes,** the Originals subtitle names the serving hub and the delivery range, and both update.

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
