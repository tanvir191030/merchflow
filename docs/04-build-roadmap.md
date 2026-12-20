# MerchFlow AI — 04 · 6-Phase Atomic Build Roadmap

> **Audience:** the fast coding agent executing the implementation.
> **Execution Rule:** Execute **one phase per turn** (unless instructed otherwise). Before starting any phase, read the referenced sections of `docs/01-architecture.md`, `docs/02-database-schema.sql`, and `docs/03-ui-ux-spec.md`. Do **not** skip ahead, do **not** leave `TODO` placeholders, and do **not** mark a phase complete until every item in its **Done Checklist** passes with zero errors.

---

## Global Implementation Guardrails (Apply to Every Phase)

1. **Pinned Next.js 15:** Install `next@^15.5` (App Router). Do **not** upgrade to Next.js 16. Remember that in Next.js 15 `params`, `searchParams`, `cookies()`, and `headers()` are **async** and MUST be `await`ed.
2. **Pure vs Server-Only Boundary:** Modules marked *(pure)* in `01-architecture.md` §5 (`merchandising-math.ts`, `gap-radar.ts`, `costing-input-builder.ts`, `buyer-email.ts`, `department-splitter.ts`, `component-templates.ts`, `techpack-normalizer.ts`, `json-path.ts`, `units.ts`, `numbers.ts`, `format.ts`, `constants.ts`, `demo-data.ts`, `seed-data.ts`) MUST remain browser-safe so `useStyleWorkspace` can run live `< 5 ms` recalculations client-side. Server modules (`env.ts`, `supabase.ts`, `gemini-parser.ts`, `excel-export.ts`, `dispatch.ts`, `style-pipeline.ts`, `repo/*`) MUST start with `import 'server-only';`.
3. **Zero-Config Boot Guarantee:** Every phase MUST build and run cleanly even when `.env.local` does not exist (`Capabilities.demoMode === true`, backed by `MemoryRepo`).
4. **Design Fidelity:** Follow `03-ui-ux-spec.md` verbatim — `#F8FAFC` canvas, `#FFFFFF` cards, `1px #E2E8F0` borders, `#4F46E5` Royal Indigo primary accent, `Plus Jakarta Sans` UI font, and `JetBrains Mono` `tabular-nums` on **every** number. Zero purple/neon gradients.
5. **Windows PowerShell Compatibility:** When running shell commands on Windows PowerShell 5.1, chain commands with `;` (not `&&`) and verify exit codes.

---

## Phase Overview

```mermaid
flowchart LR
  P1["Phase 1: Scaffold, Tokens, Types & SQL"] --> P2["Phase 2: Math, Gemini, Excel, Dispatch & Repos"]
  P2 --> P3["Phase 3: 21 API Routes & Vitest Verification"]
  P3 --> P4["Phase 4: App Shell & Executive Dashboard"]
  P4 --> P5["Phase 5: Style Workspace (4 Live Tabs)"]
  P5 --> P6["Phase 6: Settings Tables, QA & Thesis README"]
```

---

## Phase 1 — Project Scaffold, Tailwind/shadcn Setup, Design Tokens, Types & SQL

### Objective
Initialize the Next.js 15 TypeScript repository, install all pinned dependencies and shadcn/ui primitives, configure fonts and design tokens (`globals.css`), mirror `supabase/schema.sql`, and author the complete Zod v4 domain type layer (`src/types/*`).

### Exact Files to Create / Edit

```text
package.json
tsconfig.json
next.config.ts
postcss.config.mjs
components.json
vitest.config.ts
.env.example
.gitignore
supabase/schema.sql
public/favicon.svg
public/demo/polo-flat-sketch.svg
src/lib/utils.ts
src/app/globals.css
src/app/layout.tsx
src/app/page.tsx                  # temporary minimal health card; replaced by (app)/page.tsx in Phase 4
src/app/not-found.tsx
src/app/global-error.tsx
src/components/ui/button.tsx
src/components/ui/card.tsx
src/components/ui/badge.tsx
src/components/ui/input.tsx
src/components/ui/textarea.tsx
src/components/ui/label.tsx
src/components/ui/select.tsx
src/components/ui/tabs.tsx
src/components/ui/table.tsx
src/components/ui/dialog.tsx
src/components/ui/alert-dialog.tsx
src/components/ui/sheet.tsx
src/components/ui/popover.tsx
src/components/ui/tooltip.tsx
src/components/ui/switch.tsx
src/components/ui/checkbox.tsx
src/components/ui/separator.tsx
src/components/ui/skeleton.tsx
src/components/ui/scroll-area.tsx
src/components/ui/dropdown-menu.tsx
src/components/ui/collapsible.tsx
src/components/ui/sonner.tsx
src/types/common.ts
src/types/techpack.ts
src/types/gaps.ts
src/types/costing.ts
src/types/department.ts
src/types/db.ts
src/types/api.ts
```

### Step-by-Step Instructions
1. **Scaffold & Dependencies:**
   - Initialize Next.js 15 (`next@^15.5`, `react@^19.1`, `react-dom@^19.1`, `typescript@^5.6`, Tailwind v4 `@tailwindcss/postcss`). Because the workspace already contains `/docs`, initialize via a `package.json` write + `npm install` (do not run `create-next-app` if it complains about a non-empty folder).
   - Install runtime packages from `01-architecture.md` §3.1: `lucide-react`, `framer-motion`, `recharts`, `sonner`, `@supabase/supabase-js`, `@google/genai`, `zod@^4.1`, `exceljs`, `nodemailer`, `react-dropzone`, `date-fns`, `server-only`, `clsx`, `tailwind-merge`, `class-variance-authority`, plus Radix packages needed by the 22 `src/components/ui/*` primitives.
   - Install dev packages: `@types/node`, `@types/react`, `@types/react-dom`, `@types/nodemailer`, `vitest`. Add scripts to `package.json`: `"dev": "next dev"`, `"build": "next build"`, `"start": "next start"`, `"typecheck": "tsc --noEmit"`, `"test": "vitest run"`.
2. **Configuration & SQL Mirror:**
   - Write `next.config.ts` (`01-architecture.md` §3.2), `tsconfig.json` (§3.3), `vitest.config.ts` (`@` path alias → `./src`), and `.env.example` (§4.1).
   - Copy `docs/02-database-schema.sql` byte-for-byte into `supabase/schema.sql`.
3. **Fonts, Design Tokens & Root Layout:**
   - Write `src/app/globals.css` verbatim from `03-ui-ux-spec.md` §2.7.
   - Configure `Plus_Jakarta_Sans` (`--font-plus-jakarta`) and `JetBrains_Mono` (`--font-jetbrains-mono`) in `src/app/layout.tsx`, wrapping children in `<TooltipProvider delayDuration={150}>` and `<Toaster position="bottom-right" richColors={false} />`.
   - Create `public/favicon.svg` (28×28 `#4F46E5` rounded rect with white geometric `"M"`).
4. **Domain Types & Zod Schemas (`src/types/*`):**
   - Implement every schema and `z.infer` export from `01-architecture.md` §6.1–§6.6 and §14.1, including `GeminiTechPackSchema` (array-form measurement `values`) alongside `ExtractedTechPackSchema` (record-form measurement `values`), and `OverrideValueSchemas`.

### Phase 1 — Done Checklist
- [ ] `npx tsc --noEmit` exits with code `0` (zero TypeScript errors under `"strict": true`).
- [ ] `npm run build` succeeds cleanly with zero warnings about missing modules or invalid CSS tokens.
- [ ] `supabase/schema.sql` exists and matches `docs/02-database-schema.sql` byte-for-byte.
- [ ] All 22 `src/components/ui/*` components compile and inherit `#4F46E5` primary, `#E2E8F0` border, and `#FFFFFF` card variables.
- [ ] Visual check: `Plus Jakarta Sans` and `JetBrains Mono` CSS variables attach on `<html>`, canvas renders `#F8FAFC`, zero purple/dark-mode defaults.

---

## Phase 2 — Core Backend & Pure Merchandising Engines

### Objective
Build the entire deterministic merchandising core, gap radar, Gemini multimodal parser, repository abstraction (`SupabaseRepo` + `MemoryRepo` seeded with all 42 Bangladesh RMG rate cards, 6 contacts, and 12 checklist rules), Excel workbook generator, and Email/WhatsApp dispatch engine.

### Exact Files to Create / Edit

```text
src/lib/numbers.ts
src/lib/units.ts
src/lib/format.ts
src/lib/constants.ts
src/lib/json-path.ts
src/lib/techpack-normalizer.ts
src/lib/component-templates.ts
src/lib/gap-radar.ts
src/lib/costing-input-builder.ts
src/lib/merchandising-math.ts
src/lib/buyer-email.ts
src/lib/department-splitter.ts
src/lib/demo-data.ts
src/lib/seed-data.ts
src/lib/api-client.ts
src/lib/env.ts
src/lib/api.ts
src/lib/supabase.ts
src/lib/repo/types.ts
src/lib/repo/memory-repo.ts
src/lib/repo/supabase-repo.ts
src/lib/repo/index.ts
src/lib/prompts/techpack-extraction.ts
src/lib/gemini-parser.ts
src/lib/style-pipeline.ts
src/lib/excel-export.ts
src/lib/dispatch.ts
```

### Step-by-Step Instructions
1. **Pure Numeric, Unit & Path Primitives:**
   - Implement `numbers.ts` (`round`, `ceilSafe`, `safeDiv`, `clamp`, `pct`), `units.ts` (`toCm`, `toIn`, `parseMeasurement` handling unicode and ASCII fractions), `format.ts` (`fmtUsd(v, dp=2)`, `fmtUsd4`, `fmtKg`, `fmtYds`, `fmtPct`, `fmtInt`, `fmtRelativeDate`), `constants.ts` (`01-architecture.md` §8.3), and `json-path.ts` (`selectAll`, `exists`, `setAll` supporting `a.b`, `arr[*]`, `arr[key=val]`).
2. **Pure Domain Engines:**
   - `demo-data.ts`: export `DEMO_TECHPACK` verbatim from `01-architecture.md` §17 and assert `ExtractedTechPackSchema.parse(DEMO_TECHPACK)` at module load in dev/test.
   - `seed-data.ts`: export `SEED_RATE_CARDS` (all 42 rows), `SEED_CONTACTS` (all 6 rows), and `SEED_CHECKLIST` (all 12 rows) matching `02-database-schema.sql` 1-for-1.
   - `gap-radar.ts`: implement `detectGaps` and `applyOverrides` (`01-architecture.md` §7.2–§7.4).
   - `component-templates.ts`, `costing-input-builder.ts`, and `merchandising-math.ts`: implement every formula, trace emitter, zero-division guard, and bulk splitter per `01-architecture.md` §8–§9.
   - `buyer-email.ts` (§7.5) and `department-splitter.ts` (§11, including HTML escaping on all strings when building `bodyHtml`, and zero prices in any department payload).
   - `techpack-normalizer.ts` (§12.5).
3. **Server Infrastructure & I/O Engines:**
   - `env.ts` (§4.2 — never throws on empty env), `api.ts` (`AppError`, `ok`, `fail`, `handle` — §14.1), `supabase.ts` (server admin client + optional browser client factory).
   - `repo/*` (§13): `MemoryRepo` backed by `globalThis.__MERCHFLOW_MEMORY__` seeded from `seed-data.ts`, and `SupabaseRepo` mapping `snake_case` columns ↔ `camelCase` domain records with optimistic concurrency on `expectedUpdatedAt`.
   - `prompts/techpack-extraction.ts` + `gemini-parser.ts` (§12): `@google/genai` `gemini-2.5-flash`, inline ≤ 15 MB / File API > 15 MB, `z.toJSONSchema(GeminiTechPackSchema)` stripped of unsupported meta keys, schema-rejection fallback, 1-pass repair retry, 55 s `AbortController`.
   - `style-pipeline.ts` (§14.4), `excel-export.ts` (§16 — 6 styled worksheets via `exceljs`), and `dispatch.ts` (§15 — Simulation 600–1200 ms realistic latency + Live Nodemailer SMTP & Meta WhatsApp Cloud API template/text modes + idempotency key handling).

### Phase 2 — Done Checklist
- [ ] `npx tsc --noEmit` passes with zero errors.
- [ ] `grep` check confirms **zero** pure files import `server-only`, `fs`, `exceljs`, `nodemailer`, `@google/genai`, or `@supabase/supabase-js`.
- [ ] `SEED_RATE_CARDS` has all 42 rate keys, `SEED_CONTACTS` has 6 contacts, and `SEED_CHECKLIST` has 12 checklist items matching `02-database-schema.sql`.
- [ ] `npm run build` succeeds cleanly.

---

## Phase 3 — All 21 API Routes & Deterministic Math Unit Verification

### Objective
Write the comprehensive Vitest verification suite proving every worked knit, override, woven, and edge-case vector in `01-architecture.md` §10, and expose all 21 Next.js 15 App Router API routes with strict Zod validation and uniform `{ ok, data | error }` envelopes.

### Exact Files to Create / Edit

```text
src/lib/merchandising-math.test.ts
src/app/api/health/route.ts
src/app/api/dashboard/route.ts
src/app/api/upload/sign/route.ts
src/app/api/parse/route.ts
src/app/api/demo/route.ts
src/app/api/checklists/route.ts
src/app/api/styles/route.ts
src/app/api/styles/[id]/route.ts
src/app/api/styles/[id]/techpack-url/route.ts
src/app/api/styles/[id]/techpack-file/route.ts
src/app/api/styles/[id]/buyer-email/route.ts
src/app/api/styles/[id]/costing-sheet/route.ts
src/app/api/styles/[id]/departments/route.ts
src/app/api/styles/[id]/dispatch/route.ts
src/app/api/styles/[id]/logs/route.ts
src/app/api/rates/route.ts
src/app/api/rates/[id]/route.ts
src/app/api/contacts/route.ts
src/app/api/contacts/[id]/route.ts
```

### Step-by-Step Instructions
1. **Unit Verification Suite (`src/lib/merchandising-math.test.ts`):**
   - Test 1 — **Demo Polo Initial Fallback Vector (§10.1):** run `detectGaps(DEMO_TECHPACK, SEED_CHECKLIST, {})` → assert exact 3 gaps (`shrinkage` critical, `button_ligne` warning, `packing_ratio` warning); run `buildCostingInput` + `computeCosting` → assert `SF = 1.1025`, `A_main = 12806.64`, `A_rib = 1252.44`, `mainGrey = 4.425975`, `ribGrey = 0.468914`, `fabricPerDz = 23.909591`, `trimsPerDz = 2.873464`, `decorationPerDz = 2.04`, `cmPerDz = 10.50`, `fobPerDz = 44.592344`, `fobPerPc = 3.716029` (`toBeCloseTo(..., 5)`), `isProvisional = true`, Navy main booking `1328 kg`, White main booking `886 kg`, cones `86` & `58`, cartons `150` & `100`, buttons `18900`.
   - Test 2 — **Demo Polo Post-Override Vector (§10.2):** apply overrides `shrinkage = {3, 3}`, `button_ligne = '18L'`, `packing_ratio = { pcsPerCarton: 20, ratioType: 'assorted', assortmentRatio: '2:5:6:5:2' }` → assert `fobPerDz = 43.701001`, `fobPerPc = 3.641750`, `isProvisional = false`, Navy/White main booking `1278` / `852`, cartons `180` / `120`.
   - Test 3 — **Woven Oxford Shirt Estimate & Marker Vectors (§10.3):** assert `ydsPerDzGross = 25.667697` (estimate `E=82%`) and `20.188` (marker `352.8"`, `6` garments, bulk `3000 pcs → 5047 yd`).
   - Test 4 — **All 11 Edge-Case Guards (§10.4)** + confidentiality assertion that neither `buildBuyerEmail` nor `buildDepartmentPayloads` outputs `"3.72"`, `"44.59"`, or `"Margin"`.
2. **21 Next.js 15 Route Handlers:**
   - Implement every contract in `01-architecture.md` §14.2–§14.3.
   - Declare `export const runtime = 'nodejs';` on every route and `export const maxDuration = 60;` on `/api/parse` (`30` on `costing-sheet` and `dispatch`).
   - Always `const { id } = await params;` on dynamic routes (`[id]`).
   - Verify `/api/demo` → `/api/styles/[id]` → `/api/styles/[id]/costing-sheet` → `/api/styles/[id]/dispatch` (Simulation) works end-to-end against `MemoryRepo` with zero `.env.local` keys.

### Phase 3 — Done Checklist
- [ ] `npx vitest run` passes 100% of test cases (`§10.1`, `§10.2`, `§10.3`, `§10.4`, confidentiality check).
- [ ] `npx tsc --noEmit` exits with code `0`.
- [ ] `npm run build` compiles all 21 API routes with zero Next.js 15 dynamic `params` warnings.
- [ ] Smoke check (via test or brief dev probe): `POST /api/demo` returns `201` with `styleId`, `GET /api/styles/[id]/costing-sheet` produces a non-empty valid `.xlsx` buffer (`PK` zip header), and `POST /api/styles/[id]/dispatch` in `simulation` records a `simulated` audit entry.

---

## Phase 4 — App Shell (Sidebar, Topbar, Mode Toggle) & Executive Dashboard (`/`)

### Objective
Build the flagship Linear/Stripe-inspired App Shell (`AppSidebar`, `Topbar`, `ModeIndicator`, `DemoModePill`), shared numeric/status UI primitives, the Executive Dashboard (`/`) with 4 KPI cards, animated PDF dropzone + 4-step pipeline stepper, 1-click **"Try Demo Knit Tech Pack"** card, Recent Styles table, and the `/styles` full directory page.

### Exact Files to Create / Edit

```text
DELETE: src/app/page.tsx          # remove temporary Phase 1 placeholder so (app)/page.tsx serves "/"
src/hooks/use-dispatch-mode.ts
src/hooks/use-debounced-callback.ts
src/hooks/use-media-query.ts
src/components/providers/capabilities-provider.tsx
src/components/providers/dispatch-mode-provider.tsx
src/components/shared/mono-number.tsx
src/components/shared/animated-number.tsx
src/components/shared/severity-badge.tsx
src/components/shared/status-pill.tsx
src/components/shared/section-header.tsx
src/components/shared/empty-state.tsx
src/components/shared/kbd.tsx
src/components/shared/copy-button.tsx
src/components/layout/app-sidebar.tsx
src/components/layout/topbar.tsx
src/components/layout/breadcrumbs.tsx
src/components/layout/mode-indicator.tsx
src/components/layout/demo-mode-pill.tsx
src/app/(app)/layout.tsx
src/components/dashboard/kpi-card.tsx
src/components/dashboard/kpi-grid.tsx
src/components/dashboard/pipeline-stepper.tsx
src/components/dashboard/upload-dropzone.tsx
src/components/dashboard/demo-techpack-button.tsx
src/components/dashboard/recent-styles-table.tsx
src/app/(app)/page.tsx
src/app/(app)/loading.tsx
src/app/(app)/styles/page.tsx
```

### Step-by-Step Instructions
1. **Providers & Shared Primitives:**
   - In `src/app/(app)/layout.tsx` (Server Component), read `getCapabilities()`, `await cookies()` (`mf_dispatch_mode`), and active styles count from `getRepo().listStyles({ limit: 200 })`, passing them into `CapabilitiesProvider`, `DispatchModeProvider`, `AppSidebar`, and `Topbar`.
   - Build `MonoNumber`, `AnimatedNumber` (Framer Motion spring + `useReducedMotion` fallback), `SeverityBadge`, `StatusPill`, `EmptyState`, and `CopyButton` per `03-ui-ux-spec.md` §2–§3.
2. **Collapsible 240px Sidebar & Sticky 56px Topbar (`03-ui-ux-spec.md` §4):**
   - Implement `240px ↔ 64px` collapse (`Ctrl+B` / `⌘B` shortcut + tooltips when collapsed) and `<1024px` mobile `Sheet` drawer.
   - Implement `ModeIndicator` segmented Simulation / Live switch with the Live-mode safety `AlertDialog` (and capability guard popover when neither SMTP nor WhatsApp is configured).
   - Implement `+ New Tech Pack` Indigo CTA (`#4F46E5`).
3. **Executive Dashboard (`/`) & `/styles` Directory (`03-ui-ux-spec.md` §5):**
   - `KpiGrid`: 4 KPI cards (`Processed Styles`, `Average FOB / pc`, `Open Critical Gaps`, `Dispatches (7d)`).
   - `UploadDropzone` + `PipelineStepper`: drag-and-drop PDF validation (`≤ 25 MB`), dual-mode upload (`POST /api/upload/sign` → Supabase signed upload → `POST /api/parse`, OR `multipart/form-data` directly to `/api/parse` when `mode === 'local'`), live elapsed timer, step transitions, and redirect to `/styles/[styleId]`.
   - `DemoTechpackButton`: 1-click `POST /api/demo` → `router.push('/styles/' + styleId)`.
   - `RecentStylesTable` (with search, Knit/Woven filter, row navigation, `.xlsx` download action, delete confirmation, and 0-styles `EmptyState`) reused on `/styles`.

### Phase 4 — Done Checklist
- [ ] `npx tsc --noEmit` and `npm run build` pass with zero errors.
- [ ] Deleting `src/app/page.tsx` leaves no route conflict with `src/app/(app)/page.tsx`.
- [ ] Visual check on `/`: `#F8FAFC` background, `#FFFFFF` 1px `#E2E8F0` cards, `240px` collapsible sidebar, Simulation/Live pill in Topbar, prominent **"Try Demo Knit Tech Pack"** card, all numbers in `JetBrains Mono` `tabular-nums`.

---

## Phase 5 — Style Workspace (`/styles/[id]`) with All 4 Live Tabs

### Objective
Deliver the complete `/styles/[id]` workspace: sticky summary header with spring-animated live FOB $/pc, `useStyleWorkspace` instant client recalculation + debounced persistence, and all 4 high-polish tabs (*Tech Pack & Gap Inspector*, *Merchandising Math & FOB Costing*, *1-Click Dispatch Center*, and *Audit Timeline*).

### Exact Files to Create / Edit

```text
src/hooks/use-style-workspace.ts
src/components/workspace/save-indicator.tsx
src/components/workspace/style-header.tsx
src/components/workspace/workspace-tabs.tsx
src/components/workspace/style-workspace.tsx
src/components/workspace/inspector/polo-flat-sketch.tsx
src/components/workspace/inspector/digital-spec-sheet.tsx
src/components/workspace/inspector/techpack-preview.tsx
src/components/workspace/inspector/override-input.tsx
src/components/workspace/inspector/gap-row.tsx
src/components/workspace/inspector/gap-radar.tsx
src/components/workspace/inspector/buyer-email-drawer.tsx
src/components/workspace/inspector/extracted-bom.tsx
src/components/workspace/inspector/inspector-tab.tsx
src/components/workspace/costing/parameter-panel.tsx
src/components/workspace/costing/consumption-summary.tsx
src/components/workspace/costing/formula-card.tsx
src/components/workspace/costing/fob-donut.tsx
src/components/workspace/costing/bom-cost-table.tsx
src/components/workspace/costing/bulk-booking-table.tsx
src/components/workspace/costing/excel-download-button.tsx
src/components/workspace/costing/costing-tab.tsx
src/components/workspace/dispatch/recipient-chips.tsx
src/components/workspace/dispatch/channel-toggle.tsx
src/components/workspace/dispatch/message-editor.tsx
src/components/workspace/dispatch/delivery-status.tsx
src/components/workspace/dispatch/department-card.tsx
src/components/workspace/dispatch/dispatch-confirm-dialog.tsx
src/components/workspace/dispatch/dispatch-tab.tsx
src/components/workspace/audit/audit-timeline.tsx
src/app/(app)/styles/[id]/page.tsx
src/app/(app)/styles/[id]/loading.tsx
src/app/(app)/styles/[id]/not-found.tsx
```

### Step-by-Step Instructions
1. **`useStyleWorkspace` Reducer (`src/hooks/use-style-workspace.ts`):**
   - Accepts initial `{ style, rates, checklist, contacts, factoryName }` loaded server-side in `src/app/(app)/styles/[id]/page.tsx`.
   - On any override change, missing-field email checkbox toggle, costing parameter edit, or department draft edit:
     1. Re-runs `detectGaps → buildCostingInput → computeCosting → buildBuyerEmail (if !edited) → buildDepartmentPayloads` **synchronously** so UI updates in `< 5 ms`.
     2. Queues a 600 ms debounced `PATCH /api/styles/[id]` with `expectedUpdatedAt`; updates `expectedUpdatedAt` from response and drives `SaveIndicator` (`Saving…` → `Saved ✓`). Handles `409 CONFLICT` by reloading fresh state with toast.
2. **Sticky Header & Tab Navigation (`03-ui-ux-spec.md` §6.1):**
   - `StyleHeader` with `AnimatedNumber` FOB $/pc (`$3.72` → `$3.64`), `Provisional` / `Confirmed` badge, clickable Gap count pill, `SaveIndicator`, and **"Review & Dispatch All"** CTA.
   - `WorkspaceTabs` with Framer Motion `layoutId="workspace-tab-underline"`.
3. **Tab 1 — Tech Pack & Gap Inspector (`03-ui-ux-spec.md` §6.2):**
   - Left sticky pane: PDF `<iframe>` (when `techpackUrl` exists, jumping to `#page=` on `p.#` badge click) OR `DigitalSpecSheet` + `PoloFlatSketch` inline technical vector SVG (for demo styles).
   - Right pane: `GapRadar` with all 7 `OverrideInput` variants (`percent_pair`, `ligne`, `ratio` with ratio-sum validation, `number`, `text`, `pantone_list`, `size_breakdown`) + `Undo` action + slide-over `BuyerEmailDrawer` (copy, edit, AI polish, reset) + `ExtractedBom` matrices (highlighting Base Size `L` in `#EEF2FF`).
4. **Tab 2 — Merchandising Math & FOB Costing (`03-ui-ux-spec.md` §6.3):**
   - `ParameterPanel` (Knit & Woven modes, allowances, wastages, rate selectors, `Refresh Rates`).
   - `FobDonut` (Recharts `PieChart` in explicit `h-[220px]` wrapper so `ResponsiveContainer` never collapses to 0 height, 6 `--chart-*` colors, center FOB overlay, 9-row financial ledger) + `ExcelDownloadButton`.
   - `ConsumptionSummary`, grouped `FormulaCard` grid (rendering symbolic + substituted + mono result from `costing.trace`), `BomCostTable` (inline rate remapping + cons/wastage edits), and `BulkBookingTable` (+ Blocking POM state when `costing.blocked`).
5. **Tab 3 — 1-Click Dispatch Center (`03-ui-ux-spec.md` §6.4):**
   - 2-column grid of 6 `DepartmentCard`s with `ChannelToggle`, `RecipientChips`, summary facts, tabbed `Data Tables | Email Draft | WhatsApp` preview/editor, `DispatchConfirmDialog`, and sequential `queued → sending → simulated/sent/failed` wave execution with `batchId` idempotency and `"Retry Failed"`.
6. **Tab 4 — Audit Timeline (`03-ui-ux-spec.md` §6.5):**
   - Filterable vertical timeline of `AuditLogRecord`s, auto-refreshed after dispatches, exports, and saves.

### Phase 5 — Done Checklist
- [ ] `npx tsc --noEmit`, `npx vitest run`, and `npm run build` pass with zero errors.
- [ ] Clicking **"Try Demo Knit Tech Pack"** opens `/styles/[id]` showing `$3.72 / pc` (`Provisional`) and `1 Critical · 2 Warning`.
- [ ] Applying Shrinkage `3% × 3%` and Assorted Packing `20 pcs/ctn (2:5:6:5:2)` smoothly animates FOB to `$3.64 / pc` (`Confirmed`) and updates Department Booking tables (`1,278 / 852 kg` main grey, `180 / 120` cartons).
- [ ] Clicking **"Download FOB Sheet (.xlsx)"** downloads a 6-tab formatted Excel workbook.
- [ ] Clicking **"Approve & Dispatch All"** in Simulation Mode sequentially animates all approved department cards to `Simulated ✓` and populates the Audit Timeline.

---

## Phase 6 — Rate Card & Contacts Settings Pages, Responsive QA & Thesis `README.md`

### Objective
Complete the spreadsheet-style inline editable Master Data pages (`/settings/rates` and `/settings/contacts`), perform end-to-end responsive and accessibility polish across `375px → 1440px+`, and write a comprehensive thesis-defense-ready `README.md`.

### Exact Files to Create / Edit

```text
src/components/settings/editable-cell.tsx
src/components/settings/rates-table.tsx
src/components/settings/contacts-table.tsx
src/app/(app)/settings/rates/page.tsx
src/app/(app)/settings/contacts/page.tsx
README.md
```

### Step-by-Step Instructions
1. **Spreadsheet Inline Editor (`EditableCell` — `03-ui-ux-spec.md` §7):**
   - Supports text and 4-decimal numeric modes, `Enter` / `Blur` optimistic commit, `Escape` revert, `Tab` focus progression, and `650ms` `#ECFDF5` save-flash confirmation.
2. **Rate Cards Page (`/settings/rates` — `RatesTable`):**
   - Category filter pills (all 13 groups covering the 42 seed items), Knit/Woven/All filter, search input, inline editing of `itemName`, `unitPrice`, `supplier`, `notes`, and `isActive` Switch, plus **`+ Add Rate Item`** Dialog (`POST /api/rates`).
3. **Department Contacts Page (`/settings/contacts` — `ContactsTable`):**
   - Filterable by the 6 departments, inline editing of `contactName`, `designation`, `email`, `whatsappE164` (accepting `+880 1711-000001` display input and stripping to E.164 digits), `prefersEmail` / `prefersWhatsapp` Switches (enforcing address presence), `isPrimary` toggle, `isActive` Switch, delete confirmation, and **`+ Add Contact`** Dialog (`POST /api/contacts`).
4. **End-to-End Responsive & Visual Polish Audit:**
   - Verify mobile (`375px`), tablet (`768px`), laptop (`1024px`), and desktop (`1440px`): horizontal scroll wrappers on wide tables, drawer sidebar below `1024px`, zero overflow clipping on sticky header, `aria-label` on all icon buttons, and zero console hydration or Recharts sizing warnings.
5. **Thesis `README.md`:**
   - Project abstract & BUTEX RMG industry problem statement.
   - Architecture diagram & "Zero AI Arithmetic" design rationale.
   - **30-Second Zero-Config Quickstart** (`npm install` → `npm run dev` → click *"Try Demo Knit Tech Pack"*).
   - Step-by-step cloud setup for **Supabase** (running `supabase/schema.sql` + Storage buckets), **Google Gemini API** (`GEMINI_API_KEY`), **Gmail App Password SMTP**, and **Meta WhatsApp Cloud API** (test number + `merchflow_dispatch` utility template).
   - 5-minute **Thesis Defense Live Walkthrough Script** demonstrating every stage from ingestion → gap override (`$3.72 → $3.64`) → Excel FOB export → 6-department dispatch & audit log.

### Phase 6 — Final Project Done Checklist
- [ ] `npx tsc --noEmit` exits with `0` errors.
- [ ] `npx vitest run` passes all deterministic math & pipeline tests (`0` failures).
- [ ] `npm run build` succeeds cleanly with all pages and API routes compiled for production.
- [ ] Inline edits on `/settings/rates` persist immediately, and clicking **"Refresh Rates"** inside `/styles/[id]` pulls the updated rate into a fresh style snapshot and recalculates FOB.
- [ ] Inline edits on `/settings/contacts` update default recipients on newly generated/refreshed department dispatch cards.
- [ ] Full visual inspection confirms **Linear + Stripe + Vercel** aesthetic compliance (`#F8FAFC` / `#FFFFFF` / `#E2E8F0` / `#0F172A` / `#4F46E5`, `Plus Jakarta Sans` + `JetBrains Mono` `tabular-nums`, zero purple/neon gradients, zero placeholders).
