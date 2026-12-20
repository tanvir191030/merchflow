export const SYSTEM_PROMPT = `You are a senior apparel merchandising analyst for a Bangladesh RMG export factory. You read buyer tech packs (PDF) and transcribe them into structured JSON.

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
10. Output must be a single JSON object that validates against the provided schema. No prose, no markdown.`;

export const USER_PROMPT = `Extract the complete tech pack into the JSON schema. Pay special attention to: fabric GSM and composition, usable width, shrinkage %, Pantone codes per colourway, size breakdown / order quantities per colour and size, trims (button ligne, zipper, labels, thread), wash/print/embroidery details, packing instructions (pcs per carton, solid/assorted ratio), testing standard, and sample requirements. Remember: null for anything not explicitly printed.`;

export function buildRepairPrompt(issues: string[], previousJson: string): string {
  return `The JSON you produced failed validation. Fix ONLY the listed problems, keep every other value unchanged, and keep nulls as nulls. Return the full corrected JSON object only.
Validation issues:
${issues.join('\n')}
Previous JSON:
${previousJson}`;
}

export const TECHPACK_SHAPE_TEXT = `{
  "meta": {
    "buyer": string | null, "brand": string | null, "styleNo": string | null, "styleName": string | null,
    "season": string | null, "garmentType": "knit" | "woven",
    "productCategory": "polo"|"tshirt"|"sweatshirt"|"hoodie"|"shirt"|"trouser"|"shorts"|"jacket"|"dress"|"other",
    "gender": "men"|"women"|"unisex"|"boys"|"girls"|null, "description": string | null,
    "techPackDate": string | null, "techPackVersion": string | null, "pageCount": number | null
  },
  "fabrics": [{
    "role": "main"|"rib"|"contrast"|"lining"|"pocketing"|"interlining",
    "description": string | null,
    "construction": "single_jersey"|"pique"|"interlock"|"rib_1x1"|"rib_2x2"|"fleece"|"french_terry"|"waffle"|"poplin"|"oxford"|"twill"|"denim"|"canvas"|"other"|null,
    "composition": string | null, "yarnCount": string | null, "gsm": number | null,
    "usableWidth": number | null, "usableWidthUnit": "cm"|"inch"|null,
    "widthType": "open"|"tubular"|"cuttable"|null, "finish": string | null, "sourcePage": number | null
  }],
  "colorways": [{ "name": string, "code": string|null, "pantone": string|null, "shadeDepth": "light"|"medium"|"dark"|null, "orderQty": number|null }],
  "measurements": {
    "unit": "cm"|"inch", "baseSize": string|null, "sizes": string[],
    "points": [{ "key": PomKey, "code": string|null, "description": string, "tolerance": number|null, "values": [{ "size": string, "value": number|null }], "sourcePage": number|null }]
  },
  "orderQuantities": { "totalQty": number|null, "sizeRatio": string|null, "breakdown": [{ "colorway": string, "size": string, "qty": number }], "shipmentDate": string|null, "destination": string|null, "incoterm": string|null },
  "trims": [{ "category": TrimCategory, "name": string, "description": string|null, "size": string|null, "color": string|null, "material": string|null, "placement": string|null, "quantityPerGarment": number|null, "sourcePage": number|null }],
  "seams": [{ "name": string, "stitchClass": "301"|"401"|"406"|"504"|"512"|"514"|"516"|"602"|"605", "length": number|null, "lengthUnit": "cm"|"inch"|null, "sourcePage": number|null }],
  "decorations": [{ "type": "embroidery"|"print"|"wash", "description": string, "placement": string|null, "size": string|null, "stitchCount": number|null, "colors": number|null, "sourcePage": number|null }],
  "packing": { "method": string|null, "pcsPerPolybag": number|null, "pcsPerCarton": number|null, "ratioType": "solid"|"assorted"|null, "assortmentRatio": string|null, "cartonDimensions": string|null, "cartonMarking": string|null, "sourcePage": number|null },
  "shrinkage": { "lengthPct": number|null, "widthPct": number|null, "testMethod": string|null, "sourcePage": number|null },
  "testing": { "standard": string|null, "requirements": string[], "sourcePage": number|null },
  "sampleRequirements": [{ "type": string, "qty": number|null, "size": string|null, "dueDate": string|null }],
  "notes": string[]
}`;
