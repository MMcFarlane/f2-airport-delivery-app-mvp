# Phase 12 — Wingsnack brand

Status: Done in code (December 8, 2026). Checked on web; the icon and splash are checked once TestFlight build 4 is on Ross's iPhone. Ships in TestFlight build 4.

What was built:

- `npm run brand:assets` (`scripts/brand-assets.ts`) makes every icon, the splash image, the favicon and `assets/images/wingsnack-wings.png` from the source logo. Re-run it when the vector or higher-resolution logo arrives. The medallion crop is measured in that script.
- The icon and the Android adaptive icon background are ink `#111111`, and so is the splash screen background. The splash image is 260 pt wide.
- `src/components/ui/WingsnackLogo.tsx` draws the wings and the wordmark. The Home header uses it, and so does the welcome screen, which had the old yellow plane mark.
- The passenger's name moved to the trip card title ("JORDAN'S TRIP") in this phase, not Phase 14, so Home never loses it.

Depends on [11-photos.md](11-photos.md).

## Goal

The app becomes **Wingsnack**: its name, icon, splash screen, and the Home header all use the stakeholder's gold wings logo.

## Source art

- `artboards/brand/Wingsnack wings logo.png`: gold winged "W" medallion, 2061 × 763, transparent background. Supplied by the stakeholder on December 8, 2026.
- `artboards/home/Home · Wingsnack store@1x.png`: the new Home mock. Its header draws a mark and the word "wingsnack".

## Work

1. **App name.** `app.json` `name` becomes `Wingsnack`, which is the name under the icon on the phone. The bundle ID `com.f2delivers.wingsnack` does not change. The App Store Connect listing name is set separately in App Store Connect.
2. **App icon.** The wings are too wide for a square icon, so the icon is the round "W" medallion cropped from the logo, centered on the dark ink color from `src/theme/colors.ts`. Make `icon.png` 1024 × 1024 with no transparency, because iOS rejects icons with an alpha channel. For Android, put the medallion inside the 66% safe zone of `android-icon-foreground.png`, use a dark `android-icon-background.png`, and make a one-color `android-icon-monochrome.png`. Regenerate `favicon.png` from the medallion.
3. **Splash screen.** `splash-icon.png` uses the full wings logo on the dark background.
4. **Home header.** Replace the "Good afternoon, Jordan" greeting with the wings logo, followed by "wingsnack" set in the app's title font, as in the mock. The search and cart buttons stay on the right. The passenger's name moves to the trip card title and the "What do you need, Jordan?" heading, which come in [14-home.md](14-home.md).
5. **Asset sizes.** Keep the bundled header logo small, about 3× its display size. Don't ship the 1.5 MB original.

## Done when

- The phone shows "Wingsnack" and the medallion icon, and the splash screen shows the wings.
- The Home header matches the mock, using the gold wings in place of the mock's yellow plane mark.
- Lint, typecheck and tests pass.

## Open

- The logo was pasted into chat, and it is the only logo file. The user is asking the stakeholder for a vector or higher-resolution version. Build with this one, and swap in the new file when it arrives.
- There is no separate "wingsnack" wordmark file, so the word is set in the app's font. Swap in a wordmark if the stakeholder has one.
