# MerchFlow AI — 03 · UI/UX Design System & Screen Specification

> **Aesthetic North Star:** **Linear + Stripe + Vercel** applied to enterprise apparel PLM & merchandising — *clean industrial-editorial luxury*.
> **Audience:** the frontend implementation agent and thesis evaluators. Every hex value, font rule, layout grid, state transition, empty state, and micro-interaction in this document is normative.

---

## 1. Design Philosophy & Strict Anti-Patterns

MerchFlow AI is an operational cockpit used by senior garment merchandisers costing $20k–$500k export orders under tight T&A deadlines. The interface must project **mathematical trustworthiness, high information density without clutter, and tactile responsiveness**.

### 1.1 Visual Pillars
1. **Paper-and-Ink Clarity:** Cool slate-tinted canvas (`#F8FAFC`) behind crisp pure-white cards (`#FFFFFF`) separated by 1px hairline borders (`#E2E8F0`), never heavy drop shadows.
2. **Typographic Discipline:** `Plus Jakarta Sans` for crisp editorial hierarchy paired with `JetBrains Mono` (`tabular-nums`) for every measurement, GSM, percentage, quantity, unit rate, and FOB dollar figure so numbers align vertically to the decimal point.
3. **Single Confident Accent:** **Royal Indigo (`#4F46E5`)** is reserved strictly for primary actions, active navigation/tab indicators, and focus rings. Semantic colors (**Emerald `#059669`**, **Amber `#D97706`**, **Rose `#E11D48`**) appear only when encoding real merchandising status (resolved/sent, warning/provisional/simulated, critical/error).
4. **Glass-Box Math:** Formulas are never hidden. Every number can be traced visually from extracted POM → substituted equation → rounded purchase quantity → FOB $/pc.

### 1.2 Strictly Forbidden ("AI Slop" Blacklist)
- **NO** dark-mode neon purple/magenta/cyan gradients, glowing orbs, mesh backgrounds, or rainbow "AI magic" borders.
- **NO** decorative `✨` sparkle emojis scattered across headings or buttons (use `Sparkles` Lucide icon *solely* on the optional "Polish Tone with AI" secondary button).
- **NO** oversized `rounded-3xl` bubbly cards, heavy `shadow-xl` on resting cards, or glassmorphic blurred panels over busy backgrounds.
- **NO** unaligned proportional numbers in tables, KPIs, or formula traces.

---

## 2. Design Tokens

### 2.1 Color Palette (Exact Hex Specification)

| Token Name | CSS Variable | Hex | Usage |
|---|---|---|---|
| **Canvas** | `--bg-canvas` / `--background` | `#F8FAFC` | App shell background, table header tint, subtle code blocks |
| **Surface** | `--bg-surface` / `--card` | `#FFFFFF` | Cards, tables, sticky header, sidebar, drawers, inputs |
| **Surface Subtle** | `--bg-subtle` / `--muted` | `#F1F5F9` | Hover row tint, segmented control track, inactive pills |
| **Border Default** | `--border-default` / `--border` | `#E2E8F0` | All 1px card, table, sidebar, and input borders |
| **Border Strong** | `--border-strong` | `#CBD5E1` | Input hover border, active dashed dropzone border |
| **Ink Primary** | `--ink-primary` / `--foreground` | `#0F172A` | Headings, primary values, FOB figures, active nav text |
| **Ink Secondary** | `--ink-secondary` | `#334155` | Body prose, email drafts, table text |
| **Ink Muted** | `--ink-muted` / `--muted-foreground` | `#64748B` | Column headers, field labels, timestamps, formula symbols |
| **Ink Subtle** | `--ink-subtle` | `#94A3B8` | Input placeholders, disabled icons, empty-cell dashes (`—`) |
| **Royal Indigo** | `--accent-indigo` / `--primary` | `#4F46E5` | Primary CTAs, active tab bar, focus ring, selected row bar |
| **Indigo Hover** | `--accent-indigo-hover` | `#4338CA` | Primary button `:hover` |
| **Indigo Soft** | `--accent-indigo-soft` | `#EEF2FF` | Active nav bg, Base Size highlight column, FOB summary row |
| **Indigo Border** | `--accent-indigo-border` | `#C7D2FE` | Focus halo, active dropzone border, selected card border |
| **Emerald** | `--status-emerald` | `#059669` | Resolved gap, Live sent badge, 0-gap KPI state |
| **Emerald Soft / Border** | `--status-emerald-soft` / `-border` | `#ECFDF5` / `#A7F3D0` | Success badge surface & 1px border |
| **Amber** | `--status-amber` | `#D97706` | `warning` gap, `Provisional` FOB chip, `Simulation Mode` pill |
| **Amber Soft / Border** | `--status-amber-soft` / `-border` | `#FFFBEB` / `#FDE68A` | Warning/provisional surface & 1px border |
| **Rose** | `--status-rose` | `#E11D48` | `critical` gap, failed dispatch, destructive delete, blocker |
| **Rose Soft / Border** | `--status-rose-soft` / `-border` | `#FFF1F2` / `#FECDD3` | Critical badge/alert surface & 1px border |

**Recharts FOB Breakdown Palette (6 deterministic slots):**

| Cost Bucket | Hex | Rationale |
|---|---|---|
| Fabric | `#4F46E5` (Royal Indigo) | Largest cost driver (~50–60% of FOB) |
| CM (Cost of Making) | `#0F172A` (Slate 900) | Second largest driver (~22–28%) |
| Trims (incl. Thread & Carton) | `#0EA5E9` (Sky 500) | Crisp industrial contrast |
| Wash / Print / Embroidery | `#D97706` (Amber 600) | Value-add embellishment |
| Commercial & Overhead | `#64748B` (Slate 500) | Neutral overhead slice |
| Factory Margin | `#059669` (Emerald 600) | Profit margin slice |

### 2.2 Typography (`src/app/layout.tsx`)

Load via `next/font/google` with `display: 'swap'`:
- **UI Sans:** `Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-sans' })`
- **Technical Mono:** `JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono' })`

**Mandatory Numeric Rule:** Every component displaying a price, GSM, dimension, tolerance, wastage %, stitch count, weight, yardage, quantity, or timestamp MUST apply `font-mono tabular-nums` (encapsulated by `<MonoNumber>`).

| Role | Class Recipe | Size / Line-Height | Weight | Tracking |
|---|---|---|---|---|
| Hero FOB / KPI Value | `font-mono tabular-nums` | `28px / 32px` (`text-[28px] leading-8`) | `600` | `-0.02em` |
| Page Title | `font-sans` | `20px / 28px` (`text-xl`) | `600` | `-0.015em` |
| Section Heading | `font-sans` | `15px / 22px` (`text-[15px]`) | `600` | `-0.01em` |
| Card Title | `font-sans` | `14px / 20px` (`text-sm`) | `600` | `-0.005em` |
| Body / Prose | `font-sans` | `13.5px / 20px` (`text-[13.5px]`) | `400` | `0` |
| Table Cell (Text) | `font-sans` | `13px / 18px` (`text-[13px]`) | `400–500` | `0` |
| Table Cell (Numeric) | `font-mono tabular-nums` | `12.5px / 18px` (`text-[12.5px]`) | `500` | `0` |
| Column Header / Eyebrow | `font-sans uppercase` | `11px / 16px` (`text-[11px]`) | `600` | `+0.06em` |
| Formula Expression | `font-mono tabular-nums` | `12px / 18px` (`text-xs`) | `400` | `0` |

### 2.3 Spacing, Sizing & Density Scale
- **4px base grid:** `4px (1)`, `8px (2)`, `12px (3)`, `16px (4)`, `20px (5)`, `24px (6)`, `32px (8)`, `48px (12)`.
- **Page container padding:** `24px` (`px-6 py-6`) on desktop (`≥1024px`), `16px` (`px-4 py-4`) on tablet/mobile. Max content width: `1440px` (`max-w-[1440px] mx-auto`), except Style Workspace Tab 1 split-inspector which uses full available viewport width (`w-full`) for comfortable side-by-side PDF + BOM reading.
- **Control heights:** Compact B2B density — inputs & default buttons `36px` (`h-9`), compact inline table/override inputs `30px` (`h-[30px]`), primary hero CTAs `40px` (`h-10`).
- **Table row height:** `40px` (`h-10`) standard, `36px` (`h-9`) dense measurement/BOM matrices.

### 2.4 Border Radius Scale
- **Badges / Status Pills:** `9999px` (`rounded-full`) for live status indicators; `6px` (`rounded-md`) for technical code chips (`NW-PL-2611`, `19-4013 TCX`, `18L`).
- **Inputs / Buttons / Cells:** `8px` (`rounded-lg`).
- **Cards / Tables / Panels:** `12px` (`rounded-xl`).
- **Modals / Drawers:** `14px` (`rounded-[14px]`) for modals, `0px` flush edge for right-hand Sheet drawers.

### 2.5 Elevation & Border Rules
- **Resting Card:** `bg-white border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)]`.
- **Interactive Card `:hover`:** border shifts to `#CBD5E1` (`hover:border-slate-300`), shadow shifts to `0_2px_8px_rgba(15,23,42,0.05)` over `150ms ease-out`.
- **Sticky Bars (Topbar & Style Workspace Header):** `bg-white/92 backdrop-blur-md border-b border-[#E2E8F0]`.
- **Floating Overlays (Sheet, Dialog, Popover, Select):** `bg-white border border-[#E2E8F0] shadow-[0_16px_40px_-12px_rgba(15,23,42,0.16)]`.
- **Keyboard Focus Ring:** `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/25 focus-visible:border-[#4F46E5]`.

### 2.6 Iconography (`lucide-react`)
Default size `16px` (`size-4`), stroke width `1.75` (`stroke-[1.75]`). Inline badge icons `13px` (`size-3.25`).
Fixed department icons (matching `constants.ts`):
- Knitting & Dyeing: `Layers`
- Store & Trims: `PackageOpen`
- CAD & Cutting: `Scissors`
- Sample & IE (Sewing): `Shirt`
- Washing / Print / Embroidery: `Droplets`
- Buyer Clarification: `MessageSquareWarning`

### 2.7 Exact `src/app/globals.css` (Tailwind v4 + shadcn Tokens)

```css
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --background: #F8FAFC;
  --foreground: #0F172A;
  --card: #FFFFFF;
  --card-foreground: #0F172A;
  --popover: #FFFFFF;
  --popover-foreground: #0F172A;
  --primary: #4F46E5;
  --primary-foreground: #FFFFFF;
  --secondary: #F1F5F9;
  --secondary-foreground: #0F172A;
  --muted: #F1F5F9;
  --muted-foreground: #64748B;
  --accent: #EEF2FF;
  --accent-foreground: #4F46E5;
  --destructive: #E11D48;
  --destructive-foreground: #FFFFFF;
  --border: #E2E8F0;
  --input: #E2E8F0;
  --ring: #4F46E5;
  --radius: 0.5rem;

  /* Semantic MerchFlow status tokens */
  --emerald: #059669;
  --emerald-soft: #ECFDF5;
  --emerald-border: #A7F3D0;
  --amber: #D97706;
  --amber-soft: #FFFBEB;
  --amber-border: #FDE68A;
  --rose: #E11D48;
  --rose-soft: #FFF1F2;
  --rose-border: #FECDD3;

  /* Recharts FOB slots */
  --chart-fabric: #4F46E5;
  --chart-cm: #0F172A;
  --chart-trims: #0EA5E9;
  --chart-deco: #D97706;
  --chart-commercial: #64748B;
  --chart-margin: #059669;
}

@theme inline {
  --font-sans: var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace;
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --radius-sm: calc(var(--radius) - 2px);
  --radius-md: var(--radius);
  --radius-lg: calc(var(--radius) + 4px);
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground font-sans antialiased selection:bg-[#EEF2FF] selection:text-[#4F46E5];
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  }
  .tabular-nums {
    font-variant-numeric: tabular-nums;
  }
}
```

---

## 3. Motion & Micro-Interaction Specification (Framer Motion)

Motion is functional feedback — never theatrical delay. Every animation MUST respect `useReducedMotion()` (instant state swap when reduced motion is enabled).

1. **`AnimatedNumber` (`src/components/shared/animated-number.tsx`):**
   - Uses `useSpring(value, { stiffness: 260, damping: 28, mass: 0.6 })` + `useTransform` to format `tabular-nums` currency/weights.
   - When an override changes FOB from `$3.72` → `$3.64`, the digits glide smoothly in ~280 ms and the delta chip (`-$0.07 / pc`) flashes emerald for 1.8 s before fading.
2. **Active Tab Underline (`WorkspaceTabs`):**
   - `<motion.div layoutId="workspace-tab-underline" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />` — 2px height `#4F46E5` bar sliding cleanly across the 4 tabs.
3. **Pipeline Stepper (`PipelineStepper`):**
   - Active step displays a subtle 1.4 s indigo pulse ring around its step number; completed steps morph into an `#059669` check badge with `scale: [0.85, 1]`.
4. **Sequential Dispatch Wave (`DispatchTab`):**
   - When **"Approve & Dispatch All"** runs, cards transition sequentially one by one:
     - `queued`: slate border + `Queued` pill.
     - `sending`: `#4F46E5` 1px border + subtle top progress shimmer bar + `Sending…` spinner.
     - `sent` / `simulated`: brief border highlight (`#A7F3D0` for live, `#FDE68A`→`#A7F3D0` for simulated) + spring checkmark badge + channel receipt timestamps.
     - `failed`: `#FECDD3` border + subtle horizontal shake (`x: [0, -3, 3, -2, 0]`, 220 ms) + inline error banner & `Retry` button.

---

## 4. Layout Architecture (App Shell)

```text
┌──────────────────────┬──────────────────────────────────────────────────────────────────────┐
│ [M] MerchFlow    [«] │ [≡]  Styles  /  NW-PL-2611       [● Local Demo] [Sim|Live] [+ New]  │ <- 56px Topbar
│     RMG Cockpit      ├──────────────────────────────────────────────────────────────────────┤
├──────────────────────┤                                                                      │
│ WORKSPACE            │                                                                      │
│  ▣ Dashboard         │                                                                      │
│  ▤ All Styles    [4] │                     MAIN SCROLLABLE CANVAS                           │
│                      │                         (#F8FAFC)                                    │
│ MASTER DATA          │                                                                      │
│   ($) Rate Cards      │                                                                      │
│  ☺ Dept. Contacts    │                                                                      │
├──────────────────────┤                                                                      │
│ SYSTEM HEALTH        │                                                                      │
│  ● DB   ● AI   ● WA  │                                                                      │
│  BUTEX Thesis v1.0   │                                                                      │
└──────────────────────┴──────────────────────────────────────────────────────────────────────┘
       240px fixed                              flex-1 min-w-0
   (64px collapsed)
```

### 4.1 Left Collapsible Sidebar (`AppSidebar`)
- **Dimensions:** `240px` expanded (`w-60`), `64px` collapsed icon-rail (`w-16`), persisted in cookie/localStorage, toggled via header collapse button or `Ctrl+B` / `⌘B`. Below `1024px` (`lg`), renders as a slide-over Radix `Sheet` triggered from the Topbar hamburger button.
- **Surface:** `#FFFFFF` with `border-r border-[#E2E8F0]`.
- **Brand Block (`56px` height, flush with Topbar border):**
  - `28×28px` rounded-lg `#4F46E5` square containing crisp white geometric `"M"` monogram SVG.
  - Title `"MerchFlow"` (`14px`, `font-semibold`, `#0F172A`) + mono pill `"AI"` (`10px`, `#EEF2FF` bg, `#4F46E5` text).
- **Navigation Items:**
  - Group label: `11px` uppercase `#64748B` (`px-3 pt-4 pb-1.5`), hidden when collapsed.
  - Item row (`h-9 px-2.5 rounded-lg text-[13.5px] font-medium flex items-center gap-2.5`):
    - Inactive: `text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]`.
    - Active: `bg-[#EEF2FF] text-[#4F46E5] font-semibold` with a `3px × 18px` `#4F46E5` left accent pill; icon colored `#4F46E5`.
    - Collapsed state wraps each icon in a Radix `Tooltip` (`side="right"`).
  - Routes:
    - **Workspace:** `Dashboard` (`/`, `LayoutDashboard`), `All Styles` (`/styles`, `FolderKanban`, right-aligned mono count pill).
    - **Master Data:** `Rate Cards` (`/settings/rates`, `Sliders`), `Department Contacts` (`/settings/contacts`, `Users`).
- **Footer Capability Pod:**
  - Compact `#F8FAFC` `rounded-lg p-2.5 border border-[#E2E8F0]` card showing 3 status dots (`DB`, `Gemini`, `SMTP/WA` — `#059669` when configured, `#D97706` when fallback/demo) and caption `"BUTEX RMG Thesis · v1.0"`.

### 4.2 Top Breadcrumb Bar (`Topbar`) & `DemoModePill`
- **Height:** `56px` (`h-14`), sticky `top-0 z-30`, `bg-white/90 backdrop-blur-md border-b border-[#E2E8F0] px-4 lg:px-6 flex items-center justify-between gap-3`.
- **Left:** Sidebar toggle button (`PanelLeft`, `32×32px`) + vertical hairline divider + `Breadcrumbs` (`Dashboard`, or `Styles / NW-PL-2611 · Nordwind Apparel GmbH`).
- **Right Cluster (left-to-right):**
  1. **`DemoModePill`** (rendered iff `capabilities.demoMode === true`):
     - `bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A] rounded-full px-2.5 py-1 text-xs font-medium` with `6px` amber dot: `"Local Demo · In-Memory"`.
     - Tooltip: `"Running without Supabase credentials. Seeded with Bangladesh RMG rates & contacts. Data resets when the Node server restarts."`
  2. **`ModeIndicator`** (Simulation / Live segmented toggle — §4.3).
  3. **`+ New Tech Pack` CTA Button:**
     - `bg-[#4F46E5] hover:bg-[#4338CA] text-white h-9 px-3.5 rounded-lg text-[13px] font-medium shadow-xs flex items-center gap-1.5` (`Plus` icon).
     - On `/` scrolls smoothly to and focuses `#upload-dropzone`; on any other route navigates to `/?upload=1` (which auto-focuses the dropzone).

### 4.3 Simulation / Live Mode Switch (`ModeIndicator`)
- **Visual Design:** Segmented pill container (`h-8 p-0.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] flex items-center text-xs font-medium`):
  - **Simulation active (default):** Left segment active with `bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A] rounded-full px-2.5 py-0.5 shadow-2xs` (`● Simulation`).
  - **Live active:** Right segment active with `bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] rounded-full px-2.5 py-0.5 shadow-2xs` (`● Live Dispatch` with gentle pulse dot).
- **Safety Gate on Switch to Live:**
  - If `!capabilities.liveDispatchAvailable` (`!smtp && !whatsapp`): clicking `Live` opens a compact Popover explaining `"Live dispatch disabled — add Gmail SMTP or Meta WhatsApp credentials in .env.local"` and keeps Simulation active.
  - If configured: opens an `AlertDialog` listing which channels are live (e.g., `"Gmail SMTP: Configured ✓ · WhatsApp Cloud API: Not configured (will fail if toggled on)"`) with **"Enable Live Mode"** (`#4F46E5`) and **"Stay in Simulation"**.

---

## 5. Screen 1 — Executive Dashboard (`/`)

### 5.1 Structural Wireframe

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Merchandising Cockpit                                                                  │
│ Automate tech pack extraction, gap analysis, deterministic FOB costing & dispatch.     │
├───────────────────┬───────────────────┬───────────────────┬────────────────────────────┤
│ PROCESSED STYLES  │ AVERAGE FOB / PC  │ OPEN CRITICAL GAP │ DISPATCHES (LAST 7 DAYS)   │
│ 4                 │ $3.72             │ 1        [Action] │ 11                         │
│ 3 Knit · 1 Woven  │ Across active     │ Across 1 style    │ Email & WhatsApp logs      │
├───────────────────┴───────────────────┴──────────┬────────┴────────────────────────────┤
│ UPLOAD BUYER TECH PACK (PDF)                     │ INSTANT THESIS DEMO (ZERO KEYS)     │
│ ┌──────────────────────────────────────────────┐ │ ┌─────────────────────────────────┐ │
│ │          [ FileUp 24px Indigo ]              │ │ │ NW-PL-2611 · SS27               │ │
│ │   Drop buyer PDF Tech Pack here, or browse   │ │ │ Men's Heavyweight Piqué Polo    │ │
│ │     15–30 pages · PDF up to 25 MB            │ │ │ Nordwind GmbH · 6,000 pcs       │ │
│ └──────────────────────────────────────────────┘ │ │ • 240 GSM Piqué + 260 GSM Rib   │ │
│  ① Upload ── ② Gemini Parse ── ③ Math ── ④ Ready │ │ • 3 intentional missing specs   │ │
│                                                  │ │ [ Try Demo Knit Tech Pack  -> ] │ │
│                                                  │ └─────────────────────────────────┘ │
├──────────────────────────────────────────────────┴─────────────────────────────────────┤
│ RECENT STYLE ORDERS                    [Search style / buyer...]  [All|Knit|Woven]     │
├────────────┬──────────────────────────┬──────┬──────────┬───────────┬────────┬─────────┤
│ STYLE NO   │ BUYER & DESCRIPTION      │ TYPE │ QTY      │ GAPS      │ FOB/PC │ STATUS  │
│ NW-PL-2611 │ Nordwind · Heavy Polo    │ Knit │ 6,000 pc │ 1C · 2W   │ $3.72* │ Review  │
└────────────┴──────────────────────────┴──────┴──────────┴───────────┴────────┴─────────┘
```

### 5.2 KPI Grid (`KpiGrid` & `KpiCard`)
- **Grid:** `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`.
- **Card Anatomy:** `bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between min-h-[108px]`:
  - Top row: `11px` uppercase `#64748B` label + `28×28px` rounded-lg `#F8FAFC` border `#E2E8F0` icon tile.
  - Value row: `28px` `font-mono font-semibold tabular-nums text-[#0F172A]`.
  - Caption row: `12px` `#64748B` context text.
- **4 Cards:**
  1. **Processed Styles:** `FolderKanban` icon; integer count; caption `"Active pre-production styles"`.
  2. **Average FOB / pc:** `DollarSign` icon; `$3.72` (`—` when 0 styles); caption `"Deterministic rate-card mean"`.
  3. **Open Critical Gaps:** `AlertTriangle` icon; when `> 0`, count colored `#E11D48` with rose pill `"Needs buyer query"`; when `0`, `#059669` with `"All critical specs clear"`.
  4. **Dispatches (7d):** `Send` icon; integer count; caption `"Audited Email & WhatsApp sends"`.

### 5.3 PDF Upload Dropzone & 4-Step Pipeline Stepper (`UploadDropzone` + `PipelineStepper`)
- **Layout:** `grid-cols-1 lg:grid-cols-12 gap-4` — Dropzone card spans `lg:col-span-8`, Demo CTA card spans `lg:col-span-4`.
- **Dropzone States (`react-dropzone`):**
  - *Idle:* `border-2 border-dashed border-[#CBD5E1] hover:border-[#4F46E5] bg-[#F8FAFC]/60 hover:bg-[#EEF2FF]/30 rounded-xl p-7 text-center transition-colors cursor-pointer`. Center `44×44px` `#EEF2FF` rounded-xl icon (`FileUp` `#4F46E5`), title `"Drop a buyer Tech Pack PDF here, or click to browse"`, subtitle `"Supports 15–30 page apparel tech packs (sketches, POM charts, BOM, packing) · PDF up to 25 MB"`.
  - *Drag Active (`isDragAccept`):* `border-[#4F46E5] bg-[#EEF2FF]/60 scale-[1.005]`.
  - *Drag Reject (`isDragReject` / `> 25 MB`):* `border-[#E11D48] bg-[#FFF1F2]/60` + immediate Sonner toast explaining `"Only PDF files up to 25 MB are accepted"`.
  - *Processing:* Dropzone locks into the **4-Step Pipeline Stepper**:
    1. **Uploading PDF** (`POST /api/upload/sign` + signed upload, or local buffer staging)
    2. **Multimodal Extraction** (`Gemini 2.5 Flash reading pages, POMs & trims…` with live `00:14s` mono elapsed counter)
    3. **Gap Radar & FOB Math** (`Validating Zod schema, checklist rules & consumption…`)
    4. **Workspace Ready** (`Redirecting to /styles/[id]…`)
    - Note: steps 2→3 advance realistically while awaiting `/api/parse` (step 1 completes on upload finish; step 2 activates immediately and transitions visual sub-caption every 5 s: `"Scanning fabric & colorway pages…"` → `"Transcribing POM measurement table…"` → `"Checking trims & packing notes…"` so a 15–25 s Gemini extraction feels alive and transparent; step 3 & 4 complete smoothly once `/api/parse` returns `201`).

### 5.4 Prominent "Try Demo Knit Tech Pack" Card (`DemoTechpackButton`)
- **Surface:** `bg-white border border-[#C7D2FE] rounded-xl p-5 flex flex-col justify-between relative overflow-hidden` with a subtle `3px` top accent bar in `#4F46E5` (solid crisp line, NOT a gradient).
- **Content:**
  - Eyebrow badge: `INSTANT DEMO · ZERO SETUP` (`#EEF2FF` bg, `#4F46E5` text, `10.5px` mono semibold).
  - Title: `"Men's Heavyweight Piqué Polo"` (`15px` semibold `#0F172A`) + `"NW-PL-2611 · Nordwind Apparel GmbH · 6,000 pcs"`.
  - 3 compact spec bullets (`12.5px` `#334155`):
    - `240 GSM Combed Piqué + 260 GSM 1×1 Rib (Navy & White)`
    - `3 intentional gaps: Shrinkage %, Button Ligne, Carton Ratio`
    - `Pre-verified FOB $3.72/pc → $3.64/pc after overrides`
  - **Primary Demo Button:** full-width `h-10 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-medium text-[13.5px] rounded-lg flex items-center justify-center gap-2` (`Play` or `ArrowRight` icon): **"Try Demo Knit Tech Pack"** (shows spinner + `"Building workspace…"` while `POST /api/demo` runs, then `router.push('/styles/' + styleId)`).

### 5.5 Recent Styles Table (`RecentStylesTable`) & `/styles` Page
- **Header Controls:** Search input (`Search` icon, filters `styleNo`, `buyer`, `styleName` client-side on Dashboard or via `?search=` on `/styles`) + Segmented filter (`All`, `Knit`, `Woven`) + `"View all →"` link to `/styles`.
- **Columns:**
  1. `Style No`: `font-mono font-semibold text-[#4F46E5]` (`NW-PL-2611`) + `DEMO` micro-chip if `source === 'demo'`.
  2. `Buyer & Style`: Buyer (`font-medium text-[#0F172A]`) + truncated style name (`text-xs text-[#64748B]`).
  3. `Garment`: `Knit` or `Woven` neutral pill + category (`Polo`).
  4. `Order Qty`: right-aligned `font-mono tabular-nums` (`6,000 pcs`).
  5. `Missing Info`: if `criticalGapCount > 0`, Rose pill `1 Critical` (+ Amber `2 Warn`); else if warnings only, Amber pill; else Emerald `Complete ✓`.
  6. `FOB / pc`: right-aligned `font-mono font-semibold tabular-nums` (`$3.72`) + amber `*` / `Prov.` tag when `isProvisional`.
  7. `Status`: `StatusPill` (`Extracted` slate, `Reviewed` indigo, `Dispatched` emerald, `Partial` amber).
  8. `Updated`: relative time (`2m ago`, tooltip full ISO).
  9. `Actions`: `"Open"` ghost button + `MoreHorizontal` menu (`Open Costing`, `Download .xlsx`, `Delete Style`).

---

## 6. Screen 2 — Style Workspace (`/styles/[id]`)

The Style Workspace is the centerpiece of the thesis demonstration. A client state reducer (`useStyleWorkspace`) runs the pure TypeScript pipeline (`detectGaps → buildCostingInput → computeCosting → buildBuyerEmail → buildDepartmentPayloads`) **synchronously in the browser in `< 5 ms`** whenever an override or costing parameter changes, while debouncing `PATCH /api/styles/[id]` (600 ms) in the background.

### 6.1 Sticky Summary Header (`StyleHeader` + `WorkspaceTabs`)

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [NW-PL-2611]  Men's Heavyweight Piqué Polo Shirt                  [Saved ✓ 12:42]      │
│ Nordwind Apparel GmbH · SS27 · KNIT POLO · 6,000 pcs (500 dz)                          │
│                                                                                        │
│   FOB COSTING              MISSING-INFO RADAR             PRIMARY ACTION               │
│   $3.72 / pc [Provisional] [● 1 Critical · 2 Warning]     [ Review & Dispatch All -> ] │
│   $44.59 / dz · $22,296                                                                │
├─────────────────────────┬──────────────────────────┬─────────────────────┬─────────────┤
│ ① Tech Pack & Gaps (3)  │ ② Math & FOB Costing     │ ③ Dispatch Center(6)│ ④ Timeline  │
└═════════════════════════┴──────────────────────────┴─────────────────────┴─────────────┘
```

- **Sticky behavior:** `sticky top-14 z-20 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]`.
- **Live FOB Readout:**
  - `26px` `font-mono font-semibold tabular-nums text-[#0F172A]` rendered with `<AnimatedNumber value={costing.cost.fobPerPc} prefix="$" decimals={2} suffix=" / pc" />`.
  - Adjacent status badge:
    - When `costing.isProvisional`: Amber badge `Provisional` (tooltip: `"Uses fallback assumptions for open critical gaps"`).
    - When `!costing.isProvisional && !costing.blocked`: Emerald badge `Confirmed`.
    - When `costing.blocked`: Rose badge `Blocked — Missing POM`.
  - Sub-line (`12px font-mono text-[#64748B]`): `$44.59 / dz · Total $22,296`.
- **Gap Summary Pill (clickable → switches to Tab 1 & scrolls to `#gap-radar`):**
  - Open critical > 0: Rose pill `1 Critical · 2 Warning`.
  - Open critical === 0, warning > 0: Amber pill `2 Warning`.
  - All resolved/overridden: Emerald pill `All Specs Confirmed ✓`.
- **Save Indicator (`SaveIndicator`):** `12px text-[#64748B]` (`Saving changes…` with spinner → `Saved ✓` with check → `Retry save` rose link on network error).
- **Primary Header CTA:**
  - On Tabs 1, 2, 4: **"Review & Dispatch All →"** (`bg-[#4F46E5] text-white h-9 px-4 rounded-lg`) switches directly to Tab 3 (`Dispatch Center`).
  - On Tab 3: triggers the **Dispatch Confirmation Dialog** for all approved departments.
- **4 Tabs (`WorkspaceTabs`):** keyboard navigable (`ArrowLeft`/`ArrowRight`), URL hash or `?tab=inspector|costing|dispatch|audit` synced via `router.replace(..., { scroll: false })`:
  1. `Tech Pack & Gap Inspector` (count badge = open gaps)
  2. `Merchandising Math & FOB Costing`
  3. `1-Click Dispatch Center` (count badge = approved depts, e.g. `6`)
  4. `Audit Timeline`

---

### 6.2 Tab 1 — Tech Pack & Gap Inspector (`InspectorTab`)

- **Desktop Split Grid (`≥1280px`):** `grid-cols-12 gap-5 items-start`:
  - **Left Column (`col-span-5`, `sticky top-[168px] h-[calc(100vh-188px)]`):** `TechpackPreview`.
  - **Right Column (`col-span-7`):** `GapRadar` on top + `ExtractedBom` structured sections below.
- **Laptop/Tablet (`<1280px`):** Top segmented switcher `[ Inspector & Gaps | Tech Pack Preview ]` or collapsible top preview panel (`h-[460px]`).

#### Left Pane: `TechpackPreview`, `DigitalSpecSheet` & `PoloFlatSketch`
1. **Uploaded PDF Mode (`techpackUrl !== null`):**
   - Toolbar (`h-10 px-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between`): file name (`NW-PL-2611.pdf`), active page jumper (`Page [ 6 ]`), `"Open in new tab ↗"` button.
   - `<iframe key={activePage} src={`${techpackUrl}#page=${activePage}&view=FitH`} className="w-full flex-1 bg-slate-100" title="Tech Pack PDF Preview" />`.
   - Clicking any `p. 6` source-page chip in the right pane updates `activePage`, jumping the PDF viewer immediately.
2. **Demo Digital Tech Pack Mode (`techpackUrl === null`, used by "Try Demo Knit Tech Pack"):**
   - Renders `DigitalSpecSheet`: an authentic PLM-grade multi-page document card with page tabs (`p.1 Cover & Flat Sketch`, `p.3 Fabric & Swatches`, `p.6–7 POM Chart`, `p.9–15 Trims & Packing`):
     - **`PoloFlatSketch` (`polo-flat-sketch.tsx`):** crisp inline architectural vector SVG (`stroke="#0F172A"`, `strokeWidth="1.5"`, `fill="#F8FAFC"`) depicting Front & Back flat technical drawings of the Men's Piqué Polo Shirt (rib collar, 2-button box placket, set-in short sleeves with rib cuffs, left-chest compass crest callout, side vents, dashed double-needle bottom hem, and blueprint dimension arrows `A` Body Length `74 cm`, `B` ½ Chest `56 cm`, `E` Sleeve `24 cm`).
     - **Colorway Swatch Cards:** `#1B2A4A` (`Dark Navy · Pantone 19-4013 TCX · 3,600 pcs`) and `#FFFFFF` with slate hairline (`Bright White · Pantone 11-0601 TCX · 2,400 pcs`).
     - Explicit red-dashed `"NOT SPECIFIED ON SHEET"` callouts on `Shrinkage`, `Button Ligne`, and `Pcs / Carton` so thesis reviewers can visually verify *why* the Missing-Info Radar flagged those exact 3 items!

#### Right Pane Top: Missing-Info Radar (`GapRadar`, `GapRow`, `OverrideInput`)
- **Card Container:** `bg-white border border-[#E2E8F0] rounded-xl overflow-hidden`.
- **Radar Header (`px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3`):**
  - Title `"Missing-Info Radar"` + subtitle `"Cross-checked against 12 Bangladesh RMG pre-production checklist rules"`.
  - Right button: **`Draft Buyer Clarification Email`** (`Mail` icon, outline button `border-[#C7D2FE] bg-[#EEF2FF]/60 text-[#4F46E5] hover:bg-[#EEF2FF]`) — opens `BuyerEmailDrawer`.
- **Each `GapRow` (`p-4 border-b last:border-b-0 border-[#F1F5F9]`):**
  - **Left accent bar:** `3px` vertical indicator (`#E11D48` critical open, `#D97706` warning open, `#059669` overridden).
  - **Row Top:**
    - `SeverityBadge` (`CRITICAL` rose / `WARNING` amber / `OVERRIDDEN ✓` emerald)
    - Field Label (`14px font-semibold text-[#0F172A]`, e.g. `Fabric Shrinkage %`)
    - Affected Department pill (`Knitting & Dyeing`)
    - Cost-impact tag (`Impacts FOB` mono chip if `impactsCosting === true`)
    - Right side: Checkbox `"Ask in Buyer Email"` (checked when open; auto-unchecked visually when overridden).
  - **Fallback / Status Callout:**
    - Open: `12.5px text-[#64748B]` reason + amber inline note `"Fallback active: Using 5% length × 5% width until confirmed"`.
    - Overridden: emerald inline note `"Confirmed override applied · Updated 12:44"` + **`Undo`** ghost button (`RotateCcw` icon) that clears the override (`overrides[fieldKey] = null`) and restores the fallback immediately.
  - **Tailored `OverrideInput` Controls (all 7 `OverrideInputType` variants):**
    1. `percent_pair` (Shrinkage): two compact mono inputs `[ Length %: 3.0 ] × [ Width %: 3.0 ]` (`0–15%`, step `0.5`) + quick-preset pills (`3×3%`, `4×4%`, `5×5%`) + **`Apply`**.
    2. `ligne` (Button Size): quick-select chips (`14L`, `16L`, `18L`, `20L`, `24L`) + custom `^\d{2}L$` mono input + **`Apply`**.
    3. `ratio` (Carton Packing): segmented toggle `Solid | Assorted` + `[ Pcs/Ctn: 20 ]` + (when Assorted) `[ Ratio: 2:5:6:5:2 ]` with live sum validator (`Sum = 20 ✓` emerald or `Sum = 20 ≠ 24` rose) + **`Apply`**.
    4. `number`: mono numeric input with trailing unit suffix (`GSM`, `cm`, `stitches`) + **`Apply`**.
    5. `text`: single-line text input (`max 500 chars`) + **`Apply`**.
    6. `pantone_list`: compact per-colorway row `[ Dark Navy ] → [ 19-4013 TCX ]` with regex check + **`Apply`**.
    7. `size_breakdown`: compact `Colorway × Size` integer grid with live row/total sum + **`Apply`**.

#### Slide-Over Buyer Clarification Email Drawer (`BuyerEmailDrawer`)
- Radix `Sheet` (`side="right"`, width `w-full sm:max-w-[540px]`).
- Header: `"Buyer Clarification Email"` + recipient badge (`Lukas Lindqvist · sourcing.demo@nordwind-apparel.example`).
- Controls:
  - Editable **Subject** input.
  - Editable **Email Body** `<Textarea className="min-h-[340px] font-sans text-[13.5px] leading-relaxed" />` pre-filled with the deterministic §7.5 template (zero prices/FOB guaranteed).
  - Toolbar buttons:
    - **`Copy Email`** (`CopyButton` → `"Copied ✓"` for 2 s).
    - **`Polish Tone with AI`** (`Sparkles` icon, secondary outline button; calls `POST /api/styles/[id]/buyer-email { polish: true }`; disabled with tooltip if `!capabilities.gemini`).
    - **`Reset to Auto Template`** (shown if `edited === true`).
  - Footer: **"Save Draft"** + **"Go to Dispatch Card →"** (switches to Tab 3 focused on `Buyer Clarification`).

#### Right Pane Bottom: Extracted Specification Sections (`ExtractedBom`)
Clean collapsible cards (`defaultOpen` for Fabrics, Measurements, Order Quantities; expandable for Trims, Seams, Decorations & Testing):
1. **Fabrics & Colorways:** table of fabrics (`Role`, `Construction`, `Composition`, `Yarn`, `GSM`, `Width`, `p.#`) + colorway cards with rendered hex swatch chip, Pantone code, derived shade depth (`Dark`/`Light`), and order pcs.
2. **Measurement Chart (POM Matrix):** sticky first column (`Code + Description`), `Tol ±`, and size columns `S | M | L | XL | XXL` in `JetBrains Mono tabular-nums`. The **Base Size (`L`)** column has `bg-[#EEF2FF]/60 font-semibold text-[#4F46E5]` header & cell tint.
3. **Order Quantity Matrix:** `Colorway × Size` table with row totals, column totals, and bold grand total (`6,000 pcs · Ratio 2:5:6:5:2 · Ship 2027-03-15 · FOB Chattogram`).
4. **Trims, Seams, Decorations & Lab Testing:** structured tables showing every extracted row plus red `Missing` pill on `Button → Size: Missing` and `Packing → Pcs/Carton: Missing`.

---

### 6.3 Tab 2 — Merchandising Math & FOB Costing (`CostingTab`)

```text
┌───────────────────────────────────────┬────────────────────────────────────────────────┐
│ COSTING PARAMETERS       [Refresh ↻]  │ FOB COST BREAKDOWN           [Download .xlsx]  │
│ Base Size: [S][M][■ L][XL][XXL]       │ ┌─────────────────┐  Fabric      $23.91  53.6% │
│ Allowances (cm): BL[4] ½C[2] SL[3] B[2]│ │    ╭───────╮    │  CM          $10.50  23.5% │
│ Cutting Wastage %:  [ 8.0 % ]         │ │   │  $3.72  │   │  Trims+Ctn    $2.87   6.4% │
│ Dyeing Process Loss:[ 10.0 % ]        │ │   │  / pc   │   │  Wash+Emb     $2.04   4.6% │
│ Main Yarn: [24/1 Combed  $3.40/kg ▾]  │ │    ╰───────╯    │  Commercial   $1.97   4.4% │
│ CM / dz:   [Polo Shirt  $10.50/dz ▾]  │ └─────────────────┘  Margin (8%)  $3.30   7.4% │
│ Commercial [ 5.0% ]   Margin [ 8.0% ] │ Total FOB/dz: $44.59  ·  Order Value: $22,296  │
├───────────────────────────────────────┴────────────────────────────────────────────────┤
│ DETERMINISTIC FORMULA TRACE (ZERO AI ARITHMETIC)                                       │
│ ┌─ 1. Shrink Factor ─────────────────┐ ┌─ 2. Body Panels Area ───────────────────────┐ │
│ │ (1 + sL/100) × (1 + sW/100)        │ │ 2 × (BL + aBL) × (½C + aC) × SF             │ │
│ │ = 1.05 × 1.05           = 1.1025   │ │ = 2 × (74+4) × (56+2) × 1.1025 = 9,975.42cm²│ │
│ └────────────────────────────────────┘ └─────────────────────────────────────────────┘ │
│ ... Net 3.688 kg/dz  ──(+8% cut)──>  Fin 3.983 kg/dz  ──(÷0.90 loss)──>  Grey 4.426 kg │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ITEMIZED TRIMS, THREAD & CARTON BOM  |  BULK FABRIC & ACCESSORY BOOKING BY COLORWAY    │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Component Specifications
1. **Top Row (`grid-cols-1 xl:grid-cols-12 gap-5`):**
   - **Editable Parameter Panel (`ParameterPanel`, `xl:col-span-5`):**
     - Header shows `"Parameters & Rate Snapshot"` + snapshot timestamp (`Snapshotted 20 Dec, 12:40`) + **`Refresh Rates`** ghost button (`PATCH { refreshRates: true }`).
     - Segmented **Base Size** selector (`S | M | L | XL | XXL`).
     - **Knit Mode Controls** (shown when `garmentType === 'knit'`): 4-up compact allowance grid (`Body +cm`, `½Chest +cm`, `Sleeve +cm`, `Bicep +cm`), `Cutting Wastage %`, `Dyeing Process Loss %`, `Main Yarn` & `Knitting` rate dropdowns (populated from active `Yarn`/`Knitting` rate cards), `Rib Yarn` & `Rib Knitting` dropdowns.
     - **Woven Mode Controls** (shown when `garmentType === 'woven'`): segmented mode switch **`Pre-Marker Estimate | CAD Marker`**, `Usable Width (in)`, `Marker Efficiency %` (estimate mode) or `Marker Length (in)` + `Garments / Marker` (marker mode), `Wastage %`, `Woven Fabric` rate dropdown. Includes an informational banner in Estimate mode: `"Pre-marker rectangle estimate — switch to CAD Marker mode once CAD confirms marker length."`
     - **Commercial & CM Controls:** `CM Rate` dropdown + optional numeric `CM $/dz Override`, `Thread Wastage %`, `General Trims Wastage %`, `Commercial %`, `Profit Markup (Margin) %`.
     - Every input updates client math immediately (`onChange`) without page reload.
   - **FOB Cost Breakdown & Donut Card (`FobDonut`, `xl:col-span-7`):**
     - Header: `"FOB Costing Breakdown"` + **`Download FOB Sheet (.xlsx)`** button (`ExcelDownloadButton`: `FileSpreadsheet` icon, `#0F172A` crisp dark slate button `hover:bg-slate-800 text-white`).
     - Body (`grid-cols-1 md:grid-cols-12 items-center gap-4`):
       - Left (`md:col-span-5`, fixed container `h-[220px]`): Recharts `<ResponsiveContainer width="100%" height={220}><PieChart>` donut (`innerRadius={66}`, `outerRadius={92}`, `paddingAngle={2}`, `strokeWidth={0}`) using the 6 `--chart-*` colors, with centered HTML overlay showing `$3.72` (`24px` mono bold) and `FOB / pc`.
       - Right (`md:col-span-7`): structured 9-row financial ledger (`Cost Head`, `$/dz`, `$/pc`, `% FOB`) with `Subtotal`, `Total Cost`, and `#EEF2FF`-highlighted **`FOB Chattogram`** row (`$44.59 / dz` · `$3.72 / pc` · `100.0%`) + `Total Order Value ($22,296.17)`.
2. **Consumption Pipeline Strip (`ConsumptionSummary`):**
   - Horizontal 4-stage visual equation bar for Knit (`Pattern Area 12,807 cm²` → `Net 3.688 kg/dz` → `Finished 3.983 kg/dz (+8%)` → `Grey Booking 4.426 kg/dz (÷0.90)` + Rib `0.469 kg/dz` = **`Total Grey 4.895 kg/dz`**) or Woven (`Piece Area` → `Effective Width` → `Net yd/dz` → **`Gross yd/dz`**).
3. **Transparent Formula Cards (`FormulaCard`):**
   - Filterable/grouped tabs: `Fabric Math`, `Sewing Thread`, `Trims & Cartons`, `FOB Build-Up`.
   - Grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3`): each card (`bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3`) displays:
     - Step title (`Body panels area`)
     - Symbolic formula (`2 × (BL + aBL) × (½C + aC) × SF` in `11.5px font-mono text-[#64748B]`)
     - Substituted values (`2 × (74 + 4) × (56 + 2) × 1.1025` in `12px font-mono text-[#334155]`)
     - Right-aligned bold result pill (`9,975.42 cm²` in `13px font-mono font-semibold text-[#0F172A]`).
4. **Itemized BOM Cost Table (`BomCostTable`):**
   - Columns: `Include` checkbox · `Item & Placement` · `Matched Rate Card` (`Select` dropdown to remap any trim line; locks `rateKeyLocked = true`) · `Cons / pc` (editable mono input) · `Unit Rate` · `Wastage %` (editable) · `Cost / pc` (`$0.0394`) · `Cost / dz` · `Bulk Booking Qty` (`18,900 pcs · 132 gross`).
   - Appends dedicated locked rows for **Sewing Thread** (`82.86 m net → 95.29 m gross · $0.0262/pc · 144 cones`) and **Export Master Cartons** (`24 pcs/ctn · $0.0484/pc · 250 ctns`).
5. **Bulk Colorway Booking Table (`BulkBookingTable`):**
   - Per colorway (`Dark Navy`, `Bright White`) and Total row: `Order Pcs`, `Dozens`, `Main Finished kg`, `Main Grey Booking kg`, `Rib Grey Booking kg`, `Thread Cones (4,000m)`, `Master Cartons`.

---

### 6.4 Tab 3 — 1-Click Dispatch Center (`DispatchTab`)

- **Top Action Bar (`bg-white border border-[#E2E8F0] rounded-xl p-4 mb-5 flex flex-wrap items-center justify-between gap-4`):**
  - Left: `"Multi-Channel Department Dispatch"` + live tally (`6 payloads generated · 6 approved · 6 Email + 5 WhatsApp recipients`) + provisional banner if `costing.isProvisional` (`"Provisional tag [PROVISIONAL] will be included until critical gaps are confirmed"`).
  - Right: current `ModeIndicator` mirror + `"Reset All Edits"` ghost button (if any card `edited`) + primary **`Approve & Dispatch All (6)`** CTA (`Send` icon, `#4F46E5`, disabled if 0 cards approved or while a batch is actively sending).
- **2-Column Grid of 6 Department Cards (`grid-cols-1 lg:grid-cols-2 gap-4`):**
  - Fixed order: **1. Knitting & Dyeing**, **2. Store & Trims**, **3. CAD & Cutting**, **4. Sample & IE (Sewing)**, **5. Washing / Print / Embroidery**, **6. Buyer Clarification**.
  - **Card Anatomy (`DepartmentCard`):**
    1. **Header (`px-4 py-3 border-b border-[#F1F5F9] flex items-center justify-between`):**
       - Checkbox (`approved`) + `32×32px` `#EEF2FF` rounded-lg department icon + Department Title (`14px font-semibold`) + `Custom` chip (if `edited === true`, with `"Reset"` button).
       - Right: **`DeliveryStatus`** badge (`Ready` slate / `Queued` slate / `Sending…` indigo spinner / `Simulated ✓` amber-emerald / `Sent ✓` emerald / `Partial !` amber / `Failed ✕` rose).
    2. **Channel & Recipient Strip (`px-4 py-2.5 bg-[#F8FAFC] border-b border-[#F1F5F9] space-y-2`):**
       - **`ChannelToggle`:** two compact pill toggles `[ ✉ Email (ON) ]` and `[ 💬 WhatsApp (ON) ]` (Buyer Clarification defaults WhatsApp `OFF`).
       - **`RecipientChips`:** removable email / phone chips (`knitting.demo@merchflow-rmg.example ×`, `+880 1711-000001 ×`) + `+ Add` inline input (validates email or strips phone to E.164 digits).
    3. **Tailored Key Metrics Grid (`px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5`):**
       - Displays the 3–6 `summary` items (e.g., for Knitting & Dyeing: `Main: 240 GSM Piqué`, `Main Grey: 2,214 kg`, `Rib Grey: 235 kg`, `Navy / White: 1,328 / 886 kg`, `Shrinkage: 5×5% (Prov.)`, `Ship: 15-Mar-2027`).
    4. **Preview & Inline Editor Tabs (`px-4 pb-4`):**
       - Sub-tabs: **`Data Tables ({n})`** | **`Email Draft`** | **`WhatsApp ({len}/1000)`**.
       - *Data Tables:* renders clean scrollable HTML tables from `payload.tables` (zero prices!).
       - *Email Draft:* editable `Subject` input + editable `bodyText` textarea.
       - *WhatsApp:* subtle `#F8FAFC` rounded-lg chat preview card with monospace/sans editable `whatsappText` and live `312 / 1,000` character counter.
    5. **Card Footer (shown after dispatch or for single-card test send):**
       - Per-channel receipt row (`Email → knitting.demo@… · sim_8f2a… · 12:45:03`) + `"Dispatch This Card Only"` secondary action or `"Retry Failed"` button on error.
- **Dispatch Confirmation Dialog (`DispatchConfirmDialog`):**
  - Lists the exact approved departments, total Email sends, total WhatsApp sends, active mode (**`SIMULATION MODE — No external messages will leave the system; full audit logs will be recorded in Supabase`** vs **`LIVE MODE — Real emails and WhatsApp messages will be transmitted immediately`**), and requires explicit click on **"Confirm & Dispatch Now"**.

---

### 6.5 Tab 4 — Audit Timeline (`AuditTimeline`)

- **Toolbar:** Filter pills (`All Events`, `Dispatches`, `Overrides & Costing`, `Extraction & Exports`) + `"Refresh"` button.
- **Chronological Rail:** Vertical `1px` `#E2E8F0` timeline line on the left with `28×28px` event icon nodes:
  - `style_created` / `extraction_completed`: `FileCheck` (Indigo) — shows model (`gemini-2.5-flash` or `demo`), latency (`18.2s`), initial gap count.
  - `override_applied` / `override_cleared`: `SlidersHorizontal` (Emerald) — shows `fieldKey`, new value (`3% × 3%`), and note.
  - `params_updated` / `rates_refreshed`: `Calculator` (Slate) — shows changed parameter keys.
  - `costing_exported`: `FileSpreadsheet` (Ink) — shows exported filename.
  - `dispatch_attempt`: `Mail` or `MessageCircle` — shows department badge, recipient, **`SIMULATED`** (amber) or **`LIVE SENT`** (emerald) or **`FAILED`** (rose) badge, timestamp (`HH:mm:ss`), provider message ID (`sim_...` / `wamid...`), error message if failed, and collapsible message preview.

---

## 7. Screens 3 & 4 — Master Data Settings (`/settings/rates` & `/settings/contacts`)

### 7.1 Rate Cards (`/settings/rates` — `RatesTable` & `EditableCell`)
- **Purpose:** Spreadsheet-grade editor for all 42 Bangladesh RMG rate cards & default costing parameters.
- **Top Bar:** Search input + Category filter pills (`All`, `Yarn`, `Knitting`, `Dyeing`, `Fabric`, `Rib`, `Buttons`, `Zippers`, `Labels`, `Thread`, `Poly & Carton`, `Emb/Print/Wash`, `CM`, `Parameters`) + Garment filter (`All | Knit | Woven`) + **`+ Add Rate Item`** button (opens compact Dialog).
- **Banner Note:** `"Changes apply to newly extracted styles and existing styles when 'Refresh Rates' is clicked — protecting historical FOB quotes."`
- **Inline Spreadsheet Behavior (`EditableCell`):**
  - Editable columns: `Item Name`, `Unit Price (USD)` (`JetBrains Mono tabular-nums`, 4 dp), `Supplier`, `Notes`, and `Active` Switch. (`rate_key` and `unit` are read-only after creation to protect formula integrity.)
  - Clicking a cell or pressing `Enter` activates an inline flush input (`h-8 px-2 border-[#4F46E5] ring-2 ring-[#4F46E5]/20 bg-white`).
  - `Enter` or `Blur` commits via `PATCH /api/rates/[id]`; `Escape` reverts; `Tab` moves to the next editable cell in the row.
  - On `200 OK`, cell background flashes `#ECFDF5` for `650ms` + subtle check icon. On error, reverts and triggers Sonner error toast.

### 7.2 Department Contacts (`/settings/contacts` — `ContactsTable`)
- **Grouped or Filterable by the 6 Departments** (`Knitting & Dyeing`, `Store & Trims`, `CAD & Cutting`, `Sample & IE`, `Washing/Print/Emb`, `Buyer Clarification`) + **`+ Add Contact`** button.
- **Inline Editable Columns:** `Department` badge · `Contact Name` · `Designation` · `Email` · `WhatsApp (E.164)` (formatted visually as `+880 1711-000001`, stripped to `8801711000001` on save) · `Prefers Email` Switch · `Prefers WhatsApp` Switch · `Primary` Star/Radio toggle · `Active` Switch · `Delete` (`Trash2` with confirm popover).

---

## 8. Empty States, Skeletons, Error Copy & Responsive QA

### 8.1 Empty States (`EmptyState`)
- **Dashboard Recent Styles (0 styles in DB/Memory):**
  - Clean centered `border border-dashed border-[#CBD5E1] rounded-xl bg-white py-12 px-6` panel with `Shirt` icon tile, title `"No styles processed yet"`, description `"Upload a buyer PDF tech pack above or launch the Men's Heavyweight Piqué Polo demo to see gap detection, FOB math, and 6-department dispatch in action."`, and inline **`Try Demo Knit Tech Pack`** button.
- **Audit Timeline (0 matching filter events):** `"No events match this filter — switch back to All Events."`
- **Wash / Print / Embroidery Card (style has 0 decorations):** Card shows muted `No embellishment operations in this tech pack — auto-skipped from dispatch` state with `approved = false`.
- **Blocked Costing (`costing.blocked === true`):** Rose-bordered callout in Costing tab listing exact missing primary POMs (e.g. `"Body Length or ½ Chest is missing at base size L"`) so the user never sees `$0.00` presented as a valid FOB.

### 8.2 Skeleton Loaders (`loading.tsx`)
- Subtle pulse (`bg-[#E2E8F0]/60 animate-pulse rounded-md`) matching exact card heights (`108px` KPI cards, `220px` dropzone, `40px` table rows, split-pane workspace skeleton) to guarantee **zero Cumulative Layout Shift (CLS)**.

### 8.3 Actionable Error Toast Copy (Sonner, bottom-right, crisp white card border)
- `INVALID_FILE`: `"Invalid file — please upload a standard PDF document (%PDF header required)."`
- `PAYLOAD_TOO_LARGE`: `"PDF exceeds the 25 MB limit — compress images in the tech pack and retry."`
- `RATE_LIMITED`: `"Gemini free-tier quota reached — wait ~60 seconds or use 'Try Demo Knit Tech Pack'."`
- `DISPATCH_NOT_CONFIGURED`: `"Live channel credentials missing in .env.local — switch to Simulation Mode or configure SMTP / WhatsApp."`
- `CONFLICT`: `"This style was updated in another tab — latest state reloaded."`

### 8.4 Responsive Breakpoints & Accessibility Matrix

| Breakpoint | Width | Layout Adaptation |
|---|---|---|
| **Mobile** | `375px – 639px` | Drawer sidebar; 1-col KPIs; stacked upload + demo cards; workspace header wraps cleanly into 2 rows; horizontally scrollable POM/BOM tables with sticky first column; 1-col dispatch cards. |
| **Tablet** | `640px – 1023px` | Drawer sidebar; 2×2 KPIs; segmented toggle between Tech Pack Preview & Gap Inspector; 1-col or 2-col dispatch cards. |
| **Laptop** | `1024px – 1279px` | Persistent collapsible sidebar (`64px` or `240px`); 4-col KPIs; collapsible preview above Inspector; 2-col dispatch cards. |
| **Desktop** | `1280px – 1920px+` | Full `240px` sidebar; 12-col side-by-side PDF/Spec Preview (`5 cols`) + Gap Inspector (`7 cols`); 5/7 Parameter + FOB Donut split. |

**Accessibility Non-Negotiables:**
- All text contrast meets **WCAG 2.1 AA** (`#0F172A` on `#FFFFFF` = `19.3:1`; `#64748B` on `#FFFFFF` = `4.76:1`; `#FFFFFF` on `#4F46E5` = `6.29:1`; badge text on soft tints uses darker ink `#9F1239` rose-800 / `#92400E` amber-800 / `#065F46` emerald-800 when `11px` bold for `> 7:1` contrast).
- Every icon-only button has `aria-label`; form inputs associate `<Label htmlFor>`; Radix Dialogs/Sheets trap focus and restore on close; `tabular-nums` prevents horizontal jitter during live spring animations.
