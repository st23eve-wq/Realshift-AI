# RealShift AI — Foundation v1

A responsive web foundation for the RealShift AI project.

## Included
- Premium responsive landing page.
- Supabase email sign-up, login, password reset and session restoration.
- Authenticated workspace with overview, account details and live camera preview.
- Camera preview uses browser permission only; it does not transform video or audio.
- Consent-first product messaging and clear labels for planned AI integrations.
- Initial profile table and row-level security SQL.

## Setup

1. Create or open your Supabase project.
2. In `config.js`, replace `REPLACE_WITH_YOUR_CURRENT_SUPABASE_PUBLISHABLE_KEY` with the project's **publishable key**.
3. Keep the Supabase project URL as configured, or replace it if using a different project.
4. In Supabase Dashboard → SQL Editor, run `supabase-setup.sql`.
5. In Supabase Authentication → URL Configuration, add your deployed site URL to Site URL and Redirect URLs. For GitHub Pages, use your exact repository Pages URL.
6. Publish all files in the repository root:
   - `index.html`
   - `style.css`
   - `script.js`
   - `config.js`
   - `supabase-setup.sql`
   - `README.md`

## Security
- The publishable key is intended for client-side use. Never put a Supabase secret/service-role key in browser code.
- Enable and maintain Row Level Security on all exposed tables.
- Do not store passwords in your own database.
- Before launch, add rate limiting/abuse controls, privacy policy, terms, monitoring and security review.

## Current functionality vs roadmap

**Implemented in this foundation:** responsive interface, Supabase email auth flow, session restoration, sign-out, password reset request, account overview, local camera preview.

**Not implemented yet:** face/body transformation, voice conversion, virtual camera/microphone routing, direct integrations with WhatsApp/Instagram/Telegram/Zoom/Meet, payments, subscription enforcement, production admin console, and real-time AI processing. These require separate services, infrastructure, security work and testing.

## GitHub Pages note
GitHub Pages is static hosting. It serves the frontend but does not run private server code. Use a backend/edge functions for privileged operations and never expose service-role credentials.
