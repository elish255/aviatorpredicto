# Roadmap

## Completed in this build
- Remove user-facing Admin Prediction and Switch Portal controls.
- Add phone/password registration, login, dashboard and wallet pages.
- Add SplashPay deposit and verification payment flow using the authenticated Payment Status API.
- Add TZS 15,000 deposit and TZS 300,000 withdrawal rules.
- Add admin users, payments, activations, withdrawals and verification-fee controls.
- Prepare external Supabase schema and Vercel deployment configuration.

## Waiting for credentials
- Add the external Supabase URL, publishable key and service-role key.
- Add SplashPay Live API keys; use Sandbox only for testing.
- Run `supabase/schema.sql`, create the first admin role.

## Current request
- Completed: replace webhook processing with authenticated payment-status checks.
- Completed: move the admin panel from `/admin` to `/elly`; old paths return 404.
- Completed: verify payment checks with mocked provider responses, routing in browser, lint and tests.
- Waiting for external Supabase and SplashPay Live credentials: real payment and signed-in admin checks.
