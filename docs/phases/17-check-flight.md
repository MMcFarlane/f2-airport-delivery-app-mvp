# Phase 17 — Check your connection

Status: Done in code (December 8, 2026). Checked against live SkyLink data and on web. Ships in TestFlight build 5.

What was built, and where it differs from the plan below:

- **The tab** is `app/(tabs)/flight.tsx`, labeled "Check flight" with a plane icon, between Browse and Orders. Its screen is `src/components/connection/ConnectionScreen.tsx`.
- **Inbound search** covers flight numbers, codeshares, airline and origin city (`findArrivals`). A number that isn't on the board can be looked up anyway.
- **The connecting flight** defaults to the trip's own flight and comes from the departures board, which covers the next 12 hours.
- **Rules:** `src/domain/connection.ts`. The walk is the walk to the Plane Train, a 2-minute wait, 2 minutes per stop, then the walk to the gate. Along one concourse it's up to 6 minutes end to end. Until a gate is posted, it assumes 15 minutes. The thresholds are 30 and 10 minutes, as confirmed.
- **Data:** database version 10 adds `arrivals`, `arrival_board` and `flight_arrivals`. The arrivals board refreshes only when the tab asks for it, at most every 15 minutes. Landing details are cached for 5 minutes. Past days are cleared at launch with the departures.
- **"Order for your connection"** saves the connecting flight and gate as the trip and opens Home. It needs a departure gate, either from SkyLink or typed.
- **Left out:** "Recent lookups" isn't built. The screen keeps the passenger's picks while the app is open.
- **Checked live on December 8, 2026:** DL60 from Rio, landing at E6 at 04:48 (est.), connecting to AA3236 to Charlotte from T15 (boarding 05:35). The walk was 21 min (Plane Train E → T), with 26 min to spare: "Tight". "Order for your connection" moved the trip to T15.
- **Known limit, not new:** the demo ordering clock is always 14:17 on the departure day. A connection that boards before about 14:45 therefore shows every restaurant as too late on Home. Connections in a daytime demo are unaffected.
- **Not modeled:** customs. International arrivals (terminal I, baggage "INTL") must clear customs and re-check bags before connecting, which takes longer than the walk.

Depends on [16-active-order.md](16-active-order.md).

## Goal

A fifth tab, labeled **Check flight** in the mock, uses a plane icon and sits between Browse and Orders. The stakeholder calls the feature **"Check your connection"**.

A passenger landing at ATL enters the flight they're arriving on and the flight they're connecting to. The tab shows:

- where they land and where they leave from;
- how long the walk between the two gates takes;
- whether there's time to get food delivered to the connecting gate.

## What SkyLink provides

Checked against the live API on December 8, 2026. The key already in the app has access to all three calls.

| Call | What it gives | Used for |
| --- | --- | --- |
| `GET /v3.1/schedules/arrivals?iata=ATL` | Inbound flights: `Time`, `Date`, `Flight`, `Airline`, `Origin`, `IATA`, `Status` (such as "Landed 14:44"), and `Codeshares`. Same shape as departures. One call returned 160 flights covering about the next 2 hours. | Picking the inbound flight from a list |
| `GET /v3.1/flight_status/{flight}` on an inbound flight | Its `arrival` block at ATL: `scheduled_time`, `estimated_time`, `terminal`, `gate` (such as T2), `baggage` | Arrival gate and estimated landing time |
| `GET /v3.1/flight_status/{flight}` on the connecting flight | Departure gate and times, as the app already reads | Connecting gate and boarding time |

The arrivals board only covers about 2 hours. A passenger who checks earlier than that types their flight number, which `flight_status` handles without the board.

## Work

1. **Inbound flight.** Search the arrivals board by flight number, airline or origin. Codeshare numbers count, so a Delta number on an Air France flight still matches. Typing any flight number also works.
2. **Connecting flight.** Pick from the departures board, or use the trip's current flight if one is set.
3. **Connection card:**
   - "Land at T2 at 14:51 (est.) → Depart B14, boarding 15:10".
   - Walk time from the arrival gate to the departure gate. Use the Plane Train concourse order and walk times from [13-wingsnack-store-data.md](13-wingsnack-store-data.md), for example "about 9 min (Plane Train T → B)".
   - The minutes to spare: `boarding − (estimated arrival + walk)`.
   - A verdict:
     - **comfortable:** 30 minutes or more spare;
     - **tight:** 10 to 29 minutes;
     - **at risk:** under 10 minutes. Show "Talk to your airline" and no food prompt.
   The stakeholder confirmed these thresholds on December 8, 2026.
4. **Order for your connection.** When there's time, one button sets the trip to the connecting flight and gate, then opens Home. The ordering window and the Wingsnack hub follow, so food meets the passenger at the next gate.
5. **Refresh.** While the tab is open, refresh both statuses at most every 5 minutes, through the existing 5-minute cache.
6. **No data.** If SkyLink can't be reached, or has no gate yet, show "Gate not posted yet" and let the passenger type the gates.

## Data

- Store the arrivals board the same way as departures: a new `arrivals` table, the same refresh limit, and the same cleanup of past days. Refresh it only when this tab opens, not at app launch.
- `flight_status` answers for inbound flights get their own mapping, `flightStatusToArrival`, which reads the arrival block for an ATL arrival.

## SkyLink budget

The monthly budget is 5,000 calls.

| When | Calls |
| --- | --- |
| A first check | One arrivals board, unless one was fetched in the last 15 minutes, plus two `flight_status` calls |
| Refreshes | Two calls every 5 minutes while the tab is open |

That is fine for the demo. A public release needs a server in between anyway.

## Done when

- A real inbound flight and departing flight show both gates, the walk time, the minutes to spare and a verdict.
- "Order for your connection" updates Home.
- SkyLink failures show a plain message.
- Unit tests cover the arrival mapping and the verdict thresholds.
- Lint, typecheck and tests pass.
