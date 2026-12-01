// =============================================================================
// PixelMind 2D Studio Engine (Under-the-Hood Pixel Art Pipeline)
// Auto-detects pixel grids, aligns sub-pixel phase, removes backgrounds & edge
// halos using pre-trained symbolic rules, and quantizes crisp sprite palettes.
// =============================================================================

export const PALETTE_MAX = 64;
export const GRID_CANDIDATES = [16, 24, 32, 48, 64, 96, 128] as const;

export type Rgb = [number, number, number];
export type Rgba = [number, number, number, number];

export interface CellSample {
  rgb: Rgb;
  fgRgb: Rgb;
  alpha: number;
  mostlyBgEdge: boolean;
  fgCount: number;
  bgCount: number;
  darkFgCount: number;
  maxFgDist: number;
  avgFgDist: number;
}

export interface CellFeatures extends CellSample {
  idx: number;
  x: number;
  y: number;
  dBg: number;
  lum: number;
  sat: number;
  isDarkOutline: boolean;
  extReachable: boolean;
  adjExtBg: number;
  adjDarkOutline: number;
  adjSprite8: number;
  isPinched: boolean;
  pocketBgCandidate: boolean;
}

export interface BgRule {
  id: string;
  name: string;
  targetClass: 'FUNDO' | 'SPRITE';
  origin: 'Inicial' | 'Pré-treinada' | 'Sintetizada';
  weight: number;
  hits: number;
  misses: number;
  dsl: string;
  maxDBg?: number;
  maxSat?: number;
  minLum?: number;
  requireAdjBg?: boolean;
  maxLum?: number;
  minDBg?: number;
  minSat?: number;
}

export interface QuantizeResult {
  grid: Uint8Array;
  palette: Array<string | null>;
  paletteRgb: Array<Rgba | null>;
  gridSize: number;
  transparent: Uint8Array;
  features: CellFeatures[];
  sampledCells: CellSample[];
  bgModels: Rgb[];
  mismatchIndices: number[];
  fidelityPct: number;
  iterations: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgba(hex: string | null): Rgba | null {
  if (!hex || typeof hex !== 'string' || hex[0] !== '#') return null;
  const n = parseInt(hex.slice(1), 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

function colorDistSq(a: number[], b: number[]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

export class BackgroundRuleEngine {
  public rules: BgRule[];
  public bgTol = 46;
  public haloTol = 104;
  public maxHaloSat = 38;
  public pretrainedSamples = 0;
  public learnedCount = 0;
  public lastRemovedCount = 0;
  public lastKeptCount = 0;
  public lastFidelityPct = 100;
  public lastMismatchCount = 0;
  public lastIterations = 0;

  constructor() {
    this.rules = BackgroundRuleEngine.createInitialRules();
    this.pretrainCurriculum();
  }

  static createInitialRules(): BgRule[] {
    return [
      {
        id: 'BGR1_ALFA',
        name: 'Transparência Alfa Nativa',
        targetClass: 'FUNDO',
        origin: 'Inicial',
        weight: 2.5,
        hits: 0,
        misses: 0,
        dsl: 'SE alfa(X,Y) < 90 ENTÃO classe = FUNDO',
      },
      {
        id: 'BGR2_BORDA',
        name: 'Fundo Conectado à Borda',
        targetClass: 'FUNDO',
        origin: 'Inicial',
        weight: 1.95,
        hits: 0,
        misses: 0,
        dsl: 'SE conectado_borda(X,Y) E dist_fundo <= limiar_bg ENTÃO classe = FUNDO',
      },
      {
        id: 'BGR3_HALO',
        name: 'Descontaminação de Halo Branco',
        targetClass: 'FUNDO',
        origin: 'Inicial',
        weight: 1.75,
        hits: 0,
        misses: 0,
        dsl: 'SE adj_fundo >= 1 E sat <= max_sat E dist_fundo <= limiar_halo E !contorno ENTÃO classe = FUNDO',
      },
      {
        id: 'BGR4_BOLSAO',
        name: 'Bolsão Interno de Fundo',
        targetClass: 'FUNDO',
        origin: 'Inicial',
        weight: 1.42,
        hits: 0,
        misses: 0,
        dsl: 'SE ilha_fundo >= 4 E dist_fundo <= 24 E toca_contorno ENTÃO classe = FUNDO',
      },
      {
        id: 'BGR5_SPECK',
        name: 'Limpeza de Ruído Isolado',
        targetClass: 'FUNDO',
        origin: 'Pré-treinada',
        weight: 1.55,
        hits: 0,
        misses: 0,
        dsl: 'SE vizinhos_sprite == 0 E dist_fundo < 140 E !contorno ENTÃO classe = FUNDO',
      },
      {
        id: 'FGR1_CONTORNO',
        name: 'Proteção de Contorno Escuro',
        targetClass: 'SPRITE',
        origin: 'Inicial',
        weight: 2.45,
        hits: 0,
        misses: 0,
        dsl: 'SE (contorno_escuro OU subamostras_escuras >= 2) ENTÃO classe = SPRITE',
      },
      {
        id: 'FGR2_INTERIOR',
        name: 'Proteção de Brancos Internos',
        targetClass: 'SPRITE',
        origin: 'Inicial',
        weight: 2.25,
        hits: 0,
        misses: 0,
        dsl: 'SE !conectado_borda E (adj_fundo == 0 OU dist_fundo > limiar_halo) ENTÃO classe = SPRITE',
      },
      {
        id: 'FGR3_COR',
        name: 'Cor Saturada da Sprite',
        targetClass: 'SPRITE',
        origin: 'Inicial',
        weight: 2.0,
        hits: 0,
        misses: 0,
        dsl: 'SE sat > 38 E dist_fundo > 42 ENTÃO classe = SPRITE',
      },
      {
        id: 'FGR4_PINCA',
        name: 'Brilho / Detalhe Cercado pela Sprite',
        targetClass: 'SPRITE',
        origin: 'Pré-treinada',
        weight: 2.35,
        hits: 0,
        misses: 0,
        dsl: 'SE cercado_sprite(X,Y) E !bolsao ENTÃO classe = SPRITE',
      },
    ];
  }

  public pretrainCurriculum(): number {
    const curriculum: Array<{ shouldBeBg: boolean; feat: Partial<CellFeatures> }> = [
      {
        shouldBeBg: true,
        feat: {
          x: 1, y: 1, alpha: 255, mostlyBgEdge: true, dBg: 88, lum: 204, sat: 12,
          isDarkOutline: false, darkFgCount: 0, fgCount: 4, extReachable: false,
          adjExtBg: 1, adjDarkOutline: 1, pocketBgCandidate: false, adjSprite8: 3, isPinched: false,
        },
      },
      {
        shouldBeBg: true,
        feat: {
          x: 2, y: 2, alpha: 255, mostlyBgEdge: false, dBg: 98, lum: 194, sat: 26,
          isDarkOutline: false, darkFgCount: 0, fgCount: 3, extReachable: false,
          adjExtBg: 1, adjDarkOutline: 1, pocketBgCandidate: false, adjSprite8: 2, isPinched: false,
        },
      },
      {
        shouldBeBg: false,
        feat: {
          x: 3, y: 3, alpha: 255, mostlyBgEdge: false, dBg: 318, lum: 56, sat: 28,
          isDarkOutline: true, darkFgCount: 3, fgCount: 4, extReachable: false,
          adjExtBg: 2, adjDarkOutline: 2, pocketBgCandidate: false, adjSprite8: 3, isPinched: false,
        },
      },
      {
        shouldBeBg: false,
        feat: {
          x: 4, y: 4, alpha: 255, mostlyBgEdge: false, dBg: 334, lum: 44, sat: 24,
          isDarkOutline: true, darkFgCount: 2, fgCount: 3, extReachable: false,
          adjExtBg: 2, adjDarkOutline: 1, pocketBgCandidate: false, adjSprite8: 2, isPinched: false,
        },
      },
      {
        shouldBeBg: false,
        feat: {
          x: 5, y: 5, alpha: 255, mostlyBgEdge: true, dBg: 0, lum: 255, sat: 0,
          isDarkOutline: false, darkFgCount: 0, fgCount: 0, extReachable: false,
          adjExtBg: 0, adjDarkOutline: 0, pocketBgCandidate: false, adjSprite8: 8, isPinched: true,
        },
      },
      {
        shouldBeBg: true,
        feat: {
          x: 7, y: 7, alpha: 255, mostlyBgEdge: true, dBg: 10, lum: 248, sat: 5,
          isDarkOutline: false, darkFgCount: 0, fgCount: 0, extReachable: false,
          adjExtBg: 0, adjDarkOutline: 2, pocketBgCandidate: true, adjSprite8: 3, isPinched: false,
        },
      },
    ];

    let reinforced = 0;
    for (const item of curriculum) {
      const verdict = this.evaluateCell(item.feat as CellFeatures);
      if (verdict.isBg === item.shouldBeBg) {
        const winList = item.shouldBeBg ? verdict.firedBg : verdict.firedFg;
        if (winList.length > 0) {
          winList[0].hits += 1;
          reinforced += 1;
        }
      } else {
        const targetList = item.shouldBeBg ? verdict.firedFg : verdict.firedBg;
        for (const r of targetList) {
          r.misses += 1;
          r.weight = Number(clamp(r.weight - 0.12, 0.4, 3.2).toFixed(2));
        }
        const fixId = item.shouldBeBg
          ? 'BGR3_HALO'
          : item.feat.isPinched
            ? 'FGR4_PINCA'
            : 'FGR1_CONTORNO';
        const fixRule = this.rules.find((r) => r.id === fixId);
        if (fixRule) {
          fixRule.hits += 1;
          fixRule.weight = Number(clamp(fixRule.weight + 0.15, 0.4, 3.2).toFixed(2));
        }
        reinforced += 1;
      }
    }

    this.pretrainedSamples += curriculum.length;
    return reinforced;
  }

  static estimateBgModels(rgbaData: Uint8ClampedArray, width: number, height: number): Rgb[] {
    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
    let transparentBorder = 0;
    let totalBorder = 0;

    const samplePx = (x: number, y: number) => {
      const i = (y * width + x) * 4;
      const a = rgbaData[i + 3];
      totalBorder += 1;
      if (a < 90) {
        transparentBorder += 1;
        return;
      }
      const r = rgbaData[i];
      const g = rgbaData[i + 1];
      const b = rgbaData[i + 2];
      const key = `${Math.round(r / 12)}-${Math.round(g / 12)}-${Math.round(b / 12)}`;
      if (!buckets.has(key)) buckets.set(key, { r: 0, g: 0, b: 0, count: 0 });
      const bk = buckets.get(key)!;
      bk.r += r;
      bk.g += g;
      bk.b += b;
      bk.count += 1;
    };

    const margin = Math.max(1, Math.min(3, Math.floor(Math.min(width, height) * 0.02)));
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (x < margin || x >= width - margin || y < margin || y >= height - margin) {
          samplePx(x, y);
        }
      }
    }

    if (transparentBorder > totalBorder * 0.6 || buckets.size === 0) {
      return [
        [255, 255, 255],
        [228, 228, 228],
      ];
    }

    const sorted = Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map((bk) => ({
        rgb: [bk.r / bk.count, bk.g / bk.count, bk.b / bk.count] as Rgb,
        count: bk.count,
      }));

    const models: Rgb[] = [];
    const opaqueBorder = Math.max(1, totalBorder - transparentBorder);
    for (const c of sorted) {
      if (models.length === 0 || (c.count / opaqueBorder >= 0.08 && models.length < 3)) {
        const tooClose = models.some((m) => Math.sqrt(colorDistSq(m, c.rgb)) < 14);
        if (!tooClose) models.push(c.rgb);
      }
    }
    if (models.length === 0) models.push([255, 255, 255]);
    return models;
  }

  static minBgDist(rgb: number[], bgModels: Rgb[]): number {
    let best = Infinity;
    for (const m of bgModels) {
      const d = Math.sqrt(colorDistSq(rgb, m));
      if (d < best) best = d;
    }
    return best;
  }

  public evaluateCell(feat: CellFeatures) {
    let bgScore = 0;
    let fgScore = 0;
    const firedBg: BgRule[] = [];
    const firedFg: BgRule[] = [];

    for (const rule of this.rules) {
      let match = false;
      if (rule.id === 'BGR1_ALFA') {
        match = feat.alpha < 90;
      } else if (rule.id === 'BGR2_BORDA') {
        match =
          feat.extReachable &&
          (feat.dBg <= this.bgTol || (feat.mostlyBgEdge && feat.sat <= this.maxHaloSat));
      } else if (rule.id === 'BGR3_HALO') {
        match =
          !feat.isDarkOutline &&
          feat.adjExtBg >= 1 &&
          feat.sat <= this.maxHaloSat &&
          feat.dBg <= this.haloTol &&
          (feat.adjDarkOutline >= 1 || feat.mostlyBgEdge || feat.dBg <= this.haloTol * 0.78);
      } else if (rule.id === 'BGR4_BOLSAO') {
        match = !feat.extReachable && feat.pocketBgCandidate;
      } else if (rule.id === 'BGR5_SPECK') {
        match = feat.alpha >= 90 && !feat.isDarkOutline && feat.adjSprite8 === 0 && feat.dBg < 140;
      } else if (rule.id === 'FGR1_CONTORNO') {
        match = feat.isDarkOutline || (feat.darkFgCount >= 2 && feat.alpha >= 90);
      } else if (rule.id === 'FGR2_INTERIOR') {
        match = !feat.extReachable && !feat.pocketBgCandidate && (feat.adjExtBg === 0 || feat.dBg > this.haloTol);
      } else if (rule.id === 'FGR3_COR') {
        match = feat.sat > this.maxHaloSat && feat.dBg > 42 && !feat.mostlyBgEdge;
      } else if (rule.id === 'FGR4_PINCA') {
        match = feat.alpha >= 180 && feat.isPinched && !feat.pocketBgCandidate;
      } else if (rule.origin === 'Sintetizada') {
        if (rule.targetClass === 'FUNDO') {
          match =
            feat.dBg <= (rule.maxDBg ?? 120) &&
            feat.sat <= (rule.maxSat ?? 40) &&
            feat.lum >= (rule.minLum ?? 0) &&
            (!rule.requireAdjBg || feat.adjExtBg >= 1 || feat.extReachable);
        } else {
          match =
            feat.lum <= (rule.maxLum ?? 255) &&
            feat.dBg >= (rule.minDBg ?? 0) &&
            feat.sat >= (rule.minSat ?? 0);
        }
      }

      if (match) {
        if (rule.targetClass === 'FUNDO') {
          bgScore += rule.weight;
          firedBg.push(rule);
        } else {
          fgScore += rule.weight;
          firedFg.push(rule);
        }
      }
    }

    return {
      isBg: bgScore > fgScore,
      bgScore,
      fgScore,
      firedBg,
      firedFg,
    };
  }

  public segmentCells(
    sampledCells: CellSample[],
    gridSize: number,
    bgModels: Rgb[],
    userLocks: Map<number, 'bg' | 'keep'> | null = null
  ) {
    const pixelCount = gridSize * gridSize;
    const features: CellFeatures[] = new Array(pixelCount);

    for (let i = 0; i < pixelCount; i++) {
      const c = sampledCells[i];
      const rgb = c.rgb;
      const dBg = BackgroundRuleEngine.minBgDist(rgb, bgModels);
      const lum = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
      const maxC = Math.max(rgb[0], rgb[1], rgb[2]);
      const sat = maxC - Math.min(rgb[0], rgb[1], rgb[2]);
      features[i] = {
        idx: i,
        x: i % gridSize,
        y: Math.floor(i / gridSize),
        rgb,
        fgRgb: c.fgRgb || rgb,
        alpha: c.alpha,
        mostlyBgEdge: c.mostlyBgEdge,
        fgCount: c.fgCount || 0,
        bgCount: c.bgCount || 0,
        darkFgCount: c.darkFgCount || 0,
        maxFgDist: c.maxFgDist || dBg,
        avgFgDist: c.avgFgDist || 0,
        dBg,
        lum,
        sat,
        isDarkOutline:
          c.alpha >= 90 && dBg > 62 && ((lum < 92 && maxC < 115) || (sat < 40 && lum < 115)),
        extReachable: false,
        adjExtBg: 0,
        adjDarkOutline: 0,
        adjSprite8: 0,
        isPinched: false,
        pocketBgCandidate: false,
      };
    }

    const queue: number[] = [];
    const canTraverseBg = (f: CellFeatures) => {
      if (userLocks && userLocks.get(f.idx) === 'keep') return false;
      if (userLocks && userLocks.get(f.idx) === 'bg') return true;
      return (
        f.alpha < 90 ||
        (!f.isDarkOutline &&
          f.darkFgCount < 2 &&
          (f.dBg <= this.bgTol || (f.mostlyBgEdge && f.sat <= this.maxHaloSat)))
      );
    };

    for (let x = 0; x < gridSize; x++) {
      for (const y of [0, gridSize - 1]) {
        const i = y * gridSize + x;
        if (!features[i].extReachable && canTraverseBg(features[i])) {
          features[i].extReachable = true;
          queue.push(i);
        }
      }
    }
    for (let y = 0; y < gridSize; y++) {
      for (const x of [0, gridSize - 1]) {
        const i = y * gridSize + x;
        if (!features[i].extReachable && canTraverseBg(features[i])) {
          features[i].extReachable = true;
          queue.push(i);
        }
      }
    }

    let head = 0;
    const dirs4 = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    while (head < queue.length) {
      const cur = queue[head++];
      const cx = cur % gridSize;
      const cy = Math.floor(cur / gridSize);
      for (const [dx, dy] of dirs4) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) continue;
        const ni = ny * gridSize + nx;
        if (!features[ni].extReachable && canTraverseBg(features[ni])) {
          features[ni].extReachable = true;
          queue.push(ni);
        }
      }
    }

    const visitedPocket = new Uint8Array(pixelCount);
    const isExactBgMatch = (f: CellFeatures) =>
      !f.extReachable && f.alpha >= 90 && f.dBg <= 24 && f.sat <= 24;
    for (let i = 0; i < pixelCount; i++) {
      if (visitedPocket[i] || !isExactBgMatch(features[i])) continue;
      const comp = [i];
      visitedPocket[i] = 1;
      let touchesOutline = 0;
      let pHead = 0;
      while (pHead < comp.length) {
        const cur = comp[pHead++];
        const cx = cur % gridSize;
        const cy = Math.floor(cur / gridSize);
        for (const [dx, dy] of dirs4) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) continue;
          const ni = ny * gridSize + nx;
          if (features[ni].isDarkOutline) touchesOutline += 1;
          if (!visitedPocket[ni] && isExactBgMatch(features[ni])) {
            visitedPocket[ni] = 1;
            comp.push(ni);
          }
        }
      }
      if (comp.length >= 4 && touchesOutline >= 2) {
        for (const ci of comp) features[ci].pocketBgCandidate = true;
      }
    }

    const isSolidSprite = (nf: CellFeatures) =>
      !nf.extReachable &&
      !nf.pocketBgCandidate &&
      nf.alpha >= 90 &&
      (nf.isDarkOutline || nf.sat > this.maxHaloSat || nf.dBg > this.haloTol);

    for (let i = 0; i < pixelCount; i++) {
      const f = features[i];
      let adjDark = 0;
      let adjSprite = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = f.x + dx;
          const ny = f.y + dy;
          if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) continue;
          const nf = features[ny * gridSize + nx];
          if (nf.isDarkOutline) adjDark += 1;
          if (isSolidSprite(nf)) adjSprite += 1;
          if ((dx === 0 || dy === 0) && nf.extReachable) f.adjExtBg += 1;
        }
      }
      f.adjDarkOutline = adjDark;
      f.adjSprite8 = adjSprite;

      const isEdge = f.x === 0 || f.y === 0 || f.x === gridSize - 1 || f.y === gridSize - 1;
      if (!isEdge) {
        const leftFg = isSolidSprite(features[i - 1]);
        const rightFg = isSolidSprite(features[i + 1]);
        const topFg = isSolidSprite(features[i - gridSize]);
        const botFg = isSolidSprite(features[i + gridSize]);
        f.isPinched = (leftFg && rightFg) || (topFg && botFg) || adjSprite >= 6;
      }
    }

    const transparent = new Uint8Array(pixelCount);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < pixelCount; i++) {
        if (transparent[i]) continue;
        const f = features[i];
        if (userLocks && userLocks.has(i)) {
          transparent[i] = userLocks.get(i) === 'bg' ? 1 : 0;
          continue;
        }
        if (pass === 1) {
          let adjBg = 0;
          for (const [dx, dy] of dirs4) {
            const nx = f.x + dx;
            const ny = f.y + dy;
            if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) continue;
            if (transparent[ny * gridSize + nx]) adjBg += 1;
          }
          f.adjExtBg = Math.max(f.adjExtBg, adjBg);
        }
        const verdict = this.evaluateCell(f);
        if (verdict.isBg) transparent[i] = 1;
      }
    }

    let removed = 0;
    let kept = 0;
    for (let i = 0; i < pixelCount; i++) {
      if (transparent[i]) removed += 1;
      else kept += 1;
    }
    this.lastRemovedCount = removed;
    this.lastKeptCount = kept;

    return { transparent, features, removedCount: removed, keptCount: kept };
  }

  public evaluateCutoutFeedback(
    features: CellFeatures[],
    transparent: Uint8Array,
    gridSize: number,
    userLocks: Map<number, 'bg' | 'keep'> | null = null
  ) {
    const pixelCount = gridSize * gridSize;
    const missingIndices: number[] = [];
    const leftoverIndices: number[] = [];

    for (let i = 0; i < pixelCount; i++) {
      const f = features[i];
      if (userLocks && userLocks.has(i)) {
        const lock = userLocks.get(i);
        if (lock === 'keep' && transparent[i] === 1) missingIndices.push(i);
        else if (lock === 'bg' && transparent[i] === 0) leftoverIndices.push(i);
        continue;
      }

      let adjKept8 = 0;
      let adjBg4 = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = f.x + dx;
          const ny = f.y + dy;
          if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) {
            if (dx === 0 || dy === 0) adjBg4 += 1;
            continue;
          }
          const ni = ny * gridSize + nx;
          if (transparent[ni] === 0) adjKept8 += 1;
          else if (dx === 0 || dy === 0) adjBg4 += 1;
        }
      }

      const isBorder = f.x === 0 || f.y === 0 || f.x === gridSize - 1 || f.y === gridSize - 1;
      let pinched = false;
      if (!isBorder) {
        const lKept = transparent[i - 1] === 0;
        const rKept = transparent[i + 1] === 0;
        const tKept = transparent[i - gridSize] === 0;
        const bKept = transparent[i + gridSize] === 0;
        pinched = (lKept && rKept) || (tKept && bKept) || adjKept8 >= 6;
      }

      if (transparent[i] === 1) {
        const strongOutline = f.darkFgCount >= 2 && f.maxFgDist > 120 && f.alpha >= 120;
        const strongColoredFg =
          f.fgCount >= 4 && (f.sat > this.maxHaloSat || f.avgFgDist > this.haloTol + 14) && adjKept8 >= 2;
        const bladeGlint = !isBorder && pinched && f.alpha >= 180 && !f.pocketBgCandidate && !f.mostlyBgEdge;
        if (strongOutline || strongColoredFg || bladeGlint) {
          missingIndices.push(i);
        }
      } else {
        const isIsolatedSpeck = adjKept8 === 0 && f.dBg < 140;
        const isResidualHalo =
          adjBg4 >= 1 &&
          !f.isDarkOutline &&
          f.darkFgCount === 0 &&
          f.sat <= this.maxHaloSat + 6 &&
          f.dBg <= this.haloTol + 10 &&
          f.fgCount <= 4;
        if (isIsolatedSpeck || isResidualHalo) {
          leftoverIndices.push(i);
        }
      }
    }

    const mismatchIndices = [...missingIndices, ...leftoverIndices];
    const fidelityPct =
      mismatchIndices.length === 0
        ? 100
        : Number((((pixelCount - mismatchIndices.length) / pixelCount) * 100).toFixed(1));

    return {
      fidelityPct,
      mismatchIndices,
      missingIndices,
      leftoverIndices,
      converged: mismatchIndices.length === 0,
    };
  }

  public learnFromCorrection(feat: CellFeatures | undefined, shouldBeBg: boolean) {
    if (!feat) return null;
    const verdict = this.evaluateCell(feat);
    if (verdict.isBg === shouldBeBg) return null;

    this.learnedCount += 1;

    if (shouldBeBg) {
      for (const r of verdict.firedFg) {
        r.misses += 1;
        r.weight = Number(clamp(r.weight - 0.14, 0.3, 3.2).toFixed(2));
      }
      for (const r of verdict.firedBg) {
        r.hits += 1;
        r.weight = Number(clamp(r.weight + 0.14, 0.3, 3.2).toFixed(2));
      }
      this.haloTol = Math.round(clamp(Math.max(this.haloTol, feat.dBg + 8), 60, 145));
      this.maxHaloSat = Math.round(clamp(Math.max(this.maxHaloSat, feat.sat + 6), 24, 72));
    } else {
      for (const r of verdict.firedBg) {
        r.misses += 1;
        r.weight = Number(clamp(r.weight - 0.16, 0.3, 3.2).toFixed(2));
      }
      for (const r of verdict.firedFg) {
        r.hits += 1;
        r.weight = Number(clamp(r.weight + 0.14, 0.3, 3.2).toFixed(2));
      }
      if (feat.dBg > 16 && feat.dBg < this.haloTol) {
        this.haloTol = Math.round(clamp(feat.dBg - 4, 48, 130));
      }
    }
    return verdict;
  }

  public refineUntilIdentical(
    sampledCells: CellSample[],
    gridSize: number,
    bgModels: Rgb[],
    userLocks: Map<number, 'bg' | 'keep'> | null = null,
    maxIters = 10
  ) {
    const locks = new Map<number, 'bg' | 'keep'>(userLocks || []);
    let seg = this.segmentCells(sampledCells, gridSize, bgModels, locks);
    let fb = this.evaluateCutoutFeedback(seg.features, seg.transparent, gridSize, locks);
    let iterations = 1;

    for (let iter = 1; iter <= maxIters; iter++) {
      iterations = iter;
      if (iter > 1) {
        seg = this.segmentCells(sampledCells, gridSize, bgModels, locks);
        fb = this.evaluateCutoutFeedback(seg.features, seg.transparent, gridSize, locks);
      }
      if (fb.converged) break;

      let learnedThisPass = 0;
      for (const idx of fb.missingIndices) {
        locks.set(idx, 'keep');
        if (learnedThisPass < 3) {
          this.learnFromCorrection(seg.features[idx], false);
          learnedThisPass += 1;
        }
      }
      for (const idx of fb.leftoverIndices) {
        locks.set(idx, 'bg');
        if (learnedThisPass < 6) {
          this.learnFromCorrection(seg.features[idx], true);
          learnedThisPass += 1;
        }
      }
    }

    if (!fb.converged) {
      seg = this.segmentCells(sampledCells, gridSize, bgModels, locks);
      fb = this.evaluateCutoutFeedback(seg.features, seg.transparent, gridSize, locks);
    }

    this.lastFidelityPct = fb.fidelityPct;
    this.lastMismatchCount = fb.mismatchIndices.length;
    this.lastIterations = iterations;

    return {
      ...seg,
      ...fb,
      iterations,
      appliedLocks: locks,
    };
  }
}

export class PaletteQuantizer {
  static isLightNeutralBg(r: number, g: number, b: number, a: number): boolean {
    if (a < 90) return true;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const avg = (r + g + b) / 3;
    return maxC - minC < 28 && avg > 188;
  }

  static detectGridSize(rgbaData: Uint8ClampedArray, width: number, height: number): number {
    if (width === height && width >= 8 && width <= 128) {
      return width;
    }

    const edgeX = new Float32Array(width);
    const edgeY = new Float32Array(height);

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = (y * width + x) * 4;
        const r = rgbaData[i];
        const g = rgbaData[i + 1];
        const b = rgbaData[i + 2];
        const a = rgbaData[i + 3];
        if (PaletteQuantizer.isLightNeutralBg(r, g, b, a)) continue;

        const il = (y * width + (x - 1)) * 4;
        const rl = rgbaData[il];
        const gl = rgbaData[il + 1];
        const bl = rgbaData[il + 2];
        const al = rgbaData[il + 3];
        if (!PaletteQuantizer.isLightNeutralBg(rl, gl, bl, al)) {
          const diffX = Math.abs(r - rl) + Math.abs(g - gl) + Math.abs(b - bl);
          if (diffX > 28) edgeX[x] += diffX;
        }

        const it = ((y - 1) * width + x) * 4;
        const rt = rgbaData[it];
        const gt = rgbaData[it + 1];
        const bt = rgbaData[it + 2];
        const at = rgbaData[it + 3];
        if (!PaletteQuantizer.isLightNeutralBg(rt, gt, bt, at)) {
          const diffY = Math.abs(r - rt) + Math.abs(g - gt) + Math.abs(b - bt);
          if (diffY > 28) edgeY[y] += diffY;
        }
      }
    }

    const minDim = Math.min(width, height);
    const maxDim = Math.max(width, height);
    const maxLag = Math.min(64, Math.floor(minDim / 12));
    if (maxLag < 4) return Math.min(64, minDim);

    const hist = new Float32Array(maxLag + 2);
    let totalWeight = 0;

    for (const profile of [edgeX, edgeY]) {
      let sum = 0;
      for (let k = 0; k < profile.length; k++) sum += profile[k];
      const avg = sum / profile.length;
      if (avg <= 0) continue;

      const peaks: number[] = [];
      for (let k = 2; k < profile.length - 2; k++) {
        if (profile[k] > avg * 0.45 && profile[k] >= profile[k - 1] && profile[k] >= profile[k + 1]) {
          peaks.push(k);
        }
      }

      for (let i = 1; i < peaks.length; i++) {
        const diff = peaks[i] - peaks[i - 1];
        if (diff >= 2 && diff <= maxLag) {
          const wt = Math.min(profile[peaks[i]], profile[peaks[i - 1]]);
          hist[diff] += wt;
          totalWeight += wt;
        }
      }
    }

    if (totalWeight <= 0) return Math.min(64, minDim);

    const smooth = new Float32Array(maxLag + 2);
    let maxSmooth = 0;
    for (let k = 2; k <= maxLag; k++) {
      smooth[k] = hist[k - 1] * 0.25 + hist[k] * 0.5 + hist[k + 1] * 0.25;
      if (smooth[k] > maxSmooth) maxSmooth = smooth[k];
    }

    if (maxSmooth <= 0) return Math.min(64, minDim);

    let fundamentalK = 0;
    for (let k = 2; k <= maxLag; k++) {
      if (smooth[k] >= maxSmooth * 0.35 && smooth[k] >= smooth[k - 1] && smooth[k] >= smooth[k + 1]) {
        fundamentalK = k;
        break;
      }
    }
    if (!fundamentalK) return Math.min(64, minDim);

    let num = 0;
    let den = 0;
    for (let k = Math.max(2, fundamentalK - 1); k <= Math.min(maxLag, fundamentalK + 1); k++) {
      num += k * hist[k];
      den += hist[k];
    }
    const pixelPitch = den > 0 ? num / den : fundamentalK;
    const estGrid = maxDim / pixelPitch;

    let bestG = 64;
    let bestDist = Infinity;
    for (const G of GRID_CANDIDATES) {
      if (G > minDim) continue;
      const d = Math.abs(Math.log2(estGrid / G));
      if (d < bestDist) {
        bestDist = d;
        bestG = G;
      }
    }
    return bestG;
  }

  static findBestGridPhase(
    rgbaData: Uint8ClampedArray,
    width: number,
    height: number,
    gridSize: number
  ): { phaseX: number; phaseY: number } {
    if (width <= gridSize && height <= gridSize) return { phaseX: 0, phaseY: 0 };

    const gradX = new Float32Array(width);
    const gradY = new Float32Array(height);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = (y * width + x) * 4;
        const il = (y * width + (x - 1)) * 4;
        const it = ((y - 1) * width + x) * 4;
        const dx =
          Math.abs(rgbaData[i] - rgbaData[il]) +
          Math.abs(rgbaData[i + 1] - rgbaData[il + 1]) +
          Math.abs(rgbaData[i + 2] - rgbaData[il + 2]);
        const dy =
          Math.abs(rgbaData[i] - rgbaData[it]) +
          Math.abs(rgbaData[i + 1] - rgbaData[it + 1]) +
          Math.abs(rgbaData[i + 2] - rgbaData[it + 2]);
        if (dx > 24) gradX[x] += dx;
        if (dy > 24) gradY[y] += dy;
      }
    }

    const bestShift = (grad: Float32Array, dim: number) => {
      const cell = dim / gridSize;
      let bestP = 0;
      let bestScore = -Infinity;
      for (let step = -4; step <= 4; step++) {
        const p = step * 0.08;
        let score = 0;
        for (let k = 1; k < gridSize; k++) {
          const bIdx = clamp(Math.round((k + p) * cell), 1, dim - 2);
          const cIdx = clamp(Math.round((k + 0.5 + p) * cell), 1, dim - 2);
          score += grad[bIdx] - grad[cIdx];
        }
        if (score > bestScore) {
          bestScore = score;
          bestP = p;
        }
      }
      return bestP;
    };

    return {
      phaseX: bestShift(gradX, width),
      phaseY: bestShift(gradY, height),
    };
  }

  static pickMedianRgb(pool: number[][]): Rgb {
    const rs = pool.map((p) => p[0]).sort((a, b) => a - b);
    const gs = pool.map((p) => p[1]).sort((a, b) => a - b);
    const bs = pool.map((p) => p[2]).sort((a, b) => a - b);
    const mid = Math.floor(pool.length / 2);
    const med = [rs[mid], gs[mid], bs[mid]];

    let bestPt = pool[0];
    let bestD = Infinity;
    for (const p of pool) {
      const d = colorDistSq(p, med);
      if (d < bestD) {
        bestD = d;
        bestPt = p;
      }
    }
    return [bestPt[0], bestPt[1], bestPt[2]];
  }

  static quantizeImagePixels(
    rgbaData: Uint8ClampedArray,
    width: number,
    height: number,
    requestedGridSize: number | null = null,
    bgEngine: BackgroundRuleEngine | 'opaque' | null = null,
    userLocks: Map<number, 'bg' | 'keep'> | null = null
  ): QuantizeResult {
    const isOpaqueTile = bgEngine === 'opaque';
    const gridSize = requestedGridSize || PaletteQuantizer.detectGridSize(rgbaData, width, height);
    const pixelCount = gridSize * gridSize;
    const grid = new Uint8Array(pixelCount);
    const bgModels = isOpaqueTile ? [] : BackgroundRuleEngine.estimateBgModels(rgbaData, width, height);
    const { phaseX, phaseY } = PaletteQuantizer.findBestGridPhase(rgbaData, width, height, gridSize);
    const sampledCells: CellSample[] = new Array(pixelCount);
    const subSteps = [0.24, 0.5, 0.76];

    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const fgPts: Rgba[] = [];
        const allPts: Rgba[] = [];
        let alphaSum = 0;
        let bgCount = 0;
        let maxFgDist = 0;
        let fgDistSum = 0;

        for (const oy of subSteps) {
          for (const ox of subSteps) {
            const sx = clamp(Math.floor(((x + ox + phaseX) / gridSize) * width), 0, width - 1);
            const sy = clamp(Math.floor(((y + oy + phaseY) / gridSize) * height), 0, height - 1);
            const idx = (sy * width + sx) * 4;
            const pt: Rgba = [rgbaData[idx], rgbaData[idx + 1], rgbaData[idx + 2], rgbaData[idx + 3]];
            allPts.push(pt);
            alphaSum += pt[3];
            if (!isOpaqueTile) {
              const dist = BackgroundRuleEngine.minBgDist(pt, bgModels);
              const isSampleBg = pt[3] < 90 || dist < 34;
              if (isSampleBg) {
                bgCount += 1;
              } else {
                fgPts.push(pt);
                if (dist > maxFgDist) maxFgDist = dist;
                fgDistSum += dist;
              }
            }
          }
        }

        const darkFgCount = isOpaqueTile
          ? 0
          : fgPts.filter((p) => {
              const l = p[0] * 0.299 + p[1] * 0.587 + p[2] * 0.114;
              return l < 94 && Math.max(p[0], p[1], p[2]) < 118;
            }).length;

        const pool = isOpaqueTile
          ? allPts
          : fgPts.length >= 3 || darkFgCount >= 2 || (fgPts.length >= 2 && maxFgDist > 120)
            ? fgPts
            : allPts;
        const rgb = PaletteQuantizer.pickMedianRgb(pool);
        const fgRgb = fgPts.length > 0 ? PaletteQuantizer.pickMedianRgb(fgPts) : rgb;

        sampledCells[y * gridSize + x] = {
          rgb,
          fgRgb,
          alpha: alphaSum / allPts.length,
          mostlyBgEdge: !isOpaqueTile && bgCount >= 6,
          fgCount: fgPts.length,
          bgCount,
          darkFgCount,
          maxFgDist,
          avgFgDist: fgPts.length > 0 ? fgDistSum / fgPts.length : 0,
        };
      }
    }

    let transparent: Uint8Array;
    let features: CellFeatures[] = [];
    let mismatchIndices: number[] = [];
    let fidelityPct = 100;
    let iterations = 0;

    if (isOpaqueTile) {
      transparent = new Uint8Array(pixelCount);
    } else {
      const engine = bgEngine || new BackgroundRuleEngine();
      const seg = engine.refineUntilIdentical(sampledCells, gridSize, bgModels, userLocks, 5);
      transparent = seg.transparent;
      features = seg.features;
      mismatchIndices = seg.mismatchIndices;
      fidelityPct = seg.fidelityPct;
      iterations = seg.iterations;
    }

    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
    for (let i = 0; i < pixelCount; i++) {
      if (transparent[i]) continue;
      const p = userLocks && userLocks.get(i) === 'keep' ? sampledCells[i].fgRgb : sampledCells[i].rgb;
      const key = `${Math.round(p[0] / 10)}-${Math.round(p[1] / 10)}-${Math.round(p[2] / 10)}`;
      if (!buckets.has(key)) buckets.set(key, { r: 0, g: 0, b: 0, count: 0 });
      const b = buckets.get(key)!;
      b.r += p[0];
      b.g += p[1];
      b.b += p[2];
      b.count += 1;
    }

    const allCandidates = Array.from(buckets.values()).map((b) => ({
      rgb: [b.r / b.count, b.g / b.count, b.b / b.count] as Rgb,
      count: b.count,
    }));
    allCandidates.sort((a, b) => b.count - a.count);

    const chosen: Array<{ rgb: Rgb; count: number }> = [];
    if (allCandidates.length > 0) chosen.push(allCandidates.shift()!);

    while (chosen.length < PALETTE_MAX - 1 && allCandidates.length > 0) {
      let bestIdx = 0;
      let bestScore = -1;
      for (let i = 0; i < allCandidates.length; i++) {
        const cand = allCandidates[i];
        let minD = Infinity;
        for (const ch of chosen) {
          const d = Math.sqrt(colorDistSq(cand.rgb, ch.rgb));
          if (d < minD) minD = d;
        }
        if (minD < 12 && chosen.length >= 24) continue;
        const diversityBoost = minD < 18 ? 0.05 : Math.min(2.8, minD / 32);
        const score = Math.sqrt(cand.count) * diversityBoost * minD;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      if (bestScore < 0) break;
      chosen.push(allCandidates.splice(bestIdx, 1)[0]);
    }

    const sortedColors = chosen.map((c) => rgbToHex(c.rgb[0], c.rgb[1], c.rgb[2]));
    const palette: Array<string | null> = [null, ...(sortedColors.length > 0 ? sortedColors : ['#14161f'])];
    const paletteRgb: Array<Rgba | null> = palette.map((hex) => hexToRgba(hex));

    for (let i = 0; i < pixelCount; i++) {
      if (transparent[i]) {
        grid[i] = 0;
      } else {
        const rgb = userLocks && userLocks.get(i) === 'keep' ? sampledCells[i].fgRgb : sampledCells[i].rgb;
        let bestC = 1;
        let bestD = Infinity;
        for (let c = 1; c < paletteRgb.length; c++) {
          const prgb = paletteRgb[c];
          if (!prgb) continue;
          const d = colorDistSq(rgb, prgb);
          if (d < bestD) {
            bestD = d;
            bestC = c;
          }
        }
        grid[i] = bestC;
      }
    }

    return {
      grid,
      palette,
      paletteRgb,
      gridSize,
      transparent,
      features,
      sampledCells,
      bgModels,
      mismatchIndices,
      fidelityPct,
      iterations,
    };
  }
}

/**
 * Strips exterior-connected neutral light/medium cast floor shadows on white renders
 * (e.g. realistic 3D architectural miniatures) without eating colored walls or dark outlines.
 */
export function stripSoftFloorShadow(res: QuantizeResult): Uint8Array {
  const { grid, gridSize, transparent, features } = res;
  const pixelCount = gridSize * gridSize;
  const cleaned = new Uint8Array(transparent);
  if (features.length !== pixelCount) return cleaned;

  const hasSolidCoreBelow = new Uint8Array(pixelCount);
  for (let x = 0; x < gridSize; x++) {
    let solidSeen = 0;
    for (let y = gridSize - 1; y >= 0; y--) {
      const idx = y * gridSize + x;
      hasSolidCoreBelow[idx] = solidSeen;
      if (cleaned[idx] === 0) {
        const f = features[idx];
        if (f.isDarkOutline || f.darkFgCount > 0 || f.lum < 164 || f.sat > 16) {
          solidSeen = 1;
        }
      }
    }
  }

  const minShadowY = Math.floor(gridSize * 0.42);
  const isShadowCell = (idx: number, y: number) => {
    const f = features[idx];
    if (f.isDarkOutline || f.darkFgCount > 0) return false;
    // Standard outer-halo neutral strip
    if (f.sat <= 22 && f.lum >= 180 && f.dBg <= 90 && f.maxFgDist <= 105) {
      return true;
    }
    // Deeper neutral cast floor shadow (only when no solid building core sits below this column cell)
    if (
      y >= minShadowY &&
      hasSolidCoreBelow[idx] === 0 &&
      f.sat <= 18 &&
      f.lum >= 164 &&
      f.dBg <= 165
    ) {
      return true;
    }
    return false;
  };

  const queue: number[] = [];
  const visited = new Uint8Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    if (cleaned[i] === 1) {
      visited[i] = 1;
      queue.push(i);
    }
  }

  const dirs4 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % gridSize;
    const cy = Math.floor(cur / gridSize);
    for (const [dx, dy] of dirs4) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= gridSize || ny < 0 || ny >= gridSize) continue;
      const ni = ny * gridSize + nx;
      if (visited[ni]) continue;
      if (cleaned[ni] === 0 && isShadowCell(ni, ny)) {
        cleaned[ni] = 1;
        grid[ni] = 0;
        visited[ni] = 1;
        queue.push(ni);
      }
    }
  }

  // Remove isolated 1px speckles left stranded outside the main building silhouette
  for (let y = 1; y < gridSize - 1; y++) {
    for (let x = 1; x < gridSize - 1; x++) {
      const i = y * gridSize + x;
      if (cleaned[i] === 1) continue;
      let adjOpaque = 0;
      for (const [dx, dy] of dirs4) {
        if (cleaned[(y + dy) * gridSize + (x + dx)] === 0) adjOpaque++;
      }
      if (adjOpaque === 0 && features[i].lum >= 135) {
        cleaned[i] = 1;
        grid[i] = 0;
      }
    }
  }

  return cleaned;
}

export interface ConvertedSprite {
  canvas: HTMLCanvasElement;
  gridSize: number;
  opaqueCount: number;
}

export interface DirectionalAnimFrames {
  idle: [HTMLCanvasElement, HTMLCanvasElement];
  walk: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  run: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  shoot: HTMLCanvasElement;
}

export interface CharacterAnimSet {
  down: DirectionalAnimFrames;
  up: DirectionalAnimFrames;
  side: DirectionalAnimFrames;
  flash: HTMLCanvasElement;
}

export function detectHorizontalFrameSlicesFromRgba(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  expectedCount: number
): Array<{ x: number; y: number; w: number; h: number }> {
  const colHasContent = new Uint8Array(w);
  for (let x = 0; x < w; x++) {
    let fg = 0;
    for (let y = 0; y < h; y++) {
      const o = (y * w + x) * 4;
      if (data[o] < 236 || data[o + 1] < 236 || data[o + 2] < 236) fg++;
    }
    colHasContent[x] = fg >= 3 ? 1 : 0;
  }

  const spans: Array<{ x0: number; x1: number }> = [];
  let inSpan = false;
  let start = 0;
  for (let x = 0; x < w; x++) {
    if (colHasContent[x] && !inSpan) {
      inSpan = true;
      start = x;
    } else if (!colHasContent[x] && inSpan) {
      let resume = false;
      for (let k = 1; k <= 6 && x + k < w; k++) {
        if (colHasContent[x + k]) {
          resume = true;
          break;
        }
      }
      if (!resume) {
        spans.push({ x0: start, x1: x - 1 });
        inSpan = false;
      }
    }
  }
  if (inSpan) spans.push({ x0: start, x1: w - 1 });

  const valid = spans.filter((s) => s.x1 - s.x0 >= 16);
  if (valid.length === expectedCount) {
    return valid.map((s) => {
      let y0 = h;
      let y1 = -1;
      for (let y = 0; y < h; y++) {
        for (let x = s.x0; x <= s.x1; x++) {
          const o = (y * w + x) * 4;
          if (data[o] < 236 || data[o + 1] < 236 || data[o + 2] < 236) {
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (y1 <= y0) {
        y0 = 0;
        y1 = h - 1;
      }
      return { x: s.x0, y: y0, w: s.x1 - s.x0 + 1, h: y1 - y0 + 1 };
    });
  }

  const sliceW = Math.floor(w / expectedCount);
  const out: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (let i = 0; i < expectedCount; i++) {
    out.push({ x: i * sliceW, y: 0, w: sliceW, h });
  }
  return out;
}

export function renderGridToSpriteCanvas(
  grid: Uint8Array,
  paletteRgb: Array<Rgba | null>,
  gridSize: number,
  trim = true
): ConvertedSprite {
  let minX = trim ? gridSize : 0;
  let maxX = trim ? -1 : gridSize - 1;
  let minY = trim ? gridSize : 0;
  let maxY = trim ? -1 : gridSize - 1;
  let opaqueCount = 0;

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (grid[y * gridSize + x] !== 0) {
        opaqueCount++;
        if (trim) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  if (trim) {
    // Strip isolated 1px dark/grey grid-border artifacts touching the outer trimmed perimeter
    for (let pass = 0; pass < 2; pass++) {
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const idx = y * gridSize + x;
          const cIdx = grid[idx];
          if (cIdx === 0) continue;
          const onOuterEdge = x === minX || x === maxX || y === minY || y === maxY;
          if (!onOuterEdge) continue;
          const rgb = paletteRgb[cIdx];
          if (!rgb) continue;
          const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
          let neighbors = 0;
          if (x > 0 && grid[idx - 1] !== 0) neighbors++;
          if (x < gridSize - 1 && grid[idx + 1] !== 0) neighbors++;
          if (y > 0 && grid[idx - gridSize] !== 0) neighbors++;
          if (y < gridSize - 1 && grid[idx + gridSize] !== 0) neighbors++;
          // Remove stray 1-2 neighbor dark specks or edge border ticks from 2x2 dividers
          if (neighbors <= 2 && lum < 75) {
            grid[idx] = 0;
            opaqueCount--;
          }
        }
      }
    }
  }

  if (opaqueCount <= 0) {
    const empty = document.createElement('canvas');
    empty.width = 16;
    empty.height = 16;
    return { canvas: empty, gridSize, opaqueCount: 0 };
  }

  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const side = Math.max(w, h);
  const offX = Math.floor((side - w) / 2);
  const offY = Math.floor((side - h) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const img = ctx.createImageData(side, side);
  const d = img.data;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const cIdx = grid[y * gridSize + x];
      if (cIdx === 0) continue;
      const rgb = (paletteRgb && paletteRgb[cIdx]) || [255, 255, 255, 255];
      const tx = x - minX + offX;
      const ty = y - minY + offY;
      const o = (ty * side + tx) * 4;
      d[o] = rgb[0];
      d[o + 1] = rgb[1];
      d[o + 2] = rgb[2];
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, gridSize, opaqueCount };
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Anchors a quantized sprite cleanly to a fixed 64x64 foot-centered canvas so
 * walk/run/idle/shoot frames never jump or jitter across frames.
 */
export function normalizeToFootCanvas(src: HTMLCanvasElement, size = 64): HTMLCanvasElement {
  const sctx = src.getContext('2d', { willReadFrequently: true })!;
  const sw = src.width;
  const sh = src.height;
  const sdata = sctx.getImageData(0, 0, sw, sh).data;

  let minX = sw;
  let maxX = -1;
  let minY = sh;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (sdata[(y * sw + x) * 4 + 3] > 30) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const out = createCanvas(size, size);
  if (maxX < minX || maxY < minY) return out;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const targetH = size - 10;
  const maxW = Math.round(size * 0.52);
  const scale = Math.min(1.15, targetH / Math.max(1, ch), maxW / Math.max(1, cw));
  const dw = Math.max(8, Math.round(cw * scale));
  const dh = Math.max(8, Math.round(ch * scale));
  const dx = Math.round((size - dw) * 0.5);
  const dy = size - 4 - dh;

  const octx = out.getContext('2d', { willReadFrequently: true })!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(src, minX, minY, cw, ch, dx, dy, dw, dh);
  return out;
}

interface SpriteBodyMetrics {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  chestY: number;
  waistY: number;
  kneeY: number;
  centerX: number;
}

function measureSpriteBody(srcData: Uint8ClampedArray, w: number, h: number): SpriteBodyMetrics {
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let xSum = 0;
  let xCount = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (srcData[(y * w + x) * 4 + 3] > 30) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (y > h * 0.56) {
          xSum += x;
          xCount++;
        }
      }
    }
  }
  if (maxY < minY) {
    return {
      minX: 16,
      maxX: w - 16,
      minY: 12,
      maxY: h - 4,
      chestY: Math.round(h * 0.34),
      waistY: Math.round(h * 0.58),
      kneeY: Math.round(h * 0.78),
      centerX: Math.floor(w / 2),
    };
  }
  const ch = Math.max(12, maxY - minY + 1);
  return {
    minX,
    maxX,
    minY,
    maxY,
    chestY: Math.round(minY + ch * 0.3),
    waistY: Math.round(minY + ch * 0.57),
    kneeY: Math.round(minY + ch * 0.78),
    centerX: xCount > 0 ? Math.round(xSum / xCount) : Math.round((minX + maxX) * 0.5),
  };
}

function sampleDominantColors(
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  m: SpriteBodyMetrics
): { hair: [number, number, number]; garment: [number, number, number] } {
  const hairBuckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  const garmentBuckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  const headTopEnd = Math.round(m.minY + (m.chestY - m.minY) * 0.48);

  for (let y = m.minY; y <= m.waistY && y < h; y++) {
    for (let x = m.minX; x <= m.maxX && x < w; x++) {
      const si = (y * w + x) * 4;
      if (srcData[si + 3] <= 40) continue;
      const r = srcData[si];
      const g = srcData[si + 1];
      const b = srcData[si + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < 34) continue;
      const [hue, sat, light] = rgbToHsl(r, g, b);
      const isSkin = hue >= 10 && hue <= 44 && sat >= 0.2 && sat <= 0.8 && light >= 0.4 && light <= 0.86;
      if (isSkin) continue;

      const key = `${r >> 5}_${g >> 5}_${b >> 5}`;
      if (y <= headTopEnd) {
        const cur = hairBuckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
        cur.count++;
        cur.r += r;
        cur.g += g;
        cur.b += b;
        hairBuckets.set(key, cur);
      } else if (y >= m.chestY + 2 && lum < 228) {
        const cur = garmentBuckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
        cur.count++;
        cur.r += r;
        cur.g += g;
        cur.b += b;
        garmentBuckets.set(key, cur);
      }
    }
  }

  let bestHair: [number, number, number] = [62, 44, 34];
  let maxHair = 0;
  for (const v of hairBuckets.values()) {
    if (v.count > maxHair) {
      maxHair = v.count;
      bestHair = [Math.round(v.r / v.count), Math.round(v.g / v.count), Math.round(v.b / v.count)];
    }
  }

  let bestGarment: [number, number, number] = [56, 82, 112];
  let maxGarment = 0;
  for (const v of garmentBuckets.values()) {
    if (v.count > maxGarment) {
      maxGarment = v.count;
      bestGarment = [Math.round(v.r / v.count), Math.round(v.g / v.count), Math.round(v.b / v.count)];
    }
  }

  return { hair: bestHair, garment: bestGarment };
}

function synthesizeBackView(base: HTMLCanvasElement): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  const srcData = base.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const out = createCanvas(w, h);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const dstImg = octx.createImageData(w, h);
  dstImg.data.set(srcData);
  const d = dstImg.data;

  const m = measureSpriteBody(srcData, w, h);
  const { hair, garment } = sampleDominantColors(srcData, w, h, m);
  const cw = Math.max(8, m.maxX - m.minX + 1);
  const centerChestHalf = Math.max(3, Math.round(cw * 0.2));

  for (let y = m.minY; y <= m.waistY; y++) {
    for (let x = m.minX; x <= m.maxX; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] <= 40) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Preserve crisp outer/structural dark outlines except dark sunglasses on face interior
      const onBorder =
        x === m.minX ||
        x === m.maxX ||
        y === m.minY ||
        (x > 0 && srcData[(y * w + x - 1) * 4 + 3] <= 40) ||
        (x < w - 1 && srcData[(y * w + x + 1) * 4 + 3] <= 40);
      if (onBorder && lum < 64) continue;

      if (y <= m.chestY) {
        // Head back: cover face, eyes, and interior sunglasses with hair/hat tone + nape shading
        const [hue, sat, light] = rgbToHsl(r, g, b);
        const isSkinOrEye =
          (hue >= 8 && hue <= 48 && sat >= 0.16 && light >= 0.36) ||
          (lum > 200 && sat < 0.2) ||
          (!onBorder && y > m.minY + (m.chestY - m.minY) * 0.34 && lum < 72 && Math.abs(x - m.centerX) <= centerChestHalf + 1);
        if (isSkinOrEye) {
          const shade = y >= m.chestY - 2 ? 0.8 : (x % 3 === 0 ? 0.94 : 1.0);
          d[i] = Math.round(hair[0] * shade);
          d[i + 1] = Math.round(hair[1] * shade);
          d[i + 2] = Math.round(hair[2] * shade);
        }
      } else if (Math.abs(x - m.centerX) <= centerChestHalf) {
        // Back of shirt/jacket: cover front neckline/tie/shirt opening cleanly
        const seam = x === m.centerX ? 0.88 : 0.97;
        d[i] = Math.round(garment[0] * seam);
        d[i + 1] = Math.round(garment[1] * seam);
        d[i + 2] = Math.round(garment[2] * seam);
      }
    }
  }

  octx.putImageData(dstImg, 0, 0);
  return out;
}

function synthesizeSideView(base: HTMLCanvasElement): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  const srcData = base.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const m = measureSpriteBody(srcData, w, h);
  const { hair } = sampleDominantColors(srcData, w, h, m);

  // Compact horizontally around centerX to 84% for crisp right-facing profile silhouette
  const out = createCanvas(w, h);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const dstImg = octx.createImageData(w, h);
  const d = dstImg.data;
  const scaleX = 0.84;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = Math.round(m.centerX + (x - m.centerX) / scaleX);
      if (sx < 0 || sx >= w) continue;
      const si = (y * w + sx) * 4;
      if (srcData[si + 3] <= 30) continue;
      const di = (y * w + x) * 4;
      let r = srcData[si];
      let g = srcData[si + 1];
      let b = srcData[si + 2];
      // Paint trailing back-of-head cheek with hair so profile visibly faces right (+X)
      if (y >= m.minY + 2 && y <= m.chestY && x < m.centerX - 1) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const [hue, sat, light] = rgbToHsl(r, g, b);
        if (lum >= 58 && hue >= 8 && hue <= 48 && sat >= 0.16 && light >= 0.36) {
          r = Math.round(hair[0] * 0.92);
          g = Math.round(hair[1] * 0.92);
          b = Math.round(hair[2] * 0.92);
        }
      }
      d[di] = r;
      d[di + 1] = g;
      d[di + 2] = b;
      d[di + 3] = srcData[si + 3];
    }
  }

  octx.putImageData(dstImg, 0, 0);
  return out;
}

/**
 * Clean, zero-tear rigid-block pose synthesizer for directional pixel-art walk/run/idle/shoot.
 * Never shears individual pixel rows horizontally — moves intact legs/arms and fills hip seams cleanly.
 */
function synthesizeCleanPoseFrame(
  base: HTMLCanvasElement,
  opts: {
    bobY: number;
    leftLegDx: number;
    leftLegDy: number;
    rightLegDx: number;
    rightLegDy: number;
    leftArmDy: number;
    rightArmDy: number;
    leadArmDx?: number;
    armExtendForward?: boolean;
  }
): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  const srcData = base.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const m = measureSpriteBody(srcData, w, h);
  const out = createCanvas(w, h);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const dstImg = octx.createImageData(w, h);
  const dst = dstImg.data;

  const cw = Math.max(8, m.maxX - m.minX + 1);
  const armBandW = Math.max(4, Math.floor(cw * 0.22));
  const leftArmMaxX = m.minX + armBandW;
  const rightArmMinX = m.maxX - armBandW;

  const writePx = (tx: number, ty: number, r: number, g: number, b: number, a: number) => {
    if (tx < 0 || tx >= w || ty < 0 || ty >= h || a <= 30) return;
    const o = (ty * w + tx) * 4;
    dst[o] = r;
    dst[o + 1] = g;
    dst[o + 2] = b;
    dst[o + 3] = a;
  };

  // Pass 1: Draw legs as intact rigid parts (trailing leg first if side stride)
  const drawLeg = (isRight: boolean, ldx: number, ldy: number) => {
    for (let y = m.waistY + 1; y <= m.maxY && y < h; y++) {
      for (let x = m.minX; x <= m.maxX && x < w; x++) {
        if (isRight ? x < m.centerX : x >= m.centerX) continue;
        const si = (y * w + x) * 4;
        const a = srcData[si + 3];
        if (a <= 30) continue;
        const tHip = Math.min(1, (y - m.waistY) / Math.max(2, m.kneeY - m.waistY));
        const dx = Math.round(ldx * (0.35 + 0.65 * tHip));
        const dy = y <= m.waistY + 2 ? Math.round(ldy * 0.4) : ldy;
        writePx(x + dx, y + dy, srcData[si], srcData[si + 1], srcData[si + 2], a);
        // Connect hip joint seamlessly if leg shifted laterally
        if (y <= m.waistY + 3 && Math.abs(dx) > 0) {
          writePx(x + Math.sign(dx), y, srcData[si], srcData[si + 1], srcData[si + 2], a);
        }
      }
    }
  };

  if (opts.leftLegDy <= opts.rightLegDy) {
    drawLeg(true, opts.rightLegDx, opts.rightLegDy);
    drawLeg(false, opts.leftLegDx, opts.leftLegDy);
  } else {
    drawLeg(false, opts.leftLegDx, opts.leftLegDy);
    drawLeg(true, opts.rightLegDx, opts.rightLegDy);
  }

  // Pass 2: Draw upper torso & head cleanly on top
  for (let y = m.minY; y <= m.waistY && y < h; y++) {
    for (let x = m.minX; x <= m.maxX && x < w; x++) {
      const si = (y * w + x) * 4;
      const a = srcData[si + 3];
      if (a <= 30) continue;
      let tx = x;
      let ty = y + opts.bobY;

      if (y >= m.chestY) {
        if (x <= leftArmMaxX) {
          ty += opts.leftArmDy;
        } else if (x >= rightArmMinX) {
          ty += opts.rightArmDy;
          tx += opts.leadArmDx ?? 0;
          if (opts.armExtendForward && y >= m.chestY + 2 && y <= m.chestY + 7) {
            tx += 3;
            ty -= 2;
          }
        }
      }
      writePx(tx, ty, srcData[si], srcData[si + 1], srcData[si + 2], a);
    }
  }

  octx.putImageData(dstImg, 0, 0);
  return out;
}

export function makeTintedSilhouette(src: HTMLCanvasElement, r = 255, g = 255, b = 255): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const sdata = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, src.width, src.height);
  const d = sdata.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 30) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
  }
  octx.putImageData(sdata, 0, 0);
  return out;
}

export function makeDarkenedWreck(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const sdata = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, src.width, src.height);
  const d = sdata.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 30) {
      d[i] = Math.round(d[i] * 0.24);
      d[i + 1] = Math.round(d[i + 1] * 0.24);
      d[i + 2] = Math.round(d[i + 2] * 0.24);
    }
  }
  octx.putImageData(sdata, 0, 0);
  return out;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360;
  if (s <= 0.0001) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(hn + 1 / 3) * 255),
    Math.round(hue2rgb(hn) * 255),
    Math.round(hue2rgb(hn - 1 / 3) * 255),
  ];
}

const SKIN_TONES: Array<[number, number, number]> = [
  [24, 0.55, 0.78],
  [28, 0.48, 0.68],
  [25, 0.52, 0.56],
  [22, 0.45, 0.44],
  [20, 0.38, 0.34],
  [30, 0.40, 0.84],
];

const GARMENT_HUES = [
  4, 24, 46, 86, 138, 174, 198, 218, 254, 286, 324, 344,
];

const GANG_HUES = [268, 284, 302, 326, 346, 192, 232, 16];

const HAIR_TONES: Array<[number, number, number]> = [
  [30, 0.45, 0.2],
  [24, 0.55, 0.34],
  [40, 0.68, 0.62],
  [12, 0.62, 0.36],
  [220, 0.14, 0.24],
  [35, 0.22, 0.72],
];

export function recolorCharacterSprite(
  src: HTMLCanvasElement,
  variantSeed: number,
  role: 'pedestrian' | 'gangster' | 'cop' | 'worker' | 'boss' | 'vinnie'
): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const imgData = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, src.width, src.height);
  const d = imgData.data;

  const skinIdx = Math.abs(variantSeed * 7 + 3) % SKIN_TONES.length;
  const targetSkin = SKIN_TONES[skinIdx];
  const targetHair = HAIR_TONES[Math.abs(variantSeed * 5 + 1) % HAIR_TONES.length];
  const primaryHue =
    role === 'gangster'
      ? GANG_HUES[Math.abs(variantSeed * 3 + 1) % GANG_HUES.length]
      : role === 'cop'
        ? 210 + ((variantSeed * 11) % 34) - 12
        : GARMENT_HUES[Math.abs(variantSeed * 5 + 2) % GARMENT_HUES.length];
  const secondaryHue = GARMENT_HUES[Math.abs(variantSeed * 13 + 7) % GARMENT_HUES.length];
  const lightShift = ((variantSeed % 5) - 2) * 0.04;

  // Approximate head top band so hair recolors independently from garments
  let minY = src.height;
  let maxY = 0;
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      if (d[(y * src.width + x) * 4 + 3] >= 40) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const headBottomY = minY + Math.round((maxY - minY) * 0.24);

  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      const i = (y * src.width + x) * 4;
      if (d[i + 3] < 40) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Preserve crisp dark pixel outlines & pure bright whites
      if (lum < 44 || (lum > 238 && Math.max(r, g, b) - Math.min(r, g, b) < 20)) continue;

      const [h, s, l] = rgbToHsl(r, g, b);
      const isSkinLike = h >= 10 && h <= 42 && s >= 0.22 && s <= 0.78 && l >= 0.42 && l <= 0.86;
      if (isSkinLike) {
        const [nr, ng, nb] = hslToRgb(
          targetSkin[0],
          Math.min(0.76, targetSkin[1] * 0.88 + s * 0.16),
          Math.max(0.24, Math.min(0.88, l * 0.45 + targetSkin[2] * 0.55))
        );
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      } else if (y <= headBottomY && role !== 'cop' && lum >= 46 && l < 0.65) {
        // Distinct hair/hat tones on upper head
        const [nr, ng, nb] = hslToRgb(
          targetHair[0],
          targetHair[1],
          Math.max(0.16, Math.min(0.76, l * 0.5 + targetHair[2] * 0.5))
        );
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      } else if (s >= 0.16) {
        // Split upper/accent garments vs trousers/secondary items by vertical half & hue band
        const usePrimary = y < minY + (maxY - minY) * 0.56;
        const nh =
          role === 'cop'
            ? h >= 185 && h <= 260
              ? primaryHue
              : secondaryHue
            : usePrimary
              ? primaryHue
              : secondaryHue;
        const ns = role === 'cop' ? Math.min(0.72, s) : Math.max(0.32, Math.min(0.9, s * 0.85 + 0.15));
        const nl = Math.max(0.18, Math.min(0.82, l + lightShift));
        const [nr, ng, nb] = hslToRgb(nh, ns, nl);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      } else if (l >= 0.18 && l <= 0.76) {
        // Tint neutral shirts/pants distinctly (denim, khaki, olive, slate)
        const tintHue = y < minY + (maxY - minY) * 0.56 ? primaryHue : secondaryHue;
        const [nr, ng, nb] = hslToRgb(
          tintHue,
          0.22 + (Math.abs(variantSeed) % 3) * 0.1,
          Math.max(0.18, Math.min(0.78, l + lightShift))
        );
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
    }
  }
  octx.putImageData(imgData, 0, 0);
  return out;
}

export function recolorVehicleSprite(
  src: HTMLCanvasElement,
  targetHex: string,
  accentTrimHex?: string
): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const imgData = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, src.width, src.height);
  const d = imgData.data;

  const targetRgb = hexToRgba(targetHex) ?? [239, 68, 68, 255];
  const [targetH, targetS] = rgbToHsl(targetRgb[0], targetRgb[1], targetRgb[2]);
  const accentRgb = accentTrimHex ? hexToRgba(accentTrimHex) : null;
  const [accentH, accentS] = accentRgb ? rgbToHsl(accentRgb[0], accentRgb[1], accentRgb[2]) : [targetH, targetS];

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 40) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const [h, s, l] = rgbToHsl(r, g, b);
    // Keep outlines, dark tires, dark windshields, headlights & neutral chrome intact
    if (lum < 56 || s < 0.2 || (lum > 228 && s < 0.35)) continue;
    // Preserve warm orange blinkers/taillights only on tiny bright lamps, recolor body paint
    if (accentRgb && h > 180 && h < 250 && l > 0.35) {
      const [nr, ng, nb] = hslToRgb(accentH, Math.min(0.9, accentS), l);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    } else {
      const [nr, ng, nb] = hslToRgb(targetH, Math.max(0.25, Math.min(0.92, targetS * 0.78 + s * 0.22)), l);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
  }
  octx.putImageData(imgData, 0, 0);
  return out;
}

export function tintFurnitureSprite(
  src: HTMLCanvasElement,
  targetHex: string,
  satScale = 1
): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const imgData = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, src.width, src.height);
  const d = imgData.data;

  const targetRgb = hexToRgba(targetHex) ?? [217, 119, 6, 255];
  const [targetH, targetS] = rgbToHsl(targetRgb[0], targetRgb[1], targetRgb[2]);

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 40) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 48) continue;
    const [, s, l] = rgbToHsl(r, g, b);
    if (s < 0.12 && l > 0.72) continue; // Keep paper/white cloth highlights clean
    const ns = Math.max(0.06, Math.min(0.92, (s * 0.45 + targetS * 0.55) * satScale));
    const [nr, ng, nb] = hslToRgb(targetH, ns, l);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }
  octx.putImageData(imgData, 0, 0);
  return out;
}

export function rotateCanvas90(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = createCanvas(src.height, src.width);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  octx.imageSmoothingEnabled = false;
  octx.translate(out.width * 0.5, out.height * 0.5);
  octx.rotate(Math.PI / 2);
  octx.drawImage(src, -src.width * 0.5, -src.height * 0.5);
  return out;
}

export function rotateCanvas180(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = createCanvas(src.width, src.height);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  octx.imageSmoothingEnabled = false;
  octx.translate(out.width * 0.5, out.height * 0.5);
  octx.rotate(Math.PI);
  octx.drawImage(src, -src.width * 0.5, -src.height * 0.5);
  return out;
}

export function trimDarkOuterMargin(src: HTMLCanvasElement, lumThreshold = 30): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const data = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const isRowDark = (y: number) => {
    let bright = 0;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] > 20 && 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2] > lumThreshold) {
        bright++;
      }
    }
    return bright < w * 0.18;
  };
  const isColDark = (x: number) => {
    let bright = 0;
    for (let y = 0; y < h; y++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] > 20 && 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2] > lumThreshold) {
        bright++;
      }
    }
    return bright < h * 0.18;
  };
  let x0 = 0;
  let x1 = w - 1;
  let y0 = 0;
  let y1 = h - 1;
  while (x0 < w * 0.22 && isColDark(x0)) x0++;
  while (x1 > w * 0.78 && isColDark(x1)) x1--;
  while (y0 < h * 0.22 && isRowDark(y0)) y0++;
  while (y1 > h * 0.78 && isRowDark(y1)) y1--;

  const cw = Math.max(8, x1 - x0 + 1);
  const ch = Math.max(8, y1 - y0 + 1);
  const out = createCanvas(cw, ch);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(src, x0, y0, cw, ch, 0, 0, cw, ch);
  return out;
}

function buildDirectionalFrames(
  idle0: HTMLCanvasElement,
  isSideProfile: boolean,
  shootOverride?: HTMLCanvasElement | null
): DirectionalAnimFrames {
  const idle1 = synthesizeCleanPoseFrame(idle0, {
    bobY: 1,
    leftLegDx: 0,
    leftLegDy: 0,
    rightLegDx: 0,
    rightLegDy: 0,
    leftArmDy: 1,
    rightArmDy: 1,
  });

  if (isSideProfile) {
    const walk0 = synthesizeCleanPoseFrame(idle0, {
      bobY: -1,
      leftLegDx: -2,
      leftLegDy: -1,
      rightLegDx: 2,
      rightLegDy: 0,
      leftArmDy: 1,
      rightArmDy: -1,
      leadArmDx: -1,
    });
    const walk2 = synthesizeCleanPoseFrame(idle0, {
      bobY: -1,
      leftLegDx: 2,
      leftLegDy: 0,
      rightLegDx: -2,
      rightLegDy: -1,
      leftArmDy: -1,
      rightArmDy: 1,
      leadArmDx: 1,
    });
    const run0 = synthesizeCleanPoseFrame(idle0, {
      bobY: -2,
      leftLegDx: -3,
      leftLegDy: -2,
      rightLegDx: 3,
      rightLegDy: 0,
      leftArmDy: 2,
      rightArmDy: -2,
      leadArmDx: -2,
    });
    const run2 = synthesizeCleanPoseFrame(idle0, {
      bobY: -2,
      leftLegDx: 3,
      leftLegDy: 0,
      rightLegDx: -3,
      rightLegDy: -2,
      leftArmDy: -2,
      rightArmDy: 2,
      leadArmDx: 2,
    });
    const shoot = shootOverride
      ? normalizeToFootCanvas(shootOverride, 64)
      : synthesizeCleanPoseFrame(idle0, {
          bobY: 0,
          leftLegDx: -1,
          leftLegDy: 0,
          rightLegDx: 1,
          rightLegDy: 0,
          leftArmDy: 0,
          rightArmDy: -1,
          armExtendForward: true,
        });
    return {
      idle: [idle0, idle1],
      walk: [walk0, idle0, walk2, idle0],
      run: [run0, idle0, run2, idle0],
      shoot,
    };
  }

  const walk0 = synthesizeCleanPoseFrame(idle0, {
    bobY: -1,
    leftLegDx: 0,
    leftLegDy: -2,
    rightLegDx: 0,
    rightLegDy: 0,
    leftArmDy: 1,
    rightArmDy: -1,
  });
  const walk2 = synthesizeCleanPoseFrame(idle0, {
    bobY: -1,
    leftLegDx: 0,
    leftLegDy: 0,
    rightLegDx: 0,
    rightLegDy: -2,
    leftArmDy: -1,
    rightArmDy: 1,
  });
  const run0 = synthesizeCleanPoseFrame(idle0, {
    bobY: -2,
    leftLegDx: 0,
    leftLegDy: -3,
    rightLegDx: 0,
    rightLegDy: 0,
    leftArmDy: 2,
    rightArmDy: -2,
  });
  const run2 = synthesizeCleanPoseFrame(idle0, {
    bobY: -2,
    leftLegDx: 0,
    leftLegDy: 0,
    rightLegDx: 0,
    rightLegDy: -3,
    leftArmDy: -2,
    rightArmDy: 2,
  });
  const shoot = shootOverride ? normalizeToFootCanvas(shootOverride, 64) : idle0;
  return {
    idle: [idle0, idle1],
    walk: [walk0, idle0, walk2, idle0],
    run: [run0, idle0, run2, idle0],
    shoot,
  };
}

export function buildCharacterAnimSet(
  idleRaw: HTMLCanvasElement,
  shootRaw?: HTMLCanvasElement | null
): CharacterAnimSet {
  const downIdle = normalizeToFootCanvas(idleRaw, 64);
  const upIdle = synthesizeBackView(downIdle);
  const sideIdle = synthesizeSideView(downIdle);

  const down = buildDirectionalFrames(downIdle, false, shootRaw);
  const up = buildDirectionalFrames(upIdle, false, upIdle);
  const side = buildDirectionalFrames(sideIdle, true, shootRaw);
  const flash = makeTintedSilhouette(downIdle, 255, 255, 255);

  return {
    down,
    up,
    side,
    flash,
  };
}

export class PixelStudioPipeline {
  public bgEngine = new BackgroundRuleEngine();

  private loadImg(url: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  private quantizeSquareCanvas(
    canvas: HTMLCanvasElement,
    forcedSize: number | null,
    opaque = false
  ): ConvertedSprite | null {
    const side = canvas.width;
    const data = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, side, side).data;
    const res = PaletteQuantizer.quantizeImagePixels(
      data,
      side,
      side,
      forcedSize,
      opaque ? 'opaque' : this.bgEngine
    );
    const palRgb =
      res.paletteRgb && res.paletteRgb.length > 0
        ? res.paletteRgb
        : res.palette.map((hex) => hexToRgba(hex));
    return renderGridToSpriteCanvas(res.grid, palRgb, res.gridSize, !opaque);
  }

  public async convertSingleUrl(
    url: string,
    forcedSize: number | null = 64,
    opaque = false
  ): Promise<HTMLCanvasElement | null> {
    const img = await this.loadImg(url);
    if (!img) return null;
    await this.yieldFrame();
    const side = Math.min(192, Math.max(img.naturalWidth || 160, img.naturalHeight || 160));
    const off = document.createElement('canvas');
    off.width = side;
    off.height = side;
    const ctx = off.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, side, side);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, side, side);
    const conv = this.quantizeSquareCanvas(off, forcedSize, opaque);
    return conv && conv.opaqueCount > 0 ? conv.canvas : null;
  }

  public async convertSheet(url: string, count: number, forcedSize = 64): Promise<HTMLCanvasElement[]> {
    const img = await this.loadImg(url);
    if (!img) return [];
    const w = img.naturalWidth || img.width || 512;
    const h = img.naturalHeight || img.height || 288;
    const raw = document.createElement('canvas');
    raw.width = w;
    raw.height = h;
    const rctx = raw.getContext('2d', { willReadFrequently: true })!;
    rctx.drawImage(img, 0, 0, w, h);
    const rgba = rctx.getImageData(0, 0, w, h).data;
    const rects = detectHorizontalFrameSlicesFromRgba(rgba, w, h, count);

    const frames: HTMLCanvasElement[] = [];
    const side = 160;
    for (const r of rects) {
      await this.yieldFrame();
      const off = document.createElement('canvas');
      off.width = side;
      off.height = side;
      const ctx = off.getContext('2d', { willReadFrequently: true })!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, side, side);
      ctx.imageSmoothingEnabled = false;
      const box = side - 28;
      const scale = Math.min(box / Math.max(1, r.w), box / Math.max(1, r.h));
      const dw = Math.max(1, Math.round(r.w * scale));
      const dh = Math.max(1, Math.round(r.h * scale));
      const dx = Math.round((side - dw) * 0.5);
      const dy = Math.round((side - dh) * 0.5);
      ctx.drawImage(img, r.x, r.y, r.w, r.h, dx, dy, dw, dh);
      const conv = this.quantizeSquareCanvas(off, forcedSize, false);
      if (conv && conv.opaqueCount > 0) {
        frames.push(conv.canvas);
      }
    }
    return frames;
  }

  public async convertGrid2x2(
    url: string,
    forcedSize = 64,
    opaque = false,
    insetPct = 0.04
  ): Promise<HTMLCanvasElement[]> {
    const img = await this.loadImg(url);
    if (!img) return [];
    const w = img.naturalWidth || img.width || 512;
    const h = img.naturalHeight || img.height || 512;
    const halfW = Math.floor(w / 2);
    const halfH = Math.floor(h / 2);
    const padX = Math.round(halfW * insetPct);
    const padY = Math.round(halfH * insetPct);

    const quadrants = [
      { x: padX, y: padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: halfW + padX, y: padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: padX, y: halfH + padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: halfW + padX, y: halfH + padY, w: halfW - padX * 2, h: halfH - padY * 2 },
    ];

    const out: HTMLCanvasElement[] = [];
    const side = 160;
    for (const q of quadrants) {
      await this.yieldFrame();
      const off = document.createElement('canvas');
      off.width = side;
      off.height = side;
      const ctx = off.getContext('2d', { willReadFrequently: true })!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, side, side);
      ctx.imageSmoothingEnabled = false;
      if (opaque) {
        ctx.drawImage(img, q.x, q.y, q.w, q.h, 0, 0, side, side);
      } else {
        ctx.drawImage(img, q.x, q.y, q.w, q.h, 12, 12, side - 24, side - 24);
      }
      const conv = this.quantizeSquareCanvas(off, forcedSize, opaque);
      if (conv && conv.opaqueCount > 0) {
        out.push(conv.canvas);
      }
    }
    return out;
  }

  /**
   * Converts a 2x2 sheet of realistic architectural renders on white backgrounds into
   * crisp, shadow-free, pixel-art sprites with tight bounds and subtle 1px dark contour.
   */
  public async convertRealisticGrid2x2(
    url: string,
    forcedSize = 96,
    insetPct = 0.03
  ): Promise<HTMLCanvasElement[]> {
    const img = await this.loadImg(url);
    if (!img) return [];
    const w = img.naturalWidth || img.width || 512;
    const h = img.naturalHeight || img.height || 512;
    const halfW = Math.floor(w / 2);
    const halfH = Math.floor(h / 2);
    const padX = Math.round(halfW * insetPct);
    const padY = Math.round(halfH * insetPct);

    const quadrants = [
      { x: padX, y: padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: halfW + padX, y: padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: padX, y: halfH + padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: halfW + padX, y: halfH + padY, w: halfW - padX * 2, h: halfH - padY * 2 },
    ];

    const out: HTMLCanvasElement[] = [];
    const sampleSide = 192;
    for (const q of quadrants) {
      await this.yieldFrame();
      const off = document.createElement('canvas');
      off.width = sampleSide;
      off.height = sampleSide;
      const ctx = off.getContext('2d', { willReadFrequently: true })!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sampleSide, sampleSide);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, q.x, q.y, q.w, q.h, 12, 12, sampleSide - 24, sampleSide - 24);

      const data = ctx.getImageData(0, 0, sampleSide, sampleSide).data;
      const res = PaletteQuantizer.quantizeImagePixels(data, sampleSide, sampleSide, forcedSize, this.bgEngine);
      stripSoftFloorShadow(res);
      const palRgb =
        res.paletteRgb && res.paletteRgb.length > 0
          ? res.paletteRgb
          : res.palette.map((hex) => hexToRgba(hex));

      const conv = renderGridToSpriteCanvas(res.grid, palRgb, res.gridSize, true);
      if (conv && conv.opaqueCount > 0) {
        out.push(applyCrispPixelOutline(conv.canvas));
      }
    }
    return out;
  }

  public async convertRealisticSingleUrl(
    url: string,
    forcedSize = 112,
    insetPct = 0.02
  ): Promise<HTMLCanvasElement | null> {
    const img = await this.loadImg(url);
    if (!img) return null;
    await this.yieldFrame();
    const w = img.naturalWidth || img.width || 512;
    const h = img.naturalHeight || img.height || 512;
    const padX = Math.round(w * insetPct);
    const padY = Math.round(h * insetPct);
    const sampleSide = 224;
    const off = document.createElement('canvas');
    off.width = sampleSide;
    off.height = sampleSide;
    const ctx = off.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sampleSide, sampleSide);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      padX,
      padY,
      Math.max(1, w - padX * 2),
      Math.max(1, h - padY * 2),
      8,
      8,
      sampleSide - 16,
      sampleSide - 16
    );

    const data = ctx.getImageData(0, 0, sampleSide, sampleSide).data;
    const res = PaletteQuantizer.quantizeImagePixels(data, sampleSide, sampleSide, forcedSize, this.bgEngine);
    stripSoftFloorShadow(res);
    const palRgb =
      res.paletteRgb && res.paletteRgb.length > 0
        ? res.paletteRgb
        : res.palette.map((hex) => hexToRgba(hex));

    const conv = renderGridToSpriteCanvas(res.grid, palRgb, res.gridSize, true);
    if (conv && conv.opaqueCount > 0) {
      return applyCrispPixelOutline(conv.canvas);
    }
    return null;
  }

  /**
   * Extracts the 4 horizontal seamless cutaway wall beams from a 2x2 interior walls sheet
   * (e.g. Brick, Plaster/Wood, Marble/Gold, Dark Steel) while cropping strictly away from
   * white margins and 2x2 divider crosshairs.
   */
  public async extractHorizontalWallStrips(
    url: string,
    targetWidth = 64,
    targetHeight = 16
  ): Promise<HTMLCanvasElement[]> {
    const img = await this.loadImg(url);
    if (!img) return [];
    const w = img.naturalWidth || img.width || 512;
    const h = img.naturalHeight || img.height || 512;
    const halfW = Math.floor(w / 2);
    const halfH = Math.floor(h / 2);
    const padX = Math.max(8, Math.round(halfW * 0.045));
    const padY = Math.max(8, Math.round(halfH * 0.045));

    const quadrants = [
      { x: padX, y: padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: halfW + padX, y: padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: padX, y: halfH + padY, w: halfW - padX * 2, h: halfH - padY * 2 },
      { x: halfW + padX, y: halfH + padY, w: halfW - padX * 2, h: halfH - padY * 2 },
    ];

    const out: HTMLCanvasElement[] = [];
    for (const q of quadrants) {
      await this.yieldFrame();
      const probe = createCanvas(q.w, q.h);
      const pctx = probe.getContext('2d', { willReadFrequently: true })!;
      pctx.drawImage(img, q.x, q.y, q.w, q.h, 0, 0, q.w, q.h);
      const pdata = pctx.getImageData(0, 0, q.w, q.h).data;

      // Scan rows to find tight vertical wall strip span (ignore near-white background)
      let minY = q.h;
      let maxY = -1;
      for (let y = 0; y < q.h; y++) {
        let nonWhite = 0;
        for (let x = 4; x < q.w - 4; x += 4) {
          const i = (y * q.w + x) * 4;
          if (pdata[i] < 238 || pdata[i + 1] < 238 || pdata[i + 2] < 238) {
            nonWhite++;
          }
        }
        if (nonWhite >= Math.max(4, Math.floor((q.w - 8) / 8))) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      if (maxY <= minY + 4) {
        minY = Math.round(q.h * 0.36);
        maxY = Math.round(q.h * 0.64);
      }

      const strip = createCanvas(targetWidth, targetHeight);
      const sctx = strip.getContext('2d', { willReadFrequently: true })!;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(
        probe,
        2,
        minY + 1,
        Math.max(8, q.w - 4),
        Math.max(4, maxY - minY - 1),
        0,
        0,
        targetWidth,
        targetHeight
      );
      out.push(strip);
    }
    return out;
  }
}

export function applyCrispPixelOutline(src: HTMLCanvasElement): HTMLCanvasElement {
  const sw = src.width;
  const sh = src.height;
  const sctx = src.getContext('2d', { willReadFrequently: true })!;
  const sdata = sctx.getImageData(0, 0, sw, sh).data;

  let minX = sw;
  let maxX = -1;
  let minY = sh;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (sdata[(y * sw + x) * 4 + 3] > 30) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return src;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = createCanvas(cw + 2, ch + 2);
  const octx = out.getContext('2d', { willReadFrequently: true })!;
  const oimg = octx.createImageData(cw + 2, ch + 2);
  const dst = oimg.data;

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((minY + y) * sw + (minX + x)) * 4;
      const di = ((y + 1) * (cw + 2) + (x + 1)) * 4;
      dst[di] = sdata[si];
      dst[di + 1] = sdata[si + 1];
      dst[di + 2] = sdata[si + 2];
      dst[di + 3] = sdata[si + 3];
    }
  }

  // Add subtle 1px dark slate pixel-art contour around opaque silhouette pixels
  const ow = cw + 2;
  const oh = ch + 2;
  const outlineMask = new Uint8Array(ow * oh);
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      const i = (y * ow + x) * 4;
      if (dst[i + 3] > 30) continue;
      let touchesLightSolid = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= ow || ny < 0 || ny >= oh) continue;
        const ni = (ny * ow + nx) * 4;
        if (dst[ni + 3] > 30) {
          const lum = 0.299 * dst[ni] + 0.587 * dst[ni + 1] + 0.114 * dst[ni + 2];
          if (lum > 46) {
            touchesLightSolid = true;
            break;
          }
        }
      }
      if (touchesLightSolid) {
        outlineMask[y * ow + x] = 1;
      }
    }
  }

  for (let p = 0; p < ow * oh; p++) {
    if (!outlineMask[p]) continue;
    const o = p * 4;
    dst[o] = 24;
    dst[o + 1] = 27;
    dst[o + 2] = 36;
    dst[o + 3] = 235;
  }

  octx.putImageData(oimg, 0, 0);
  return out;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function setRgbaPixel(buf: Uint8ClampedArray, w: number, h: number, x: number, y: number, r: number, g: number, b: number, a = 255) {
  if (x < 0 || x >= w || y < 0 || y >= h) return;
  const i = (y * w + x) * 4;
  buf[i] = clampByte(r);
  buf[i + 1] = clampByte(g);
  buf[i + 2] = clampByte(b);
  buf[i + 3] = clampByte(a);
}

/**
 * Generates a closed-door variant of the pixel-art Banco Central sprite by locating
 * the warm lit arched doorway between the two open mahogany double doors and painting
 * matching closed beveled mahogany double doors with brass handles & threshold frame.
 */
export function synthesizeClosedBankDoorRgba(
  srcRgba: Uint8ClampedArray,
  w: number,
  h: number
): { data: Uint8ClampedArray; doorBox: { x: number; y: number; w: number; h: number } } {
  const dst = new Uint8ClampedArray(srcRgba);
  if (w < 16 || h < 16) {
    return { data: dst, doorBox: { x: 0, y: 0, w: 0, h: 0 } };
  }

  const isWarmLitDoorway = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    const r = dst[i];
    const g = dst[i + 1];
    const b = dst[i + 2];
    const a = dst[i + 3];
    return a > 128 && r >= 138 && g >= 82 && r - b >= 40 && b < 175;
  };

  const scanX0 = Math.max(2, Math.floor(w * 0.40));
  const scanX1 = Math.min(w - 3, Math.ceil(w * 0.60));
  const scanY0 = Math.max(2, Math.floor(h * 0.66));
  const scanY1 = Math.min(h - 3, Math.ceil(h * 0.90));
  const midProbe0 = Math.floor(w * 0.47);
  const midProbe1 = Math.ceil(w * 0.53);

  // Find the main rectangular doorway run below the marble lintel (skipping upper gold transom arch)
  const rowHasCenterWarm: boolean[] = [];
  for (let y = scanY0; y <= scanY1; y++) {
    let warmCount = 0;
    for (let x = midProbe0; x <= midProbe1; x++) {
      if (isWarmLitDoorway(x, y)) warmCount++;
    }
    rowHasCenterWarm.push(warmCount >= 2);
  }

  let bestStart = -1;
  let bestEnd = -1;
  let curStart = -1;
  for (let idx = 0; idx < rowHasCenterWarm.length; idx++) {
    if (rowHasCenterWarm[idx]) {
      if (curStart === -1) curStart = idx;
    } else if (curStart !== -1) {
      const len = idx - curStart;
      const bestLen = bestStart === -1 ? 0 : bestEnd - bestStart + 1;
      if (len >= bestLen) {
        bestStart = curStart;
        bestEnd = idx - 1;
      }
      curStart = -1;
    }
  }
  if (curStart !== -1) {
    const len = rowHasCenterWarm.length - curStart;
    const bestLen = bestStart === -1 ? 0 : bestEnd - bestStart + 1;
    if (len >= bestLen) {
      bestStart = curStart;
      bestEnd = rowHasCenterWarm.length - 1;
    }
  }

  let doorTop = bestStart !== -1 ? scanY0 + bestStart : Math.round(h * 0.755);
  let doorBot = bestEnd !== -1 ? scanY0 + bestEnd : Math.round(h * 0.875);

  let doorLeft = w;
  let doorRight = -1;
  const spanRows = Math.max(1, doorBot - doorTop + 1);
  for (let x = scanX0; x <= scanX1; x++) {
    let warmRows = 0;
    for (let y = doorTop; y <= doorBot; y++) {
      if (isWarmLitDoorway(x, y)) warmRows++;
    }
    if (warmRows / spanRows >= 0.34) {
      if (x < doorLeft) doorLeft = x;
      if (x > doorRight) doorRight = x;
    }
  }

  if (doorRight - doorLeft + 1 < 6 || doorBot - doorTop + 1 < 6) {
    doorLeft = Math.round(w * 0.455);
    doorRight = Math.round(w * 0.545);
    doorTop = Math.round(h * 0.755);
    doorBot = Math.round(h * 0.875);
  }

  // Expand 1px outward only if adjacent column is dark interior/open-door edge (avoid overwriting cream marble jambs)
  const isDarkWoodOrInteriorCol = (x: number) => {
    if (x < 1 || x >= w - 1) return false;
    let darkWarmCount = 0;
    for (let y = doorTop + 1; y <= doorBot - 1; y++) {
      const i = (y * w + x) * 4;
      const r = dst[i];
      const g = dst[i + 1];
      const b = dst[i + 2];
      const a = dst[i + 3];
      if (a > 128 && r < 145 && r >= g && g >= b && (r - b >= 14 || r < 72)) {
        darkWarmCount++;
      }
    }
    return darkWarmCount >= Math.max(2, Math.floor(spanRows * 0.5));
  };
  if (isDarkWoodOrInteriorCol(doorLeft - 1)) doorLeft -= 1;
  if (isDarkWoodOrInteriorCol(doorRight + 1)) doorRight += 1;

  // Sample exact walnut/mahogany tones from the bank's open door leaves right along the jambs
  const woodSamples: Array<{ r: number; g: number; b: number; lum: number }> = [];
  for (let y = doorTop; y <= doorBot; y++) {
    for (let x = Math.max(0, doorLeft - 4); x <= Math.min(w - 1, doorRight + 4); x++) {
      const i = (y * w + x) * 4;
      const r = dst[i];
      const g = dst[i + 1];
      const b = dst[i + 2];
      const a = dst[i + 3];
      if (a > 128 && r >= 42 && r <= 156 && r > g + 8 && g >= b && r - b >= 18) {
        woodSamples.push({ r, g, b, lum: 0.299 * r + 0.587 * g + 0.114 * b });
      }
    }
  }
  woodSamples.sort((a, b) => a.lum - b.lum);
  const pickSample = (pct: number, fallback: [number, number, number]): [number, number, number] => {
    if (woodSamples.length < 3) return fallback;
    const s = woodSamples[Math.min(woodSamples.length - 1, Math.max(0, Math.floor(woodSamples.length * pct)))];
    return [s.r, s.g, s.b];
  };

  const darkPanel = pickSample(0.18, [50, 23, 12]);
  const midWood = pickSample(0.55, [88, 43, 22]);
  const lightBevel = pickSample(0.88, [126, 70, 36]);
  const outlineDark: [number, number, number] = [24, 15, 12];
  const goldHandle: [number, number, number] = [226, 174, 62];
  const goldGlint: [number, number, number] = [250, 226, 134];

  const doorW = doorRight - doorLeft + 1;
  const doorH = doorBot - doorTop + 1;
  const seamX = doorLeft + Math.floor(doorW * 0.5);

  // Paint closed double mahogany doors matching the bank's open double door panels
  for (let y = doorTop; y <= doorBot; y++) {
    for (let x = doorLeft; x <= doorRight; x++) {
      if (y === doorTop || y === doorBot || x === seamX) {
        setRgbaPixel(dst, w, h, x, y, outlineDark[0], outlineDark[1], outlineDark[2]);
        continue;
      }
      if (x === doorLeft || x === doorRight) {
        setRgbaPixel(
          dst,
          w,
          h,
          x,
          y,
          Math.round((midWood[0] + outlineDark[0]) * 0.5),
          Math.round((midWood[1] + outlineDark[1]) * 0.5),
          Math.round((midWood[2] + outlineDark[2]) * 0.5)
        );
        continue;
      }
      setRgbaPixel(dst, w, h, x, y, midWood[0], midWood[1], midWood[2]);
    }
  }

  // Carve upper & lower beveled wood panels + gold handles on both door leaves
  const leaves: Array<[number, number]> = [
    [doorLeft + 1, seamX - 1],
    [seamX + 1, doorRight - 1],
  ];
  const upperY0 = doorTop + 2;
  const upperY1 = doorTop + Math.max(2, Math.floor(doorH * 0.42));
  const lowerY0 = doorTop + Math.max(upperY1 - doorTop + 2, Math.floor(doorH * 0.56));
  const lowerY1 = doorBot - 2;
  const handleY0 = Math.max(upperY1, Math.min(lowerY0 - 1, doorTop + Math.floor(doorH * 0.46)));
  const handleY1 = Math.min(doorBot - 2, handleY0 + 1);

  for (let li = 0; li < leaves.length; li++) {
    const [lx0, lx1] = leaves[li];
    if (lx1 < lx0) continue;
    const innerX0 = lx1 - lx0 >= 2 ? lx0 + 1 : lx0;
    const innerX1 = lx1 - lx0 >= 2 ? lx1 - 1 : lx1;

    for (const [py0, py1] of [
      [upperY0, upperY1],
      [lowerY0, lowerY1],
    ]) {
      if (py1 < py0) continue;
      for (let y = py0; y <= py1; y++) {
        for (let x = innerX0; x <= innerX1; x++) {
          const isBottomOrRightBevel = y === py1 || (innerX1 > innerX0 && x === innerX1);
          const col = isBottomOrRightBevel ? lightBevel : darkPanel;
          setRgbaPixel(dst, w, h, x, y, col[0], col[1], col[2]);
        }
      }
    }

    // Gold/brass door handles flanking the center seam
    const hx = li === 0 ? lx1 : lx0;
    for (let y = handleY0; y <= handleY1; y++) {
      const col = y === handleY0 ? goldGlint : goldHandle;
      setRgbaPixel(dst, w, h, hx, y, col[0], col[1], col[2]);
    }
  }

  return {
    data: dst,
    doorBox: { x: doorLeft, y: doorTop, w: doorW, h: doorH },
  };
}

export function synthesizeClosedBankDoorSprite(openSprite: HTMLCanvasElement): HTMLCanvasElement {
  const w = openSprite.width;
  const h = openSprite.height;
  const out = createCanvas(w, h);
  const sctx = openSprite.getContext('2d', { willReadFrequently: true });
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!sctx || !octx) return out;
  const srcImg = sctx.getImageData(0, 0, w, h);
  const { data } = synthesizeClosedBankDoorRgba(srcImg.data, w, h);
  const dstImg = octx.createImageData(w, h);
  dstImg.data.set(data);
  octx.putImageData(dstImg, 0, 0);
  return out;
}

/**
 * Generates a closed-door variant of the pixel-art Delegacia sprite by folding away the
 * protruding swung-open doors and sealing the doorway opening between the brick piers with
 * matching brushed-steel & tinted-glass double doors with horizontal push bars.
 */
export function synthesizeClosedPrecinctDoorRgba(
  srcRgba: Uint8ClampedArray,
  w: number,
  h: number
): { data: Uint8ClampedArray; doorBox: { x: number; y: number; w: number; h: number } } {
  const dst = new Uint8ClampedArray(srcRgba);
  if (w < 16 || h < 16) {
    return { data: dst, doorBox: { x: 0, y: 0, w: 0, h: 0 } };
  }

  // Locate brick wing baseline (excludes protruding open doors in center 0.40..0.60)
  const wingBottoms: number[] = [];
  for (const [rx0, rx1] of [
    [Math.floor(w * 0.22), Math.floor(w * 0.36)],
    [Math.ceil(w * 0.64), Math.ceil(w * 0.78)],
  ]) {
    for (let x = rx0; x <= rx1; x++) {
      for (let y = h - 1; y >= Math.floor(h * 0.65); y--) {
        if (dst[(y * w + x) * 4 + 3] > 128) {
          wingBottoms.push(y);
          break;
        }
      }
    }
  }
  wingBottoms.sort((a, b) => a - b);
  const facadeBot =
    wingBottoms.length > 0 ? wingBottoms[Math.floor(wingBottoms.length * 0.5)] : Math.round(h * 0.90);

  // Clear protruding swung-out door leaves below the doorway threshold
  const clearX0 = Math.max(1, Math.floor(w * 0.39));
  const clearX1 = Math.min(w - 2, Math.ceil(w * 0.61));
  for (let y = facadeBot + 2; y < h; y++) {
    for (let x = clearX0; x <= clearX1; x++) {
      const i = (y * w + x) * 4;
      dst[i] = 0;
      dst[i + 1] = 0;
      dst[i + 2] = 0;
      dst[i + 3] = 0;
    }
  }

  const doorLeft = Math.round(w * 0.435);
  const doorRight = Math.round(w * 0.565);
  const doorTop = Math.round(h * 0.785);
  const doorBot = Math.min(h - 2, facadeBot + 1);
  const doorW = doorRight - doorLeft + 1;
  const doorH = doorBot - doorTop + 1;
  const seamX = doorLeft + Math.floor(doorW * 0.5);

  const outlineDark: [number, number, number] = [24, 27, 36];
  const steelFrame: [number, number, number] = [118, 134, 156];
  const steelHi: [number, number, number] = [172, 188, 208];
  const glassDark: [number, number, number] = [32, 46, 68];
  const glassGlint: [number, number, number] = [104, 170, 232];
  const pushBar: [number, number, number] = [214, 226, 240];

  for (let y = doorTop; y <= doorBot; y++) {
    for (let x = doorLeft; x <= doorRight; x++) {
      if (y === doorTop || y === doorBot || x === doorLeft || x === doorRight || x === seamX) {
        setRgbaPixel(dst, w, h, x, y, outlineDark[0], outlineDark[1], outlineDark[2]);
      } else {
        setRgbaPixel(dst, w, h, x, y, steelFrame[0], steelFrame[1], steelFrame[2]);
      }
    }
  }

  const pushY = doorTop + Math.floor(doorH * 0.56);
  for (const [lx0, lx1] of [
    [doorLeft + 1, seamX - 1],
    [seamX + 1, doorRight - 1],
  ]) {
    if (lx1 < lx0) continue;
    const gx0 = lx1 - lx0 >= 2 ? lx0 + 1 : lx0;
    const gx1 = lx1 - lx0 >= 2 ? lx1 - 1 : lx1;
    for (let y = doorTop + 2; y <= doorBot - 2; y++) {
      for (let x = gx0; x <= gx1; x++) {
        if (y === pushY) {
          setRgbaPixel(dst, w, h, x, y, pushBar[0], pushBar[1], pushBar[2]);
        } else if ((x - gx0 === 0 && y === doorTop + 3) || (x - gx0 === 1 && y === doorTop + 2)) {
          setRgbaPixel(dst, w, h, x, y, glassGlint[0], glassGlint[1], glassGlint[2]);
        } else {
          setRgbaPixel(dst, w, h, x, y, glassDark[0], glassDark[1], glassDark[2]);
        }
      }
    }
    setRgbaPixel(dst, w, h, lx0, doorTop + 1, steelHi[0], steelHi[1], steelHi[2]);
  }

  return {
    data: dst,
    doorBox: { x: doorLeft, y: doorTop, w: doorW, h: doorH },
  };
}

export function synthesizeClosedPrecinctDoorSprite(openSprite: HTMLCanvasElement): HTMLCanvasElement {
  const w = openSprite.width;
  const h = openSprite.height;
  const out = createCanvas(w, h);
  const sctx = openSprite.getContext('2d', { willReadFrequently: true });
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!sctx || !octx) return out;
  const srcImg = sctx.getImageData(0, 0, w, h);
  const { data } = synthesizeClosedPrecinctDoorRgba(srcImg.data, w, h);
  const dstImg = octx.createImageData(w, h);
  dstImg.data.set(data);
  octx.putImageData(dstImg, 0, 0);
  return out;
}

export type ClosedDoorStyle = 'wood' | 'glass' | 'steel' | 'gold';

/**
 * Generates a closed-door sprite variant for any straight/2.5D house, store, or landmark
 * by sealing the sprite's real doorway cavity cleanly with matching pixel-art panels
 * (wood double/single door, storefront tinted glass, riveted steel, or gold filigree).
 */
export function synthesizeClosedDoorRgba(
  srcRgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: {
    xCenterPct: number;
    wPct: number;
    yTopPct: number;
    yBotPct: number;
    style: ClosedDoorStyle;
  }
): { data: Uint8ClampedArray; doorBox: { x: number; y: number; w: number; h: number } } {
  const dst = new Uint8ClampedArray(srcRgba);
  if (w < 16 || h < 16) {
    return { data: dst, doorBox: { x: 0, y: 0, w: 0, h: 0 } };
  }

  const doorW = Math.max(6, Math.round(w * opts.wPct));
  const doorLeft = Math.max(1, Math.min(w - doorW - 2, Math.round(w * opts.xCenterPct - doorW * 0.5)));
  const doorRight = doorLeft + doorW - 1;
  const doorTop = Math.max(1, Math.round(h * opts.yTopPct));
  const doorBot = Math.min(h - 2, Math.max(doorTop + 5, Math.round(h * opts.yBotPct)));
  const doorH = doorBot - doorTop + 1;
  const isDouble = doorW >= 10;
  const seamX = doorLeft + Math.floor(doorW * 0.5);

  const outline: [number, number, number] = [20, 22, 30];
  let frameCol: [number, number, number] = [88, 46, 22];
  let panelCol: [number, number, number] = [56, 28, 13];
  let accentCol: [number, number, number] = [220, 174, 68];

  if (opts.style === 'glass') {
    frameCol = [74, 92, 114];
    panelCol = [26, 40, 62];
    accentCol = [120, 182, 232];
  } else if (opts.style === 'steel') {
    frameCol = [84, 94, 108];
    panelCol = [48, 56, 68];
    accentCol = [164, 176, 192];
  } else if (opts.style === 'gold') {
    frameCol = [154, 112, 34];
    panelCol = [46, 24, 18];
    accentCol = [244, 198, 74];
  }

  for (let y = doorTop; y <= doorBot; y++) {
    for (let x = doorLeft; x <= doorRight; x++) {
      // Only paint onto opaque doorway region or interior cavity so we never bleed outside silhouette
      if (y === doorTop || y === doorBot || x === doorLeft || x === doorRight || (isDouble && x === seamX)) {
        setRgbaPixel(dst, w, h, x, y, outline[0], outline[1], outline[2]);
      } else {
        const isBorderFrame = x === doorLeft + 1 || x === doorRight - 1 || y === doorTop + 1 || y === doorBot - 1;
        const col = isBorderFrame ? frameCol : panelCol;
        setRgbaPixel(dst, w, h, x, y, col[0], col[1], col[2]);
      }
    }
  }

  // Detail pass: push bar / shutter ribs / handle glints matching building style
  const handleY = doorTop + Math.floor(doorH * 0.55);
  if (opts.style === 'glass') {
    for (let x = doorLeft + 2; x <= doorRight - 2; x++) {
      if (isDouble && x === seamX) continue;
      setRgbaPixel(dst, w, h, x, handleY, accentCol[0], accentCol[1], accentCol[2]);
    }
  } else if (opts.style === 'steel') {
    for (let y = doorTop + 3; y <= doorBot - 2; y += 2) {
      for (let x = doorLeft + 2; x <= doorRight - 2; x++) {
        if (isDouble && x === seamX) continue;
        setRgbaPixel(dst, w, h, x, y, accentCol[0], accentCol[1], accentCol[2]);
      }
    }
  } else {
    if (isDouble) {
      setRgbaPixel(dst, w, h, Math.max(doorLeft + 1, seamX - 1), handleY, accentCol[0], accentCol[1], accentCol[2]);
      setRgbaPixel(dst, w, h, Math.min(doorRight - 1, seamX + 1), handleY, accentCol[0], accentCol[1], accentCol[2]);
    } else {
      setRgbaPixel(dst, w, h, Math.max(doorLeft + 2, doorRight - 2), handleY, accentCol[0], accentCol[1], accentCol[2]);
    }
  }

  return {
    data: dst,
    doorBox: { x: doorLeft, y: doorTop, w: doorW, h: doorH },
  };
}

export function synthesizeClosedDoorSprite(
  openSprite: HTMLCanvasElement,
  opts: {
    xCenterPct: number;
    wPct: number;
    yTopPct: number;
    yBotPct: number;
    style: ClosedDoorStyle;
  }
): HTMLCanvasElement {
  const w = openSprite.width;
  const h = openSprite.height;
  const out = createCanvas(w, h);
  const sctx = openSprite.getContext('2d', { willReadFrequently: true });
  const octx = out.getContext('2d', { willReadFrequently: true });
  if (!sctx || !octx) return out;
  const srcImg = sctx.getImageData(0, 0, w, h);
  const { data } = synthesizeClosedDoorRgba(srcImg.data, w, h, opts);
  const dstImg = octx.createImageData(w, h);
  dstImg.data.set(data);
  octx.putImageData(dstImg, 0, 0);
  return out;
}

