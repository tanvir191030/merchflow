import type { GarmentType, ProductCategory } from '@/types/common';
import type { KnitComponent, WovenPiece } from '@/types/costing';
import type { PomKey } from '@/types/techpack';
import { round } from './numbers';

export interface Allowances {
  bodyLength: number;
  chestWidth: number;
  sleeveLength: number;
  bicepWidth: number;
}

function fmt(n: number): string {
  return String(round(n, 2));
}

export function buildComponents(
  category: ProductCategory,
  garmentType: GarmentType,
  pom: (k: PomKey) => number | null,
  allowances: Allowances,
  warnings: string[],
  blockers: string[],
): { knit?: KnitComponent[]; woven?: WovenPiece[] } {
  const isBottom = category === 'trouser' || category === 'shorts';

  if (isBottom) {
    const outseam = pom('outseam');
    const halfHip = pom('half_hip');
    const halfWaist = pom('half_waist');
    const wbHeightRaw = pom('waistband_height');

    if (outseam === null || halfHip === null) {
      if (outseam === null) blockers.push('Missing primary POM: outseam at base size');
      if (halfHip === null) blockers.push('Missing primary POM: half_hip at base size');
      return garmentType === 'knit' ? { knit: [] } : { woven: [] };
    }

    const isKnit = garmentType === 'knit';
    const frontWidthAdd = isKnit ? 5 : 2;
    const backLenAdd = isKnit ? 2.5 : 1;
    const backWidthAdd = isKnit ? 9 : 3.5;
    const wbLenAdd = isKnit ? 10 : 4;
    const wbDefaultH = isKnit ? 4 : 1.5;
    const wbWidthAdd = isKnit ? 2.5 : 1;

    const wbHeight = wbHeightRaw ?? wbDefaultH;
    if (wbHeightRaw === null) {
      warnings.push(`Waistband height missing — used default ${wbDefaultH} ${isKnit ? 'cm' : 'in'}`);
    }
    const waist = halfWaist ?? halfHip * 0.85;
    if (halfWaist === null) {
      warnings.push('Half waist missing — estimated as 0.85 × half hip');
    }

    const frontL = round(outseam + allowances.bodyLength, 4);
    const frontW = round(halfHip / 2 + frontWidthAdd + allowances.chestWidth, 4);
    const backL = round(outseam + allowances.bodyLength + backLenAdd, 4);
    const backW = round(halfHip / 2 + backWidthAdd + allowances.chestWidth, 4);
    const wbL = round(2 * waist + wbLenAdd, 4);
    const wbW = round(2 * wbHeight + wbWidthAdd, 4);

    if (isKnit) {
      return {
        knit: [
          {
            name: 'Front panels',
            fabric: 'main',
            pieces: 2,
            lengthCm: frontL,
            widthCm: frontW,
            derivation: `2 × (OS ${fmt(outseam)} + ${fmt(allowances.bodyLength)}) × (½H/2 ${fmt(halfHip / 2)} + ${frontWidthAdd} + ${fmt(allowances.chestWidth)})`,
          },
          {
            name: 'Back panels',
            fabric: 'main',
            pieces: 2,
            lengthCm: backL,
            widthCm: backW,
            derivation: `2 × (OS ${fmt(outseam)} + ${fmt(allowances.bodyLength)} + ${backLenAdd}) × (½H/2 ${fmt(halfHip / 2)} + ${backWidthAdd} + ${fmt(allowances.chestWidth)})`,
          },
          {
            name: 'Waistband',
            fabric: 'main',
            pieces: 1,
            lengthCm: wbL,
            widthCm: wbW,
            derivation: `1 × (2 × ½W ${fmt(waist)} + ${wbLenAdd}) × (2 × WBH ${fmt(wbHeight)} + ${wbWidthAdd})`,
          },
        ],
      };
    }

    return {
      woven: [
        {
          name: 'Front panels',
          pieces: 2,
          lengthIn: frontL,
          widthIn: frontW,
          derivation: `2 × (OS ${fmt(outseam)} + ${fmt(allowances.bodyLength)}) × (½H/2 ${fmt(halfHip / 2)} + ${frontWidthAdd} + ${fmt(allowances.chestWidth)})`,
        },
        {
          name: 'Back panels',
          pieces: 2,
          lengthIn: backL,
          widthIn: backW,
          derivation: `2 × (OS ${fmt(outseam)} + ${fmt(allowances.bodyLength)} + ${backLenAdd}) × (½H/2 ${fmt(halfHip / 2)} + ${backWidthAdd} + ${fmt(allowances.chestWidth)})`,
        },
        {
          name: 'Waistband',
          pieces: 1,
          lengthIn: wbL,
          widthIn: wbW,
          derivation: `1 × (2 × ½W ${fmt(waist)} + ${wbLenAdd}) × (2 × WBH ${fmt(wbHeight)} + ${wbWidthAdd})`,
        },
      ],
    };
  }

  // TOP family (polo, tshirt, sweatshirt, hoodie, shirt, jacket, dress, other)
  const bl = pom('body_length');
  const halfChest = pom('half_chest');
  const sl = pom('sleeve_length');
  const halfBicepRaw = pom('half_bicep');
  const armhole = pom('armhole_straight');

  if (bl === null || halfChest === null) {
    if (bl === null) blockers.push('Missing primary POM: body_length at base size');
    if (halfChest === null) blockers.push('Missing primary POM: half_chest at base size');
    return garmentType === 'knit' ? { knit: [] } : { woven: [] };
  }

  let halfBicep: number | null = halfBicepRaw;
  if (sl !== null && halfBicep === null) {
    if (armhole !== null) {
      halfBicep = round(armhole * 0.9, 4);
      warnings.push('Half bicep missing — estimated from 0.9 × armhole straight');
    } else {
      warnings.push('Half bicep & armhole missing — sleeves omitted from consumption');
    }
  } else if (sl === null) {
    warnings.push('Sleeve length missing — sleeveless assumed');
  }

  if (garmentType === 'knit') {
    const knit: KnitComponent[] = [];

    // Body panels
    knit.push({
      name: 'Body panels',
      fabric: 'main',
      pieces: 2,
      lengthCm: round(bl + allowances.bodyLength, 4),
      widthCm: round(halfChest + allowances.chestWidth, 4),
      derivation: `2 × (BL ${fmt(bl)} + ${fmt(allowances.bodyLength)}) × (½C ${fmt(halfChest)} + ${fmt(allowances.chestWidth)})`,
    });

    // Sleeves
    if (sl !== null && halfBicep !== null) {
      knit.push({
        name: 'Sleeves',
        fabric: 'main',
        pieces: 2,
        lengthCm: round(sl + allowances.sleeveLength, 4),
        widthCm: round(2 * halfBicep + allowances.bicepWidth, 4),
        derivation: `2 × (SL ${fmt(sl)} + ${fmt(allowances.sleeveLength)}) × (2×½B ${fmt(halfBicep)} + ${fmt(allowances.bicepWidth)})`,
      });
    }

    // Category extras (knit, cm)
    if (category === 'polo') {
      const plLen = pom('placket_length');
      const plWid = pom('placket_width');
      const pL = plLen ?? 14;
      const pW = plWid ?? 2.5;
      if (plLen === null) warnings.push('Placket length missing — used default 14 cm');
      if (plWid === null) warnings.push('Placket width missing — used default 2.5 cm');
      knit.push({
        name: 'Placket',
        fabric: 'main',
        pieces: 2,
        lengthCm: round(pL + 2, 4),
        widthCm: round(pW * 2 + 1, 4),
        derivation: `2 × (${fmt(pL)} + 2) × (${fmt(pW)} × 2 + 1)`,
      });

      const colLen = pom('collar_length');
      const colH = pom('collar_height');
      const cL = colLen ?? 42;
      const cH = colH ?? 7;
      if (colLen === null) warnings.push('Collar length missing — used default 42 cm');
      if (colH === null) warnings.push('Collar height missing — used default 7 cm');
      knit.push({
        name: 'Collar',
        fabric: 'rib',
        pieces: 1,
        lengthCm: round(cL + 2, 4),
        widthCm: round(cH * 2 + 2, 4),
        derivation: `1 × (${fmt(cL)} + 2) × (${fmt(cH)} × 2 + 2)`,
      });

      const halfSlOpen = pom('half_sleeve_opening');
      const cuffH = pom('cuff_height');
      const fallbackSlOpen = halfBicep !== null ? round(halfBicep * 0.85, 4) : 16;
      const so = halfSlOpen ?? fallbackSlOpen;
      const ch = cuffH ?? 2.5;
      if (halfSlOpen === null) {
        warnings.push(`Half sleeve opening missing — used ${fmt(so)} cm`);
      }
      if (cuffH === null) warnings.push('Cuff height missing — used default 2.5 cm');
      knit.push({
        name: 'Sleeve cuff',
        fabric: 'rib',
        pieces: 2,
        lengthCm: round(2 * so, 4),
        widthCm: round(ch * 2 + 1, 4),
        derivation: `2 × (2 × ${fmt(so)}) × (${fmt(ch)} × 2 + 1)`,
      });
    } else if (category === 'tshirt' || category === 'sweatshirt' || category === 'hoodie') {
      if (category === 'tshirt' || category === 'sweatshirt') {
        const nw = pom('neck_width') ?? 18;
        const fnd = pom('front_neck_drop') ?? 9;
        const bnd = pom('back_neck_drop') ?? 2;
        const nrh = pom('neck_rib_height') ?? 2;
        if (pom('neck_width') === null) warnings.push('Neck width missing — used default 18 cm');
        if (pom('front_neck_drop') === null) warnings.push('Front neck drop missing — used default 9 cm');
        if (pom('back_neck_drop') === null) warnings.push('Back neck drop missing — used default 2 cm');
        if (pom('neck_rib_height') === null) warnings.push('Neck rib height missing — used default 2 cm');

        knit.push({
          name: 'Neck rib',
          fabric: 'rib',
          pieces: 1,
          lengthCm: round(0.9 * (2 * nw + fnd + bnd) + 2, 4),
          widthCm: round(nrh * 2 + 1, 4),
          derivation: `1 × (0.9 × (2×${fmt(nw)} + ${fmt(fnd)} + ${fmt(bnd)}) + 2) × (${fmt(nrh)}×2 + 1)`,
        });
      }

      if (category === 'sweatshirt' || category === 'hoodie') {
        const halfSlOpen = pom('half_sleeve_opening');
        const so = halfSlOpen ?? (halfBicep !== null ? round(halfBicep * 0.6, 4) : 12);
        if (halfSlOpen === null) warnings.push(`Half sleeve opening missing — used ${fmt(so)} cm`);
        knit.push({
          name: 'Cuff rib',
          fabric: 'rib',
          pieces: 2,
          lengthCm: round(2 * so * 0.85, 4),
          widthCm: 15,
          derivation: `2 × (2 × ${fmt(so)} × 0.85) × (7×2 + 1)`,
        });

        const halfBottom = pom('half_bottom');
        const hb = halfBottom ?? halfChest;
        if (halfBottom === null) warnings.push('Half bottom missing — used half chest');
        knit.push({
          name: 'Waistband rib',
          fabric: 'rib',
          pieces: 1,
          lengthCm: round(2 * hb * 0.9 + 2, 4),
          widthCm: 13,
          derivation: `1 × (2 × ${fmt(hb)} × 0.9 + 2) × (6×2 + 1)`,
        });
      }

      if (category === 'hoodie') {
        knit.push({
          name: 'Hood',
          fabric: 'main',
          pieces: 2,
          lengthCm: 36,
          widthCm: 28,
          derivation: '2 × 36 × 28 (fixed hoodie template)',
        });
        knit.push({
          name: 'Kangaroo pocket',
          fabric: 'main',
          pieces: 1,
          lengthCm: 30,
          widthCm: 22,
          derivation: '1 × 30 × 22 (fixed hoodie template)',
        });
      }
    }

    return { knit };
  }

  // WOVEN top family (inches)
  const woven: WovenPiece[] = [];
  woven.push({
    name: 'Body panels',
    pieces: 2,
    lengthIn: round(bl + allowances.bodyLength, 4),
    widthIn: round(halfChest + allowances.chestWidth, 4),
    derivation: `2 × (BL ${fmt(bl)} + ${fmt(allowances.bodyLength)}) × (½C ${fmt(halfChest)} + ${fmt(allowances.chestWidth)})`,
  });

  if (sl !== null && halfBicep !== null) {
    woven.push({
      name: 'Sleeves',
      pieces: 2,
      lengthIn: round(sl + allowances.sleeveLength, 4),
      widthIn: round(2 * halfBicep + allowances.bicepWidth, 4),
      derivation: `2 × (SL ${fmt(sl)} + ${fmt(allowances.sleeveLength)}) × (2×½B ${fmt(halfBicep)} + ${fmt(allowances.bicepWidth)})`,
    });
  }

  if (category === 'shirt') {
    const colLen = pom('collar_length');
    const colH = pom('collar_height');
    const cL = colLen ?? 17;
    const cH = colH ?? 3;
    if (colLen === null) warnings.push('Collar length missing — used default 17 in');
    if (colH === null) warnings.push('Collar height missing — used default 3 in');

    woven.push({
      name: 'Collar',
      pieces: 2,
      lengthIn: round(cL + 1, 4),
      widthIn: round(cH + 1, 4),
      derivation: `2 × (${fmt(cL)} + 1) × (${fmt(cH)} + 1)`,
    });
    woven.push({
      name: 'Collar band',
      pieces: 2,
      lengthIn: round(cL + 1, 4),
      widthIn: 2.5,
      derivation: `2 × (${fmt(cL)} + 1) × 2.5`,
    });

    const halfSlOpen = pom('half_sleeve_opening');
    const cuffH = pom('cuff_height');
    const so = halfSlOpen ?? 4.5;
    const ch = cuffH ?? 2.5;
    if (halfSlOpen === null) warnings.push('Half sleeve opening missing — used default 4.5 in');
    if (cuffH === null) warnings.push('Cuff height missing — used default 2.5 in');
    woven.push({
      name: 'Cuffs',
      pieces: 4,
      lengthIn: round(2 * so + 1, 4),
      widthIn: round(ch + 0.5, 4),
      derivation: `4 × (2×${fmt(so)} + 1) × (${fmt(ch)} + 0.5)`,
    });

    const shW = pom('shoulder_width');
    const sw = shW ?? 19;
    if (shW === null) warnings.push('Shoulder width missing — used default 19 in');
    woven.push({
      name: 'Yoke',
      pieces: 2,
      lengthIn: round(sw + 1, 4),
      widthIn: 5,
      derivation: `2 × (${fmt(sw)} + 1) × 5`,
    });

    woven.push({
      name: 'Chest pocket',
      pieces: 1,
      lengthIn: 6,
      widthIn: 7,
      derivation: '1 × 6 × 7 (fixed shirt pocket)',
    });
  }

  return { woven };
}
