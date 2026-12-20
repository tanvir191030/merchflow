# MerchFlow AI — Autonomous Apparel Merchandising Cockpit

> **BUTEX Final-Year Thesis Project** · Ready-Made Garments (RMG) Export Merchandising Automation  
> **Golden Rule:** *The LLM reads documents. TypeScript does arithmetic.* Zero costs, consumptions, or booking quantities ever originate from an LLM.

---

## 1. Abstract & RMG Industry Problem Statement

Export garment merchandisers in Bangladesh's RMG industry routinely spend **3–6 hours per buyer Tech Pack** manually reading 15–30 page PDFs, transcribing POM measurement charts into Excel, cross-checking missing technical parameters (shrinkage %, button ligne, carton assortment ratio), calculating knit/woven fabric consumption and FOB prices, and splitting confidential work orders across six factory departments.

**MerchFlow AI** eliminates this manual bottleneck through a **Human-in-the-Loop (HITL) Glass-Box Pipeline**:

```mermaid
flowchart LR
  A["Buyer PDF Tech Pack"] --> B["Gemini 2.5 Flash Extraction (JSON)"]
  B --> C["Zod v4 Validation & Normalizer"]
  C --> D["Missing-Info Radar (12 RMG Rules)"]
  D --> E["HITL Inline Overrides + Buyer Email"]
  E --> F["Deterministic TypeScript Math Engine"]
  F --> G["FOB Breakdown + 6-Sheet Excel (.xlsx)"]
  F --> H["Confidential 6-Department Splitter"]
  H --> I["1-Click Simulation / Live Dispatch (Email & WhatsApp)"]
  I --> J["Immutable Audit Timeline"]
```

### Why "Zero AI Arithmetic"?
- **Strict Separation of Concerns:** Gemini 2.5 Flash only transcribes explicitly printed fields and returns `null` for missing items.
- **Deterministic & Auditable Math:** Every formula — knit shrink factor, pattern area, net/finished/grey kg per dozen, weighted shade dyeing, woven rectangle & CAD marker yardage, Coats stitch-class thread consumption, ceiling-per-colorway bookings (`ceilSafe`), and FOB build-up — runs in pure TypeScript (`src/lib/merchandising-math.ts`) and renders live in **Formula Trace Cards** (`< 5 ms` browser recalculation).
- **Commercial Confidentiality by Construction:** Neither buyer clarification emails nor internal department work orders ever receive unit prices, CM, commercial %, margin %, or FOB values.

---

## 2. 30-Second Zero-Config Quickstart

MerchFlow AI runs end-to-end **with zero cloud credentials** using its pre-seeded Bangladesh RMG in-memory store (`42` rate cards, `6` factory/buyer contacts, `12` checklist rules).

```bash
npm install
npm run dev
```

1. Open **http://localhost:3000**
2. Click **"Try Demo Knit Tech Pack"** (`NW-PL-2611 · Men's Heavyweight Piqué Polo · 6,000 pcs`).
3. Explore all 4 live workspace tabs, apply inline overrides, export the 6-sheet Excel FOB file, and run 1-click Simulation Dispatch.

### Verification Commands

```bash
npx tsc --noEmit     # Strict TypeScript verification
npx vitest run       # Deterministic math vectors (§10.1–§10.4) & confidentiality tests
npm run build        # Next.js 15 production compilation
```

---

## 3. Cloud Integration Setup (`.env.local`)

Copy `.env.example` to `.env.local` and configure only the providers you need:

### A. Supabase (PostgreSQL + Private Storage Buckets)
1. Create a free Supabase project and open **SQL Editor → New Query**.
2. Paste the entire contents of `supabase/schema.sql` and click **Run** (creates all 5 tables, RLS policies, `techpacks` & `costing-sheets` private storage buckets, and seeds all 42 Bangladesh RMG rates, 6 contacts, and 12 checklist rules).
3. From **Project Settings → API Keys**, set:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<secret-or-service-role-key>
   ```

### B. Google Gemini 2.5 Flash (Multimodal PDF Extraction)
1. Generate an API key in Google AI Studio.
2. Add to `.env.local`:
   ```env
   GEMINI_API_KEY=<your-gemini-key>
   GEMINI_MODEL=gemini-2.5-flash
   ```

### C. Live Email via Gmail SMTP (Optional)
1. Enable **Google 2-Step Verification** on your Gmail account and create a 16-character **App Password**.
2. Add to `.env.local`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=your.email@gmail.com
   SMTP_APP_PASSWORD=abcd efgh ijkl mnop
   SMTP_FROM_NAME=MerchFlow AI
   ```

### D. Live WhatsApp via Meta Cloud API (Optional)
1. In Meta Developers → WhatsApp Cloud API, copy your Phone Number ID and Access Token, and add up to 5 verified test recipient numbers.
2. Create an approved *Utility* template named `merchflow_dispatch` (body: `MerchFlow AI update for {{1}}: Style {{2}}. {{3}} Full details have been sent to your email.`).
3. Add to `.env.local`:
   ```env
   WHATSAPP_PHONE_NUMBER_ID=<phone-number-id>
   WHATSAPP_ACCESS_TOKEN=<access-token>
   WHATSAPP_API_VERSION=v21.0
   WHATSAPP_TEMPLATE_NAME=merchflow_dispatch
   WHATSAPP_TEMPLATE_LANG=en
   ```

---

## 4. 5-Minute Thesis Defense Live Walkthrough Script

1. **Dashboard Overview (`/`) — 30 sec:** Show KPI cards, Simulation/Live safety switch in the Topbar, and click **"Try Demo Knit Tech Pack"** (`NW-PL-2611`).
2. **Tab 1 — Tech Pack & Gap Inspector — 90 sec:**
   - Show the sticky **Digital Spec Sheet + Front/Back Technical Flat Sketch** on the left alongside the **Missing-Info Radar** on the right.
   - Point out the live header showing **`$3.72 / pc (Provisional)`** and **`1 Critical · 2 Warning`**.
   - Open **"Draft Buyer Clarification Email"** to demonstrate automatic buyer query drafting with zero internal prices.
   - Apply inline overrides: **Shrinkage `3% × 3%`**, **Button Ligne `18L`**, and **Assorted Packing `20 pcs/ctn (2:5:6:5:2)`** → watch the live header spring-animate smoothly from **`$3.72 → $3.64 / pc`** and switch from **`Provisional`** to **`Confirmed`**.
3. **Tab 2 — Merchandising Math & FOB Costing — 90 sec:**
   - Show the **Recharts FOB Breakdown Donut**, 9-row financial ledger, **Glass-Box Formula Trace Cards** (`SF = 1.0609`, `4.259 kg/dz` main grey, `1,278 / 852 kg` bulk booking, `180 / 120` cartons), and live parameter tuning.
   - Click **"Download FOB Sheet (.xlsx)"** and open the 6-worksheet formatted Excel workbook.
4. **Tab 3 — 1-Click Dispatch Center & Tab 4 — Audit Timeline — 60 sec:**
   - Inspect the 6 department-specific cards (Knitting & Dyeing, Store & Trims, CAD & Cutting, Sample & IE, Washing/Print/Embroidery, Buyer Clarification) — confirm **zero price leakage**.
   - Click **"Approve & Dispatch All (6)"** in Simulation Mode → watch sequential `Queued → Sending… → Simulated ✓` card animations and switch to **Tab 4 (Audit Timeline)** to inspect timestamped dispatch receipts.
5. **Master Data Settings (`/settings/rates` & `/settings/contacts`) — 30 sec:**
   - Edit a yarn rate inline (emerald save-flash), return to `/styles/[id]`, and demonstrate snapshot isolation vs **"Refresh Rates"**.
