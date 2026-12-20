export const CM_PER_INCH = 2.54;

export const toCm = (v: number, unit: 'cm' | 'inch'): number =>
  unit === 'cm' ? v : v * CM_PER_INCH;

export const toIn = (v: number, unit: 'cm' | 'inch'): number =>
  unit === 'inch' ? v : v / CM_PER_INCH;

const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
};

/**
 * Parses "23 1/2", "23½", "23-1/2", "23.5", '23.5"', "59 cm", "240 gsm", "5%", "23,5" -> number | null.
 * Performs no rounding.
 */
export function parseMeasurement(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw !== 'string') return null;

  let s = raw.trim();
  if (!s) return null;

  // Strip leading +/-± tolerance marker only if it's ±
  s = s.replace(/^±\s*/, '');

  // Strip common trailing/embedded unit text
  s = s
    .replace(/["”″′']/g, '')
    .replace(/\b(cm|mm|in|inch|inches|gsm|g\/m2|g\/m²|yd|yds|yards|m|meters|metres|pcs|pc|dz|kg|g|l|ligne|lignes|stitches)\b/gi, '')
    .replace(/%/g, '')
    .trim();

  if (!s) return null;

  // Replace European decimal comma when surrounded by digits (e.g., "23,5" -> "23.5")
  // Preserve thousands separators like "6,000" when followed by 3 digits
  if (/^-?\d+,\d{1,2}$/.test(s)) {
    s = s.replace(',', '.');
  } else {
    s = s.replace(/,(?=\d{3}\b)/g, '');
  }

  // Case 1: Mixed unicode fraction e.g. "23½" or "23 ½" or "-23½"
  const unicodeMatch = /^(-?\d+(?:\.\d+)?)\s*([¼½¾⅛⅜⅝⅞⅓⅔])$/.exec(s);
  if (unicodeMatch) {
    const whole = Number(unicodeMatch[1]);
    const frac = UNICODE_FRACTIONS[unicodeMatch[2]];
    if (Number.isFinite(whole) && frac !== undefined) {
      return whole < 0 ? whole - frac : whole + frac;
    }
  }

  // Case 2: Standalone unicode fraction e.g. "½"
  const standaloneUnicode = /^(-?)([¼½¾⅛⅜⅝⅞⅓⅔])$/.exec(s);
  if (standaloneUnicode) {
    const frac = UNICODE_FRACTIONS[standaloneUnicode[2]];
    if (frac !== undefined) {
      return standaloneUnicode[1] === '-' ? -frac : frac;
    }
  }

  // Case 3: Mixed ASCII fraction e.g. "23 1/2" or "23-1/2"
  const mixedFrac = /^(-?\d+)[\s-]+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (mixedFrac) {
    const whole = Number(mixedFrac[1]);
    const num = Number(mixedFrac[2]);
    const den = Number(mixedFrac[3]);
    if (Number.isFinite(whole) && Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      const frac = num / den;
      return whole < 0 ? whole - frac : whole + frac;
    }
  }

  // Case 4: Simple fraction e.g. "1/2"
  const simpleFrac = /^(-?\d+)\s*\/\s*(\d+)$/.exec(s);
  if (simpleFrac) {
    const num = Number(simpleFrac[1]);
    const den = Number(simpleFrac[2]);
    if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
      return num / den;
    }
  }

  // Case 5: Plain float or integer (extract leading number if trailing notes remain)
  const plain = /^(-?\d+(?:\.\d+)?)/.exec(s);
  if (plain) {
    const n = Number(plain[1]);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}
