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

Graphite sidebar, electric-blue accent, compact controls, collapsible navigation, independently scrolling feed/details, responsive layout, dark mode. Discovery categories span software, AI, business analysis, product/project, data, QA, support, cybersecurity, cloud and client-facing technology roles. Original post URL validation, cross-link deduplication, evidence-checked structured fields, optional AI compatibility and outreach draft, browser-local profile, saved records and application status/notes.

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
