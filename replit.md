# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Full-stack AI SRE (Site Reliability Engineering) Platform inspired by Resolve.ai. Includes Clerk authentication with branded landing, sign-in, and sign-up pages.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS (dark mode)
- **Auth**: Clerk (`@clerk/react` + `@clerk/express`)
- **Charts**: Recharts
- **AI**: OpenAI via Replit AI Integrations (`@workspace/integrations-openai-ai-server`)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Artifacts

- **`artifacts/api-server`** — Express 5 REST API on port 8080
- **`artifacts/sre-platform`** — React + Vite frontend (Resolve.ai-inspired UI, base path `/`)

## Database Schema (lib/db/src/schema/index.ts)

- `services` — registered services with health status, uptime, tier, team, dependencies
- `incidents` — incidents with severity, status, service link, AI summary, tags, MTTR
- `timeline_events` — per-incident activity log (notes, status changes, alerts, AI analysis)
- `alerts` — firing/resolved/silenced alerts from monitoring sources
- `runbooks` — step-by-step operational runbooks with markdown content, AI flag

## AI Features (api-server routes/ai.ts)

- `POST /api/ai/analyze-incident/:id` — GPT analyzes incident and writes summary + timeline event
- `POST /api/ai/generate-runbook` — GPT generates full markdown runbook from incident type + context
- `GET /api/ai/suggested-actions/:id` — GPT returns prioritized remediation steps for an incident

## API Routes

- `/api/incidents` — CRUD, filter by status/severity, pagination
- `/api/alerts` — CRUD, filter, resolve/silence
- `/api/services` — CRUD, health status updates
- `/api/runbooks` — CRUD, filter by category, AI generate
- `/api/analytics/summary` — KPIs (open incidents, firing alerts, MTTR, service health)
- `/api/analytics/incidents-over-time` — time-series data for charts
- `/api/analytics/mttr-by-service` — MTTR breakdown per service

## Frontend Pages (sre-platform/src/pages/)

- `landing.tsx` — public landing page with feature highlights, CTAs → sign-in/sign-up
- `dashboard.tsx` — KPI cards, active incidents, firing alerts, service health grid
- `incidents.tsx` — incident list with filters, create modal
- `incident-detail.tsx` — detail view with AI analysis panel, timeline, status controls
- `alerts.tsx` — alert feed with resolve/silence actions
- `services.tsx` — service health grid with status controls, register modal
- `runbooks.tsx` — runbook library with AI generate + create modals
- `runbook-detail.tsx` — markdown rendered runbook detail
- `analytics.tsx` — Recharts line + bar charts for trends and MTTR

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-set)
- `SESSION_SECRET` — session signing secret
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI proxy URL (auto-set)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI proxy key (auto-set)
- `CLERK_SECRET_KEY` — Clerk server secret (auto-provisioned)
- `CLERK_PUBLISHABLE_KEY` — Clerk publishable key (auto-provisioned)
- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key for Vite (auto-provisioned)

## Architecture decisions

- **Clerk auth**: Proxy middleware mounted in `app.ts` at `/api/__clerk`. `clerkMiddleware` added before routes. Frontend uses `<Show when="signed-in/out">` for conditional rendering; protected routes redirect to `/` when signed-out.
- **Home route**: `/` always public — shows `<Landing>` for guests, redirects to `/dashboard` for signed-in users. No `<RedirectToSignIn>` anywhere.
- **Dark mode**: Controlled by `ThemeProvider` in `src/contexts/theme.tsx`, toggles `.dark` class on `<html>`.
- **API client**: Orval-generated React Query hooks in `lib/api-client-react`. Run codegen after any OpenAPI spec change.
- **Tailwind v4**: Uses `@tailwindcss/vite` with `optimize: false` for Clerk themes CSS layer ordering.

## User preferences

- Do NOT use `<UserButton />` — use `useUser` hook and render user initials in sidebar footer area.
- Always keep dark mode as default.
