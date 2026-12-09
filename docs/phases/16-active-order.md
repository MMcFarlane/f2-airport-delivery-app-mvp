# Phase 16 — Active order on Home

Status: Done in code (December 8, 2026), checked on web. Ships in TestFlight build 5.

What was built:

- **Strip:** `TripBoard` takes an `activeOrder`, which replaces the deliver-by strip with the order line (`activeStripLine`), "AT {gate} {clock}", and a 4-step progress bar. Tapping it opens the order.
- **Pill:** the floating pill is drawn by `AppTabBar` just above the tabs, so it is on every tab screen except Orders, which already shows the order in full.
- **Data:** `useActiveCheckout` finds the newest checkout that isn't delivered, shown as one order. `useOrders` calls `notifyOrdersChanged` after every order change, so the strip and pill update as soon as an order is placed or advanced. Both also reload when Home regains focus or the tab changes.
- **Which store is named:** the slowest store, and on a tie the one with the longest prep (`slowestOrder`).
- **Clock:** `orderArrivalClock`, which the Orders tab now uses too.
- **Checked:** on web, the strip read "LL6M · Wingsnack is packing · AT F14 14:27" with the pill under it. After Advance on the Orders tab, both read "Courier on the way" without a reload.
- **Fresh installs:** the seeded demo order (7K4Q, Runway Burger) is active, so they show the strip just as the mock does.

Depends on [15-store-screens-and-split-checkout.md](15-store-screens-and-split-checkout.md).

## Goal

While an order is on its way, Home shows its progress, as in `artboards/home/Home · Wingsnack store@1x.png`.

## Work

1. **Trip card strip.** With an active checkout, the yellow strip shows "{code} · {store} is cooking AT {gate} {eta}". Under it is a 4-step progress bar: received, preparing, courier on the way, at gate. A Wingsnack-only order says "is packing" instead of "is cooking". With several stores, name the slowest store.
2. **Floating pill.** A small dark pill sits just above the tab bar on the tab screens: "^ {code} {status} {eta}". Tapping it opens the order.
3. **No active order.** The strip goes back to "Delivered to your gate by {time} · {n} min left", and the pill is hidden.
4. **Status updates.** Both refresh when the screen regains focus, and when the demo control advances an order.

## Done when

- Both views appear while an order is active, disappear once it is delivered, and the pill opens the order.
- Lint, typecheck and tests pass.
