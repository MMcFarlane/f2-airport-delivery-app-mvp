# Phase 15 — Store screens and split checkout

Status: Done in code (December 8, 2026), checked on web. Ships in TestFlight build 4.

What was built, and where it differs from the plan below:

- **The store page** is `app/store/[department].tsx` and `src/components/store/StoreScreen.tsx`. It shows the yellow header with the wings logo, the serving hub, the delivery range to the gate and a search, then department chips and a two-column grid of products. Bundles sit on their department's shelf, ahead of single items. `?q=` opens it already searched; Browse uses that.
- **Links:** `restaurantHref` and `storeHref` (exported from `StoreScreen.tsx`) send Wingsnack to the store from Home, the Restaurants list, item detail's back button and Browse. Browse has a yellow "Wingsnack store" card with the item count, which follows the search and chips.
- **Split checkout:** `orders.checkout_id` (database version 9). `createCheckout` writes one order per store in one transaction, sharing one code. `splitCheckoutTotals` gives each store its own food and shares the tax (by each store's own tax), gate fee and tip (evenly) so the totals add up to the amount paid, to the cent.
- **Screens:** `combineCheckout` shows a checkout as one order wherever orders are listed. The confirmation screen says who is cooking and who is packing, and adds a row per store with its status, arrival time and amount. On the Orders tab, "Advance" moves every store in the checkout one step.
- **Courier view:** the combined order's ID is the slowest store's order, so "Courier view" opens that one.
- **Checked:** a Wingsnack Flight Box and a Draft beer from Atlanta Stillhouse paid $29.79 once, with one code. That made two orders, $17.33 and $12.46.

Depends on [14-home.md](14-home.md).

## Goal

Passengers can shop the whole Wingsnack store, and one checkout pays for Wingsnack items and restaurant food together.

There is no artboard for the store screens. Build them from the existing menu and list screens, in the mock's style.

## Store screens

- **Store page** (`app/store/[department].tsx`, with `all` for everything):
  - A yellow Wingsnack header with the serving hub and the delivery time.
  - Horizontal department chips: All, Food boxes, Drinks, Snacks, Candy, Newsstand, Travel gear, Shoes, Tech.
  - A two-column grid of product cards with + buttons.
  - The menu's View cart bar.
- **Item detail:** reuse `app/item/[id].tsx`. Store items show their delivery time instead of a prep time, and hide the cooking wording.
- **Restaurant tile:** tapping Wingsnack in the Restaurants row opens the store page, not a restaurant menu.
- **Browse:** search finds Wingsnack items. The hub gains a Wingsnack category card. "Under $10" and the time chips include store items.

## Split checkout

One payment and one confirmation code for the passenger. Behind the scenes, there is one order per store.

**A current bug this phase fixes:** `CartCheckout.pay()` makes one order filed under `lines[0].restaurantId`. A cart with items from two restaurants is recorded as one order from the first restaurant.

**Change:**

- **Checkout group:** add `checkout_id` to `orders`. Paying creates one order per store group from `groupCartByRestaurant`. Every order in the checkout shares the passenger's single code and the checkout ID.
- **Totals:** each order keeps its own subtotal and tax. The gate fee and tip are charged once, on the checkout, and split evenly across the orders, so the totals add up.
- **Confirmation screen:** one code, and a row per store with its status and time.
- **Orders tab:** the checkout appears as one card that lists each store. Its status is the slowest store's status.
- **Courier view:** shows the order whose courier is furthest from the gate.

## Done when

- A cart with Runway Burger and Wingsnack items pays once and shows one code.
- That payment creates two orders whose totals add up to the amount paid.
- Unit tests cover the split math.
- Lint, typecheck and tests pass.
