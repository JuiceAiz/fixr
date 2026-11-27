# Fixr

Fixr is a responsive home-services marketplace website built with React,
TypeScript, and Vite. Its screens follow the Fixr case-study flow: browse
service profiles, start provider-specific conversations, and follow a sample
quote and booking journey.

## Run locally

1. Install Node.js.
2. From this folder, run `npm install`.
3. Run `npm run dev`.
4. Open the local URL printed by Vite.

No APK is needed; the site runs in a desktop or mobile browser.

## Backend configuration

Supabase email/password authentication and provider-application submission are
implemented, but require a Supabase project:

1. Copy `.env.example` to `.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the public project
   URL and anon/publishable key from Supabase.
3. Run `supabase/migrations/202611270001_initial_schema.sql` in the Supabase
   SQL Editor.
4. Restart the Vite server and use **Account** to create or sign in to an
   account.

Never put a Supabase service-role key in the browser app or repository.

## Current backend boundary

Provider discovery currently uses illustrative profiles and Unsplash imagery;
these are not real listings, reviews, verification records, or evidence of
work. The Femi conversation and booking path are a case-study preview saved in
the current browser. No real message is delivered, provider is notified,
booking is created, or payment is processed. Provider applications are stored
as unavailable/pending listings and are not published to customers.

The Supabase migration also defines tables and row-level security for
conversations, messages, bookings, booking events, reviews, and saved
providers. Those customer workflows still need a live provider data source,
production authorization, and payment/storage integrations before they can
be enabled. Do not treat the sample journey as a production service.

## Checks

- `npm run lint`
- `npm run build`
