# MerchFlow AI — 01 · System Architecture & Engineering Specification

> **Audience:** the implementation agent. This document is normative. Words **MUST**, **MUST NOT**, **SHOULD** follow RFC 2119 meaning.
> **Companion docs:** `02-database-schema.sql` (DB), `03-ui-ux-spec.md` (UI), `04-build-roadmap.md` (phase plan).
> **Golden rule:** *The LLM reads documents. TypeScript does arithmetic.* No number shown as a cost, consumption, or quantity may originate from an LLM.

---

## 0. Table of Contents

1. Product Pipeline Overview
2. Architectural Principles & Non-Negotiables
3. Tech Stack, Pinned Versions & Config
4. Environment Variables & Capability Detection (Local Demo Mode)
5. Complete Folder & File Tree
6. Domain Types & Zod Schemas (`src/types/*`)
7. Missing-Info Radar (Gap Engine) Specification
8. Deterministic Merchandising Math Engine (`src/lib/merchandising-math.ts`)
9. Costing Input Builder (rate resolution & fallbacks)
10. Worked Numeric Examples (Knit + Woven) — **unit-test vectors**
11. Department Splitter Specification
12. Gemini Extraction Pipeline (`src/lib/gemini-parser.ts`)
13. Data Layer: Repository Pattern (Supabase ↔ Memory)
14. API Route Contracts
15. Dispatch Engine (Email + WhatsApp, Simulation/Live)
16. Excel FOB Costing Sheet Export
17. Demo Payload — "Try Demo Knit Tech Pack" (complete JSON)
18. Edge-Case Register
19. Security & Free-Tier Constraints

---

## 1. Product Pipeline Overview

```mermaid
flowchart LR
  A["PDF Tech Pack (15-30 pages)"] --> B["Upload: Supabase Storage or Local"]
  B --> C["Gemini 2.5 Flash Extraction (JSON)"]
  C --> D["Zod Validation + Normalization"]
  D --> E["Missing-Info Radar (Checklist from DB)"]
  E --> F["HITL Overrides"]
  F --> G["Costing Input Builder (Rate Cards)"]
  G --> H["Deterministic Math Engine"]
  H --> I["FOB Result + Formula Trace"]
  I --> J["Department Splitter (6 payloads)"]
  E --> K["Buyer Clarification Email"]
  K --> J
  J --> L["Human Review: Approve & Dispatch All"]
  L --> M["Email (Nodemailer) / WhatsApp (Meta Cloud API)"]
  M --> N["dispatch_logs (Audit)"]
  I --> O["Excel FOB Sheet (exceljs)"]
```

| Stage | Module(s) | Runs where | Deterministic? |
|---|---|---|---|
| 1. Ingestion | `gemini-parser.ts`, `techpack-normalizer.ts` | Server (Node runtime) | No (LLM) → validated by zod |
| 2. Gap Radar | `gap-radar.ts`, `json-path.ts`, `buyer-email.ts` | Shared (pure) | Yes |
| 3. Math | `costing-input-builder.ts`, `merchandising-math.ts` | Shared (pure; runs in browser for live recalculation AND on server for persistence) | Yes |
| 4. Splitting | `department-splitter.ts` | Shared (pure) | Yes |
| 5. Dispatch | `dispatch.ts` | Server only | Yes (I/O) |

---

## 2. Architectural Principles & Non-Negotiables

1. **Zero AI arithmetic.** Gemini only extracts literal values from the PDF. Any value not explicitly printed in the PDF MUST be returned as `null`. All multiplication/division happens in `merchandising-math.ts`.
2. **Pure core, impure shell.** Files marked *pure* MUST NOT import `server-only`, Node built-ins (`fs`, `crypto` from node, `buffer`), Supabase, Gemini, `exceljs`, or `nodemailer`. They must be importable in client components.
3. **Single source of truth for types:** zod schemas in `src/types/*` with `z.infer<>` exports. No duplicated hand-written interfaces that can drift. (Interfaces shown in this doc are the `z.infer` shapes, for readability.)
4. **Graceful degradation (Local Demo Mode).** The app MUST boot and the demo flow MUST work end-to-end with an **empty** `.env.local`. Missing Supabase → in-memory repository seeded with the same seed data as the SQL. Missing Gemini key → uploads return the demo extraction with a visible notice. Missing SMTP/WhatsApp → Live mode disabled; Simulation works.
5. **Snapshotted rates.** A style's costing is computed from a **rate snapshot** stored on the style (`costing_params.rateSnapshot`). Editing the global rate card never silently changes an existing style's FOB; the UI offers "Refresh rates".
6. **Full precision internally, round only at the edges.** Persist full-precision numbers (rounded to 6 dp to kill float noise). Round for display only via `src/lib/format.ts`. Physical purchase quantities (kg booking, cones, buttons, cartons) use `ceilSafe()`.
7. **Next.js 15 conventions:** App Router; dynamic route `params` and `searchParams` are **Promises** and MUST be awaited (`const { id } = await params;`). All API routes that use Node libraries declare `export const runtime = 'nodejs';`.
8. **Every API response uses one envelope** (`{ ok: true, data }` / `{ ok: false, error }`), see §14.1.
9. **Human-in-the-loop by design.** Nothing is ever sent without an explicit click on "Approve & Dispatch All" + confirmation dialog. Default dispatch mode is **Simulation**.

---

## 3. Tech Stack, Pinned Versions & Config

### 3.1 Dependencies (install in Phase 1)

| Package | Version range | Purpose |
|---|---|---|
| `next` | `^15.5` (MUST stay on 15.x, do not use 16) | Framework |
| `react`, `react-dom` | `^19.1` | UI |
| `typescript` | `^5.6` | Types |
| `tailwindcss`, `@tailwindcss/postcss` | `^4.1` | Styling (CSS-first config) |
| `shadcn` (CLI, dev-time) | latest | Generates `src/components/ui/*` |
| `radix-ui` / `@radix-ui/*` | via shadcn | Primitives |
| `lucide-react` | `^0.460` or newer | Icons |
| `framer-motion` | `^12` | Motion |
| `recharts` | `^2.15` | Charts (via shadcn `chart`) |
| `sonner` | `^2` | Toasts |
| `@supabase/supabase-js` | `^2.45` | DB + Storage |
| `@google/genai` | `^1.20` | Gemini SDK |
| `zod` | `^4.1` | Validation + `z.toJSONSchema` |
| `exceljs` | `^4.4` | XLSX export |
| `nodemailer` + `@types/nodemailer` | `^7` / `^7` | SMTP |
| `react-dropzone` | `^14.3` | Upload dropzone |
| `date-fns` | `^4` | Date formatting |
| `server-only` | `^0.0.1` | Guard server modules |
| `clsx`, `tailwind-merge`, `class-variance-authority` | via shadcn | `cn()` |
| `vitest` (dev) | `^3` | Math unit tests |

If `npm install` reports React 19 peer conflicts for `recharts`, add to `package.json`: `"overrides": { "react-is": "^19.0.0" }`.

### 3.2 `next.config.ts`

```ts
import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  serverExternalPackages: ['exceljs', 'nodemailer'],
  experimental: { optimizePackageImports: ['lucide-react', 'recharts', 'date-fns'] },
};
export default nextConfig;
```

### 3.3 `tsconfig.json` essentials

`"strict": true`, `"noImplicitOverride": true`, `"paths": { "@/*": ["./src/*"] }`, `"target": "ES2022"`.

### 3.4 Runtime & limits

| Route | `runtime` | `maxDuration` (s) | Notes |
|---|---|---|---|
| `/api/parse` | `nodejs` | `60` | Gemini call ≤ 55 s via AbortController |
| `/api/styles/[id]/costing-sheet` | `nodejs` | `30` | exceljs |
| `/api/styles/[id]/dispatch` | `nodejs` | `30` | nodemailer / fetch to Graph API |
| others | `nodejs` | default | — |

---

## 4. Environment Variables & Capability Detection

### 4.1 `.env.example` (commit this file; `.env.local` is git-ignored)

```bash
# --- Supabase (optional: if absent => Local Demo Mode with in-memory store) ---
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# --- Gemini (optional: if absent => uploads return demo extraction) ---
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

# --- Email via Gmail SMTP (optional: needed only for LIVE email) ---
# Requires Google 2-Step Verification + an App Password (16 chars, no spaces)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_APP_PASSWORD=
SMTP_FROM_NAME=MerchFlow AI

# --- WhatsApp Cloud API (optional: needed only for LIVE WhatsApp) ---
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_API_VERSION=v21.0
# If set, business-initiated messages use this approved template (recommended).
WHATSAPP_TEMPLATE_NAME=
WHATSAPP_TEMPLATE_LANG=en

# --- App ---
DISPATCH_DEFAULT_MODE=simulation   # simulation | live
APP_BASE_URL=http://localhost:3000
FACTORY_NAME=BUTEX Demo Apparels Ltd.
```

### 4.2 `src/lib/env.ts` (server-only)

- Parses `process.env` with a zod schema where **every field is optional** (`z.string().optional()` with `.transform(v => v?.trim() || undefined)`). It MUST NEVER throw on missing values.
- Exports:

```ts
export interface Capabilities {
  supabase: boolean;   // URL && SERVICE_ROLE_KEY && ANON_KEY present
  gemini: boolean;     // GEMINI_API_KEY present
  smtp: boolean;       // SMTP_USER && SMTP_APP_PASSWORD present
  whatsapp: boolean;   // WHATSAPP_PHONE_NUMBER_ID && WHATSAPP_ACCESS_TOKEN present
  liveDispatchAvailable: boolean; // smtp || whatsapp
  demoMode: boolean;   // !supabase  (Local Demo Mode)
}
export function getCapabilities(): Capabilities;
export function getServerEnv(): ServerEnv; // typed, all optional, defaults applied
```

- Defaults: `GEMINI_MODEL='gemini-2.5-flash'`, `SMTP_HOST='smtp.gmail.com'`, `SMTP_PORT=465`, `WHATSAPP_API_VERSION='v21.0'`, `WHATSAPP_TEMPLATE_LANG='en'`, `DISPATCH_DEFAULT_MODE='simulation'`, `FACTORY_NAME='BUTEX Demo Apparels Ltd.'`.

### 4.3 Mode matrix

| Supabase | Gemini | Behaviour |
|---|---|---|
| ✗ | ✗ | **Local Demo Mode.** Memory repo. Upload accepted but returns demo extraction (`source: 'demo-fallback'`, toast: "Gemini key not configured — showing demo extraction"). |
| ✗ | ✓ | Memory repo. Upload posted as `multipart/form-data` directly to `/api/parse`; real Gemini extraction. Data lost on server restart (banner says so). |
| ✓ | ✗ | Supabase persistence. Upload goes to Storage; parse returns demo extraction with notice. |
| ✓ | ✓ | **Full mode.** |

The Topbar shows a small **"Local Demo Mode"** pill (amber) when `demoMode === true` (see UI spec §4.2).

### 4.4 Dispatch mode (Simulation / Live)

- Stored in cookie `mf_dispatch_mode` (`'simulation' | 'live'`, `path=/`, `sameSite=lax`, 1 year). Initial value = `DISPATCH_DEFAULT_MODE`, but forced to `'simulation'` if `!liveDispatchAvailable`.
- Read server-side in `(app)/layout.tsx` via `await cookies()` and passed to the client `DispatchModeProvider`.
- Toggle in Topbar writes the cookie client-side (`document.cookie`) and updates context. Switching **to Live** opens a confirm dialog (UI spec §4.3).
- **Server re-validates** on every dispatch: if request `mode === 'live'` and the channel is not configured → `409 DISPATCH_NOT_CONFIGURED`.

---

## 5. Complete Folder & File Tree

```text
merchflow-ai/
├── .env.example
├── .gitignore                      # includes .env*.local
├── components.json                 # shadcn config (style: new-york, baseColor: slate, cssVariables: true)
├── next.config.ts
├── package.json
├── postcss.config.mjs              # { plugins: { '@tailwindcss/postcss': {} } }
├── tsconfig.json
├── vitest.config.ts                # environment: 'node', alias '@' -> src
├── README.md                       # Phase 6
├── docs/
│   ├── 01-architecture.md
│   ├── 02-database-schema.sql
│   ├── 03-ui-ux-spec.md
│   └── 04-build-roadmap.md
├── supabase/
│   └── schema.sql                  # byte-identical copy of docs/02-database-schema.sql
├── public/
│   ├── favicon.svg                 # indigo square "M" monogram
│   └── demo/
│       └── polo-flat-sketch.svg    # optional static copy of the polo sketch
└── src/
    ├── app/
    │   ├── layout.tsx              # <html>, fonts, <Toaster/>, <TooltipProvider/>
    │   ├── globals.css             # Tailwind v4 + design tokens (UI spec §2.7)
    │   ├── not-found.tsx
    │   ├── global-error.tsx
    │   ├── (app)/
    │   │   ├── layout.tsx          # App shell: SidebarProvider + AppSidebar + Topbar; reads cookies & capabilities
    │   │   ├── page.tsx            # Dashboard "/"
    │   │   ├── loading.tsx         # Dashboard skeleton
    │   │   ├── styles/
    │   │   │   ├── page.tsx        # All styles table "/styles"
    │   │   │   └── [id]/
    │   │   │       ├── page.tsx    # Style Workspace (server: loads style + rates + checklist + contacts)
    │   │   │       ├── loading.tsx
    │   │   │       └── not-found.tsx
    │   │   └── settings/
    │   │       ├── rates/page.tsx
    │   │       └── contacts/page.tsx
    │   └── api/
    │       ├── health/route.ts
    │       ├── dashboard/route.ts
    │       ├── upload/sign/route.ts
    │       ├── parse/route.ts
    │       ├── demo/route.ts
    │       ├── checklists/route.ts
    │       ├── styles/route.ts
    │       ├── styles/[id]/route.ts
    │       ├── styles/[id]/techpack-url/route.ts
    │       ├── styles/[id]/techpack-file/route.ts
    │       ├── styles/[id]/buyer-email/route.ts
    │       ├── styles/[id]/costing-sheet/route.ts
    │       ├── styles/[id]/departments/route.ts
    │       ├── styles/[id]/dispatch/route.ts
    │       ├── styles/[id]/logs/route.ts
    │       ├── rates/route.ts
    │       ├── rates/[id]/route.ts
    │       ├── contacts/route.ts
    │       └── contacts/[id]/route.ts
    ├── components/
    │   ├── ui/                     # shadcn generated (see roadmap Phase 1 list) — do not hand-edit except tokens
    │   ├── providers/
    │   │   ├── dispatch-mode-provider.tsx
    │   │   └── capabilities-provider.tsx
    │   ├── layout/
    │   │   ├── app-sidebar.tsx
    │   │   ├── topbar.tsx
    │   │   ├── breadcrumbs.tsx
    │   │   ├── mode-indicator.tsx       # Simulation/Live pill + toggle
    │   │   └── demo-mode-pill.tsx
    │   ├── shared/
    │   │   ├── empty-state.tsx
    │   │   ├── mono-number.tsx          # tabular-nums wrapper
    │   │   ├── animated-number.tsx      # framer-motion spring number
    │   │   ├── severity-badge.tsx
    │   │   ├── status-pill.tsx
    │   │   ├── section-header.tsx
    │   │   ├── kbd.tsx
    │   │   └── copy-button.tsx
    │   ├── dashboard/
    │   │   ├── kpi-grid.tsx
    │   │   ├── kpi-card.tsx
    │   │   ├── upload-dropzone.tsx
    │   │   ├── pipeline-stepper.tsx
    │   │   ├── demo-techpack-button.tsx
    │   │   └── recent-styles-table.tsx
    │   ├── workspace/
    │   │   ├── style-workspace.tsx      # client root; owns state via useStyleWorkspace
    │   │   ├── style-header.tsx
    │   │   ├── workspace-tabs.tsx
    │   │   ├── save-indicator.tsx
    │   │   ├── inspector/
    │   │   │   ├── inspector-tab.tsx
    │   │   │   ├── techpack-preview.tsx     # iframe PDF or DigitalSpecSheet
    │   │   │   ├── digital-spec-sheet.tsx
    │   │   │   ├── polo-flat-sketch.tsx     # inline SVG
    │   │   │   ├── extracted-bom.tsx
    │   │   │   ├── gap-radar.tsx
    │   │   │   ├── gap-row.tsx
    │   │   │   ├── override-input.tsx
    │   │   │   └── buyer-email-drawer.tsx
    │   │   ├── costing/
    │   │   │   ├── costing-tab.tsx
    │   │   │   ├── parameter-panel.tsx
    │   │   │   ├── formula-card.tsx
    │   │   │   ├── consumption-summary.tsx
    │   │   │   ├── fob-donut.tsx
    │   │   │   ├── bom-cost-table.tsx
    │   │   │   ├── bulk-booking-table.tsx
    │   │   │   └── excel-download-button.tsx
    │   │   ├── dispatch/
    │   │   │   ├── dispatch-tab.tsx
    │   │   │   ├── department-card.tsx
    │   │   │   ├── recipient-chips.tsx
    │   │   │   ├── channel-toggle.tsx
    │   │   │   ├── message-editor.tsx
    │   │   │   ├── delivery-status.tsx
    │   │   │   └── dispatch-confirm-dialog.tsx
    │   │   └── audit/
    │   │       └── audit-timeline.tsx
    │   └── settings/
    │       ├── editable-cell.tsx
    │       ├── rates-table.tsx
    │       └── contacts-table.tsx
    ├── hooks/
    │   ├── use-style-workspace.ts   # reducer + live recalculation + debounced persist
    │   ├── use-dispatch-mode.ts
    │   ├── use-debounced-callback.ts
    │   └── use-media-query.ts
    ├── lib/
    │   ├── utils.ts                 # cn()
    │   ├── format.ts                # fmtUsd, fmtKg, fmtYds, fmtPct, fmtInt, fmtDate   (pure)
    │   ├── units.ts                 # toCm, toIn, parseMeasurement                       (pure)
    │   ├── numbers.ts               # round, ceilSafe, safeDiv, clamp, isFiniteNumber    (pure)
    │   ├── constants.ts             # DEPARTMENTS, SIZE_ORDER, THREAD_RATIOS, GSM_FALLBACKS, DEFAULT_PARAMS (pure)
    │   ├── json-path.ts             # mini selector engine for checklist paths           (pure)
    │   ├── techpack-normalizer.ts   # coerceDeep + normalizeTechPack                     (pure)
    │   ├── component-templates.ts   # per-category derived pattern components & seams    (pure)
    │   ├── gap-radar.ts             # detectGaps, applyOverrides                          (pure)
    │   ├── costing-input-builder.ts # buildCostingInput, resolveRates                    (pure)
    │   ├── merchandising-math.ts    # computeCosting + sub-functions                     (pure)
    │   ├── merchandising-math.test.ts # vitest — §10 vectors
    │   ├── buyer-email.ts           # buildBuyerEmail (deterministic template)           (pure)
    │   ├── department-splitter.ts   # buildDepartmentPayloads                            (pure)
    │   ├── demo-data.ts             # DEMO_TECHPACK (§17)                                 (pure)
    │   ├── seed-data.ts             # SEED_RATE_CARDS, SEED_CONTACTS, SEED_CHECKLIST (mirror SQL) (pure)
    │   ├── api-client.ts            # typed fetch wrappers for client components          (pure, browser)
    │   ├── env.ts                   # server-only
    │   ├── api.ts                   # server-only: ok(), fail(), withErrorBoundary()
    │   ├── supabase.ts              # server-only admin client + browser client factory
    │   ├── prompts/
    │   │   └── techpack-extraction.ts  # system + user prompt strings
    │   ├── gemini-parser.ts         # server-only
    │   ├── style-pipeline.ts        # server-only: createStyleFromTechPack, recomputeStyle
    │   ├── excel-export.ts          # server-only
    │   ├── dispatch.ts              # server-only
    │   └── repo/
    │       ├── types.ts             # Repo interface
    │       ├── index.ts             # getRepo(): SupabaseRepo | MemoryRepo
    │       ├── supabase-repo.ts     # server-only
    │       └── memory-repo.ts       # server-only (globalThis store)
    └── types/
        ├── common.ts                # enums: GarmentType, Department, Severity, etc.
        ├── techpack.ts              # ExtractedTechPack schema
        ├── gaps.ts                  # ChecklistItem, MissingField, Override
        ├── costing.ts               # CostingParams, CostingInput, CostingResult
        ├── department.ts            # DepartmentPayload, DispatchRequest/Result
        ├── db.ts                    # Row types for the 5 tables
        └── api.ts                   # ApiResponse envelope, per-route DTOs
```

---

## 6. Domain Types & Zod Schemas

All schemas use **zod v4** (`import { z } from 'zod'`). Every exported schema `XSchema` has a sibling `export type X = z.infer<typeof XSchema>`.

### 6.1 `src/types/common.ts`

```ts
import { z } from 'zod';

export const GarmentTypeSchema = z.enum(['knit', 'woven']);
export const ProductCategorySchema = z.enum([
  'polo', 'tshirt', 'sweatshirt', 'hoodie', 'shirt', 'trouser', 'shorts', 'jacket', 'dress', 'other',
]);
export const SeveritySchema = z.enum(['critical', 'warning']);
export const DepartmentSchema = z.enum([
  'knitting_dyeing', 'store_trims', 'cad_cutting', 'sample_ie', 'wash_print_emb', 'buyer_clarification',
]);
export const ChannelSchema = z.enum(['email', 'whatsapp']);
export const DispatchModeSchema = z.enum(['simulation', 'live']);
export const ShadeDepthSchema = z.enum(['light', 'medium', 'dark']);
export const MeasurementUnitSchema = z.enum(['cm', 'inch']);
export const StyleStatusSchema = z.enum([
  'draft', 'extracted', 'reviewed', 'dispatched', 'partially_dispatched', 'archived',
]);

export type GarmentType = z.infer<typeof GarmentTypeSchema>;
export type ProductCategory = z.infer<typeof ProductCategorySchema>;
export type Severity = z.infer<typeof SeveritySchema>;
export type Department = z.infer<typeof DepartmentSchema>;
export type Channel = z.infer<typeof ChannelSchema>;
export type DispatchMode = z.infer<typeof DispatchModeSchema>;
export type ShadeDepth = z.infer<typeof ShadeDepthSchema>;
export type MeasurementUnit = z.infer<typeof MeasurementUnitSchema>;
export type StyleStatus = z.infer<typeof StyleStatusSchema>;
```

### 6.2 `src/types/techpack.ts` — `ExtractedTechPack`

Design rules:
- Every value that might be absent in a PDF is `.nullable()` (never `.optional()`) so Gemini always emits the key with `null`. This is what makes the Missing-Info Radar reliable.
- Arrays are never nullable; absent → `[]`.
- `sourcePage` (1-based) lets the UI jump the PDF preview to evidence.

```ts
import { z } from 'zod';
import {
  GarmentTypeSchema, ProductCategorySchema, ShadeDepthSchema, MeasurementUnitSchema,
} from './common';

const nStr = z.string().nullable();
const nNum = z.number().nullable();
const page = z.number().int().min(1).nullable();

export const FabricConstructionSchema = z.enum([
  'single_jersey', 'pique', 'interlock', 'rib_1x1', 'rib_2x2', 'fleece', 'french_terry', 'waffle',
  'poplin', 'oxford', 'twill', 'denim', 'canvas', 'other',
]);

export const FabricSchema = z.object({
  role: z.enum(['main', 'rib', 'contrast', 'lining', 'pocketing', 'interlining']),
  description: nStr,
  construction: FabricConstructionSchema.nullable(),
  composition: nStr,                 // "100% Cotton"
  yarnCount: nStr,                   // "24/1 Ne"
  gsm: nNum,                         // finished GSM (knit) or GSM-equivalent weight (woven)
  usableWidth: nNum,                 // number exactly as printed (woven cuttable width; knit open width or tube circumference)
  usableWidthUnit: MeasurementUnitSchema.nullable(), // unit as printed; normalizer converts to 'cm'
  widthType: z.enum(['open', 'tubular', 'cuttable']).nullable(),
  finish: nStr,
  sourcePage: page,
});

export const ColorwaySchema = z.object({
  name: z.string(),                  // "Dark Navy"
  code: nStr,                        // buyer color code "NVY"
  pantone: nStr,                     // "19-4013 TCX"
  shadeDepth: ShadeDepthSchema.nullable(), // normalizer derives from Pantone if null
  orderQty: nNum,                    // total pcs for this colorway
});

export const PomKeySchema = z.enum([
  // tops
  'body_length', 'half_chest', 'chest_circumference', 'half_bottom', 'shoulder_width',
  'sleeve_length', 'sleeve_length_cb', 'half_bicep', 'bicep_circumference',
  'half_sleeve_opening', 'sleeve_opening_circumference', 'armhole_straight',
  'collar_length', 'collar_height', 'cuff_height', 'placket_length', 'placket_width',
  'side_vent', 'neck_width', 'front_neck_drop', 'back_neck_drop', 'neck_rib_height',
  // bottoms
  'half_waist', 'half_hip', 'inseam', 'outseam', 'half_thigh', 'half_knee', 'half_leg_opening',
  'front_rise', 'back_rise', 'waistband_height',
  'other',
]);

export const MeasurementPointSchema = z.object({
  key: PomKeySchema,
  code: nStr,                          // "A"
  description: z.string(),             // "Body length from HPS"
  tolerance: nNum,                     // ± in the chart's unit
  values: z.record(z.string(), z.number().nullable()), // { "S": 70, "M": 72, ... }
  sourcePage: page,
});

export const MeasurementChartSchema = z.object({
  unit: MeasurementUnitSchema,
  baseSize: nStr,
  sizes: z.array(z.string()),
  points: z.array(MeasurementPointSchema),
});

export const QtyBreakdownRowSchema = z.object({
  colorway: z.string(),
  size: z.string(),
  qty: z.number().int().nonnegative(),
});

export const OrderQuantitiesSchema = z.object({
  totalQty: nNum,
  sizeRatio: nStr,                     // "2:5:6:5:2"
  breakdown: z.array(QtyBreakdownRowSchema),
  shipmentDate: nStr,                  // ISO yyyy-mm-dd if printed
  destination: nStr,
  incoterm: nStr,                      // "FOB Chattogram"
});

export const TrimCategorySchema = z.enum([
  'main_label', 'care_label', 'size_label', 'hangtag', 'button', 'zipper', 'thread', 'polybag',
  'carton', 'sticker', 'interlining', 'elastic', 'drawcord', 'tape', 'other',
]);

export const TrimSchema = z.object({
  category: TrimCategorySchema,
  name: z.string(),
  description: nStr,
  size: nStr,                          // button ligne "18L", zipper "#3 x 18cm", thread "Tex 27", label "5x2 cm"
  color: nStr,
  material: nStr,
  placement: nStr,
  quantityPerGarment: nNum,            // e.g. 3 buttons
  sourcePage: page,
});

export const StitchClassSchema = z.enum(['301', '401', '406', '504', '512', '514', '516', '602', '605']);

export const SeamSchema = z.object({
  name: z.string(),                    // "Shoulder join"
  stitchClass: StitchClassSchema,
  length: nNum,                        // total seam length per garment at base size, as printed (null → template default)
  lengthUnit: MeasurementUnitSchema.nullable(), // normalizer converts to 'cm'
  sourcePage: page,
});

export const DecorationSchema = z.object({
  type: z.enum(['embroidery', 'print', 'wash']),
  description: z.string(),
  placement: nStr,
  size: nStr,                          // "7 x 5 cm" exactly as printed
  stitchCount: nNum,                   // embroidery only
  colors: nNum,                        // number of thread/ink colors
  sourcePage: page,
});

export const PackingSchema = z.object({
  method: nStr,                        // "Folded, 1 pc per polybag"
  pcsPerPolybag: nNum,
  pcsPerCarton: nNum,
  ratioType: z.enum(['solid', 'assorted']).nullable(),
  assortmentRatio: nStr,               // "2:5:6:5:2"
  cartonDimensions: nStr,              // "60 x 40 x 30 cm" exactly as printed
  cartonMarking: nStr,
  sourcePage: page,
});

export const ShrinkageSchema = z.object({
  lengthPct: nNum,
  widthPct: nNum,
  testMethod: nStr,                    // "ISO 6330 5A"
  sourcePage: page,
});

export const TestingSchema = z.object({
  standard: nStr,
  requirements: z.array(z.string()),
  sourcePage: page,
});

export const SampleRequirementSchema = z.object({
  type: z.string(),                    // "Fit sample", "PP sample", "Size set"
  qty: nNum,
  size: nStr,
  dueDate: nStr,
});

export const TechPackMetaSchema = z.object({
  buyer: nStr,
  brand: nStr,
  styleNo: nStr,
  styleName: nStr,
  season: nStr,
  garmentType: GarmentTypeSchema,      // REQUIRED. Gemini must decide knit vs woven from fabric construction.
  productCategory: ProductCategorySchema,
  gender: z.enum(['men', 'women', 'unisex', 'boys', 'girls']).nullable(),
  description: nStr,
  techPackDate: nStr,
  techPackVersion: nStr,
  pageCount: nNum,
});

export const ExtractedTechPackSchema = z.object({
  meta: TechPackMetaSchema,
  fabrics: z.array(FabricSchema),
  colorways: z.array(ColorwaySchema),
  measurements: MeasurementChartSchema,
  orderQuantities: OrderQuantitiesSchema,
  trims: z.array(TrimSchema),
  seams: z.array(SeamSchema),
  decorations: z.array(DecorationSchema),
  packing: PackingSchema,
  shrinkage: ShrinkageSchema,
  testing: TestingSchema,
  sampleRequirements: z.array(SampleRequirementSchema),
  notes: z.array(z.string()),
});

export type ExtractedTechPack = z.infer<typeof ExtractedTechPackSchema>;
export type Fabric = z.infer<typeof FabricSchema>;
export type Colorway = z.infer<typeof ColorwaySchema>;
export type MeasurementPoint = z.infer<typeof MeasurementPointSchema>;
export type PomKey = z.infer<typeof PomKeySchema>;
export type Trim = z.infer<typeof TrimSchema>;
export type TrimCategory = z.infer<typeof TrimCategorySchema>;
export type Seam = z.infer<typeof SeamSchema>;
export type StitchClass = z.infer<typeof StitchClassSchema>;
export type Decoration = z.infer<typeof DecorationSchema>;
```

> **Why units are stored "as printed":** converting inches→cm is arithmetic, which Gemini must not do. Gemini copies the number and its unit; `techpack-normalizer.ts` converts `usableWidth` and seam `length` to cm (and sets the unit field to `'cm'`). Measurement-chart values stay in the chart unit; the costing builder converts them (§9.1).

> **Note on `z.record` for Gemini:** `values` uses dynamic size keys. When generating the Gemini JSON schema (§12.3) a *Gemini-facing variant* replaces `values` with `z.array(z.object({ size: z.string(), value: z.number().nullable() }))`, and the normalizer converts it back into the record. Export it as `GeminiTechPackSchema` from the same file. This is the **only** structural difference between the two schemas.

### 6.3 `src/types/gaps.ts` — Checklist, `MissingField`, Overrides

```ts
import { z } from 'zod';
import { DepartmentSchema, SeveritySchema } from './common';

export const OverrideInputTypeSchema = z.enum([
  'percent_pair',   // { lengthPct: number, widthPct: number }
  'number',         // number (with unit label)
  'text',           // string
  'ligne',          // string matching /^\d{2}L$/  e.g. "18L"
  'ratio',          // { pcsPerCarton: number, ratioType: 'solid'|'assorted', assortmentRatio: string|null }
  'pantone_list',   // Array<{ colorway: string, pantone: string }>
  'size_breakdown', // Array<{ colorway, size, qty }>
]);

export const ChecklistItemSchema = z.object({
  id: z.string().uuid().or(z.string()),  // memory repo may use field_key as id
  fieldKey: z.string(),                  // 'shrinkage'
  label: z.string(),                     // 'Fabric Shrinkage %'
  garmentType: z.enum(['knit', 'woven', 'both']),
  severity: SeveritySchema,
  jsonPaths: z.array(z.string()),        // ['shrinkage.lengthPct','shrinkage.widthPct']
  appliesWhen: z.object({ exists: z.string() }).nullable(), // { exists: 'trims[category=button]' }
  inputType: OverrideInputTypeSchema,
  defaultValue: z.unknown().nullable(),  // fallback used by costing while unresolved
  unit: z.string().nullable(),
  department: DepartmentSchema,          // dept most affected
  impactsCosting: z.boolean(),
  buyerQuestion: z.string(),             // sentence used in buyer email
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});

export const MissingFieldStatusSchema = z.enum(['open', 'overridden']);

export const MissingFieldSchema = z.object({
  fieldKey: z.string(),
  label: z.string(),
  severity: SeveritySchema,
  department: DepartmentSchema,
  jsonPaths: z.array(z.string()),
  inputType: OverrideInputTypeSchema,
  unit: z.string().nullable(),
  reason: z.string(),                    // "Shrinkage % not stated on any page"
  impactsCosting: z.boolean(),
  fallbackValue: z.unknown().nullable(), // checklist defaultValue (or computed fallback)
  fallbackLabel: z.string(),             // "Using 5% L × 5% W until confirmed"
  status: MissingFieldStatusSchema,
  overrideValue: z.unknown().nullable(),
  overriddenAt: z.string().nullable(),   // ISO
  buyerQuestion: z.string(),
  includeInBuyerEmail: z.boolean(),      // default true; user can untick
});

/** Overrides are stored on the style keyed by fieldKey. */
export const OverridesSchema = z.record(z.string(), z.object({
  value: z.unknown(),
  note: z.string().nullable(),           // e.g. "Confirmed by buyer email 21-Dec"
  at: z.string(),                        // ISO
}));

export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;
export type MissingField = z.infer<typeof MissingFieldSchema>;
export type Overrides = z.infer<typeof OverridesSchema>;
export type OverrideInputType = z.infer<typeof OverrideInputTypeSchema>;
```

Override value validators (in `gaps.ts`, used by `override-input.tsx` and `PATCH /api/styles/[id]`):

```ts
export const OverrideValueSchemas = {
  percent_pair: z.object({ lengthPct: z.number().min(0).max(15), widthPct: z.number().min(0).max(15) }),
  number: z.number().finite().nonnegative(),
  text: z.string().trim().min(1).max(500),
  ligne: z.string().regex(/^\d{2}L$/, 'Format: 18L'),
  ratio: z.object({
    pcsPerCarton: z.number().int().min(1).max(500),
    ratioType: z.enum(['solid', 'assorted']),
    assortmentRatio: z.string().regex(/^\d+(:\d+)*$/).nullable(),
  }).refine(v => v.ratioType === 'solid' || (v.assortmentRatio !== null &&
      v.assortmentRatio.split(':').reduce((s, n) => s + Number(n), 0) === v.pcsPerCarton),
    { message: 'Assortment ratio must sum to pcs per carton' }),
  pantone_list: z.array(z.object({ colorway: z.string(), pantone: z.string().regex(/^\d{2}-\d{4}\s?(TCX|TPX|TPG|C)?$/i) })).min(1),
  size_breakdown: z.array(z.object({ colorway: z.string(), size: z.string(), qty: z.number().int().min(0) })).min(1),
} as const;
```

### 6.4 `src/types/costing.ts` — `CostingParams`, `CostingInput`, `CostingResult`

Three layers, deliberately separated:
- **`CostingParams`** — what the *user* can edit (persisted on the style).
- **`CostingInput`** — fully resolved, numbers only, produced by `buildCostingInput()`. The math engine consumes only this.
- **`CostingResult`** — engine output (persisted, displayed, exported).

```ts
import { z } from 'zod';
import { GarmentTypeSchema, ShadeDepthSchema, StitchClassSchema } from './…'; // StitchClass from techpack.ts

/* ---------- Rate snapshot ---------- */
export const RateUnitSchema = z.enum(['kg', 'yd', 'm', 'pc', 'gross', 'dz', 'cone', 'carton', '1000_stitches', 'percent']);
export const RateSnapshotEntrySchema = z.object({
  rateKey: z.string(), itemName: z.string(), category: z.string(),
  unit: RateUnitSchema, unitPrice: z.number().nonnegative(),
});
export const RateSnapshotSchema = z.object({
  takenAt: z.string(),                                  // ISO
  entries: z.record(z.string(), RateSnapshotEntrySchema), // keyed by rateKey
});

/* ---------- User-editable params ---------- */
export const CostingParamsSchema = z.object({
  rateSnapshot: RateSnapshotSchema,
  baseSize: z.string().nullable(),                      // null → techPack.measurements.baseSize
  knit: z.object({
    allowancesCm: z.object({
      bodyLength: z.number().min(0).max(20),            // default 4
      chestWidth: z.number().min(0).max(20),            // default 2 (added to HALF chest)
      sleeveLength: z.number().min(0).max(20),          // default 3
      bicepWidth: z.number().min(0).max(20),            // default 2 (added to FULL bicep width)
    }),
    cuttingWastagePct: z.number().min(0).max(30),       // default param_cutting_wastage_knit (8)
    processLossPct: z.number().min(0).max(40),          // default param_process_loss_knit (10)
    mainGsmOverride: z.number().min(80).max(600).nullable(),
    ribGsmOverride: z.number().min(80).max(600).nullable(),
    mainYarnRateKey: z.string(), mainKnittingRateKey: z.string(),
    ribYarnRateKey: z.string().nullable(), ribKnittingRateKey: z.string().nullable(),
  }),
  woven: z.object({
    mode: z.enum(['estimate', 'marker']),               // default 'estimate'
    allowancesIn: z.object({
      bodyLength: z.number().min(0).max(8),             // default 2
      chestWidth: z.number().min(0).max(8),             // default 1.5
      sleeveLength: z.number().min(0).max(8),           // default 2
      bicepWidth: z.number().min(0).max(8),             // default 1
    }),
    usableWidthInOverride: z.number().min(20).max(120).nullable(),
    markerEfficiencyPct: z.number().min(50).max(95),    // default param_marker_efficiency_woven (82)
    markerLengthIn: z.number().positive().nullable(),   // marker mode
    garmentsPerMarker: z.number().int().positive().nullable(),
    wastagePct: z.number().min(0).max(30),              // default param_wastage_woven (3)
    fabricRateKey: z.string(),
  }),
  trimsWastagePct: z.number().min(0).max(20),           // default param_trims_wastage (3)
  threadWastagePct: z.number().min(0).max(40),          // default param_thread_wastage (15)
  trimLines: z.array(z.object({                          // one per costed trim line, editable
    lineId: z.string(),                                  // stable: `${category}:${index}`
    rateKey: z.string().nullable(),                      // null → not costed (warning)
    rateKeyLocked: z.boolean(),                          // true once user manually picks a rate
    consumptionPerPc: z.number().min(0),
    wastagePct: z.number().min(0).max(20),
    included: z.boolean(),
  })),
  cmRateKey: z.string(),
  cmPerDzOverride: z.number().min(0).nullable(),
  commercialPct: z.number().min(0).max(20),             // default param_commercial_pct (5)
  marginPct: z.number().min(0).max(50),                 // default param_margin_pct (8)  — MARKUP on total cost
});

/* ---------- Resolved input (numbers only) ---------- */
export const KnitComponentSchema = z.object({
  name: z.string(), fabric: z.enum(['main', 'rib']),
  lengthCm: z.number().nonnegative(), widthCm: z.number().nonnegative(), pieces: z.number().int().positive(),
  derivation: z.string(),                 // "2 × (BL 74 + 4) × (½C 56 + 2)"
});
export const KnitFabricInputSchema = z.object({
  gsm: z.number().positive(), gsmIsFallback: z.boolean(),
  yarnRatePerKg: z.number().nonnegative(), knittingRatePerKg: z.number().nonnegative(),
});
export const WovenPieceSchema = z.object({
  name: z.string(), lengthIn: z.number().nonnegative(), widthIn: z.number().nonnegative(), pieces: z.number().int().positive(),
  derivation: z.string(),
});
export const ColorQtySchema = z.object({
  colorway: z.string(), qty: z.number().int().nonnegative(), shadeDepth: ShadeDepthSchema,
  dyeingRatePerKg: z.number().nonnegative(),
});
export const TrimCostLineSchema = z.object({
  lineId: z.string(), name: z.string(), category: z.string(), rateKey: z.string().nullable(),
  consumptionPerPc: z.number().nonnegative(),
  purchaseUnit: RateUnitSchema,
  unitPrice: z.number().nonnegative(),          // per purchase unit
  piecesPerPurchaseUnit: z.number().positive(), // pc=1, dz=12, gross=144
  wastagePct: z.number().min(0),
  splitBy: z.enum(['none', 'color', 'size', 'color_size']),
});
export const SeamInputSchema = z.object({ name: z.string(), stitchClass: StitchClassSchema, lengthCm: z.number().nonnegative() });

export const CostingInputSchema = z.object({
  garmentType: GarmentTypeSchema,
  orderQty: z.number().int().nonnegative(),
  colors: z.array(ColorQtySchema),
  sizeBreakdown: z.array(z.object({ colorway: z.string(), size: z.string(), qty: z.number().int().nonnegative() })),
  shrinkage: z.object({ lengthPct: z.number().min(0), widthPct: z.number().min(0), isFallback: z.boolean() }),
  baseSize: z.string(),
  provisional: z.boolean(),               // true iff a CRITICAL fallback (or GSM fallback) is in use
  knit: z.object({
    components: z.array(KnitComponentSchema), // includes Body panels & Sleeves (derived by component-templates.ts)
    main: KnitFabricInputSchema,
    rib: KnitFabricInputSchema.nullable(),
    cuttingWastagePct: z.number(), processLossPct: z.number(),
  }).nullable(),
  woven: z.object({
    mode: z.enum(['estimate', 'marker']),
    pieces: z.array(WovenPieceSchema),               // includes derived body & sleeve
    usableWidthIn: z.number(), markerEfficiencyPct: z.number(),
    markerLengthIn: z.number().nullable(), garmentsPerMarker: z.number().nullable(),
    wastagePct: z.number(), fabricRatePerYd: z.number().nonnegative(),
  }).nullable(),
  thread: z.object({
    seams: z.array(SeamInputSchema), wastagePct: z.number(),
    coneLengthM: z.number().positive(), conePrice: z.number().nonnegative(), rateKey: z.string().nullable(),
  }),
  trims: z.array(TrimCostLineSchema),
  packing: z.object({
    pcsPerCarton: z.number().int().positive(), isFallback: z.boolean(),
    ratioType: z.enum(['solid', 'assorted']), cartonPrice: z.number().nonnegative(), cartonWastagePct: z.number(),
  }),
  decorations: z.array(z.object({ name: z.string(), type: z.enum(['embroidery', 'print', 'wash']), costPerPc: z.number().nonnegative(), basis: z.string() })),
  cmPerDz: z.number().nonnegative(),
  commercialPct: z.number(), marginPct: z.number(),
  warnings: z.array(z.string()),          // warnings produced during resolution
  blockers: z.array(z.string()),          // non-empty → math returns blocked result
});

/* ---------- Result ---------- */
export const FormulaTraceSchema = z.object({
  id: z.string(), group: z.enum(['fabric', 'thread', 'trims', 'fob']),
  label: z.string(),            // "Body panel area"
  expression: z.string(),       // "2 × (BL + aBL) × (½C + aC) × SF"
  substituted: z.string(),      // "2 × (74 + 4) × (56 + 2) × 1.1025"
  result: z.number(), unit: z.string(), // 9975.42, "cm²"
});
export const FabricConsumptionSchema = z.object({
  role: z.enum(['main', 'rib']),
  netAreaCm2: z.number(), gsm: z.number(),
  netKgPerDz: z.number(), finishedKgPerDz: z.number(), greyKgPerDz: z.number(),
  ratePerKg: z.number(),        // yarn + knitting + weighted dyeing
  costPerDz: z.number(),
});
export const CostingResultSchema = z.object({
  blocked: z.boolean(), blockers: z.array(z.string()),
  isProvisional: z.boolean(),   // true if any critical fallback used
  knit: z.object({
    shrinkFactor: z.number(),
    fabrics: z.array(FabricConsumptionSchema),
    totalNetKgPerDz: z.number(), totalFinishedKgPerDz: z.number(), totalGreyKgPerDz: z.number(),
    weightedDyeingRatePerKg: z.number(),
  }).nullable(),
  woven: z.object({
    mode: z.enum(['estimate', 'marker']),
    totalPieceAreaIn2: z.number().nullable(),
    ydsPerDzNet: z.number(), ydsPerDzGross: z.number(), ydsPerPc: z.number(),
    fabricCostPerDz: z.number(),
  }).nullable(),
  bulkFabric: z.array(z.object({
    colorway: z.string(), role: z.enum(['main', 'rib', 'woven']), unit: z.enum(['kg', 'yd']),
    dozens: z.number(), finishedQty: z.number(), greyQty: z.number().nullable(), bookingQty: z.number().int(),
  })),
  thread: z.object({
    netMetersPerPc: z.number(), grossMetersPerPc: z.number(), costPerPc: z.number(),
    conesByColor: z.array(z.object({ colorway: z.string(), cones: z.number().int() })),
    totalCones: z.number().int(),
  }),
  trimsBom: z.array(z.object({
    lineId: z.string(), name: z.string(), category: z.string(),
    consumptionPerPc: z.number(), wastagePct: z.number(), unitCostPerPc: z.number(), costPerPc: z.number(),
    bulk: z.array(z.object({ colorway: z.string().nullable(), size: z.string().nullable(), qty: z.number().int() })),
    totalQty: z.number().int(),               // pieces
    purchaseUnit: z.string(), purchaseQty: z.number().int(), // e.g. 'gross', 132
  })),
  cartons: z.object({ byColor: z.array(z.object({ colorway: z.string(), cartons: z.number().int() })), total: z.number().int(), costPerPc: z.number() }),
  cost: z.object({
    fabricPerDz: z.number(), trimsPerDz: z.number(), decorationPerDz: z.number(), cmPerDz: z.number(),
    subtotalPerDz: z.number(), commercialPerDz: z.number(), totalCostPerDz: z.number(),
    marginPerDz: z.number(), fobPerDz: z.number(), fobPerPc: z.number(),
    totalOrderValue: z.number(),          // fobPerPc × orderQty
  }),
  breakdownPct: z.object({ fabric: z.number(), trims: z.number(), decoration: z.number(), cm: z.number(), commercial: z.number(), margin: z.number() }), // shares of FOB, sum = 100
  trace: z.array(FormulaTraceSchema),
  warnings: z.array(z.string()),
  computedAt: z.string(),
});

export type CostingParams = z.infer<typeof CostingParamsSchema>;
export type CostingInput = z.infer<typeof CostingInputSchema>;
export type CostingResult = z.infer<typeof CostingResultSchema>;
export type FormulaTrace = z.infer<typeof FormulaTraceSchema>;
export type RateSnapshot = z.infer<typeof RateSnapshotSchema>;
```

> "Trims" bucket in the FOB = all `trimsBom` lines **+ thread + cartons**. "Decoration" bucket = wash + print + embroidery.

### 6.5 `src/types/department.ts` — `DepartmentPayload` & dispatch DTOs

```ts
import { z } from 'zod';
import { ChannelSchema, DepartmentSchema, DispatchModeSchema } from './common';

export const PayloadTableSchema = z.object({
  title: z.string(),
  columns: z.array(z.string()),
  rows: z.array(z.array(z.union([z.string(), z.number()]))),
});

export const DeliveryStateSchema = z.enum(['idle', 'queued', 'sending', 'sent', 'simulated', 'failed', 'skipped']);

export const DepartmentPayloadSchema = z.object({
  department: DepartmentSchema,
  title: z.string(),                      // "Knitting & Dyeing"
  icon: z.string(),                       // lucide icon name, see UI spec
  recipients: z.object({
    email: z.array(z.string().email()),
    whatsapp: z.array(z.string().regex(/^[1-9]\d{7,14}$/)), // E.164 digits, no '+'
  }),
  channels: z.object({ email: z.boolean(), whatsapp: z.boolean() }),
  subject: z.string().max(200),
  bodyText: z.string().max(4000),         // plain text email body (also basis for WhatsApp)
  whatsappText: z.string().max(1000),     // ≤1000 chars, see §15.4
  bodyHtml: z.string(),                   // generated from summary + tables; NOT user-editable directly
  summary: z.array(z.object({ label: z.string(), value: z.string() })), // 3–6 key facts shown on the card
  tables: z.array(PayloadTableSchema),
  warnings: z.array(z.string()),          // e.g. "Provisional: shrinkage fallback 5%"
  approved: z.boolean(),                  // per-card checkbox; default true when it has ≥1 recipient on an enabled channel
  edited: z.boolean(),                    // user edited subject/body → regeneration will not overwrite
});

export const DispatchRequestSchema = z.object({
  batchId: z.string().uuid(),
  mode: DispatchModeSchema,
  department: DepartmentSchema,
  channels: z.array(ChannelSchema).min(1),
  recipients: z.object({ email: z.array(z.string().email()), whatsapp: z.array(z.string().regex(/^[1-9]\d{7,14}$/)) }),
  subject: z.string().min(1).max(200),
  bodyText: z.string().min(1).max(4000),
  whatsappText: z.string().min(1).max(1000),
  bodyHtml: z.string().min(1),
});

export const ChannelResultSchema = z.object({
  channel: ChannelSchema,
  recipient: z.string(),
  status: z.enum(['sent', 'simulated', 'failed']),
  providerMessageId: z.string().nullable(),
  error: z.string().nullable(),
  deduplicated: z.boolean(),
});

export const DispatchResultSchema = z.object({
  department: DepartmentSchema,
  overall: z.enum(['sent', 'simulated', 'partial', 'failed']),
  results: z.array(ChannelResultSchema),
});

export type DepartmentPayload = z.infer<typeof DepartmentPayloadSchema>;
export type DispatchRequest = z.infer<typeof DispatchRequestSchema>;
export type DispatchResult = z.infer<typeof DispatchResultSchema>;
export type DeliveryState = z.infer<typeof DeliveryStateSchema>;
```

### 6.6 `src/types/db.ts` — row ↔ domain mapping

DB columns are `snake_case`; domain objects are `camelCase`. Each repo implementation maps via explicit functions `rowToStyle()`, `styleToRow()`, etc. — **no** generic case-converter on JSONB contents (JSONB is stored camelCase as-is).

```ts
export interface StyleRecord {
  id: string;
  styleNo: string; buyer: string | null; styleName: string | null; season: string | null;
  garmentType: GarmentType; productCategory: ProductCategory;
  status: StyleStatus; source: 'upload' | 'demo';
  techpackPath: string | null; techpackFileName: string | null;
  extractedData: ExtractedTechPack;
  missingFields: MissingField[];
  overrides: Overrides;
  costingParams: CostingParams;
  costingResult: CostingResult | null;
  fobPerPc: number | null; orderQty: number | null;
  criticalGapCount: number; warningGapCount: number;
  costingSheetPath: string | null;
  buyerEmail: { subject: string; bodyText: string; edited: boolean } | null;
  departmentDrafts: DepartmentPayload[] | null;
  extractionModel: string | null; extractionMs: number | null;
  createdAt: string; updatedAt: string;
}
export interface RateCardRecord { id: string; rateKey: string; category: RateCategory; itemName: string; description: string | null; garmentType: 'knit'|'woven'|'both'; unit: RateUnit; unitPrice: number; currency: 'USD'; supplier: string | null; isActive: boolean; notes: string | null; updatedAt: string; }
export interface ContactRecord { id: string; department: Department; contactName: string; designation: string | null; email: string | null; whatsappE164: string | null; prefersEmail: boolean; prefersWhatsapp: boolean; isPrimary: boolean; isActive: boolean; updatedAt: string; }
export interface AuditLogRecord { id: string; styleId: string; batchId: string | null; eventType: AuditEventType; department: Department | null; channel: 'email'|'whatsapp'|'system' | null; mode: DispatchMode | null; recipient: string | null; subject: string | null; messagePreview: string | null; status: 'queued'|'sent'|'simulated'|'failed'|'info'; providerMessageId: string | null; errorMessage: string | null; idempotencyKey: string | null; metadata: Record<string, unknown>; createdAt: string; }
export type AuditEventType = 'style_created' | 'extraction_completed' | 'extraction_fallback' | 'override_applied' | 'override_cleared' | 'params_updated' | 'rates_refreshed' | 'costing_exported' | 'buyer_email_drafted' | 'dispatch_attempt' | 'style_status_changed';
export type RateCategory = 'Yarn' | 'Knitting' | 'Dyeing' | 'Fabric' | 'Rib' | 'Buttons' | 'Zippers' | 'Labels' | 'Thread' | 'Poly' | 'Carton' | 'Packing' | 'Embroidery' | 'Print' | 'Washing' | 'CM' | 'Parameter';
```

---

## 7. Missing-Info Radar (Gap Engine) — `src/lib/gap-radar.ts` (pure)

### 7.1 Mini JSON-path syntax (`src/lib/json-path.ts`)

Supported grammar (nothing else):

| Token | Meaning | Example |
|---|---|---|
| `a.b.c` | property access | `shrinkage.lengthPct` |
| `arr[*]` | every element | `colorways[*].pantone` |
| `arr[key=value]` | elements where `el[key] === value` (string compare) | `fabrics[role=main].gsm` |

```ts
/** Returns all values matched by the path. Non-existent branches yield no entries. */
export function selectAll(root: unknown, path: string): unknown[];
/** Returns the parent arrays matched by a filter-only path like 'trims[category=button]' (used by appliesWhen). */
export function exists(root: unknown, path: string): boolean; // selectAll(root, path).length > 0
/** Immutable set: returns a deep-cloned root with every matched leaf replaced by value. Creates missing leaf keys on matched objects; never creates array elements. */
export function setAll(root: T, path: string, value: unknown): T;
```

`isMissing(v)` ⇔ `v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0) || (typeof v === 'number' && !Number.isFinite(v))`.

### 7.2 `detectGaps(techPack, checklist, overrides): MissingField[]`

```text
for item in checklist where item.isActive, ordered by sortOrder:
  1. Skip if item.garmentType ≠ 'both' AND ≠ techPack.meta.garmentType.
  2. If item.appliesWhen != null AND NOT exists(techPack, item.appliesWhen.exists): skip (not applicable).
  3. For each path in item.jsonPaths:
       matches = selectAll(techPack, path)
       missingHere = matches.length === 0 OR matches.some(isMissing)
  4. If no path is missing → skip (present).
  5. Build MissingField:
       reason = matches.length === 0 ? `${label} not found in tech pack` : `${label} is blank or unreadable`
       fallbackValue = item.defaultValue
       fallbackLabel = describeFallback(item)   // see table 7.4
       status = overrides[item.fieldKey] ? 'overridden' : 'open'
       overrideValue = overrides[item.fieldKey]?.value ?? null
       includeInBuyerEmail = true
```

Gap counts on the style: `criticalGapCount` = count(severity='critical' AND status='open'); `warningGapCount` likewise. Overridden gaps are shown as resolved (emerald) and excluded from counts but **still listed** in the Radar with an "Overridden" chip and an "Undo" action.

### 7.3 `applyOverrides(techPack, missingFields): ExtractedTechPack`

Returns an *effective* tech pack (never mutates the stored extraction). For each MissingField: value = `status==='overridden' ? overrideValue : fallbackValue`. If value is null → skip. Mapping by `inputType`:

| inputType | Write rule |
|---|---|
| `percent_pair` | `setAll(tp,'shrinkage.lengthPct',v.lengthPct)`; `setAll(tp,'shrinkage.widthPct',v.widthPct)` |
| `number` | `setAll(tp, jsonPaths[0], v)` |
| `text` | `setAll(tp, jsonPaths[0], v)` |
| `ligne` | `setAll(tp, 'trims[category=button].size', v)` (all buttons with missing size only — apply only where current value is missing) |
| `ratio` | `packing.pcsPerCarton = v.pcsPerCarton; packing.ratioType = v.ratioType; packing.assortmentRatio = v.assortmentRatio` |
| `pantone_list` | for each `{colorway,pantone}` set `colorways[name=colorway].pantone` |
| `size_breakdown` | replace `orderQuantities.breakdown`, recompute `totalQty` and colorway `orderQty` sums |

The function also returns (as a second tuple member) `fallbacksUsed: Array<{ fieldKey, severity }>` for fields that are `open` and used `fallbackValue`. `isProvisional = fallbacksUsed.some(f => f.severity === 'critical')`.

**Rule:** a `fallbackValue` applies only to fields where `impactsCosting === true`; non-costing gaps (e.g. testing standard) are not written into the effective tech pack.

### 7.4 Fallback label rules

| fieldKey | fallbackLabel template |
|---|---|
| `shrinkage` | `Using {L}% length × {W}% width until confirmed` |
| `button_ligne` | `Costed at {v} (rate key button_poly_4h_{v}) until confirmed` |
| `packing_ratio` | `Costed at {n} pcs/carton, solid pack until confirmed` |
| `fabric_gsm` | `Using construction default {g} GSM` (from `GSM_FALLBACKS`, §8.3) |
| any with `defaultValue = null` | `No fallback — not used in costing` |

### 7.5 Buyer email — `src/lib/buyer-email.ts` (pure, deterministic)

`buildBuyerEmail({ techPack, missingFields, factoryName, merchandiserName }) → { subject, bodyText }`

- Includes only fields with `includeInBuyerEmail && status === 'open'`.
- Groups: critical first ("Required before bulk fabric booking"), then warnings ("Required before trims booking / packing").
- **MUST NOT** include any cost, FOB, margin, or internal rate.
- Subject: `Clarification Required – Style {styleNo} ({styleName}) – {buyer} – {season}`
- If zero open fields: subject `Tech Pack Confirmation – Style {styleNo}` and a body confirming all details are complete.

Exact template (demo output shown, `\n` line breaks):

```text
Dear {buyerContactName or "Sir/Madam"},

Greetings from {factoryName}.

Thank you for sharing the tech pack for Style {styleNo} – {styleName} ({season}, {totalQty} pcs). While preparing the pre-costing and bulk booking, our merchandising team found the following details missing or unclear. Kindly confirm them at your earliest convenience so that we can proceed without delaying the T&A calendar.

Required before bulk fabric booking:
  1. Fabric Shrinkage % – Please confirm the maximum allowable shrinkage (length × width, %) after wash and the test method (e.g. ISO 6330 / AATCC 135).

Required before trims booking / packing:
  2. Button Size (Ligne) – Please confirm the button size in ligne (e.g. 16L / 18L) for the front placket and spare button.
  3. Carton Packing Ratio – Please confirm the pcs per carton and whether packing is solid colour/solid size or assorted (with ratio).

Until we receive your confirmation, our costing uses provisional industry-standard assumptions, which may change after your reply.

Looking forward to your kind response.

Best regards,
{merchandiserName}
Merchandising Department
{factoryName}
```

`merchandiserName` default: `"Merchandising Team"`. Numbering is continuous across groups. An optional **"Polish with AI"** button (UI) calls `POST /api/styles/[id]/buyer-email` with `{ polish: true }`; the server sends the deterministic draft to Gemini with the instruction "Improve tone and clarity only. Keep every numbered question, keep numbering, add no new facts, no prices." and validates that each question label still appears in the output; otherwise returns the deterministic draft with `polished: false`.

---

## 8. Deterministic Merchandising Math Engine — `src/lib/merchandising-math.ts` (pure)

### 8.1 Numeric helpers — `src/lib/numbers.ts`

```ts
export const EPS = 1e-9;
/** Round half away from zero to dp decimals; kills float noise (e.g. 0.1+0.2). */
export function round(n: number, dp = 6): number {
  if (!Number.isFinite(n)) return 0;
  const f = 10 ** dp;
  return Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * f) / f;
}
/** Ceil for physical purchase quantities; rounds to 6 dp first so 85.0000000001 → 85 not 86. */
export function ceilSafe(n: number): number { return Math.ceil(round(n, 6)); }
/** Division with guard: returns fallback and pushes a warning when divisor is 0/NaN/negative-where-invalid. */
export function safeDiv(a: number, b: number, warnings: string[], context: string, fallback = 0): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) < EPS) {
    warnings.push(`Division guard: ${context} (divisor = ${b}). Used ${fallback}.`);
    return fallback;
  }
  return a / b;
}
export function clamp(n: number, min: number, max: number): number { return Math.min(max, Math.max(min, n)); }
export const pct = (p: number) => p / 100;
```

### 8.2 Units — `src/lib/units.ts`

```ts
export const CM_PER_INCH = 2.54;
export const toCm = (v: number, unit: 'cm' | 'inch') => unit === 'cm' ? v : v * CM_PER_INCH;
export const toIn = (v: number, unit: 'cm' | 'inch') => unit === 'inch' ? v : v / CM_PER_INCH;
/** Parses "23 1/2", "23½", "23-1/2", "23.5", '23.5"', "59 cm" → number | null */
export function parseMeasurement(raw: unknown): number | null;
```

`parseMeasurement` rules: unicode fractions `¼ ½ ¾ ⅛ ⅜ ⅝ ⅞` map to decimals; `"a b/c"` and `"a-b/c"` → `a + b/c`; strip any trailing unit text; comma decimal (`"23,5"`) → `23.5`; empty/non-numeric → `null`. No rounding.

**Engine unit conventions (MUST):** knit engine works in **cm, g/m², kg**. Woven engine works in **inches, yards**. Conversion happens once, in `buildCostingInput()`. 1 yd = 36 in. 1 m² = 10,000 cm². 1 kg = 1,000 g.

### 8.3 Constants — `src/lib/constants.ts`

```ts
/** Metres of thread per metre of seam (Coats industry approximations). */
export const THREAD_RATIOS: Record<StitchClass, number> = {
  '301': 2.5,  // lockstitch
  '401': 5.5,  // chainstitch
  '406': 18,   // 2-needle bottom coverstitch
  '504': 14,   // 3-thread overlock
  '512': 16,   // 4-thread mock safety
  '514': 18,   // 4-thread overlock
  '516': 20,   // 5-thread safety stitch
  '602': 25,   // 2-needle top & bottom cover
  '605': 28,   // 3-needle top & bottom cover
};

/** Finished GSM fallback by construction when GSM is missing (also flagged critical by the radar). */
export const GSM_FALLBACKS: Record<FabricConstruction, number> = {
  single_jersey: 160, pique: 220, interlock: 220, rib_1x1: 220, rib_2x2: 240, fleece: 280,
  french_terry: 260, waffle: 200, poplin: 110, oxford: 140, twill: 230, denim: 340, canvas: 300, other: 180,
};
export const GSM_SANE_RANGE = { min: 80, max: 600 } as const;

export const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'] as const;
export const SIZE_ALIASES: Record<string, string> = { '2XL': 'XXL', 'XXXL': '3XL', '2XS': 'XXS', 'SMALL': 'S', 'MEDIUM': 'M', 'LARGE': 'L' };

export const DEFAULT_PARAMS = {
  cuttingWastagePctKnit: 8, processLossPctKnit: 10, wastagePctWoven: 3, markerEfficiencyPctWoven: 82,
  trimsWastagePct: 3, threadWastagePct: 15, commercialPct: 5, marginPct: 8,
  knitAllowancesCm: { bodyLength: 4, chestWidth: 2, sleeveLength: 3, bicepWidth: 2 },
  wovenAllowancesIn: { bodyLength: 2, chestWidth: 1.5, sleeveLength: 2, bicepWidth: 1 },
  defaultUsableWidthIn: 57,
  defaultEmbroideryStitches: 5000,
} as const;

/** Category-specific trim wastage overrides; everything else uses params.trimsWastagePct. */
export const TRIM_WASTAGE_BY_CATEGORY: Partial<Record<TrimCategory, number>> = { button: 5, polybag: 2, zipper: 2 };
export const CARTON_WASTAGE_PCT = 1;
export const CUT_ALLOWANCE_PCT = 3; // extra cut qty shown to CAD & Cutting only; NOT used in costing
export const THREAD_CONE_LENGTH_M: Record<string, number> = { thread_spun_poly_40_2_4000m: 4000 };
export const DEFAULT_CONE_LENGTH_M = 4000;
export const PIECES_PER_UNIT: Record<'pc' | 'dz' | 'gross' | 'carton', number> = { pc: 1, dz: 12, gross: 144, carton: 1 };

export const DEPARTMENTS: Array<{ key: Department; title: string; icon: string; short: string }> = [
  { key: 'knitting_dyeing', title: 'Knitting & Dyeing', icon: 'Layers', short: 'K&D' },
  { key: 'store_trims', title: 'Store & Trims', icon: 'PackageOpen', short: 'Store' },
  { key: 'cad_cutting', title: 'CAD & Cutting', icon: 'Scissors', short: 'CAD' },
  { key: 'sample_ie', title: 'Sample & IE (Sewing)', icon: 'Shirt', short: 'Sample' },
  { key: 'wash_print_emb', title: 'Washing / Print / Embroidery', icon: 'Droplets', short: 'WPE' },
  { key: 'buyer_clarification', title: 'Buyer Clarification', icon: 'MessageSquareWarning', short: 'Buyer' },
];
```

### 8.4 Shade depth & dyeing rate

`deriveShadeDepth(colorway)`:
1. If `shadeDepth` non-null → use it.
2. If `pantone` matches `/^(\d{2})-\d{4}/` → `L = Number($1)`: `11–13 → 'light'`, `14–16 → 'medium'`, `17–19 → 'dark'` (Pantone TCX/TPX first two digits encode lightness, 11 lightest, 19 darkest).
3. Else name keywords (case-insensitive): `white|ecru|cream|ivory|natural|optic` → light; `black|navy|charcoal|bottle|maroon|burgundy|forest|anthracite` → dark.
4. Else `'medium'`.

Dyeing rate per colour = rate of key `dyeing_light | dyeing_medium | dyeing_dark`. Weighted dyeing rate:

$$R_{dye} = \frac{\sum_c q_c \cdot r_c}{\sum_c q_c}$$

Guards: if Σq = 0 → simple arithmetic mean of the colours' rates + warning; if no colours → `dyeing_medium` + warning.

### 8.5 Knit fabric consumption

Symbols: `SF` shrink factor, `A` area (cm²), `GSM` g/m², `w` cutting wastage %, `p` process loss %.

1. **Shrink factor** (applied to both dimensions of every pattern piece):
$$SF = \left(1 + \frac{s_L}{100}\right)\left(1 + \frac{s_W}{100}\right)$$
2. **Component area** (every component, including body & sleeves, comes from `component-templates.ts`, §9.3):
$$A_i = n_i \times L_i \times W_i \times SF$$
   Body panels: `n=2, L = BL + aBL, W = ½C + aC`. Sleeves: `n=2, L = SL + aSL, W = 2·½B + aB`.
3. **Per fabric:** $A_{main} = \sum_{i \in main} A_i$, $A_{rib} = \sum_{i \in rib} A_i$.
4. **Net consumption** (kg per dozen):
$$C_{net} = \frac{A \times GSM \times 12}{10{,}000{,}000}$$
   (cm² → m² ÷10⁴; g → kg ÷10³.)
5. **Finished (cutting wastage):** $C_{fin} = C_{net} \times (1 + w/100)$
6. **Grey / booking (process loss in dyeing & finishing):** $C_{grey} = \dfrac{C_{fin}}{1 - p/100}$ — guard: `p` is clamped to `[0, 40]` by schema; if `p ≥ 100` were ever passed, `safeDiv` returns `C_fin` and warns.
7. **Fabric rate per kg** (applied on grey kg, because yarn is purchased and dyeing is billed on grey weight): $R = r_{yarn} + r_{knit} + R_{dye}$.
8. **Fabric cost per dozen:** $F_{dz} = \sum_{fabrics} C_{grey} \times R$.
9. **Bulk booking per colour c and fabric:** $\text{finishedKg} = C_{fin} \times q_c/12$; $\text{greyKg} = C_{grey} \times q_c/12$; $\text{bookingKg} = \lceil \text{greyKg} \rceil$ (`ceilSafe`). Total booking = Σ of per-colour ceilings (not ceiling of the sum).

GSM resolution: `params.knit.mainGsmOverride ?? fabric.gsm ?? GSM_FALLBACKS[construction ?? 'other']`. If GSM came from fallback → `gsmIsFallback = true` + warning. If GSM outside `GSM_SANE_RANGE` → warning `"GSM {v} outside 80–600 — verify extraction"` (still used).

### 8.6 Woven fabric consumption

**Mode `marker`** (CAD marker known; shrinkage is already compensated in CAD patterns → SF NOT applied):
$$Y_{pc,net} = \frac{M_{len}/36}{G}, \quad Y_{dz,net} = 12 \cdot Y_{pc,net}, \quad Y_{dz,gross} = Y_{dz,net}\,(1 + w/100)$$
`M_len` marker length (in), `G` garments per marker. Guards: `G ≤ 0` or `M_len` null → fall back to `estimate` mode + warning.

**Mode `estimate`** (pre-marker rectangle method):
$$A = SF \times \sum_i n_i L_i W_i \;(\text{in}^2), \quad Y_{dz,net} = \frac{12A}{W_u \cdot E/100} \div 36, \quad Y_{dz,gross} = Y_{dz,net}\,(1+w/100)$$
`W_u` usable (cuttable) width in inches, `E` marker efficiency %. Guards: `W_u ≤ 0` → use `DEFAULT_PARAMS.defaultUsableWidthIn` (57) + warning; `E` clamped `[50, 95]`.

Fabric cost per dozen: $F_{dz} = Y_{dz,gross} \times r_{yd}$. Bulk per colour: `bookingYds = ceilSafe(Y_dz,gross × q_c / 12)`.

> The estimate mode is intentionally conservative (rectangles over-state curved pattern area). The UI labels it "Pre-marker estimate" and suggests switching to Marker mode once CAD provides a marker (UI spec §6.2).

### 8.7 Sewing thread

$$T_{net} = \sum_s \frac{\ell_s}{100} \times k_{class(s)} \quad (\text{m/pc}), \qquad T_{gross} = T_{net}(1 + t/100)$$
$$\text{thread cost/pc} = \frac{T_{gross}}{L_{cone}} \times P_{cone}, \qquad \text{cones}_c = \left\lceil \frac{q_c \cdot T_{gross}}{L_{cone}} \right\rceil$$
`ℓ_s` seam length cm (base size), `k` from `THREAD_RATIOS`, `t` thread wastage %, `L_cone` metres per cone, `P_cone` price per cone. One thread colour per garment colourway (dyed-to-match). Guard: `L_cone ≤ 0` → `DEFAULT_CONE_LENGTH_M`.

### 8.8 Trims BOM

For each included trim line:
$$u = \frac{P_{unit}}{n_{unit}}, \qquad \text{cost/pc} = c \times u \times (1 + w_t/100)$$
`c` consumption per pc, `P_unit` price per purchase unit, `n_unit` = `PIECES_PER_UNIT[unit]` (pc 1, dz 12, gross 144). A line with `rateKey = null` costs 0 and adds warning `No rate card entry for "{name}" — excluded from FOB`.

Bulk quantity (pieces), split by `splitBy`:
- `none`: one row `ceilSafe(orderQty × c × (1 + w_t/100))`
- `color`: per colourway `ceilSafe(q_c × c × (1+w_t/100))`
- `size`: per size (summed across colours) `ceilSafe(q_s × c × (1+w_t/100))`
- `color_size`: per breakdown row.
`totalQty` = Σ rows. `purchaseQty = ceilSafe(totalQty / n_unit)` (e.g. buttons in gross).

Default `splitBy`: `size_label → size`, `button → color`, `sticker → color_size`, `zipper → color`, all else `none`.

**Cartons:** `cost/pc = (P_carton / ppc) × (1 + CARTON_WASTAGE_PCT/100)`; `cartons_c = ⌈q_c / ppc⌉` (count shown without wastage). For `assorted` packing the same formula applies per colour because the assortment ratio sums to `ppc` (validated by the override schema).

**Trims bucket per dozen:** $T_{dz} = 12 \times (\sum \text{line cost/pc} + \text{thread cost/pc} + \text{carton cost/pc})$.

### 8.9 Decoration (Wash / Print / Embroidery)

Resolved in the builder to `costPerPc`:
- Embroidery: `(stitchCount ?? 5000) / 1000 × rate(embroidery_per_1000_stitches)`; null stitch count → warning.
- Print: `rate(print_pigment_chest_a4)` per print decoration.
- Wash: `rate(wash_enzyme_softener)` per wash decoration.
$D_{dz} = 12 \times \sum \text{costPerPc}$.

### 8.10 FOB build-up

$$S = F_{dz} + T_{dz} + D_{dz} + CM_{dz}$$
$$\text{Commercial} = S \times \frac{c}{100}, \quad \text{TotalCost} = S + \text{Commercial}$$
$$\text{Margin} = \text{TotalCost} \times \frac{m}{100} \;(\text{markup on cost}), \quad FOB_{dz} = \text{TotalCost} + \text{Margin}, \quad FOB_{pc} = FOB_{dz}/12$$
`totalOrderValue = FOB_pc × orderQty`. `breakdownPct.x = x_dz / FOB_dz × 100` (if FOB_dz = 0 → all zeros).

### 8.11 Public API (exact signatures)

```ts
export function computeShrinkFactor(lengthPct: number, widthPct: number): number;
export function areaOfComponents(components: Array<{ lengthCm: number; widthCm: number; pieces: number }>, sf: number): number; // cm²
export function knitNetKgPerDz(areaCm2: number, gsm: number): number;
export function applyWastage(value: number, wastagePct: number): number;            // value × (1 + w/100)
export function applyProcessLoss(value: number, lossPct: number, warnings: string[]): number; // value / (1 − p/100)
export function weightedDyeingRate(colors: CostingInput['colors'], warnings: string[]): number;
export function wovenYdsPerDz(input: NonNullable<CostingInput['woven']>, sf: number, warnings: string[]): { net: number; gross: number; areaIn2: number | null; modeUsed: 'estimate' | 'marker' };
export function threadMetersPerPc(seams: CostingInput['thread']['seams']): number;
export function trimLineCostPerPc(line: TrimCostLine): number;
export function splitBulk(line: TrimCostLine, input: CostingInput): Array<{ colorway: string | null; size: string | null; qty: number }>;
/** Orchestrator. Never throws. Returns blocked result if input.blockers is non-empty. */
export function computeCosting(input: CostingInput, now?: () => string): CostingResult;
```

`computeCosting` rules:
- If `input.blockers.length > 0`: return `{ blocked: true, blockers, cost: all zeros, ... arrays empty, trace: [], warnings }`. The UI shows a blocking empty state listing what to fix (UI spec §6.2).
- Every intermediate number pushed to `trace` with `expression` (symbolic) and `substituted` (numbers formatted with up to 4 dp) — these feed the Formula Cards.
- All stored numbers pass through `round(x, 6)`.
- `CostingResult.isProvisional = input.provisional`. The builder sets `provisional = true` iff any `fallbacksUsed` entry (from `applyOverrides`) has severity `critical` **or** `knit.main.gsmIsFallback === true`.

Trace IDs (fixed, used by UI to order cards): `sf`, `area_<componentSlug>` (e.g. `area_body_panels`), `area_main`, `area_rib`, `kg_main_net`, `kg_main_fin`, `kg_main_grey`, `kg_rib_net`, `kg_rib_fin`, `kg_rib_grey`, `dye_weighted`, `rate_main`, `rate_rib`, `fabric_dz`, `woven_area`, `woven_yds_net`, `woven_yds_gross`, `thread_net`, `thread_gross`, `thread_pc`, `trims_pc`, `carton_pc`, `deco_pc`, `subtotal`, `commercial`, `total_cost`, `margin`, `fob_dz`, `fob_pc`.

---

## 9. Costing Input Builder — `src/lib/costing-input-builder.ts` (pure)

```ts
export function createDefaultCostingParams(tp: ExtractedTechPack, rates: RateCardRecord[], now: string): CostingParams;
export function snapshotRates(rates: RateCardRecord[], now: string): RateSnapshot; // active rows only
export function buildCostingInput(args: {
  techPack: ExtractedTechPack;          // ORIGINAL extraction
  missingFields: MissingField[];        // with override status
  params: CostingParams;
}): CostingInput;                       // internally calls applyOverrides()
```

### 9.1 Pipeline inside `buildCostingInput`

1. `const [tp, fallbacksUsed] = applyOverrides(techPack, missingFields)`.
2. Base size = `params.baseSize ?? tp.measurements.baseSize ?? middle element of tp.measurements.sizes` (if sizes empty → blocker `"No size columns in measurement chart"`).
3. Read POMs at base size via `pom(key)` helper: value from `points.find(p => p.key === key)?.values[baseSize]`. Derived keys: `half_chest ?? chest_circumference/2`, `half_bicep ?? bicep_circumference/2`, `half_sleeve_opening ?? sleeve_opening_circumference/2`, `sleeve_length ?? (sleeve_length_cb − shoulder_width/2)`.
4. Convert to engine units (knit → cm, woven → inch).
5. Build components/pieces from `component-templates.ts`.
6. Resolve rates from `params.rateSnapshot.entries[rateKey]`; missing key → price 0 + warning `Rate "{key}" not in snapshot`.
7. Colours: from `tp.colorways` with `orderQty`; if every `orderQty` is null but `breakdown` exists → sum breakdown per colourway; if still nothing and `totalQty` exists → single pseudo-colour `"All colours"`, shade `medium`. `orderQty` = Σ colour qty, else `totalQty ?? 0`. If `orderQty === 0` → warning `"Order quantity unknown — bulk quantities are zero"` (costing per pc still works).
8. Shrinkage: `tp.shrinkage.lengthPct ?? 0`, `widthPct ?? 0` (after overrides/fallbacks this is normally non-null); `isFallback` = the shrinkage field is `open`.
9. Packing: `pcsPerCarton = tp.packing.pcsPerCarton ?? 24` (24 only if no checklist fallback exists), `isFallback` = packing_ratio field `open`.
10. Seams: `tp.seams` with non-null lengths; if `tp.seams` is empty or all lengths null → `DEFAULT_SEAMS[productCategory]` + warning `"Seam lengths not in tech pack — using {category} template"`.
11. Decorations resolved per §8.9.
12. CM: `params.cmPerDzOverride ?? rate(params.cmRateKey)`.
13. Blockers (strings): knit/woven tops missing `body_length` or `half_chest`; bottoms missing `outseam` or `half_hip`.

### 9.2 Default rate key selection (`createDefaultCostingParams`)

| Decision | Rule |
|---|---|
| Knit main yarn | composition matches `/poly/i` with polyester ≥ 35% → `yarn_cvc_60_40_30s`; else GSM ≥ 200 → `yarn_cotton_combed_24s`; else `yarn_cotton_combed_30s` |
| Knit main knitting | `single_jersey→knitting_single_jersey`, `pique→knitting_pique`, `rib_1x1|rib_2x2→knitting_rib_1x1`, `fleece|french_terry→knitting_fleece_3t`, else `knitting_single_jersey` + warning |
| Knit rib | if template has rib components: yarn `yarn_cotton_spandex_rib`, knitting `knitting_rib_1x1`; GSM = rib fabric GSM ?? `GSM_FALLBACKS.rib_1x1` |
| Woven fabric | `oxford|poplin→fabric_woven_oxford_40s`, `twill|denim|canvas→fabric_woven_twill_stretch`, else `fabric_woven_oxford_40s` + warning |
| Trims | `main_label→label_main_woven`, `care_label→label_care_printed`, `size_label→label_size_woven`, `hangtag→hangtag_with_string`, `polybag→polybag_ldpe_printed`, `sticker→sticker_barcode`, `button→button_poly_4h_{ligne}l` (see below), `zipper→` `/metal|brass/i` in material → `zipper_metal_no4_ybrass`, else `zipper_nylon_no3_closed`; others → `null` |
| Button ligne → key | available lignes are parsed from snapshot keys `button_poly_4h_(\d+)l`. Choose exact match; else smallest available ≥ requested; else largest available; non-exact → warning. Recomputed on every build unless `trimLines[i].rateKeyLocked` |
| Thread | `thread_spun_poly_40_2_4000m` (cone length via `THREAD_CONE_LENGTH_M`) |
| Carton | `carton_5ply_export` |
| CM | `polo→cm_knit_polo`; `tshirt|sweatshirt|hoodie→cm_knit_tshirt`; `shirt|jacket|dress→cm_woven_shirt`; `trouser|shorts→cm_woven_trouser`; `other` → knit: `cm_knit_tshirt`, woven: `cm_woven_shirt` |
| Params | from `Parameter` rows: `param_cutting_wastage_knit`, `param_process_loss_knit`, `param_wastage_woven`, `param_marker_efficiency_woven`, `param_trims_wastage`, `param_thread_wastage`, `param_commercial_pct`, `param_margin_pct`; missing row → `DEFAULT_PARAMS` |

`trimLines` are created from `tp.trims` excluding categories `thread` and `carton` (handled separately): `lineId = \`${category}:${index}\``, `consumptionPerPc = quantityPerGarment ?? 1`, `wastagePct = TRIM_WASTAGE_BY_CATEGORY[category] ?? params.trimsWastagePct`, `included = true`, `rateKeyLocked = false`. `rateKeyLocked` becomes `true` when the user manually picks a rate in the BOM table; locked keys are never auto-replaced. Trim lines whose `lineId` no longer exists after a re-extraction are dropped; new ones are appended with defaults.

### 9.3 Component templates — `src/lib/component-templates.ts`

Signature: `buildComponents(category, garmentType, pom: (k: PomKey) => number | null, allowances, warnings, blockers): { knit?: KnitComponent[]; woven?: WovenPiece[] }`. Each component carries `derivation: string` (human-readable, e.g. `"2 × (BL 74 + 4) × (½C 56 + 2)"`) shown in the Formula Cards. Component order in output = table order below (Body, Sleeves, then extras).

**TOP family** (`polo, tshirt, sweatshirt, hoodie, shirt, jacket, dress, other`):

| Component | Fabric | n | L | W | Missing POM rule |
|---|---|---|---|---|---|
| Body panels | main | 2 | BL + aBL | ½C + aC | BL or ½C missing → **blocker** |
| Sleeves | main | 2 | SL + aSL | 2·½B + aB | SL missing → omit + warning "sleeveless assumed"; ½B missing → `armhole_straight × 0.9` + warning, else omit sleeves + warning |

Category extras — **knit (cm)**:

| Category | Component | Fabric | n | L | W | Defaults if POM null (each → warning) |
|---|---|---|---|---|---|---|
| polo | Placket | main | 2 | placket_length + 2 | placket_width × 2 + 1 | 14, 2.5 |
| polo | Collar | rib | 1 | collar_length + 2 | collar_height × 2 + 2 | 42, 7 |
| polo | Sleeve cuff | rib | 2 | 2 × half_sleeve_opening | cuff_height × 2 + 1 | ½B × 0.85, 2.5 |
| tshirt / sweatshirt | Neck rib | rib | 1 | 0.9 × (2·neck_width + front_neck_drop + back_neck_drop) + 2 | neck_rib_height × 2 + 1 | 18, 9, 2, 2 |
| sweatshirt / hoodie | Cuff rib | rib | 2 | 2 × half_sleeve_opening × 0.85 | 7 × 2 + 1 = 15 | ½B × 0.6 |
| sweatshirt / hoodie | Waistband rib | rib | 1 | 2 × half_bottom × 0.9 + 2 | 6 × 2 + 1 = 13 | ½C |
| hoodie | Hood | main | 2 | 36 | 28 | fixed |
| hoodie | Kangaroo pocket | main | 1 | 30 | 22 | fixed |

Category extras — **woven (inches)**:

| Category | Component | n | L | W | Defaults |
|---|---|---|---|---|---|
| shirt | Collar | 2 | collar_length + 1 | collar_height + 1 | 17, 3 |
| shirt | Collar band | 2 | collar_length + 1 | 2.5 | 17 |
| shirt | Cuffs | 4 | 2 × half_sleeve_opening + 1 | cuff_height + 0.5 | 4.5, 2.5 |
| shirt | Yoke | 2 | shoulder_width + 1 | 5 | 19 |
| shirt | Chest pocket | 1 | 6 | 7 | fixed |

**BOTTOM family** (`trouser, shorts`) — values in engine unit (woven: in; knit: cm with metric constants in brackets):

| Component | n | L | W |
|---|---|---|---|
| Front panels | 2 | outseam + aBL | ½hip / 2 + 2 in [5 cm] + aC |
| Back panels | 2 | outseam + aBL + 1 in [2.5 cm] | ½hip / 2 + 3.5 in [9 cm] + aC |
| Waistband | 1 | 2 × ½waist + 4 in [10 cm] | 2 × waistband_height (default 1.5 in [4 cm]) + 1 in [2.5 cm] |

`outseam` or `half_hip` missing → **blocker**. Pocketing fabric is excluded from shell consumption (out of scope v1, note in UI).

### 9.4 Default seam templates (`DEFAULT_SEAMS`, lengths in cm at a men's L)

| Category | Seams (name · class · cm) |
|---|---|
| polo | Shoulder join · 514 · 30; Sleeve attach · 514 · 100; Side seam & underarm · 514 · 120; Cuff attach · 514 · 80; Collar attach · 301 · 46; Placket attach & box · 301 · 40; Side vent · 301 · 16; Back neck tape · 301 · 20; Label attach · 301 · 10; Bottom hem · 406 · 112 |
| tshirt | Shoulder join · 514 · 30; Neck rib attach · 514 · 50; Sleeve attach · 514 · 100; Side seam · 514 · 120; Neck topstitch · 406 · 50; Sleeve hem · 406 · 76; Bottom hem · 406 · 112; Back neck tape · 301 · 20; Label attach · 301 · 10 |
| sweatshirt / hoodie | tshirt list + Cuff attach · 514 · 50; Waistband attach · 514 · 110; (hoodie) Hood join & attach · 514 · 120; Pocket attach · 301 · 90 |
| shirt | Shoulder/yoke · 301 · 60; Sleeve attach · 516 · 110; Side & underarm · 516 · 220; Collar make & attach · 301 · 120; Cuff make & attach · 301 · 100; Front placket · 301 · 150; Bottom hem · 301 · 120; Pocket · 301 · 40 |
| trouser | Inseam · 516 · 160; Outseam · 516 · 210; Seat & crotch · 516 · 70; Waistband · 301 · 200; Fly · 301 · 40; Pockets · 301 · 160; Bottom hem · 301 · 90; Belt loops · 401 · 50 |
| shorts | trouser list with Inseam 50, Outseam 100, Bottom hem 120 |
| other | knit → tshirt; woven → shirt |

---

## 10. Worked Numeric Examples — Unit-Test Vectors

All vectors are copied into `src/lib/merchandising-math.test.ts`. Assertions use `toBeCloseTo(expected, 5)` unless integer.

### 10.1 Knit — Demo polo (fallbacks active)

**Inputs** (from the demo tech pack §17 + fallbacks + seed rates):

| Symbol | Value | Source |
|---|---|---|
| Base size | L | tech pack |
| BL / ½C / SL / ½B | 74 / 56 / 24 / 21 cm | measurement chart |
| aBL / aC / aSL / aB | 4 / 2 / 3 / 2 cm | `DEFAULT_PARAMS` |
| s_L / s_W | 5 % / 5 % | **fallback** (shrinkage missing → critical) |
| Main fabric | 240 GSM piqué, 100% cotton | tech pack |
| Rib fabric | 260 GSM 1×1 rib | tech pack |
| Placket (main) | 2 × 16 × 6 cm | template: (14+2) × (2.5×2+1) |
| Collar (rib) | 1 × 44 × 16 cm | template: (42+2) × (7×2+2) |
| Cuffs (rib) | 2 × 36 × 6 cm | template: (2×18) × (2.5×2+1) |
| w / p | 8 % / 10 % | params |
| Colours | Dark Navy 3,600 pcs (19-4013 → dark), Bright White 2,400 pcs (11-0601 → light) | tech pack |
| Rates | yarn 24/1 $3.40/kg, piqué knitting $0.18/kg, rib yarn $3.90/kg, rib knitting $0.25/kg, dyeing light $0.95, dark $1.45 | seed |

**Step-by-step:**

| # | Formula | Substituted | Result |
|---|---|---|---|
| 1 | SF | 1.05 × 1.05 | **1.1025** |
| 2 | A_body | 2 × (74+4) × (56+2) × 1.1025 | **9,975.42 cm²** |
| 3 | A_sleeve | 2 × (24+3) × (2×21+2) × 1.1025 | **2,619.54 cm²** |
| 4 | A_placket | 2 × 16 × 6 × 1.1025 | **211.68 cm²** |
| 5 | A_main | 9,975.42 + 2,619.54 + 211.68 | **12,806.64 cm²** |
| 6 | A_collar | 1 × 44 × 16 × 1.1025 | 776.16 cm² |
| 7 | A_cuffs | 2 × 36 × 6 × 1.1025 | 476.28 cm² |
| 8 | A_rib | 776.16 + 476.28 | **1,252.44 cm²** |
| 9 | C_net main | 12,806.64 × 240 × 12 / 10⁷ | **3.688312 kg/dz** |
| 10 | C_fin main | 3.688312 × 1.08 | **3.983377 kg/dz** |
| 11 | C_grey main | 3.983377 / 0.90 | **4.425975 kg/dz** |
| 12 | C_net rib | 1,252.44 × 260 × 12 / 10⁷ | **0.390761 kg/dz** |
| 13 | C_fin rib | 0.390761 × 1.08 | 0.422022 kg/dz |
| 14 | C_grey rib | 0.422022 / 0.90 | **0.468914 kg/dz** |
| 15 | Total grey / finished | 4.425975 + 0.468914 / 3.983377 + 0.422022 | **4.894888 / 4.405399 kg/dz** |
| 16 | R_dye | (3600×1.45 + 2400×0.95) / 6000 | **1.25 $/kg** |
| 17 | R_main / R_rib | 3.40+0.18+1.25 / 3.90+0.25+1.25 | **4.83 / 5.40 $/kg** |
| 18 | Fabric main $/dz | 4.425975 × 4.83 | 21.377458 |
| 19 | Fabric rib $/dz | 0.468914 × 5.40 | 2.532133 |
| 20 | **F_dz** | 21.377458 + 2.532133 | **23.909591 $/dz** (1.992466 $/pc) |

**Thread** (polo default seams = demo seams):

| Class | Seam length (cm) | k | Thread m |
|---|---|---|---|
| 514 | 30+100+120+80 = 330 | 18 | 59.40 |
| 301 | 46+40+16+20+10 = 132 | 2.5 | 3.30 |
| 406 | 112 | 18 | 20.16 |
| | | **T_net** | **82.86 m/pc** |

T_gross = 82.86 × 1.15 = **95.289 m/pc**; cost/pc = 95.289 / 4000 × 1.10 = **0.026204 $/pc**; cones Navy = ⌈3600 × 95.289 / 4000⌉ = ⌈85.76⌉ = **86**, White = ⌈57.17⌉ = **58** (total 144).

**Trims** (per pc):

| Line | c | Unit price → per pc | w % | Cost/pc |
|---|---|---|---|---|
| Main label | 1 | $0.035/pc | 3 | 0.036050 |
| Care label | 1 | $0.012/pc | 3 | 0.012360 |
| Size label | 1 | $0.008/pc | 3 | 0.008240 |
| Hang tag + string | 1 | $0.045/pc | 3 | 0.046350 |
| Buttons (18L fallback) | 3 | $1.80/gross → 0.0125 | 5 | 0.039375 |
| Poly bag | 1 | $0.018/pc | 2 | 0.018360 |
| Barcode sticker | 1 | $0.004/pc | 3 | 0.004120 |
| Carton (24 pcs/ctn fallback) | 1/24 | $1.15/carton | 1 | 0.048396 |
| Thread | — | — | (15 in metres) | 0.026204 |
| **Trims total** | | | | **0.239455 $/pc = 2.873464 $/dz** |

**Decoration:** embroidery 6,000 stitches × $0.015/1000 = 0.09 + enzyme softener wash 0.08 = **0.17 $/pc = 2.04 $/dz**.
**CM:** `cm_knit_polo` = **10.50 $/dz**.

**FOB:**

| Line | $/dz |
|---|---|
| Fabric | 23.909591 |
| Trims (incl. thread & carton) | 2.873464 |
| Wash / Print / Embroidery | 2.040000 |
| CM | 10.500000 |
| **Subtotal S** | **39.323055** |
| Commercial 5% | 1.966153 |
| **Total cost** | **41.289208** |
| Margin 8% (markup) | 3.303137 |
| **FOB / dz** | **44.592344** |
| **FOB / pc** | **3.716029 → displayed $3.72** |

`isProvisional = true` (shrinkage critical fallback). Total order value = 3.716029 × 6000 = **$22,296.17**.

**Bulk fabric booking:**

| Colour | Dozens | Main finished kg | Main grey kg | **Main booking** | Rib grey kg | **Rib booking** |
|---|---|---|---|---|---|---|
| Dark Navy | 300 | 1,195.013192 | 1,327.792435 | **1,328** | 140.674061 | **141** |
| Bright White | 200 | 796.675461 | 885.194957 | **886** | 93.782707 | **94** |
| **Total** | 500 | 1,991.688653 | 2,212.987392 | **2,214 kg** | 234.456768 | **235 kg** |

**Bulk trims (selected):** Buttons = ⌈3 × 1.05 × 3600⌉ = 11,340 (Navy) + 7,560 (White) = **18,900 pcs → 132 gross**; Main labels = ⌈6000 × 1.03⌉ = **6,180**; Poly bags = **6,120**; Cartons = ⌈3600/24⌉ + ⌈2400/24⌉ = 150 + 100 = **250**.

### 10.2 Knit — After HITL overrides (second test vector)

User enters Shrinkage **3% × 3%** and Packing **assorted 2:5:6:5:2 = 20 pcs/carton**; Button 18L confirmed.

| Quantity | Value |
|---|---|
| SF | 1.0609 |
| C_grey main / rib | 4.258972 / 0.451220 kg/dz |
| F_dz | 23.007424 |
| Carton cost/pc | 1.15/20 × 1.01 = 0.058075 |
| Trims $/pc | 0.249134 (2.989614 $/dz) |
| Subtotal | 38.537038 |
| Commercial | 1.926852 |
| Total cost | 40.463890 |
| Margin | 3.237111 |
| **FOB / dz** | **43.701001** |
| **FOB / pc** | **3.641750 → $3.64** |
| Main booking Navy / White | 1,278 / 852 kg |
| Rib booking Navy / White | 136 / 91 kg |
| Cartons Navy / White | 180 / 120 |
| isProvisional | false (no open critical gap) |

The header FOB animates from $3.72 → $3.64 when these overrides are saved (UI spec §6.1).

### 10.3 Woven — Men's long-sleeve Oxford shirt (formula vectors; not the demo)

Inputs (inches, base size L): BL 31, ½C 23.5, SL 25, ½B 9.5, shoulder 19, collar_length 17, collar_height 3, half_sleeve_opening 4.5, cuff_height 2.5; allowances 2 / 1.5 / 2 / 1; shrinkage 3% L × 2% W; usable width 57"; E = 82%; w = 3%; fabric `fabric_woven_oxford_40s` $2.35/yd.

**Estimate mode:**

| # | Formula | Substituted | Result |
|---|---|---|---|
| 1 | Body panels | 2 × (31+2) × (23.5+1.5) | 1,650 in² |
| 2 | Sleeves | 2 × (25+2) × (2×9.5+1) | 1,080 in² |
| 3 | Collar + band + cuffs + yoke + pocket | 2×18×4 + 2×18×2.5 + 4×10×3 + 2×20×5 + 1×6×7 | 596 in² |
| 4 | Raw area | 1,650 + 1,080 + 596 | 3,326 in² |
| 5 | SF | 1.03 × 1.02 | 1.0506 |
| 6 | A | 3,326 × 1.0506 | **3,494.2956 in²** |
| 7 | Effective width | 57 × 0.82 | 46.74 in |
| 8 | Length per dz | 3,494.2956 × 12 / 46.74 | 897.123389 in |
| 9 | **Y_dz,net** | 897.123389 / 36 | **24.920094 yd/dz** |
| 10 | **Y_dz,gross** | 24.920094 × 1.03 | **25.667697 yd/dz** (2.138975 yd/pc) |
| 11 | Fabric $/dz | 25.667697 × 2.35 | **60.319088** |

**Marker mode** (CAD marker 352.8" long, 6 garments, ratio S1 M2 L2 XL1):

| # | Formula | Substituted | Result |
|---|---|---|---|
| 1 | Y_pc,net | (352.8 / 36) / 6 | 1.633333 yd |
| 2 | Y_dz,net | 1.633333 × 12 | **19.6 yd/dz** |
| 3 | Y_dz,gross | 19.6 × 1.03 | **20.188 yd/dz** |
| 4 | Fabric $/dz | 20.188 × 2.35 | **47.4418** |
| 5 | Bulk for 3,000 pcs | ⌈20.188 × 250⌉ | **5,047 yd** |

### 10.4 Edge-case test vectors (must also be in the test file)

| Case | Input | Expected |
|---|---|---|
| Zero shrinkage | s_L = s_W = 0 | SF = 1 |
| Inch chart → cm | BL 29.13386" | 74.0000 cm (±1e-4) |
| GSM missing, pique | gsm null | uses 220, `gsmIsFallback = true`, warning present |
| Process loss guard | `applyProcessLoss(1, 100, w)` | returns 1, warnings.length = 1 |
| Width zero (woven) | W_u = 0 | uses 57, warning present |
| Marker garments 0 | G = 0, mode marker | modeUsed = 'estimate', warning |
| pcsPerCarton 0 | (cannot pass schema) | builder substitutes 24 + warning |
| Order qty 0 | colours empty | all bulk qty 0, FOB/pc unchanged |
| Blocker | body_length missing | `blocked = true`, `fob_pc = 0` |
| ceilSafe | 85.0000000001 | 85 |
| Fraction parsing | "23 1/2", "23½", "23-1/2" | 23.5 |

---

## 11. Department Splitter — `src/lib/department-splitter.ts` (pure)

```ts
export function buildDepartmentPayloads(args: {
  style: Pick<StyleRecord, 'id' | 'styleNo' | 'buyer' | 'styleName' | 'season'>;
  techPack: ExtractedTechPack;          // effective (overrides applied)
  missingFields: MissingField[];
  costing: CostingResult;
  buyerEmail: { subject: string; bodyText: string };
  contacts: ContactRecord[];
  factoryName: string;
  previous?: DepartmentPayload[] | null; // keep user edits where edited === true
}): DepartmentPayload[]; // always 6, fixed order of DEPARTMENTS
```

Common rules:
- Recipients: active contacts of that department. `email` = contacts with `prefersEmail && email`; `whatsapp` = contacts with `prefersWhatsapp && whatsappE164`.
- Channels default: `email = recipients.email.length > 0`; `whatsapp = recipients.whatsapp.length > 0 && department !== 'buyer_clarification'`.
- `approved` default: `true` if ≥ 1 enabled channel with ≥ 1 recipient, else `false`.
- If `previous[i].edited === true`, keep its `subject`, `bodyText`, `whatsappText`, `recipients`, `channels`, `approved`; regenerate only `summary`, `tables`, `bodyHtml`, `warnings`.
- If `costing.isProvisional` → every internal department gets warning `"PROVISIONAL – based on assumed values for: {labels of open critical gaps}"` and the subject is prefixed with `[PROVISIONAL] `.
- Internal departments NEVER receive margin %, commercial %, or FOB (only Store/K&D get quantities; no prices at all in any department message). Prices stay in the Excel sheet.
- `bodyHtml` = rendered from `summary` + `tables` with inline CSS (table borders `#E2E8F0`, header bg `#F8FAFC`, font `Arial, sans-serif` 13px), followed by `bodyText` converted to `<p>` paragraphs, plus footer "Sent via MerchFlow AI · {factoryName} · {ISO date}".
- `bodyText` = greeting + summary bullets + "Details are in the tables below (email) / attached in the email (WhatsApp)." + sign-off. Max 4000 chars.

| Dept | Subject template | Summary items | Tables |
|---|---|---|---|
| `knitting_dyeing` (woven: title "Fabric Booking (Woven)") | `[Fabric Booking] {styleNo} – {buyer} – {totalMainBooking} kg grey` (woven: `{totalYds} yd`) | Main fabric (construction, composition, GSM), Rib fabric, Total grey booking kg, Total finished kg, Shrinkage spec, Ship date | **Fabric Booking by Colour**: Colour · Pantone · Shade · Fabric · GSM · Finished kg · Grey kg · Booking kg |
| `store_trims` | `[Trims Booking] {styleNo} – {buyer} – {n} items` | Trim lines, Buttons (pcs/gross), Thread cones, Cartons, Packing method | **Trims BOM**: Item · Spec/Size · Per pc · Wastage % · Bulk qty · Unit · Purchase qty; **Thread**: Colour · m/pc · Cones; **Cartons**: Colour · Pcs/ctn · Cartons |
| `cad_cutting` | `[CAD & Cutting] {styleNo} – Base {size} – {consumption}` | Base size, Consumption (kg/dz or yd/dz), Usable width, Marker efficiency (woven), Shrinkage, Size ratio | **Measurement Chart** (POM × sizes, chart unit); **Cut Plan**: Colour · Size · Order qty · Cut qty (+3%) |
| `sample_ie` | `[Sample & IE] {styleNo} – {category} – {seamCount} operations` | Product, Sample plan count, Seams, Thread m/pc, Stitch classes used | **Seam & Stitch List**: Operation · Stitch class · Length cm · Thread m; **Sample Plan**: Type · Qty · Size · Due |
| `wash_print_emb` | `[Wash/Print/Emb] {styleNo} – {types joined}` | Each decoration one line | **Decoration Spec**: Type · Description · Placement · Size · Stitches/Colours · Order qty. If no decorations → `approved=false`, channels off, summary "No wash/print/embroidery in this style." |
| `buyer_clarification` | buyer email subject (§7.5) | Open gaps count by severity | **Open Questions**: # · Item · Severity · Question |

`whatsappText` (≤ 1000 chars, WhatsApp markdown `*bold*`), template:

```text
*MerchFlow AI · {deptTitle}*
Style {styleNo} · {buyer}
{summary as "• label: value" lines, max 6}
{if provisional: "⚠ Provisional – awaiting buyer confirmation"}
Full details sent to your email.
```

Demo example (Knitting & Dyeing, fallbacks active):

```text
*MerchFlow AI · Knitting & Dyeing*
Style NW-PL-2611 · Nordwind Apparel GmbH
• Main fabric: Piqué 100% Cotton, 240 GSM
• Rib: 1x1 Rib 95/5 Cotton/Elastane, 260 GSM
• Grey booking: 2,214 kg (Navy 1,328 · White 886)
• Rib booking: 235 kg (Navy 141 · White 94)
• Shrinkage: 5% × 5% (assumed)
• Ship date: 15-Mar-2027
⚠ Provisional – awaiting buyer confirmation
Full details sent to your email.
```

---

## 12. Gemini Extraction Pipeline — `src/lib/gemini-parser.ts` (server-only)

### 12.1 Flow

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as POST /api/parse
  participant ST as Supabase Storage
  participant GM as Gemini 2.5 Flash
  UI->>API: { storagePath } or multipart file (memory mode)
  API->>ST: download(techpacks/storagePath)
  API->>API: validate %PDF magic bytes and size
  API->>GM: generateContent(prompt + PDF, JSON schema)
  GM-->>API: JSON text
  API->>API: JSON.parse, coerceDeep, zod safeParse
  alt invalid
    API->>GM: repair request (errors + previous JSON), text only
    GM-->>API: JSON text
  end
  API->>API: normalizeTechPack, createStyleFromTechPack
  API-->>UI: { styleId, source, gapSummary, fobPerPc }
```

### 12.2 Exact SDK usage

```ts
import 'server-only';
import { GoogleGenAI, createPartFromUri } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
const INLINE_LIMIT_BYTES = 15 * 1024 * 1024; // base64 inflates ~33%; Gemini request cap is 20 MB

async function pdfPart(bytes: Uint8Array) {
  if (bytes.byteLength <= INLINE_LIMIT_BYTES) {
    return { inlineData: { mimeType: 'application/pdf', data: Buffer.from(bytes).toString('base64') } };
  }
  const file = await ai.files.upload({ file: new Blob([bytes], { type: 'application/pdf' }), config: { mimeType: 'application/pdf' } });
  // poll until ACTIVE (max 20 s, every 1 s); throw GEMINI_ERROR if FAILED/timeout
  let f = file;
  for (let i = 0; i < 20 && f.state === 'PROCESSING'; i++) { await sleep(1000); f = await ai.files.get({ name: file.name! }); }
  if (f.state !== 'ACTIVE') throw new AppError('GEMINI_ERROR', 'Gemini could not process the PDF file');
  return createPartFromUri(f.uri!, f.mimeType!);
}

const response = await ai.models.generateContent({
  model: env.GEMINI_MODEL,                          // 'gemini-2.5-flash'
  contents: [{ role: 'user', parts: [{ text: USER_PROMPT }, await pdfPart(bytes)] }],
  config: {
    systemInstruction: SYSTEM_PROMPT,
    temperature: 0.1,
    maxOutputTokens: 16384,
    responseMimeType: 'application/json',
    responseJsonSchema: GEMINI_JSON_SCHEMA,         // §12.3
    thinkingConfig: { thinkingBudget: 2048 },
    abortSignal: controller.signal,                 // 55 s timeout
  },
});
const text = response.text; // string | undefined → undefined ⇒ GEMINI_ERROR "Empty response"
```

### 12.3 JSON schema for Gemini

```ts
const raw = z.toJSONSchema(GeminiTechPackSchema);      // zod v4
export const GEMINI_JSON_SCHEMA = stripUnsupported(raw); // removes "$schema", "$id", "additionalProperties"
```

**Schema-rejection fallback:** if Gemini returns HTTP 400 `INVALID_ARGUMENT` mentioning the schema, retry once **without** `responseJsonSchema` (keep `responseMimeType: 'application/json'`) and append to the user prompt: `"Return JSON exactly matching this TypeScript shape:\n" + TECHPACK_SHAPE_TEXT` (a hand-written TS-like outline string exported from `prompts/techpack-extraction.ts`).

### 12.4 Prompts — `src/lib/prompts/techpack-extraction.ts`

`SYSTEM_PROMPT` (exact):

```text
You are a senior apparel merchandising analyst for a Bangladesh RMG export factory. You read buyer tech packs (PDF) and transcribe them into structured JSON.

STRICT RULES:
1. Transcribe only what is explicitly printed in the document. NEVER estimate, infer, calculate, convert units, or fill gaps with industry norms.
2. If a value is not explicitly present, return null (or [] for lists). A missing value is useful information — do not hide it.
3. Copy numbers exactly as printed (e.g. 240, 23.5). Do not convert inches to cm or oz to GSM. Record the unit in the matching unit field.
4. garmentType: "knit" if the main fabric is a knitted construction (jersey, piqué, interlock, rib, fleece, terry); "woven" otherwise.
5. Measurement chart: map each point of measure to the closest key from the allowed list. Use "half_chest" for "1/2 chest"/"chest width"; use "chest_circumference" only when the chart explicitly says circumference/full. If unsure, use "other". Copy every size column.
6. Pantone codes: copy exactly (e.g. "19-4013 TCX"). shadeDepth must be null unless the document states it.
7. Trims: one entry per distinct trim. Put the printed size (ligne, zipper length, label size, thread tex/ticket) in "size"; null if not printed.
8. Seams: only list seams/stitch types the document specifies. lengths are usually not printed → null.
9. sourcePage: the 1-based PDF page where the value appears; null if unknown.
10. Output must be a single JSON object that validates against the provided schema. No prose, no markdown.
```

`USER_PROMPT` (exact):

```text
Extract the complete tech pack into the JSON schema. Pay special attention to: fabric GSM and composition, usable width, shrinkage %, Pantone codes per colourway, size breakdown / order quantities per colour and size, trims (button ligne, zipper, labels, thread), wash/print/embroidery details, packing instructions (pcs per carton, solid/assorted ratio), testing standard, and sample requirements. Remember: null for anything not explicitly printed.
```

`REPAIR_PROMPT(issues, previousJson)`:

```text
The JSON you produced failed validation. Fix ONLY the listed problems, keep every other value unchanged, and keep nulls as nulls. Return the full corrected JSON object only.
Validation issues:
{issues: one per line as "path: message"}
Previous JSON:
{previousJson}
```

### 12.5 Post-processing — `src/lib/techpack-normalizer.ts` (pure)

`coerceDeep(raw)`: walk the object; for keys in `NUMERIC_KEYS = ['gsm','usableWidth','orderQty','totalQty','qty','tolerance','value','quantityPerGarment','length','stitchCount','colors','pcsPerPolybag','pcsPerCarton','lengthPct','widthPct','pageCount']`, if value is a string → `parseMeasurement()` (handles `"240 gsm"`, `"5%"`, `"23 1/2"`); `qty`, `totalQty`, `orderQty`, `pcsPerCarton`, `stitchCount` → `Math.round`. Unknown enum strings → lowercased + spaces→`_`; if still invalid → `'other'` (for enums that contain `'other'`) or `null`.

`normalizeTechPack(gemini: GeminiTechPack): ExtractedTechPack`:
1. Convert `points[].values` array → record `{ [size]: value }`.
2. Sizes: uppercase, trim, apply `SIZE_ALIASES`, dedupe, sort by `SIZE_ORDER` (numeric sizes like "30","32" sort numerically, after alpha sizes if mixed).
3. `baseSize`: keep if in `sizes`; else `sizes[Math.floor((sizes.length - 1) / 2)]` (middle; for 5 sizes → index 2).
4. Halve circumference keys into half-keys **only when the half-key is absent** (adds a new point with key `half_chest` etc., `description` suffixed "(derived ÷2)"). This is deterministic code arithmetic, allowed.
5. `usableWidth` and seam `length` → cm (`toCm`), set unit `'cm'`.
6. Colourways: `shadeDepth = deriveShadeDepth()` (§8.4); `orderQty` null → sum of breakdown rows for that colourway (if any).
7. `orderQuantities.totalQty` null → sum of breakdown; if breakdown empty and colourway qtys exist → sum of colourway qty.
8. Trim strings trimmed; button `size` normalized: `/(\d{2})\s*(l|ligne|lignes)\b/i` → `"18L"`.
9. Final `ExtractedTechPackSchema.parse()` (throws → `EXTRACTION_INVALID`).

`parseTechPack(bytes)` returns `{ techPack, model, ms, attempts, usedSchemaFallback }`. Errors are thrown as `AppError` with codes in §14.1.

---

## 13. Data Layer — Repository Pattern

### 13.1 Interface — `src/lib/repo/types.ts`

```ts
export interface StyleListItem {
  id: string; styleNo: string; buyer: string | null; styleName: string | null; garmentType: GarmentType;
  productCategory: ProductCategory; status: StyleStatus; orderQty: number | null; fobPerPc: number | null;
  criticalGapCount: number; warningGapCount: number; isProvisional: boolean; createdAt: string; updatedAt: string;
}

export interface Repo {
  readonly kind: 'supabase' | 'memory';
  // styles
  listStyles(opts?: { limit?: number; status?: StyleStatus; search?: string }): Promise<StyleListItem[]>;
  getStyle(id: string): Promise<StyleRecord | null>;
  createStyle(data: Omit<StyleRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<StyleRecord>;
  updateStyle(id: string, patch: Partial<Omit<StyleRecord, 'id' | 'createdAt'>>, expectedUpdatedAt?: string): Promise<StyleRecord>; // throws CONFLICT
  deleteStyle(id: string): Promise<void>;
  // reference data
  listRates(opts?: { activeOnly?: boolean }): Promise<RateCardRecord[]>;
  createRate(data: RateCardInput): Promise<RateCardRecord>;
  updateRate(id: string, patch: Partial<RateCardInput>): Promise<RateCardRecord>;
  deleteRate(id: string): Promise<void>;
  listContacts(opts?: { activeOnly?: boolean }): Promise<ContactRecord[]>;
  createContact(data: ContactInput): Promise<ContactRecord>;
  updateContact(id: string, patch: Partial<ContactInput>): Promise<ContactRecord>;
  deleteContact(id: string): Promise<void>;
  listChecklist(): Promise<ChecklistItem[]>;
  // audit
  appendLog(entry: Omit<AuditLogRecord, 'id' | 'createdAt'>): Promise<AuditLogRecord>; // throws DUPLICATE on idempotency_key conflict
  findLogByIdempotencyKey(key: string): Promise<AuditLogRecord | null>;
  listLogs(styleId: string): Promise<AuditLogRecord[]>;   // newest first
  countDispatchesSince(iso: string): Promise<number>;     // event_type='dispatch_attempt' AND status IN ('sent','simulated')
  // files
  createSignedUploadUrl(bucket: 'techpacks', path: string): Promise<{ path: string; token: string; signedUrl: string } | null>;
  createSignedUrl(bucket: 'techpacks' | 'costing-sheets', path: string, expiresInSec: number): Promise<string | null>;
  uploadFile(bucket: 'techpacks' | 'costing-sheets', path: string, data: Uint8Array, contentType: string): Promise<string | null>;
  downloadFile(bucket: 'techpacks' | 'costing-sheets', path: string): Promise<Uint8Array | null>;
}
```

### 13.2 `getRepo()` — `src/lib/repo/index.ts`

`getCapabilities().supabase ? new SupabaseRepo(adminClient) : MemoryRepo.instance()`. Cache the instance in module scope.

### 13.3 SupabaseRepo

- Uses `createClient(URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })` (bypasses RLS; never sent to browser).
- `listStyles` selects only list columns (NOT `extracted_data`, `costing_result`) for performance; `isProvisional` from `costing_result->>isProvisional` via `select('..., costing_result->isProvisional')`.
- `updateStyle` with `expectedUpdatedAt`: `.update(patch).eq('id', id).eq('updated_at', expectedUpdatedAt).select().single()`; zero rows → `CONFLICT`.
- `appendLog` unique violation (Postgres `23505`) → throws `AppError('DUPLICATE')`.
- Storage paths: techpacks `techpacks/{yyyy}/{mm}/{uuid}-{slug(fileName)}.pdf`; costing sheets `{styleId}/{fileName}.xlsx` (upsert true).

### 13.4 MemoryRepo (Local Demo Mode)

- Single store on `globalThis.__MERCHFLOW_MEMORY__` (survives Next.js dev HMR and is shared between RSC and route-handler bundles in the same Node process):

```ts
interface MemoryStore {
  styles: Map<string, StyleRecord>;
  rates: RateCardRecord[];        // initialised from SEED_RATE_CARDS
  contacts: ContactRecord[];      // from SEED_CONTACTS
  checklist: ChecklistItem[];     // from SEED_CHECKLIST
  logs: AuditLogRecord[];
  files: Map<string, { bytes: Uint8Array; contentType: string }>; // max 5 entries, evict oldest
}
```

- IDs via `crypto.randomUUID()` (global Web Crypto). Timestamps `new Date().toISOString()`.
- `createSignedUploadUrl` returns `null` (client then uses multipart to `/api/parse`).
- `createSignedUrl('techpacks', path)` returns `/api/styles/{styleId}/techpack-file` (route streams from `files`); requires the path → styleId map (store `styleId` on file entry).
- `seed-data.ts` MUST mirror `02-database-schema.sql` seed rows exactly (same keys, prices, contacts, checklist). Phase 3 adds a test comparing counts and a few prices.
- Data is lost on server restart: Topbar demo pill tooltip says so.

---

## 14. API Route Contracts

### 14.1 Envelope, errors, helpers — `src/lib/api.ts`

```ts
type ApiOk<T> = { ok: true; data: T; notice?: string };
type ApiErr = { ok: false; error: { code: ErrorCode; message: string; details?: unknown } };
export type ApiResponse<T> = ApiOk<T> | ApiErr;

export type ErrorCode =
  | 'VALIDATION_ERROR'        // 400 zod failure (details = issues)
  | 'INVALID_FILE'            // 400 not a PDF / empty
  | 'PAYLOAD_TOO_LARGE'       // 413 > 25 MB
  | 'NOT_FOUND'               // 404
  | 'CONFLICT'                // 409 stale expectedUpdatedAt
  | 'DUPLICATE'               // 409 idempotency
  | 'DISPATCH_NOT_CONFIGURED' // 409 live mode without credentials
  | 'EXTRACTION_INVALID'      // 422 Gemini JSON failed validation after repair
  | 'RATE_LIMITED'            // 429 Gemini quota (details.retryAfterSec)
  | 'GEMINI_ERROR'            // 502 upstream failure/timeout
  | 'STORAGE_ERROR'           // 502 Supabase storage
  | 'DB_ERROR'                // 500
  | 'INTERNAL';               // 500

export class AppError extends Error { constructor(public code: ErrorCode, message: string, public details?: unknown) { super(message); } }
export const ok = <T>(data: T, init?: { status?: number; notice?: string }) => Response.json({ ok: true, data, ...(init?.notice ? { notice: init.notice } : {}) }, { status: init?.status ?? 200 });
export const fail = (code: ErrorCode, message: string, details?: unknown) => Response.json({ ok: false, error: { code, message, details } }, { status: STATUS_BY_CODE[code] });
/** Wraps a handler: catches AppError → fail(); ZodError → VALIDATION_ERROR; anything else → INTERNAL (logs console.error with route name). */
export function handle<C>(name: string, fn: (req: Request, ctx: C) => Promise<Response>): (req: Request, ctx: C) => Promise<Response>;
```

Client wrapper `src/lib/api-client.ts`: `apiFetch<T>(url, init) → Promise<T>`; throws `ApiClientError { code, message, details }` on `ok:false` or network error (code `NETWORK`). UI shows `toast.error(message)` with code-specific copy (UI spec §8).

Route handler signature (Next.js 15):

```ts
export const runtime = 'nodejs';
export const GET = handle('styles.get', async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  ...
});
```

### 14.2 Route table

| # | Method & Path | Purpose |
|---|---|---|
| 1 | `GET /api/health` | Capabilities & mode |
| 2 | `GET /api/dashboard` | KPIs + recent styles |
| 3 | `POST /api/upload/sign` | Signed upload URL (Supabase) |
| 4 | `POST /api/parse` | Extract PDF → create style |
| 5 | `POST /api/demo` | Create demo style |
| 6 | `GET /api/checklists` | Active checklist |
| 7 | `GET /api/styles` | List styles |
| 8 | `GET /api/styles/[id]` | Full style |
| 9 | `PATCH /api/styles/[id]` | Overrides / params / drafts → recompute |
| 10 | `DELETE /api/styles/[id]` | Delete style (+ logs cascade) |
| 11 | `GET /api/styles/[id]/techpack-url` | Signed preview URL |
| 12 | `GET /api/styles/[id]/techpack-file` | Stream PDF (memory mode only) |
| 13 | `POST /api/styles/[id]/buyer-email` | Regenerate / AI-polish buyer email |
| 14 | `GET /api/styles/[id]/costing-sheet` | Download `.xlsx` |
| 15 | `GET /api/styles/[id]/departments` | Rebuild 6 payloads (no persist) |
| 16 | `POST /api/styles/[id]/dispatch` | Send one department |
| 17 | `GET /api/styles/[id]/logs` | Audit timeline |
| 18 | `GET, POST /api/rates` | List / create rate |
| 19 | `PATCH, DELETE /api/rates/[id]` | Update / delete rate |
| 20 | `GET, POST /api/contacts` | List / create contact |
| 21 | `PATCH, DELETE /api/contacts/[id]` | Update / delete contact |

### 14.3 Contracts

**1. `GET /api/health`** → `200`
```json
{ "ok": true, "data": { "capabilities": { "supabase": false, "gemini": false, "smtp": false, "whatsapp": false, "liveDispatchAvailable": false, "demoMode": true }, "dispatchDefaultMode": "simulation", "model": "gemini-2.5-flash", "version": "1.0.0" } }
```

**2. `GET /api/dashboard`** → `200`
```json
{ "ok": true, "data": {
  "kpis": { "totalStyles": 4, "avgFobPerPc": 3.6912, "openCriticalGaps": 2, "dispatches7d": 11 },
  "recent": [ /* StyleListItem[] max 8, newest first */ ] } }
```
`avgFobPerPc` = mean of non-null `fobPerPc` over non-archived styles, `null` if none.

**3. `POST /api/upload/sign`**
Request: `{ "fileName": "NW-PL-2611.pdf", "sizeBytes": 4823112, "contentType": "application/pdf" }`
Validation: `contentType === 'application/pdf'`, `0 < sizeBytes ≤ 26_214_400`, `fileName` ≤ 200 chars.
Response (Supabase): `{ "ok": true, "data": { "mode": "supabase", "path": "2026/12/7f3c…-nw-pl-2611.pdf", "token": "…", "signedUrl": "https://…" } }`
Response (memory): `{ "ok": true, "data": { "mode": "local" } }` → client posts multipart to `/api/parse`.
Errors: `400 VALIDATION_ERROR`, `413 PAYLOAD_TOO_LARGE`, `502 STORAGE_ERROR`.

Client upload (Supabase mode): `supabaseBrowser.storage.from('techpacks').uploadToSignedUrl(path, token, file, { contentType: 'application/pdf' })`. This bypasses the 4.5 MB serverless request-body limit.

**4. `POST /api/parse`** (`maxDuration = 60`)
Request A (Supabase): `Content-Type: application/json` → `{ "storagePath": "2026/12/…pdf", "fileName": "NW-PL-2611.pdf" }`
Request B (memory): `multipart/form-data` with field `file` (PDF).
Server steps: get bytes → check `bytes[0..4] === '%PDF-'` (else `INVALID_FILE`) → size ≤ 25 MB → if `!gemini` use `DEMO_TECHPACK` (notice) → else `parseTechPack` → `createStyleFromTechPack()` → logs `style_created` + `extraction_completed` (or `extraction_fallback`).
Response `201`:
```json
{ "ok": true, "notice": "Gemini API key not configured — showing demo extraction.",
  "data": { "styleId": "uuid", "source": "gemini", "extractionMs": 18234,
            "gapSummary": { "critical": 1, "warning": 2 }, "fobPerPc": 3.716029, "isProvisional": true } }
```
`source ∈ 'gemini' | 'demo-fallback'`. Errors: `400 INVALID_FILE`, `413`, `422 EXTRACTION_INVALID` (details = zod issues, first 20), `429 RATE_LIMITED`, `502 GEMINI_ERROR | STORAGE_ERROR`.

**5. `POST /api/demo`** — Request: `{}`. Creates a style from `DEMO_TECHPACK` (`source: 'demo'`, `techpackPath: null`, `techpackFileName: 'NW-PL-2611_TechPack_v2.1.pdf'`). Response `201` `{ "ok": true, "data": { "styleId": "uuid" } }`. Always succeeds in both repo modes (each click creates a new style).

**6. `GET /api/checklists`** → `{ ok, data: ChecklistItem[] }` (active, ordered by `sortOrder`).

**7. `GET /api/styles?status=&search=&limit=`** → `{ ok, data: StyleListItem[] }`. `search` matches styleNo/buyer/styleName case-insensitively (`ilike`). `limit` default 50, max 200.

**8. `GET /api/styles/[id]`** → `{ ok, data: StyleRecord }` | `404 NOT_FOUND`.

**9. `PATCH /api/styles/[id]`**
Request (all keys optional; at least one required):
```json
{
  "expectedUpdatedAt": "2026-12-20T07:01:22.120Z",
  "overrides": { "shrinkage": { "value": { "lengthPct": 3, "widthPct": 3 }, "note": "Buyer confirmed by phone" }, "button_ligne": null },
  "missingFieldFlags": { "packing_ratio": { "includeInBuyerEmail": false } },
  "params": { "marginPct": 10, "knit": { "processLossPct": 12 } },
  "refreshRates": false,
  "buyerEmail": { "subject": "…", "bodyText": "…", "edited": true },
  "departmentDrafts": [ /* DepartmentPayload[] (6) */ ],
  "status": "reviewed"
}
```
Rules:
- `overrides[key] = null` clears that override. Each override value is validated with `OverrideValueSchemas[inputType]` of the checklist item (unknown key → `400`).
- `params` is deep-merged into existing params, then the full object validated with `CostingParamsSchema`.
- `refreshRates: true` → new `rateSnapshot` from current active rate cards; log `rates_refreshed`.
- Server recompute order: `detectGaps` → `buildCostingInput` → `computeCosting` → buyer email (unless `buyerEmail.edited`) → `buildDepartmentPayloads(previous)` → derived columns (`fobPerPc`, gap counts, `orderQty`) → persist.
- Logs: one `override_applied` / `override_cleared` per changed key (metadata `{ fieldKey, value }`), one `params_updated` (metadata = changed paths) — debounced on client so this is ≤ 1 per 600 ms.
Response `200` `{ ok, data: StyleRecord }`. Errors: `400`, `404`, `409 CONFLICT` (client reloads style & shows toast "This style was updated elsewhere — reloaded").

**10. `DELETE /api/styles/[id]`** → `200 { ok, data: { id } }`. Also deletes the storage objects (best effort; failures logged, not surfaced).

**11. `GET /api/styles/[id]/techpack-url`** → `{ ok, data: { url: string | null, expiresInSec: 3600 } }`. `url = null` for demo styles (UI shows Digital Spec Sheet).

**12. `GET /api/styles/[id]/techpack-file`** → `application/pdf` stream, `Content-Disposition: inline`. `404` if not in memory.

**13. `POST /api/styles/[id]/buyer-email`** — Request `{ "polish": false }`. Returns `{ ok, data: { subject, bodyText, polished: boolean } }` and persists it as `buyerEmail` (`edited: false` unless polished → `edited: true`). Logs `buyer_email_drafted`. If `polish` and `!gemini` → returns deterministic draft with `notice: "AI polish unavailable — Gemini key not configured"`.

**14. `GET /api/styles/[id]/costing-sheet`** (`maxDuration = 30`) → binary
Headers: `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="MerchFlow_NW-PL-2611_FOB_20261220.xlsx"`, `Cache-Control: no-store`. If Supabase: also upload to `costing-sheets/{styleId}/…` and store `costingSheetPath` (failure is logged, download still succeeds). Logs `costing_exported`. If costing is blocked → `409 VALIDATION_ERROR` "Costing blocked: {blockers}".

**15. `GET /api/styles/[id]/departments`** → `{ ok, data: DepartmentPayload[] }` (regenerated, respecting edited drafts; not persisted).

**16. `POST /api/styles/[id]/dispatch`** (`maxDuration = 30`) — body `DispatchRequest` (§6.5). See §15 for logic. Response `200 { ok, data: DispatchResult }` (partial/failed channels are reported inside `data`, HTTP stays 200). Errors: `400`, `404`, `409 DISPATCH_NOT_CONFIGURED`.

**17. `GET /api/styles/[id]/logs`** → `{ ok, data: AuditLogRecord[] }` newest first, max 500.

**18–19. Rates**
- `GET /api/rates?activeOnly=true` → `RateCardRecord[]` ordered by `category, item_name`.
- `POST /api/rates` body `RateCardInput = { rateKey: /^[a-z0-9_]{3,64}$/, category, itemName (1–120), description?, garmentType, unit, unitPrice (0–100000, ≤4 dp), supplier?, isActive?, notes? }` → `201`. Duplicate `rateKey` → `409 DUPLICATE`.
- `PATCH /api/rates/[id]` partial `RateCardInput` (rateKey immutable — `400` if present & different).
- `DELETE /api/rates/[id]` → soft-delete: sets `isActive=false` (rows referenced by snapshots must remain resolvable historically). Response `{ id, isActive: false }`.

**20–21. Contacts**
- `ContactInput = { department, contactName (1–80), designation?, email? (email), whatsappE164? (/^[1-9]\d{7,14}$/), prefersEmail, prefersWhatsapp, isPrimary, isActive }` with refinement: `prefersEmail ⇒ email` and `prefersWhatsapp ⇒ whatsappE164`.
- UI accepts "+880 1711-000001" and strips to digits before sending.
- Setting `isPrimary=true` un-sets other primaries of that department (transaction in SupabaseRepo via two updates; DB unique partial index enforces).
- `DELETE` is a hard delete.

### 14.4 Server pipeline helpers — `src/lib/style-pipeline.ts`

```ts
export async function createStyleFromTechPack(tp: ExtractedTechPack, meta: { source: 'upload' | 'demo'; techpackPath: string | null; techpackFileName: string | null; extractionModel: string | null; extractionMs: number | null }): Promise<StyleRecord>;
export async function recomputeAndSave(style: StyleRecord, changes: StylePatch): Promise<StyleRecord>;
export function deriveColumns(style: StyleRecord): Pick<StyleRecord, 'fobPerPc' | 'orderQty' | 'criticalGapCount' | 'warningGapCount' | 'styleNo' | 'buyer' | 'styleName' | 'season' | 'garmentType' | 'productCategory'>;
```

`createStyleFromTechPack` order: `repo.listRates({activeOnly:true})`, `repo.listChecklist()`, `repo.listContacts({activeOnly:true})` (parallel) → `snapshotRates` → `createDefaultCostingParams` → `detectGaps(tp, checklist, {})` → `buildCostingInput` → `computeCosting` → `buildBuyerEmail` → `buildDepartmentPayloads` → `repo.createStyle({ status: 'extracted', … })`.

`styleNo` null → `UNSET-{yyyyMMdd}-{4 uppercase base36 chars}`.

Status transitions: `extracted → reviewed` (any successful PATCH with overrides/params, or explicit), `→ dispatched` (all approved departments succeeded in one batch), `→ partially_dispatched` (≥1 failed), manual `→ archived`. Each change logs `style_status_changed`.

---

## 15. Dispatch Engine — `src/lib/dispatch.ts` (server-only)

### 15.1 Orchestration (client-driven, sequential)

1. User clicks **Approve & Dispatch All** → confirm dialog → client generates `batchId = crypto.randomUUID()`.
2. Client iterates approved departments **in DEPARTMENTS order**, one `POST /api/styles/[id]/dispatch` at a time (await each), updating card state `queued → sending → sent|simulated|partial|failed`. This produces the sequential status animation and avoids serverless timeouts.
3. After the loop the client `PATCH`es `status` (`dispatched` or `partially_dispatched`) and refreshes logs.
4. "Retry failed" button on a card re-sends only failed channels with the **same** `batchId` (idempotency skips already-sent recipients).

### 15.2 Server logic for one request

```text
validate DispatchRequest; load style (404)
if mode==='live': for each requested channel, require capability (smtp / whatsapp) else 409 DISPATCH_NOT_CONFIGURED
results = []
for channel in channels (email first, then whatsapp):
  recipients = channel==='email' ? req.recipients.email : req.recipients.whatsapp
  if recipients empty → results.push({channel, recipient:'—', status:'failed', error:'No recipients'}) ; continue
  for recipient in recipients (sequential):
    key = `${batchId}:${department}:${channel}:${recipient}`
    existing = repo.findLogByIdempotencyKey(key)
    if existing && existing.status in ('sent','simulated') → push {…existing, deduplicated:true}; continue
    if mode==='simulation': await sleep(randomInt(600, 1200)); providerMessageId = `sim_${uuid}`; status='simulated'
    else: try sendEmail/sendWhatsApp → status='sent' catch e → status='failed', error=mapProviderError(e)
    repo.appendLog({ styleId, batchId, eventType:'dispatch_attempt', department, channel, mode, recipient,
                     subject, messagePreview: first 280 chars of (email ? bodyText : whatsappText),
                     status, providerMessageId, errorMessage, idempotencyKey: key, metadata: { deptTitle } })
       (a previous FAILED log with the same key is replaced: delete-then-insert, or the key for retries is suffixed `:r{n}`)
overall = all simulated → 'simulated' | all sent → 'sent' | none ok → 'failed' | else 'partial'
return DispatchResult
```

> **Retry key rule (choose this, no ambiguity):** failed attempts are logged with `idempotencyKey = null` and `metadata.attemptKey = key`; only successful (`sent`/`simulated`) attempts store `idempotencyKey = key`. Thus the unique index only guards against double-*successful* sends, and every failed attempt stays in the audit trail.

### 15.3 Email (Nodemailer + Gmail SMTP)

```ts
const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_APP_PASSWORD },
  pool: true, maxConnections: 2,
}); // module-level singleton, created lazily
await transporter.sendMail({
  from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_USER}>`,
  to: recipient,                    // one recipient per send (per-recipient status & idempotency)
  subject, text: bodyText, html: bodyHtml,
  headers: { 'X-MerchFlow-Batch': batchId, 'X-MerchFlow-Dept': department },
});
```
Error mapping: `EAUTH` → "Gmail rejected credentials — use a 16-character App Password"; `ECONNECTION`/`ETIMEDOUT` → "SMTP connection failed"; else `e.message` (truncated 300).

**HTML safety:** user-edited `bodyText` is HTML-escaped (`& < > " '`) before conversion to `<p>` blocks. Tables are built from engine data (also escaped).

### 15.4 WhatsApp (Meta Cloud API)

Endpoint: `POST https://graph.facebook.com/{WHATSAPP_API_VERSION}/{WHATSAPP_PHONE_NUMBER_ID}/messages`, header `Authorization: Bearer {WHATSAPP_ACCESS_TOKEN}`, JSON.

- **Template mode** (when `WHATSAPP_TEMPLATE_NAME` set — required for business-initiated messages outside the 24-hour customer-service window):
```json
{ "messaging_product": "whatsapp", "to": "8801711000001", "type": "template",
  "template": { "name": "merchflow_dispatch", "language": { "code": "en" },
    "components": [ { "type": "body", "parameters": [
      { "type": "text", "text": "Knitting & Dyeing" },
      { "type": "text", "text": "NW-PL-2611 (Nordwind Apparel GmbH)" },
      { "type": "text", "text": "Grey booking 2,214 kg (Navy 1,328, White 886); rib 235 kg. Provisional - awaiting buyer confirmation." } ] } ] } }
```
  Template to create in Meta Business Manager (category *Utility*), body: `MerchFlow AI update for {{1}}: Style {{2}}. {{3}} Full details have been sent to your email.`
  Parameter sanitation (Meta rejects newlines/tabs and >4 consecutive spaces in params): replace `\s+` with single space, strip `*`, max 1024 chars (param 3 is built from first 3 summary items joined by "; ").
- **Text mode** (no template configured; only works if the recipient messaged the business number within 24 h):
```json
{ "messaging_product": "whatsapp", "to": "8801711000001", "type": "text", "text": { "preview_url": false, "body": "<whatsappText>" } }
```
- Success → `messages[0].id` as `providerMessageId`. Status "sent" means *accepted by Meta*, not delivered (delivery webhooks are out of scope; the UI tooltip says "Accepted by WhatsApp Cloud API").
- Error mapping by `error.code`: `131047` → "Outside 24-hour window — configure WHATSAPP_TEMPLATE_NAME"; `131030` → "Recipient not in allowed list (test number allows 5 verified numbers)"; `190` → "Access token expired — generate a new token"; `132001` → "Template not found or not approved"; `100` → "Invalid parameter: {message}"; network → "WhatsApp API unreachable". Timeout 15 s via AbortController.

---

## 16. Excel FOB Costing Sheet — `src/lib/excel-export.ts` (server-only)

`buildCostingWorkbook(style: StyleRecord, factoryName: string): Promise<Buffer>` using `exceljs`.

Workbook props: `creator = 'MerchFlow AI'`, `created = now`. Global font: Calibri 10. All money cells number format `"$"#,##0.0000` (per pc) / `"$"#,##0.00` (per dz & totals); kg `0.000 "kg"`; yards `0.00 "yd"`; percent cells store the fraction with format `0.0%`; integers `#,##0`.

| Sheet | Content |
|---|---|
| **1. FOB Summary** | Rows 1–2: title "FOB COSTING SHEET" (16 pt bold, ink `#0F172A`) + factory name; row 4–10 key/value block: Buyer, Style No, Style Name, Season, Garment Type, Order Qty, Base Size, Costed On, Rate Snapshot date. If provisional: merged row 12 amber fill `#FEF3C7`, text `PROVISIONAL – assumptions in use: …`. Table (row 14+): `Cost Head | $/dz | $/pc | % of FOB` for Fabric, Trims (incl. thread & carton), Wash/Print/Emb, CM, **Subtotal**, Commercial (x%), **Total Cost**, Margin (x%), **FOB**. FOB row: fill `#EEF2FF`, bold, top border medium. Row after: Total Order Value. |
| **2. Fabric Consumption** | Knit: component table `Component | Fabric | Pcs | L (cm) | W (cm) | Area (cm²)` (with SF note), then per fabric `GSM | Net kg/dz | Wastage % | Finished kg/dz | Process loss % | Grey kg/dz | $/kg | $/dz`. Woven: pieces table in inches + mode/efficiency/width + yd/dz rows. |
| **3. Trims BOM** | `Item | Category | Spec/Size | Cons/pc | Unit price | Purchase unit | Wastage % | Cost/pc | Bulk qty (pcs) | Purchase qty`; then Thread block and Carton block. |
| **4. Bulk Booking** | Fabric booking by colour (kg or yd), thread cones by colour, cartons by colour, size-colour quantity matrix. |
| **5. Formula Trace** | `Step | Formula | Substituted | Result | Unit` straight from `costing.trace`. |
| **6. Open Gaps** | `Field | Severity | Status | Fallback used | Override value`. |

Styling rules: header rows fill `#0F172A` with white bold text; zebra fill `#F8FAFC` on even data rows; thin borders `#E2E8F0`; freeze panes below header in tables; column widths set explicitly (min 10, labels 34); print setup landscape, fit to width. File name: `MerchFlow_{slug(styleNo)}_FOB_{yyyyMMdd}.xlsx` (`slug` keeps `[A-Za-z0-9-_]`).

Return value: `Buffer.from(await workbook.xlsx.writeBuffer())`; route responds `new Response(buffer, { headers })`.

---

## 17. Demo Payload — "Try Demo Knit Tech Pack" (`src/lib/demo-data.ts`)

`DEMO_TECHPACK` MUST match `ExtractedTechPackSchema` (post-normalisation shape, ready for `createStyleFromTechPack`) and MUST reproduce the exact worked-example numbers in §10.1 (`FOB/dz = $44.592344`, `FOB/pc = $3.716029`, `criticalGapCount = 1`, `warningGapCount = 2`).

**Intentional missing fields (3):**
1. **`shrinkage` (`critical`):** `shrinkage.lengthPct = null`, `shrinkage.widthPct = null` → radar applies fallback `5% × 5%` (`isProvisional = true`).
2. **`button_ligne` (`warning`):** `trims[4]` (`category: 'button'`) has `size = null` → radar applies fallback `"18L"` (`button_poly_4h_18l` @ `$1.80/gross`).
3. **`packing_ratio` (`warning`):** `packing.pcsPerCarton = null`, `packing.ratioType = null`, `packing.assortmentRatio = null` → radar applies fallback `24 pcs/carton, solid`.

All other 9 checklist items in `missing_checklists` are populated (or not applicable, e.g. `zipper_spec`) so `detectGaps()` yields **only** those 3 rows.

```json
{
  "meta": {
    "buyer": "Nordwind Apparel GmbH",
    "brand": "NORDWIND",
    "styleNo": "NW-PL-2611",
    "styleName": "Men's Heavyweight Piqué Polo Shirt",
    "season": "SS27",
    "garmentType": "knit",
    "productCategory": "polo",
    "gender": "men",
    "description": "Short-sleeve heavyweight piqué polo with 2-button front placket (+1 spare), flat-knit 1x1 rib collar & sleeve cuffs, left-chest tonal compass embroidery, reinforced side vents, and bio-enzyme softener wash.",
    "techPackDate": "2026-12-08",
    "techPackVersion": "v2.1",
    "pageCount": 18
  },
  "fabrics": [
    {
      "role": "main",
      "description": "Heavyweight Single Lacoste Piqué",
      "construction": "pique",
      "composition": "100% Combed Ring-Spun Cotton",
      "yarnCount": "24/1 Ne",
      "gsm": 240,
      "usableWidth": 185,
      "usableWidthUnit": "cm",
      "widthType": "open",
      "finish": "Bio-polished, reactive dyed & compacted",
      "sourcePage": 3
    },
    {
      "role": "rib",
      "description": "1x1 Flat-Knit Collar & Sleeve Cuff Rib",
      "construction": "rib_1x1",
      "composition": "95% Combed Cotton / 5% Elastane",
      "yarnCount": "24/1 Ne + 20D",
      "gsm": 260,
      "usableWidth": 160,
      "usableWidthUnit": "cm",
      "widthType": "open",
      "finish": "Softener finish, dyed-to-match (DTM)",
      "sourcePage": 3
    }
  ],
  "colorways": [
    {
      "name": "Dark Navy",
      "code": "NVY-401",
      "pantone": "19-4013 TCX",
      "shadeDepth": "dark",
      "orderQty": 3600
    },
    {
      "name": "Bright White",
      "code": "WHT-001",
      "pantone": "11-0601 TCX",
      "shadeDepth": "light",
      "orderQty": 2400
    }
  ],
  "measurements": {
    "unit": "cm",
    "baseSize": "L",
    "sizes": ["S", "M", "L", "XL", "XXL"],
    "points": [
      {
        "key": "body_length",
        "code": "A",
        "description": "Body length from HPS to bottom hem",
        "tolerance": 1.0,
        "values": { "S": 70, "M": 72, "L": 74, "XL": 76, "XXL": 78 },
        "sourcePage": 6
      },
      {
        "key": "half_chest",
        "code": "B",
        "description": "1/2 Chest width (2.5 cm below armhole)",
        "tolerance": 1.0,
        "values": { "S": 50, "M": 53, "L": 56, "XL": 59, "XXL": 62 },
        "sourcePage": 6
      },
      {
        "key": "half_bottom",
        "code": "C",
        "description": "1/2 Bottom hem width",
        "tolerance": 1.0,
        "values": { "S": 49, "M": 52, "L": 55, "XL": 58, "XXL": 61 },
        "sourcePage": 6
      },
      {
        "key": "shoulder_width",
        "code": "D",
        "description": "Across shoulder seam to seam",
        "tolerance": 0.8,
        "values": { "S": 43, "M": 45, "L": 47, "XL": 49, "XXL": 51 },
        "sourcePage": 6
      },
      {
        "key": "sleeve_length",
        "code": "E",
        "description": "Sleeve length from shoulder point (incl. cuff)",
        "tolerance": 0.8,
        "values": { "S": 22, "M": 23, "L": 24, "XL": 25, "XXL": 26 },
        "sourcePage": 6
      },
      {
        "key": "half_bicep",
        "code": "F",
        "description": "1/2 Bicep width (perpendicular to sleeve)",
        "tolerance": 0.6,
        "values": { "S": 19, "M": 20, "L": 21, "XL": 22, "XXL": 23 },
        "sourcePage": 6
      },
      {
        "key": "half_sleeve_opening",
        "code": "G",
        "description": "1/2 Sleeve cuff opening relaxed",
        "tolerance": 0.5,
        "values": { "S": 16, "M": 17, "L": 18, "XL": 19, "XXL": 20 },
        "sourcePage": 6
      },
      {
        "key": "collar_length",
        "code": "H",
        "description": "Collar length point to point along seam",
        "tolerance": 0.8,
        "values": { "S": 39, "M": 40.5, "L": 42, "XL": 43.5, "XXL": 45 },
        "sourcePage": 7
      },
      {
        "key": "collar_height",
        "code": "I",
        "description": "Collar height at center back",
        "tolerance": 0.3,
        "values": { "S": 7, "M": 7, "L": 7, "XL": 7.5, "XXL": 7.5 },
        "sourcePage": 7
      },
      {
        "key": "cuff_height",
        "code": "J",
        "description": "Sleeve rib cuff height",
        "tolerance": 0.3,
        "values": { "S": 2.5, "M": 2.5, "L": 2.5, "XL": 2.5, "XXL": 2.5 },
        "sourcePage": 7
      },
      {
        "key": "placket_length",
        "code": "K",
        "description": "Front placket length",
        "tolerance": 0.5,
        "values": { "S": 13.5, "M": 14, "L": 14, "XL": 14.5, "XXL": 14.5 },
        "sourcePage": 7
      },
      {
        "key": "placket_width",
        "code": "L",
        "description": "Front placket finished width",
        "tolerance": 0.2,
        "values": { "S": 2.5, "M": 2.5, "L": 2.5, "XL": 2.5, "XXL": 2.5 },
        "sourcePage": 7
      },
      {
        "key": "side_vent",
        "code": "M",
        "description": "Side vent height at bottom hem",
        "tolerance": 0.3,
        "values": { "S": 4, "M": 4, "L": 4, "XL": 4.5, "XXL": 4.5 },
        "sourcePage": 7
      }
    ]
  },
  "orderQuantities": {
    "totalQty": 6000,
    "sizeRatio": "2:5:6:5:2",
    "breakdown": [
      { "colorway": "Dark Navy", "size": "S", "qty": 360 },
      { "colorway": "Dark Navy", "size": "M", "qty": 900 },
      { "colorway": "Dark Navy", "size": "L", "qty": 1080 },
      { "colorway": "Dark Navy", "size": "XL", "qty": 900 },
      { "colorway": "Dark Navy", "size": "XXL", "qty": 360 },
      { "colorway": "Bright White", "size": "S", "qty": 240 },
      { "colorway": "Bright White", "size": "M", "qty": 600 },
      { "colorway": "Bright White", "size": "L", "qty": 720 },
      { "colorway": "Bright White", "size": "XL", "qty": 600 },
      { "colorway": "Bright White", "size": "XXL", "qty": 240 }
    ],
    "shipmentDate": "2027-03-15",
    "destination": "Hamburg, Germany",
    "incoterm": "FOB Chattogram"
  },
  "trims": [
    {
      "category": "main_label",
      "name": "Nordwind Woven Damask Main Neck Label",
      "description": "High-density woven damask, center-folded, navy ground with ecru logo",
      "size": "5.0 x 2.0 cm",
      "color": "Navy / Ecru",
      "material": "100% Recycled Polyester",
      "placement": "Center back neck seam",
      "quantityPerGarment": 1,
      "sourcePage": 9
    },
    {
      "category": "care_label",
      "name": "Multi-Language Satin Wash & Care Label",
      "description": "3-leaf printed satin with fiber content, wash symbols, and RN/CA code",
      "size": "6.5 x 3.0 cm",
      "color": "White with black print",
      "material": "Polyester Satin",
      "placement": "Left inside seam, 10 cm above bottom hem",
      "quantityPerGarment": 1,
      "sourcePage": 9
    },
    {
      "category": "size_label",
      "name": "Woven Size Tab Label",
      "description": "Loop-folded woven size pip (S, M, L, XL, XXL)",
      "size": "1.5 x 2.5 cm",
      "color": "Navy / Ecru",
      "material": "100% Recycled Polyester",
      "placement": "Right edge of main neck label",
      "quantityPerGarment": 1,
      "sourcePage": 9
    },
    {
      "category": "hangtag",
      "name": "Nordwind Brand Hang Tag + Organic Cotton String",
      "description": "350 GSM FSC uncoated kraft board with debossed logo and bullet seal",
      "size": "9.0 x 5.0 cm",
      "color": "Natural Kraft",
      "material": "FSC Recycled Paper + Cotton Cord",
      "placement": "Attached through size tab at back neck",
      "quantityPerGarment": 1,
      "sourcePage": 10
    },
    {
      "category": "button",
      "name": "4-Hole DTM Engraved Polyester Button",
      "description": "Matte finish rimmed button with tonal 'NORDWIND' rim engraving",
      "size": null,
      "color": "Dyed-to-match (DTM) per colorway",
      "material": "Unsaturated Polyester Resin",
      "placement": "2 on front placket + 1 spare stitched to care label",
      "quantityPerGarment": 3,
      "sourcePage": 10
    },
    {
      "category": "polybag",
      "name": "Self-Adhesive Recycled LDPE Poly Bag",
      "description": "04-gauge clear bag with 5-language suffocation warning and air holes",
      "size": "32 x 38 cm",
      "color": "Clear",
      "material": "100% GRS Recycled LDPE",
      "placement": "Individual garment packing",
      "quantityPerGarment": 1,
      "sourcePage": 15
    },
    {
      "category": "sticker",
      "name": "EAN-13 Barcode & Size Sticker",
      "description": "Thermal adhesive barcode label showing style, color, size, EAN-13",
      "size": "4.0 x 2.5 cm",
      "color": "White / Black",
      "material": "Coated Thermal Paper",
      "placement": "Bottom-right corner of polybag exterior",
      "quantityPerGarment": 1,
      "sourcePage": 15
    },
    {
      "category": "thread",
      "name": "40/2 Spun Polyester Sewing Thread",
      "description": "Core-spun / spun polyester sewing thread, dyed-to-match shell",
      "size": "Tex 27 (40/2)",
      "color": "DTM per colorway",
      "material": "100% Spun Polyester",
      "placement": "All construction & topstitching seams",
      "quantityPerGarment": null,
      "sourcePage": 11
    },
    {
      "category": "carton",
      "name": "5-Ply Export Corrugated Master Carton",
      "description": "Bursting strength >= 14 kg/cm2, Kraft liner, nylon strapping",
      "size": "60 x 40 x 30 cm",
      "color": "Kraft Brown",
      "material": "5-Ply Corrugated Board",
      "placement": "Export master packing",
      "quantityPerGarment": null,
      "sourcePage": 15
    }
  ],
  "seams": [
    { "name": "Shoulder join", "stitchClass": "514", "length": 30, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Sleeve attach", "stitchClass": "514", "length": 100, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Side seam & underarm", "stitchClass": "514", "length": 120, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Cuff attach", "stitchClass": "514", "length": 80, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Collar attach", "stitchClass": "301", "length": 46, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Placket attach & box", "stitchClass": "301", "length": 40, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Side vent", "stitchClass": "301", "length": 16, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Back neck tape", "stitchClass": "301", "length": 20, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Label attach", "stitchClass": "301", "length": 10, "lengthUnit": "cm", "sourcePage": 11 },
    { "name": "Bottom hem", "stitchClass": "406", "length": 112, "lengthUnit": "cm", "sourcePage": 11 }
  ],
  "decorations": [
    {
      "type": "embroidery",
      "description": "Tonal Nordwind Compass Crest Direct Embroidery",
      "placement": "Left chest, centered 11 cm below HPS",
      "size": "4.5 x 4.5 cm",
      "stitchCount": 6000,
      "colors": 1,
      "sourcePage": 12
    },
    {
      "type": "wash",
      "description": "Garment Bio-Enzyme & Micro-Silicon Softener Wash",
      "placement": "Full garment post-make",
      "size": null,
      "stitchCount": null,
      "colors": null,
      "sourcePage": 13
    }
  ],
  "packing": {
    "method": "Flat-folded with acid-free tissue insert, 1 pc per individual LDPE polybag",
    "pcsPerPolybag": 1,
    "pcsPerCarton": null,
    "ratioType": null,
    "assortmentRatio": null,
    "cartonDimensions": "60 x 40 x 30 cm",
    "cartonMarking": "Nordwind Apparel GmbH, PO#, Style NW-PL-2611, Color, Size Breakdown, Net/Gross Wt, Made in Bangladesh",
    "sourcePage": 15
  },
  "shrinkage": {
    "lengthPct": null,
    "widthPct": null,
    "testMethod": null,
    "sourcePage": null
  },
  "testing": {
    "standard": "OEKO-TEX Standard 100 Class II & ISO 6330 / ISO 105-C06",
    "requirements": [
      "Colorfastness to domestic washing >= Grade 4.0 (ISO 105-C06)",
      "Colorfastness to rubbing: dry >= 4.0, wet >= 3.5 (ISO 105-X12)",
      "Spirality / torque after wash <= 3.0% (ISO 16322-2)",
      "Pilling resistance >= Grade 3.5 at 2,000 revs (ISO 12945-2)",
      "Azo dyes, formaldehyde & nickel release compliant with EU REACH Annex XVII"
    ],
    "sourcePage": 16
  },
  "sampleRequirements": [
    { "type": "Proto / Fit Sample", "qty": 2, "size": "L", "dueDate": "2027-01-05" },
    { "type": "Size Set Sample", "qty": 5, "size": "S-XXL (1 pc each)", "dueDate": "2027-01-20" },
    { "type": "Pre-Production (PP) Sample", "qty": 6, "size": "L (3 pcs per colorway, actual bulk fabric & trims)", "dueDate": "2027-02-08" }
  ],
  "notes": [
    "Placket topstitching must have sharp 90-degree bottom box stitch (3.5 cm height).",
    "Twill herringbone back-neck tape in Dark Navy on both colorways.",
    "Match piqué wale direction vertically across body, sleeves, and placket.",
    "Non-woven tear-away backing inside chest embroidery; zero puckering permitted."
  ]
}
```

---

## 18. Edge-Case Register

Every entry below MUST be handled deterministically as specified — zero unhandled throws, zero `NaN`/`Infinity` in state or UI.

| # | Scenario | Guard & Expected Behaviour |
|---|---|---|
| 1 | `.env.local` completely missing or blank | `env.ts` treats all vars as optional; `Capabilities.demoMode = true`; `MemoryRepo` seeded from `seed-data.ts` boots immediately; Topbar shows amber **Local Demo Mode** pill. |
| 2 | User uploads a non-PDF or renamed `.docx` | Both client dropzone (`accept: {'application/pdf':['.pdf']}`) and server `/api/parse` inspect first 5 magic bytes (`%PDF-`); server rejects with `400 INVALID_FILE`. |
| 3 | PDF > 15 MB (up to 25 MB max) | `gemini-parser.ts` switches from `inlineData` base64 to `ai.files.upload()` + polling (§12.2) so base64 expansion never trips Gemini's 20 MB inline request limit. Files > 25 MB rejected with `413 PAYLOAD_TOO_LARGE`. |
| 4 | Gemini returns numbers with units (`"240 gsm"`, `"23 1/2\""`, `"5%"`) | `coerceDeep` runs `parseMeasurement()` on all `NUMERIC_KEYS` before zod validation. |
| 5 | Gemini returns circumference instead of half-measurement (e.g. `chest_circumference: 112`, no `half_chest`) | `normalizeTechPack` synthesises `half_chest = 56` (`(derived ÷2)`); `costing-input-builder` also checks `half_chest ?? chest_circumference / 2`. |
| 6 | Measurement chart in inches on a knit tech pack (or cm on a woven tech pack) | `buildCostingInput` converts POMs once via `toCm` (knit) or `toIn` (woven) before component derivation. |
| 7 | Primary POMs missing (`body_length` or `half_chest` on tops; `outseam` or `half_hip` on bottoms) | `buildCostingInput` adds human-readable strings to `blockers`; `computeCosting` returns `{ blocked: true, blockers, cost: zeros }` without throwing; Costing tab displays blocking callout; Excel download returns `409`. |
| 8 | GSM missing on extracted fabric | Radar flags `fabric_gsm` (`critical`); costing uses `GSM_FALLBACKS[construction ?? 'other']`, sets `gsmIsFallback = true` and `isProvisional = true`, and surfaces warning. |
| 9 | Process loss ≥ 100%, marker efficiency = 0, usable width = 0, or `pcsPerCarton = 0` | Zod clamps user inputs (`processLossPct ≤ 40`, `markerEfficiencyPct ∈ [50,95]`, `pcsPerCarton ≥ 1`); `safeDiv()` guards every division inside `merchandising-math.ts` as a second line of defence. |
| 10 | Floating-point precision drift (`85.00000000000001` cones → `Math.ceil` giving `86`) | `ceilSafe(n)` rounds to 6 dp before `Math.ceil`, guaranteeing `85`. |
| 11 | Order quantity missing or `0` | Per-piece and per-dozen FOB still compute normally; all bulk booking/trim quantities evaluate to `0` with warning `"Order quantity unknown — bulk quantities are zero"`. |
| 12 | Assorted carton ratio doesn't match `pcsPerCarton` (e.g. `2:5:6:5:2` with `24 pcs/ctn`) | `OverrideValueSchemas.ratio` refinement rejects it inline with `"Assortment ratio must sum to pcs per carton"`. |
| 13 | User edits a department's email/WhatsApp text, then changes wastage % in Costing tab | `DepartmentPayload.edited === true` preserves user-written `subject`, `bodyText`, `whatsappText`, `recipients`, `channels`, and `approved`, while refreshing structured `tables` and `warnings`; card shows `"Custom message — Reset to auto"` link. |
| 14 | Double-click or network retry on **Approve & Dispatch All** | Client disables CTA while dispatching and passes `batchId`; server checks `idempotency_key = "${batchId}:${department}:${channel}:${recipient}"` and skips already-sent recipients (`deduplicated: true`). Failed attempts leave `idempotency_key = null` so **"Retry failed"** with the same `batchId` re-attempts only failed recipients. |
| 15 | Live WhatsApp dispatch outside Meta's 24-hour customer window | When `WHATSAPP_TEMPLATE_NAME` is set, sends pre-approved template payload (sanitising newlines/tabs); otherwise maps Graph error `131047` to actionable message `"Outside 24-hour window — configure WHATSAPP_TEMPLATE_NAME"`. |
| 16 | Two browser tabs editing the same style | `PATCH /api/styles/[id]` checks `expectedUpdatedAt`; stale writes return `409 CONFLICT`, prompting the client to reload fresh state. |
| 17 | Global Rate Card price edited after styles already exist | Existing styles retain their `costingParams.rateSnapshot`; Costing tab shows snapshot timestamp + **"Refresh rates"** button (`PATCH { refreshRates: true }`). |

---

## 19. Security & Free-Tier Constraints

1. **Secrets isolation:** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `SMTP_APP_PASSWORD`, and `WHATSAPP_ACCESS_TOKEN` live only in server modules guarded by `import 'server-only'`. Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are exposed to the browser (solely for `uploadToSignedUrl`).
2. **Commercial confidentiality by construction:** `buyer-email.ts` and `department-splitter.ts` never receive or emit unit prices, CM, commercial %, margin %, or FOB. Internal factory departments receive quantities and technical specs only; buyer receives clarification questions only.
3. **XSS & HTML injection protection:** `bodyHtml` is constructed on the server by escaping `& < > " '` on every user-supplied string and every extracted string before wrapping in `<p>` / `<td>`. The client previews `bodyText` / `whatsappText` as plain text and previews `tables` via React JSX (never `dangerouslySetInnerHTML`).
4. **Free-tier budget:**
   - **Supabase Free Tier:** 500 MB DB + 1 GB Storage (50 MB max per object; our cap is 25 MB). Signed upload URLs avoid routing large PDFs through serverless bodies.
   - **Gemini Free Tier (`gemini-2.5-flash`):** single multimodal call per upload (`thinkingBudget: 2048`, `temperature: 0.1`), at most 1 repair retry on schema failure; 1-click Demo button consumes **zero** Gemini tokens.
   - **Gmail SMTP:** standard free Google Account with 16-char App Password (~500 emails/day, pooled max 2 connections).
   - **Meta WhatsApp Cloud API:** free developer test phone number + up to 5 verified recipient numbers; Simulation Mode requires zero Meta setup and remains the default for thesis defense demonstrations.
