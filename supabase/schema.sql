-- =============================================================================
-- MerchFlow AI — 02 · Supabase PostgreSQL Schema & Bangladesh RMG Seed Data
-- Project: Autonomous Apparel Merchandising Agent (BUTEX Final Year Thesis)
-- Target:  Supabase PostgreSQL 15+ (Free Tier compatible, idempotent)
-- =============================================================================
-- HOW TO RUN:
--   1. Open your Supabase project -> SQL Editor -> New Query.
--   2. Paste this entire file and click "Run".
--   3. Create the two Storage buckets (`techpacks` and `costing-sheets`) using
--      the Storage section below (or via Dashboard -> Storage -> New bucket).
--   4. Copy this exact file to `supabase/schema.sql` in the repository during
--      Phase 1 of the build roadmap.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Extensions & Helper Trigger Function
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Table: rate_cards
--    Live unit prices & default costing parameters for Knit & Woven styles.
--    Note: style_orders snapshots active rate_cards into costing_params so
--    editing a global rate never silently mutates historical style costings.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_cards (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_key      text NOT NULL UNIQUE
                CHECK (rate_key ~ '^[a-z0-9_]{3,64}$'),
  category      text NOT NULL
                CHECK (category IN (
                  'Yarn', 'Knitting', 'Dyeing', 'Fabric', 'Rib',
                  'Buttons', 'Zippers', 'Labels', 'Thread', 'Poly',
                  'Carton', 'Packing', 'Embroidery', 'Print', 'Washing',
                  'CM', 'Parameter'
                )),
  item_name     text NOT NULL CHECK (char_length(trim(item_name)) BETWEEN 1 AND 120),
  description   text,
  garment_type  text NOT NULL DEFAULT 'both'
                CHECK (garment_type IN ('knit', 'woven', 'both')),
  unit          text NOT NULL
                CHECK (unit IN (
                  'kg', 'yd', 'm', 'pc', 'gross', 'dz',
                  'cone', 'carton', '1000_stitches', 'percent'
                )),
  unit_price    numeric(12, 4) NOT NULL CHECK (unit_price >= 0),
  currency      text NOT NULL DEFAULT 'USD' CHECK (currency = 'USD'),
  supplier      text,
  is_active     boolean NOT NULL DEFAULT true,
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_cards_category_active
  ON public.rate_cards (category, is_active, item_name);

CREATE INDEX IF NOT EXISTS idx_rate_cards_garment_type
  ON public.rate_cards (garment_type)
  WHERE is_active = true;

DROP TRIGGER IF EXISTS trg_rate_cards_updated_at ON public.rate_cards;
CREATE TRIGGER trg_rate_cards_updated_at
  BEFORE UPDATE ON public.rate_cards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Table: department_contacts
--    Recipients & channel preferences for the 6 merchandising dispatch targets.
--    whatsapp_e164 stores digits only without '+' (e.g. '8801711000001').
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.department_contacts (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department        text NOT NULL
                    CHECK (department IN (
                      'knitting_dyeing',
                      'store_trims',
                      'cad_cutting',
                      'sample_ie',
                      'wash_print_emb',
                      'buyer_clarification'
                    )),
  contact_name      text NOT NULL CHECK (char_length(trim(contact_name)) BETWEEN 1 AND 80),
  designation       text,
  email             text
                    CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp_e164     text
                    CHECK (whatsapp_e164 IS NULL OR whatsapp_e164 ~ '^[1-9][0-9]{7,14}$'),
  prefers_email     boolean NOT NULL DEFAULT true,
  prefers_whatsapp  boolean NOT NULL DEFAULT true,
  is_primary        boolean NOT NULL DEFAULT false,
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_contact_channel_address CHECK (
    (NOT prefers_email OR email IS NOT NULL)
    AND (NOT prefers_whatsapp OR whatsapp_e164 IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_department_contacts_dept_active
  ON public.department_contacts (department, is_active);

CREATE UNIQUE INDEX IF NOT EXISTS idx_department_contacts_one_primary
  ON public.department_contacts (department)
  WHERE is_primary = true AND is_active = true;

DROP TRIGGER IF EXISTS trg_department_contacts_updated_at ON public.department_contacts;
CREATE TRIGGER trg_department_contacts_updated_at
  BEFORE UPDATE ON public.department_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Table: missing_checklists
--    Garment Missing-Info Radar rules evaluated deterministically against
--    ExtractedTechPack JSON paths.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.missing_checklists (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  field_key        text NOT NULL UNIQUE
                   CHECK (field_key ~ '^[a-z0-9_]{2,64}$'),
  label            text NOT NULL,
  garment_type     text NOT NULL DEFAULT 'both'
                   CHECK (garment_type IN ('knit', 'woven', 'both')),
  severity         text NOT NULL
                   CHECK (severity IN ('critical', 'warning')),
  json_paths       jsonb NOT NULL DEFAULT '[]'::jsonb
                   CHECK (jsonb_typeof(json_paths) = 'array'),
  applies_when     jsonb
                   CHECK (applies_when IS NULL OR jsonb_typeof(applies_when) = 'object'),
  input_type       text NOT NULL
                   CHECK (input_type IN (
                     'percent_pair', 'number', 'text', 'ligne',
                     'ratio', 'pantone_list', 'size_breakdown'
                   )),
  default_value    jsonb,
  unit             text,
  department       text NOT NULL
                   CHECK (department IN (
                     'knitting_dyeing',
                     'store_trims',
                     'cad_cutting',
                     'sample_ie',
                     'wash_print_emb',
                     'buyer_clarification'
                   )),
  impacts_costing  boolean NOT NULL DEFAULT false,
  buyer_question   text NOT NULL,
  sort_order       integer NOT NULL DEFAULT 100,
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_missing_checklists_active_sort
  ON public.missing_checklists (is_active, sort_order);

DROP TRIGGER IF EXISTS trg_missing_checklists_updated_at ON public.missing_checklists;
CREATE TRIGGER trg_missing_checklists_updated_at
  BEFORE UPDATE ON public.missing_checklists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Table: style_orders
--    Core aggregate root per Tech Pack: stores raw Gemini extraction, gap radar
--    state, HITL overrides, snapshotted costing params, deterministic math
--    results, buyer clarification email draft, and 6 department payloads.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.style_orders (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  style_no             text NOT NULL,
  buyer                text,
  style_name           text,
  season               text,
  garment_type         text NOT NULL
                       CHECK (garment_type IN ('knit', 'woven')),
  product_category     text NOT NULL DEFAULT 'other'
                       CHECK (product_category IN (
                         'polo', 'tshirt', 'sweatshirt', 'hoodie',
                         'shirt', 'trouser', 'shorts', 'jacket', 'dress', 'other'
                       )),
  status               text NOT NULL DEFAULT 'extracted'
                       CHECK (status IN (
                         'draft', 'extracted', 'reviewed',
                         'dispatched', 'partially_dispatched', 'archived'
                       )),
  source               text NOT NULL DEFAULT 'upload'
                       CHECK (source IN ('upload', 'demo')),
  techpack_path        text,
  techpack_file_name   text,
  extracted_data       jsonb NOT NULL
                       CHECK (jsonb_typeof(extracted_data) = 'object'),
  missing_fields       jsonb NOT NULL DEFAULT '[]'::jsonb
                       CHECK (jsonb_typeof(missing_fields) = 'array'),
  overrides            jsonb NOT NULL DEFAULT '{}'::jsonb
                       CHECK (jsonb_typeof(overrides) = 'object'),
  costing_params       jsonb NOT NULL
                       CHECK (jsonb_typeof(costing_params) = 'object'),
  costing_result       jsonb
                       CHECK (costing_result IS NULL OR jsonb_typeof(costing_result) = 'object'),
  fob_per_pc           numeric(12, 6) CHECK (fob_per_pc IS NULL OR fob_per_pc >= 0),
  order_qty            integer CHECK (order_qty IS NULL OR order_qty >= 0),
  critical_gap_count   integer NOT NULL DEFAULT 0 CHECK (critical_gap_count >= 0),
  warning_gap_count    integer NOT NULL DEFAULT 0 CHECK (warning_gap_count >= 0),
  costing_sheet_path   text,
  buyer_email          jsonb,
  department_drafts    jsonb,
  extraction_model     text,
  extraction_ms        integer CHECK (extraction_ms IS NULL OR extraction_ms >= 0),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_style_orders_created_at
  ON public.style_orders (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_style_orders_status_updated
  ON public.style_orders (status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_style_orders_style_no
  ON public.style_orders (style_no);

DROP TRIGGER IF EXISTS trg_style_orders_updated_at ON public.style_orders;
CREATE TRIGGER trg_style_orders_updated_at
  BEFORE UPDATE ON public.style_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Table: dispatch_logs
--    Immutable audit timeline covering extraction, HITL overrides, costing
--    exports, and per-recipient Email / WhatsApp dispatches (Simulation & Live).
--    idempotency_key prevents duplicate successful sends on retries.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dispatch_logs (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  style_id             uuid NOT NULL
                       REFERENCES public.style_orders (id) ON DELETE CASCADE,
  batch_id             uuid,
  event_type           text NOT NULL
                       CHECK (event_type IN (
                         'style_created',
                         'extraction_completed',
                         'extraction_fallback',
                         'override_applied',
                         'override_cleared',
                         'params_updated',
                         'rates_refreshed',
                         'costing_exported',
                         'buyer_email_drafted',
                         'dispatch_attempt',
                         'style_status_changed'
                       )),
  department           text
                       CHECK (department IS NULL OR department IN (
                         'knitting_dyeing',
                         'store_trims',
                         'cad_cutting',
                         'sample_ie',
                         'wash_print_emb',
                         'buyer_clarification'
                       )),
  channel              text
                       CHECK (channel IS NULL OR channel IN ('email', 'whatsapp', 'system')),
  mode                 text
                       CHECK (mode IS NULL OR mode IN ('simulation', 'live')),
  recipient            text,
  subject              text,
  message_preview      text,
  status               text NOT NULL
                       CHECK (status IN ('queued', 'sent', 'simulated', 'failed', 'info')),
  provider_message_id  text,
  error_message        text,
  idempotency_key      text,
  metadata             jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dispatch_logs_style_created
  ON public.dispatch_logs (style_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_dispatch_logs_recent_dispatches
  ON public.dispatch_logs (created_at DESC)
  WHERE event_type = 'dispatch_attempt' AND status IN ('sent', 'simulated');

CREATE UNIQUE INDEX IF NOT EXISTS idx_dispatch_logs_idempotency
  ON public.dispatch_logs (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) — Thesis Prototype Policies
--    Note: Next.js API routes use SUPABASE_SERVICE_ROLE_KEY (which bypasses
--    RLS on the server). Enabling RLS with explicit prototype policies prevents
--    Supabase Security Advisor warnings and allows safe optional anon/auth reads
--    during thesis demonstrations. Lock down to auth.uid() for multi-tenant SaaS.
-- -----------------------------------------------------------------------------
ALTER TABLE public.rate_cards          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missing_checklists  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.style_orders        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_logs       ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "thesis_prototype_rate_cards_all"          ON public.rate_cards;
DROP POLICY IF EXISTS "thesis_prototype_department_contacts_all" ON public.department_contacts;
DROP POLICY IF EXISTS "thesis_prototype_missing_checklists_all"  ON public.missing_checklists;
DROP POLICY IF EXISTS "thesis_prototype_style_orders_all"        ON public.style_orders;
DROP POLICY IF EXISTS "thesis_prototype_dispatch_logs_all"       ON public.dispatch_logs;

CREATE POLICY "thesis_prototype_rate_cards_all"
  ON public.rate_cards FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "thesis_prototype_department_contacts_all"
  ON public.department_contacts FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "thesis_prototype_missing_checklists_all"
  ON public.missing_checklists FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "thesis_prototype_style_orders_all"
  ON public.style_orders FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "thesis_prototype_dispatch_logs_all"
  ON public.dispatch_logs FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 7. Supabase Storage Buckets (`techpacks` & `costing-sheets`)
--    Both buckets are PRIVATE. Server generates short-lived signed upload URLs
--    (`createSignedUploadUrl`) and signed preview URLs (`createSignedUrl`).
--
--    MANUAL DASHBOARD FALLBACK (if storage schema permissions differ):
--      1. Dashboard -> Storage -> New bucket -> Name: `techpacks`
--         Public: OFF, File size limit: 25 MB, Allowed MIME: `application/pdf`
--      2. Dashboard -> Storage -> New bucket -> Name: `costing-sheets`
--         Public: OFF, File size limit: 10 MB,
--         Allowed MIME: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'techpacks',
    'techpacks',
    false,
    26214400, -- 25 MB
    ARRAY['application/pdf']
  ),
  (
    'costing-sheets',
    'costing-sheets',
    false,
    10485760, -- 10 MB
    ARRAY['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
  )
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- =============================================================================
-- 8. SEED DATA — Realistic Bangladesh RMG Market Rates (USD, FOB Chattogram)
--    Synchronized 1:1 with `src/lib/seed-data.ts` and `01-architecture.md` §10.
-- =============================================================================

INSERT INTO public.rate_cards (
  rate_key, category, item_name, description, garment_type, unit, unit_price, supplier, notes
)
VALUES
  -- YARN (Knit)
  ('yarn_cotton_combed_24s', 'Yarn', '24/1 Ne 100% Combed Ring-Spun Cotton Yarn',
   'BCI / organic-grade combed compact hosiery yarn for 200-250 GSM piqué & jersey',
   'knit', 'kg', 3.4000, 'Matin Spinning Mills PLC (Gazipur)', 'Benchmark Q4 knit polo count'),
  ('yarn_cotton_combed_30s', 'Yarn', '30/1 Ne 100% Combed Compact Cotton Yarn',
   'Fine combed hosiery yarn for 150-190 GSM single jersey T-shirts',
   'knit', 'kg', 3.6500, 'Square Textiles Division (Habiganj)', 'Standard single jersey count'),
  ('yarn_cvc_60_40_30s', 'Yarn', '30/1 Ne CVC (60% Cotton / 40% Polyester) Yarn',
   'Blended ring-spun yarn for heather & institutional knitwear',
   'knit', 'kg', 3.1000, 'Envoy Textiles / Pahartali', 'Used when polyester >= 35%'),

  -- RIB (Knit Collar / Cuff Yarn & Ready Sets)
  ('yarn_cotton_spandex_rib', 'Rib', '24/1 Combed Cotton + 20D Creora Spandex Rib Mix',
   '95/5 cotton-elastane yarn package for 1x1 & 2x2 collar/cuff rib',
   'knit', 'kg', 3.9000, 'Badsha Textiles Ltd. (Bhaluka)', 'Includes 5% 20D spandex feed'),
  ('rib_flat_knit_collar_set', 'Rib', 'Jacquard Flat-Knit Polo Collar & Cuff Set (Tipped)',
   'Pre-knitted collar + pair of cuffs when purchased as ready accessory set',
   'knit', 'pc', 0.4200, 'Narayanganj Flat-Knit Accessories', 'Optional manual BOM override'),

  -- KNITTING CHARGES
  ('knitting_single_jersey', 'Knitting', 'Circular Single Jersey Knitting Charge',
   '24-28 GG Mayer & Cie / Fukuhara circular knitting conversion',
   'knit', 'kg', 0.1500, 'In-House Knitting Floor (Gazipur)', 'Grey fabric conversion'),
  ('knitting_pique', 'Knitting', 'Single / Double Lacoste Piqué Knitting Charge',
   '24 GG structured piqué / honeycomb circular knitting conversion',
   'knit', 'kg', 0.1800, 'In-House Knitting Floor (Gazipur)', 'Used on NW-PL-2611 demo polo'),
  ('knitting_rib_1x1', 'Knitting', '1x1 / 2x2 Rib & Flat-Bed Collar Knitting Charge',
   '14-18 GG rib circular / Shima Seiki flat-bed collar & cuff knitting',
   'knit', 'kg', 0.2500, 'In-House Knitting Floor (Gazipur)', 'Includes lycra plating attachment'),
  ('knitting_fleece_3t', 'Knitting', '3-Thread Fleece / French Terry Knitting Charge',
   '20 GG 3-end fleece knitting + light back brushing',
   'knit', 'kg', 0.2200, 'Konabari Composite Knit Unit', 'For hoodies & sweatshirts'),

  -- DYEING & FINISHING (Knit, billed on grey kg)
  ('dyeing_light', 'Dyeing', 'Reactive Dyeing, Bio-Polish & Compacting (Light / White)',
   'Optical white & pastel shades (Pantone lightness 11-13), Oeko-Tex dyes',
   'knit', 'kg', 0.9500, 'In-House Wet Processing (ETP Compliant)', 'Includes open-width stenter'),
  ('dyeing_medium', 'Dyeing', 'Reactive Dyeing, Bio-Polish & Compacting (Medium Shade)',
   'Mid-tone shades (Pantone lightness 14-16), >= Grade 4 wash fastness',
   'knit', 'kg', 1.2000, 'In-House Wet Processing (ETP Compliant)', 'Huntsman / DyStar reactive'),
  ('dyeing_dark', 'Dyeing', 'Reactive Dyeing, Bio-Polish & Compacting (Dark / Navy / Black)',
   'Deep shades (Pantone lightness 17-19), double-soap wash-off for wet rub >= 3.5',
   'knit', 'kg', 1.4500, 'In-House Wet Processing (ETP Compliant)', 'Used for Dark Navy 19-4013 TCX'),

  -- WOVEN FABRICS (per yard, 57" cuttable width)
  ('fabric_woven_oxford_40s', 'Fabric', '100% Cotton 40s×40s Yarn-Dyed Oxford (57" Cuttable)',
   '145 GSM mercerized shirting oxford, sanforized <= 3% shrinkage',
   'woven', 'yd', 2.3500, 'Paramount Textile PLC (Gazipur)', 'Used in §10.3 woven worked vector'),
  ('fabric_woven_twill_stretch', 'Fabric', '98/2 Cotton/Elastane Peached Stretch Twill (57" Cuttable)',
   '245 GSM reactive-dyed bottomweight chino twill',
   'woven', 'yd', 2.8500, 'Ha-Meem Denim & Woven Mills', 'For woven trousers & shorts'),

  -- BUTTONS (priced per gross = 144 pcs)
  ('button_poly_4h_14l', 'Buttons', '14L 4-Hole Chalk Polyester Shirt Button (DTM)',
   '9.0 mm collar-down / cuff button, lead & phthalate free',
   'both', 'gross', 1.4000, 'Savar Button & Buckle Ind.', '1 gross = 144 pcs'),
  ('button_poly_4h_18l', 'Buttons', '18L 4-Hole Rim-Engraved DTM Polyester Polo Button',
   '11.5 mm matte placket button, laser-engraved rim, needle-detector safe',
   'both', 'gross', 1.8000, 'Savar Button & Buckle Ind.', 'Default fallback ligne ($0.0125/pc)'),
  ('button_poly_4h_20l', 'Buttons', '20L 4-Hole Heavy Polo / Overshirt Polyester Button',
   '12.7 mm thick-rim resin button, DTM dyed',
   'both', 'gross', 2.1500, 'Savar Button & Buckle Ind.', '1 gross = 144 pcs'),

  -- ZIPPERS
  ('zipper_nylon_no3_closed', 'Zippers', '#3 Nylon Coil Closed-End Zipper (18 cm, Auto-Lock)',
   'Oeko-Tex Class I polyester tape, DTM puller, nickel-free',
   'both', 'pc', 0.1400, 'YKK Bangladesh Pte Ltd. (DEPZ)', 'Quarter-zip & pocket'),
  ('zipper_metal_no4_ybrass', 'Zippers', '#4 Y-Teeth Antique Brass Metal Fly Zipper (16 cm)',
   'Heavy cotton tape trouser fly zipper, semi-auto pin lock',
   'woven', 'pc', 0.2400, 'YKK Bangladesh Pte Ltd. (DEPZ)', 'Chino / denim fly'),

  -- LABELS & HANG TAGS
  ('label_main_woven', 'Labels', 'High-Density Recycled Damask Woven Main Label',
   '100% GRS recycled polyester damask, ultrasonic soft-cut center fold',
   'both', 'pc', 0.0350, 'Paxar / Avery Dennison Bangladesh (CEPZ)', 'Brand neck label'),
  ('label_care_printed', 'Labels', 'Multi-Leaf Printed Satin Wash & Care Label',
   '3-page double-sided rotary print, wash fastness 60C × 25 cycles',
   'both', 'pc', 0.0120, 'Paxar / Avery Dennison Bangladesh (CEPZ)', 'Includes fiber & wash icons'),
  ('label_size_woven', 'Labels', 'Woven Loop-Fold Size Tab Pip (XS-3XL)',
   'Soft taffeta/damask size tab stitched beside main label',
   'both', 'pc', 0.0080, 'Adzi Trims Ltd. (Ashulia)', 'Split by size in BOM'),
  ('hangtag_with_string', 'Labels', '350 GSM FSC Kraft Hang Tag + Cotton String & Bullet Seal',
   'Offset print + blind deboss + organic cotton locker loop string',
   'both', 'pc', 0.0450, 'Adzi Trims Ltd. (Ashulia)', '2-piece retail hangtag set'),

  -- SEWING THREAD
  ('thread_spun_poly_40_2_4000m', 'Thread', '40/2 (Tex 27) Spun Polyester Sewing Thread Cone (4,000 m)',
   'High-tenacity DTM sewing thread for 301/406/514/516 seams',
   'both', 'cone', 1.1000, 'Coats Bangladesh Ltd. (Gazipur)', '4,000 m per cone'),

  -- POLY & STICKERS
  ('polybag_ldpe_printed', 'Poly', '04-Gauge GRS Recycled LDPE Self-Adhesive Poly Bag',
   '32×38 cm clear bag w/ 5-language suffocation warning & 2 vent holes',
   'both', 'pc', 0.0180, 'Kallol Packaging (Tongi)', '2% wastage default'),
  ('sticker_barcode', 'Packing', 'Thermal EAN-13 Barcode & Size Poly Sticker',
   '4.0×2.5 cm smudge-proof thermal transfer sticker',
   'both', 'pc', 0.0040, 'Adzi Trims Ltd. (Ashulia)', 'Split by colorway × size'),

  -- MASTER CARTON
  ('carton_5ply_export', 'Carton', '5-Ply Export Corrugated Master Carton (60×40×30 cm)',
   '150/120/120/120/150 GSM virgin kraft liner, B+C flute, >= 14 kg/cm2 burst',
   'both', 'carton', 1.1500, 'Bashundhara Paper & Packaging (Meghnaghat)', 'Includes 2 PP straps & tape'),

  -- DECORATION: EMBROIDERY / PRINT / WASH
  ('embroidery_per_1000_stitches', 'Embroidery', 'Tajima Multi-Head Direct Embroidery (per 1,000 Stitches)',
   'Includes Madeira rayon/poly thread & non-woven tear-away backing',
   'both', '1000_stitches', 0.0150, 'In-House Embroidery Section', '6,000 stitches = $0.09/pc'),
  ('print_pigment_chest_a4', 'Print', 'PVC-Free Water-Based / High-Density Screen Print (A4)',
   'Up to 4 colors on M&R carousel + conveyor curing, ZDHC MRSL compliant',
   'both', 'pc', 0.1400, 'In-House Printing Section', 'Chest or back placement'),
  ('wash_enzyme_softener', 'Washing', 'Garment Bio-Enzyme & Micro-Silicon Softener Wash',
   'Tumble wash + hydro-extraction + steam calendar for premium handfeel',
   'both', 'pc', 0.0800, 'Tongi Washing & Wet Plant', 'Used on NW-PL-2611 demo polo'),

  -- COST OF MAKING (CM per dozen)
  ('cm_knit_tshirt', 'CM', 'Cost of Making (CM) — Basic Crew-Neck Knit T-Shirt',
   'SMV 6.5 min, 72% line efficiency, overhead $0.055/min',
   'knit', 'dz', 7.2000, 'Sewing Floor Line 1-4 (Gazipur)', 'Includes cutting, sewing, finishing'),
  ('cm_knit_polo', 'CM', 'Cost of Making (CM) — Placket Piqué Polo w/ Rib Collar & Cuff',
   'SMV 11.5 min, 68% line efficiency, box placket + side vent operations',
   'knit', 'dz', 10.5000, 'Sewing Floor Line 5-8 (Gazipur)', 'Used on NW-PL-2611 demo polo'),
  ('cm_woven_shirt', 'CM', 'Cost of Making (CM) — Long-Sleeve Woven Casual Shirt',
   'SMV 21.0 min, 65% line efficiency, fused collar/cuff + single-needle seams',
   'woven', 'dz', 16.5000, 'Woven Sewing Unit (Ashulia)', 'Includes pressing & collar stand pack'),
  ('cm_woven_trouser', 'CM', 'Cost of Making (CM) — 5-Pocket Stretch Chino Trouser',
   'SMV 24.0 min, 64% line efficiency, bartacks + metal fly + waistband',
   'woven', 'dz', 18.0000, 'Woven Sewing Unit (Ashulia)', 'Includes garment pressing'),

  -- DEFAULT COSTING PARAMETERS (editable per style & globally)
  ('param_cutting_wastage_knit', 'Parameter', 'Default Knit Cutting & End-Bit Wastage %',
   'Applied on net knit kg/dz to obtain finished fabric kg/dz',
   'knit', 'percent', 8.0000, NULL, 'Typical BD knit range: 7-10%'),
  ('param_process_loss_knit', 'Parameter', 'Default Knit Dyeing & Compacting Process Loss %',
   'Applied via C_fin / (1 - p/100) to calculate grey yarn/fabric booking',
   'knit', 'percent', 10.0000, NULL, 'Typical reactive dyeing loss: 8-12%'),
  ('param_wastage_woven', 'Parameter', 'Default Woven Spreading & Cutting Wastage %',
   'Applied on net woven marker yards/dz',
   'woven', 'percent', 3.0000, NULL, 'Typical woven cutting wastage: 2-4%'),
  ('param_marker_efficiency_woven', 'Parameter', 'Default Woven Pre-Marker Efficiency %',
   'Used in rectangle pre-marker woven estimate before CAD marker is ready',
   'woven', 'percent', 82.0000, NULL, 'Typical woven shirt marker: 80-86%'),
  ('param_trims_wastage', 'Parameter', 'Default General Trims & Labels Wastage %',
   'Fallback wastage for labels, hangtags, stickers (buttons=5%, poly=2%)',
   'both', 'percent', 3.0000, NULL, 'Category overrides in constants.ts'),
  ('param_thread_wastage', 'Parameter', 'Default Sewing Thread Cone Wastage & Run-Off %',
   'Unwound tail, re-threading, and tension waste on sewing floor',
   'both', 'percent', 15.0000, NULL, 'Coats RMG benchmark: 12-15%'),
  ('param_commercial_pct', 'Parameter', 'Default Commercial, Back-to-Back LC & C&F Charge %',
   'Bank LC commission, inland transport to Chattogram port, SGS inspection',
   'both', 'percent', 5.0000, NULL, 'Applied on manufacturing subtotal'),
  ('param_margin_pct', 'Parameter', 'Default Factory Profit Markup %',
   'Markup applied on Total Cost (Subtotal + Commercial) to reach FOB',
   'both', 'percent', 8.0000, NULL, 'FOB = TotalCost * (1 + margin/100)')
ON CONFLICT (rate_key) DO UPDATE SET
  category     = EXCLUDED.category,
  item_name    = EXCLUDED.item_name,
  description  = EXCLUDED.description,
  garment_type = EXCLUDED.garment_type,
  unit         = EXCLUDED.unit,
  unit_price   = EXCLUDED.unit_price,
  supplier     = EXCLUDED.supplier,
  notes        = EXCLUDED.notes,
  is_active    = true;

-- =============================================================================
-- 9. SEED DATA — 6 Demo Department Contacts (Gazipur Factory + Buyer Desk)
--    Cleanly re-seeded per primary department for out-of-the-box 1-click dispatch.
-- =============================================================================

DELETE FROM public.department_contacts
WHERE email LIKE '%.demo@merchflow-rmg.example'
   OR email = 'sourcing.demo@nordwind-apparel.example';

INSERT INTO public.department_contacts (
  department, contact_name, designation, email, whatsapp_e164,
  prefers_email, prefers_whatsapp, is_primary, is_active
)
VALUES
  ('knitting_dyeing', 'Engr. Mahmudul Hasan', 'GM — Knitting & Wet Processing',
   'knitting.demo@merchflow-rmg.example', '8801711000001', true, true, true, true),
  ('store_trims', 'Farhana Yasmin', 'AGM — Central Store & Trims Procurement',
   'store.demo@merchflow-rmg.example', '8801711000002', true, true, true, true),
  ('cad_cutting', 'Md. Rakibul Islam', 'Senior Manager — CAD Marker & Cutting',
   'cad.demo@merchflow-rmg.example', '8801711000003', true, true, true, true),
  ('sample_ie', 'Tanvir Ahmed Chowdhury', 'Head of Sample Room & Industrial Engineering',
   'sample.demo@merchflow-rmg.example', '8801711000004', true, true, true, true),
  ('wash_print_emb', 'Kamrul Ahsan', 'Manager — Embroidery, Printing & Washing',
   'embellishment.demo@merchflow-rmg.example', '8801711000005', true, true, true, true),
  ('buyer_clarification', 'Lukas Lindqvist', 'Senior Technical Buyer — Nordwind Apparel GmbH',
   'sourcing.demo@nordwind-apparel.example', '494012345678', true, false, true, true);

-- =============================================================================
-- 10. SEED DATA — 12 Standard Knit & Woven Missing-Info Checklist Rules
--     On DEMO_TECHPACK (`NW-PL-2611`), rules 4 (`shrinkage`), 8 (`button_ligne`),
--     and 11 (`packing_ratio`) evaluate as MISSING (1 critical, 2 warning).
-- =============================================================================

INSERT INTO public.missing_checklists (
  field_key, label, garment_type, severity, json_paths, applies_when,
  input_type, default_value, unit, department, impacts_costing,
  buyer_question, sort_order, is_active
)
VALUES
  (
    'fabric_gsm',
    'Main Fabric GSM',
    'both',
    'critical',
    '["fabrics[role=main].gsm"]'::jsonb,
    NULL,
    'number',
    '220'::jsonb,
    'GSM',
    'knitting_dyeing',
    true,
    'Please confirm the finished fabric weight (GSM) and allowable GSM tolerance (+/- %) for the main shell fabric.',
    10,
    true
  ),
  (
    'fabric_composition',
    'Main Fabric Fiber Composition',
    'both',
    'critical',
    '["fabrics[role=main].composition"]'::jsonb,
    NULL,
    'text',
    NULL,
    NULL,
    'knitting_dyeing',
    false,
    'Please confirm the exact fiber composition percentage (e.g. 100% Combed Cotton or 60/40 CVC) for yarn booking and care-label printing.',
    20,
    true
  ),
  (
    'rib_gsm',
    'Rib / Collar Fabric GSM',
    'knit',
    'warning',
    '["fabrics[role=rib].gsm"]'::jsonb,
    '{"exists": "fabrics[role=rib]"}'::jsonb,
    'number',
    '220'::jsonb,
    'GSM',
    'knitting_dyeing',
    true,
    'Please confirm the finished GSM and spandex content for the rib collar/cuff fabric.',
    30,
    true
  ),
  (
    'shrinkage',
    'Fabric Shrinkage %',
    'both',
    'critical',
    '["shrinkage.lengthPct", "shrinkage.widthPct"]'::jsonb,
    NULL,
    'percent_pair',
    '{"lengthPct": 5, "widthPct": 5}'::jsonb,
    '%',
    'knitting_dyeing',
    true,
    'Please confirm the maximum allowable shrinkage (length x width, %) after wash and the test method (e.g. ISO 6330 / AATCC 135).',
    40,
    true
  ),
  (
    'usable_width',
    'Cuttable / Open Fabric Width',
    'both',
    'critical',
    '["fabrics[role=main].usableWidth"]'::jsonb,
    NULL,
    'number',
    '145'::jsonb,
    'cm',
    'cad_cutting',
    true,
    'Please confirm the minimum cuttable / open finished fabric width so CAD can finalize marker efficiency.',
    50,
    true
  ),
  (
    'pantone_codes',
    'Colorway Pantone Reference',
    'both',
    'critical',
    '["colorways[*].pantone"]'::jsonb,
    NULL,
    'pantone_list',
    NULL,
    NULL,
    'knitting_dyeing',
    false,
    'Please provide the official Pantone TCX/TPG color standard (or physical swatch courier details) for every colorway to initiate lab-dips.',
    60,
    true
  ),
  (
    'size_breakdown',
    'Order Size Breakdown & Ratio',
    'both',
    'critical',
    '["orderQuantities.sizeRatio", "orderQuantities.breakdown"]'::jsonb,
    NULL,
    'size_breakdown',
    NULL,
    'pcs',
    'cad_cutting',
    true,
    'Please confirm the colorway-wise size breakdown quantities and size ratio for bulk fabric & size-label booking.',
    70,
    true
  ),
  (
    'button_ligne',
    'Button Size (Ligne)',
    'both',
    'warning',
    '["trims[category=button].size"]'::jsonb,
    '{"exists": "trims[category=button]"}'::jsonb,
    'ligne',
    '"18L"'::jsonb,
    'L',
    'store_trims',
    true,
    'Please confirm the button size in ligne (e.g. 16L / 18L) for the front placket and spare button.',
    80,
    true
  ),
  (
    'zipper_spec',
    'Zipper Gauge & Length',
    'both',
    'warning',
    '["trims[category=zipper].size"]'::jsonb,
    '{"exists": "trims[category=zipper]"}'::jsonb,
    'text',
    NULL,
    NULL,
    'store_trims',
    true,
    'Please confirm the zipper gauge (#3/#4/#5), exact length by size grade, teeth material, and slider lock type.',
    90,
    true
  ),
  (
    'embroidery_stitches',
    'Embroidery Stitch Count',
    'both',
    'warning',
    '["decorations[type=embroidery].stitchCount"]'::jsonb,
    '{"exists": "decorations[type=embroidery]"}'::jsonb,
    'number',
    '5000'::jsonb,
    'stitches',
    'wash_print_emb',
    true,
    'Please share the DST artwork or confirm the approximate stitch count and dimensions for the embroidery placement.',
    100,
    true
  ),
  (
    'packing_ratio',
    'Carton Packing Ratio',
    'both',
    'warning',
    '["packing.pcsPerCarton", "packing.ratioType"]'::jsonb,
    NULL,
    'ratio',
    '{"pcsPerCarton": 24, "ratioType": "solid", "assortmentRatio": null}'::jsonb,
    'pcs/ctn',
    'store_trims',
    true,
    'Please confirm the pcs per carton and whether packing is solid colour/solid size or assorted (with ratio).',
    110,
    true
  ),
  (
    'testing_standard',
    'Physical & Chemical Testing Standard',
    'both',
    'warning',
    '["testing.standard"]'::jsonb,
    NULL,
    'text',
    NULL,
    NULL,
    'buyer_clarification',
    false,
    'Please confirm the required physical/chemical testing protocol (e.g. OEKO-TEX, REACH, ISO/AATCC) and nominated 3rd-party lab (SGS/ITS/BV).',
    120,
    true
  )
ON CONFLICT (field_key) DO UPDATE SET
  label           = EXCLUDED.label,
  garment_type    = EXCLUDED.garment_type,
  severity        = EXCLUDED.severity,
  json_paths      = EXCLUDED.json_paths,
  applies_when    = EXCLUDED.applies_when,
  input_type      = EXCLUDED.input_type,
  default_value   = EXCLUDED.default_value,
  unit            = EXCLUDED.unit,
  department      = EXCLUDED.department,
  impacts_costing = EXCLUDED.impacts_costing,
  buyer_question  = EXCLUDED.buyer_question,
  sort_order      = EXCLUDED.sort_order,
  is_active       = EXCLUDED.is_active;

COMMIT;
