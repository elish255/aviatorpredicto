# Aviator fixed update

- Copied the first archive’s animated canvas plane, rotating background rays, flight curve, countdown spinner and flight/crash presentation into the fixed server game.
- Prediction sits beside the plane on desktop and underneath on mobile. Clicking shows a historical estimate directly on the button, fades after 3.05 seconds and resets at 3.5 seconds. Repeated clicks restart the timer.
- The first archive’s exact result comes from its client-side demo sequence. That sequence does not match the fixed server game. This update deliberately keeps the fixed historical-median estimate and labels it as history only, not a guaranteed future crash result. No history means no fabricated multiplier.
- Player rows use the first archive’s compact avatar layout and green/red status styling while retaining only actual public bets, masked labels, and confirmed payouts. No sample players or fabricated balances were added.
- Wallet, payments, registration, bet/cashout server handlers and SQL are unchanged.

## Verification

All 81 tests passed across 18 test files. Type checking, lint and production build passed.

Browser checks used a temporary fixture with sample data, not a live account: desktop and mobile layout, countdown/flying/crashed canvas, Prediction display/reset, round change clearing, and Top filtering. Live payments and live account operation need the owner’s existing environment settings.

This is source code; install dependencies and deploy through the existing project workflow. Temporary QA pages, dependencies and generated deployment output are excluded.
