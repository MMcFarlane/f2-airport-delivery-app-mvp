# Phase 16 — Active order on Home

Status: Planned. Ships in TestFlight build 5.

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
