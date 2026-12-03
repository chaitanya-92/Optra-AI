# Optra AI

AI opportunity intelligence for early-career technology professionals. Discover original LinkedIn hiring announcements, analyze available evidence, shortlist opportunities and track applications.

## Run locally

Requires Node.js 22.15+ (or a supported newer release).

1. Clone this repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set provider keys if desired.
4. Run `npm run dev` and visit http://127.0.0.1:5173.

For a local production build: `npm run build` then `npm start`, visit http://127.0.0.1:8787. Keep PORT=8787 for the default Vite proxy.

## Providers

- Brave Search API: https://api-dashboard.search.brave.com/ — public web index discovery; no LinkedIn account credentials or direct scraping.
- Groq: https://console.groq.com/ — JSON-mode analysis of the supplied post excerpt and optional candidate context. The model is configurable.
- Manual import and local application tracking work without provider keys.

## Design and functionality

Carbon sidebar, monochrome accent, compact controls, collapsible navigation, independently scrolling feed/details, responsive layout, dark mode. Discovery categories span software, AI, business analysis, product/project, data, QA, support, cybersecurity, cloud and client-facing technology roles. Original post URL validation, cross-link deduplication, evidence-checked structured fields, optional AI compatibility and outreach draft, browser-local profile, saved records and application status/notes.

## Accuracy and data rights

Search freshness is an index hint, not a verified publication date. Indexed snippets are incomplete and may describe closed or irrelevant jobs. No fabricated vacancies, salaries or match probabilities. AI summaries are advisory and must be checked against the source. Search access and storage/redistribution rights depend on your provider agreement; review before saving or distributing snippets. Import only content you are permitted to use. Provider calls may incur costs. Do not share keys or sensitive personal identifiers.

## Development and limitations

Run `npm test` for deterministic domain and provider-fixture tests; `npm run build` to build. This is a local single-user MVP: no cloud database, authentication, scheduled discovery, live feed completeness guarantee or public deployment. Search results are session-only unless saved; saved records and candidate profile persist in browser localStorage. Do not expose the server to the public internet until authentication, per-user authorization, retention controls, provider quotas and privacy controls are implemented.

## Next milestones

Measure discovery recall and freshness on real provider queries. Add bounded scheduled ingestion, shared opportunity metadata storage, authentication and row-level authorization, richer semantic search, matching evaluation, and notification preferences.

## Build policy

CI is manual-only: use Actions → CI → Run workflow when a full verification is needed. Routine commits do not trigger automatic builds. Run `npm test` locally for lightweight checks and `npm run check` before a significant release.

## Discovery V2

Quick (up to 2), Balanced (up to 5), and Deep (up to 10) searches use a bounded queue of two concurrent provider requests. Balanced groups all ten role categories; Deep searches each independently. Location and experience keywords guide search and do not verify eligibility. Optional Groq query expansion uses only the entered custom role query and category; deterministic queries remain available if AI planning fails. Indexed results are deduplicated by LinkedIn activity ID; query provenance and partial failures are visible. The server uses an in-memory ten-minute search cache (maximum 120 query entries; only use where the search agreement permits caching). The local browser retains up to 25 run summaries, not a permanent opportunity database. Bulk analysis is explicitly requested for at most five selected posts; candidate context is sent only on analysis. Fee-language and hiring signals are advisory. No autonomous scheduling, career-page ingestion, alternate search provider or cloud persistence is implemented yet. Provider quotas and actual indexing coverage must be tested with real keys. Search budgets cap attempts per run, not monthly spend. AI planning and analysis are additional calls. Manual CI policy remains unchanged.

## Cloud workspace and AI Scout (v0.3)

1. Create a dedicated Optra AI Supabase project. Do not reuse the Manager-SDK database.
2. Run `database/setup.sql` in the Supabase SQL editor. Inspect RLS and test with two separate accounts before exposing publicly.
3. Enable Google in Supabase Authentication → Providers, configure its Google OAuth client and allowed redirect URLs for the local or hosted origin.
4. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (publishable key only) and `SUPABASE_SECRET_KEY` (server-only key) in `.env`. Set `BRAVE_SEARCH_API_KEY` and `GROQ_API_KEY`.
5. Restart. The app now requires Google sign-in when cloud config exists; without config it retains the local workspace. Local records are not automatically copied into a cloud account.
6. Set `OPTRA_ENABLE_SCOUT=true` only once source permissions, quota and worker setup are confirmed. Scout uses Quick mode (up to two searches) and checks due jobs every minute. Default schedule is 6 hours; daily global reservation defaults to 20 search attempts and conservatively reserves full query budgets, even for cache hits. Scout stores original source references, not search snippets. Inbox shows discovered time, not publication time. In-app alerts only, no emails.
7. Set `OPTRA_ADMIN_USER_IDS` to the comma-separated verified Supabase user UUIDs for administrators. Admin API checks server-side allowlist; no reliance on editable metadata.

Cloud storage persists shortlist, candidate text, search history and appearance; sync uses per-key upserts and is last-write-wins. Do not retain third-party snippets or personal data without permission. The database schema is supplied but not applied to a real project yet. Google OAuth, RLS, scheduled worker and cloud provider flows require real environment verification. Scout is a bounded rules-based background discovery worker, not an unconstrained LLM agent. No automatic applications or recruiter messages.

Company Careers supports explicitly entered Greenhouse and Lever public board slugs. These are formal listings, not original LinkedIn posts. Only permitted board-host URLs are accepted. Career Intelligence supports resume text import (.txt or pasted), outreach drafts, interview prep and career advice with Groq. Skill overlap is a deterministic mention comparison, not eligibility or hiring probability. No PDF/DOCX parsing, embeddings, email delivery, automatic company watchlist, or complete production landing/onboarding yet.

## Deployment preparation

The single Node service serves the Vite production bundle. Run `npm install`, `npm run build`, then `npm start`. On a persistent host, set `HOST=0.0.0.0`, `OPTRA_PUBLIC_MODE=true` and the cloud keys; the server refuses a public bind without cloud configuration. Set the hosting origin in Supabase redirect allowlist and configure TLS at the host. A sleeping free service cannot guarantee Scout schedules. Do not enable production until auth, source permissions, budgets, retention, concurrency, and cross-account isolation are tested. CI is manual-only; no automatic deploy has been configured.

The cloud worker now also reserves a global daily AI request budget (default 50). The sign-in screen doubles as a minimal product landing page; the candidate profile screen provides initial onboarding. Use a modern `sb_publishable_` key (the server refuses other key types in the browser config). Deployment still requires real provider credentials and database setup.

## Appearance

Carbon & Monochrome is the default palette. `src/styles/theme.css` owns semantic light/dark tokens, with a shared carbon navigation shell, neutral selection surfaces, contrast-aware primary actions and reserved semantic colors for operational status and warnings. The existing rounded workspace and animation timings are unchanged.

## Free-tier search providers

Tavily (1,000 monthly credits at time of integration; basic search costs one credit) and Serper (initial signup allowance) can replace Brave. Set `OPTRA_SEARCH_PROVIDER=tavily` and `TAVILY_API_KEY`, or `OPTRA_SEARCH_PROVIDER=serper` and `SERPER_API_KEY`. `auto` selects the first configured key in Tavily, Serper, Brave order. No automatic per-query fallback or extra provider calls; switch explicitly and restart if needed. The existing global daily search budget applies across providers. Set it to 20 to reserve at most 620 requests in a 31-day month for this cloud workspace, assuming one provider request per reservation. Other usage of the same API account counts separately. Keep free-only plans and do not enable paid overage. Provider terms and publicly indexed LinkedIn coverage vary; verify them before production. Dates are not inferred from search filters. No LinkedIn login or session scraping.

Discovery and Scout now share multi-select filters for role categories, experience and employment. Broad options are exclusive, selecting several specific values broadens discovery, and old single-value saved settings remain compatible. Location supports up to four comma-separated locations; India denotes nationwide coverage. Freshness stays single-select because time windows overlap. The selected search budget still caps query count; custom role text takes precedence over category terms. Search filters are discovery hints, not verified eligibility.

### Local API origin errors

Vite serves the frontend at `http://127.0.0.1:5173` and proxies `/api` to `127.0.0.1:8787`. The backend allows those exact frontend loopback origins only in non-public, non-production loopback mode, preserving same-origin restrictions in public mode. Vite uses a strict port so OAuth redirects remain stable. If port 5173 is occupied, stop the old Vite instance. Restart both dev processes after updating.

Discovery uses a compact viewport-sized desktop workspace with independently scrolling results and details, an inline search status, and expandable run details. Indexed LinkedIn guest-page chrome is suppressed rather than treated as genuine evidence; title-only results keep their source link and require permitted post text for AI analysis. Small screens retain normal page scrolling.
