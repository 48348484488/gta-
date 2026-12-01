// 5x7 Bitmap Pixel-Art Font & Stepped Speech Bubble Renderer for Canvas2D

const GLYPHS_5X7: Record<string, string[]> = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  Á: ['00100', '01110', '10001', '11111', '10001', '10001', '10001'],
  À: ['01000', '01110', '10001', '11111', '10001', '10001', '10001'],
  Ã: ['01101', '01110', '10001', '11111', '10001', '10001', '10001'],
  Â: ['00100', '01010', '01110', '11111', '10001', '10001', '10001'],
  É: ['00100', '11111', '10000', '11110', '10000', '10000', '11111'],
  Ê: ['00100', '01010', '11111', '11110', '10000', '10000', '11111'],
  Í: ['00100', '11111', '00100', '00100', '00100', '00100', '11111'],
  Ó: ['00100', '01110', '10001', '10001', '10001', '10001', '01110'],
  Ô: ['00100', '01010', '01110', '10001', '10001', '10001', '01110'],
  Õ: ['01101', '01110', '10001', '10001', '10001', '10001', '01110'],
  Ú: ['00100', '10001', '10001', '10001', '10001', '10001', '01110'],
  Ç: ['01111', '10000', '10000', '10000', '01111', '00100', '01100'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  '(': ['00100', '01000', '01000', '01000', '01000', '01000', '00100'],
  ')': ['00100', '00010', '00010', '00010', '00010', '00010', '00100'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00100', '00100'],
  ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '·': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
  'º': ['01110', '10010', '01110', '00000', '01110', '00000', '00000'],
  '°': ['01110', '10010', '01110', '00000', '00000', '00000', '00000'],
  'ª': ['01100', '10100', '01110', '00000', '01110', '00000', '00000'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
};

export function normalizePixelText(text: string): string {
  return text.toUpperCase();
}

export function measurePixelText(text: string, scale = 1): { width: number; height: number } {
  const s = Math.max(1, Math.round(scale));
  const norm = normalizePixelText(text);
  if (norm.length === 0) return { width: 0, height: 7 * s };
  return {
    width: (norm.length * 6 - 1) * s,
    height: 7 * s,
  };
}

const TEXT_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();
const BUBBLE_SPRITE_CACHE = new Map<string, { canvas: HTMLCanvasElement; tailOffsetY: number }>();

function renderPixelTextDirect(
  ctx: CanvasRenderingContext2D,
  norm: string,
  startX: number,
  startY: number,
  s: number,
  color: string,
  outlineColor: string | null
) {
  const renderPass = (ox: number, oy: number, fill: string) => {
    ctx.fillStyle = fill;
    for (let i = 0; i < norm.length; i++) {
      const ch = norm[i];
      const glyph = GLYPHS_5X7[ch] || GLYPHS_5X7[' '];
      const gx = startX + i * 6 * s + ox;
      for (let r = 0; r < 7; r++) {
        const row = glyph[r];
        for (let c = 0; c < 5; c++) {
          if (row[c] === '1') {
            ctx.fillRect(gx + c * s, startY + r * s + oy, s, s);
          }
        }
      }
    }
  };

  if (outlineColor) {
    const d = Math.max(1, Math.floor(s));
    renderPass(-d, 0, outlineColor);
    renderPass(d, 0, outlineColor);
    renderPass(0, -d, outlineColor);
    renderPass(0, d, outlineColor);
    renderPass(d, d, outlineColor);
  }
  renderPass(0, 0, color);
}

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  scale = 1,
  color = '#ffffff',
  outlineColor: string | null = '#070a10',
  align: 'left' | 'center' | 'right' = 'center'
) {
  const s = Math.max(1, Math.round(scale));
  const norm = normalizePixelText(text);
  if (norm.length === 0) return;
  const { width, height } = measurePixelText(norm, s);

  let startX = Math.round(x);
  if (align === 'center') startX = Math.round(x - width / 2);
  else if (align === 'right') startX = Math.round(x - width);
  const startY = Math.round(y);

  if (typeof document === 'undefined') {
    renderPixelTextDirect(ctx, norm, startX, startY, s, color, outlineColor);
    return;
  }

  const d = outlineColor ? Math.max(1, Math.floor(s)) : 0;
  const key = `${norm}|${s}|${color}|${outlineColor ?? ''}`;
  let cached = TEXT_SPRITE_CACHE.get(key);
  if (!cached) {
    if (TEXT_SPRITE_CACHE.size >= 256) {
      const oldest = TEXT_SPRITE_CACHE.keys().next().value;
      if (oldest !== undefined) TEXT_SPRITE_CACHE.delete(oldest);
    }
    cached = document.createElement('canvas');
    cached.width = Math.max(1, width + d * 2);
    cached.height = Math.max(1, height + d * 2);
    const cctx = cached.getContext('2d')!;
    cctx.imageSmoothingEnabled = false;
    renderPixelTextDirect(cctx, norm, d, d, s, color, outlineColor);
    TEXT_SPRITE_CACHE.set(key, cached);
  }

  ctx.drawImage(cached, startX - d, startY - d);
}

export function drawPixelSpeechBubble(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  text: string,
  scale = 1,
  textColor = '#f8fafc',
  borderColor = '#60a5fa',
  bgColor = '#0c1220'
) {
  const s = Math.max(1, Math.round(scale));
  const { width, height } = measurePixelText(text, s);
  const padX = 6 * s;
  const padY = 4 * s;
  const bw = width + padX * 2;
  const bh = height + padY * 2;
  const px = Math.max(2, s * 2);

  if (typeof document === 'undefined') {
    const bx = Math.round(anchorX - bw / 2);
    const by = Math.round(anchorY - bh - 6 * s);
    ctx.fillStyle = '#05070c';
    ctx.fillRect(bx - px, by, bw + px * 2, bh);
    ctx.fillRect(bx, by - px, bw, bh + px * 2);
    ctx.fillStyle = borderColor;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = bgColor;
    ctx.fillRect(bx + px, by + px, bw - px * 2, bh - px * 2);
    drawPixelText(ctx, text, Math.round(anchorX), by + padY, s, textColor, '#05070c', 'center');
    return;
  }

  const key = `${text}|${s}|${textColor}|${borderColor}|${bgColor}`;
  let entry = BUBBLE_SPRITE_CACHE.get(key);
  if (!entry) {
    if (BUBBLE_SPRITE_CACHE.size >= 128) {
      const oldest = BUBBLE_SPRITE_CACHE.keys().next().value;
      if (oldest !== undefined) BUBBLE_SPRITE_CACHE.delete(oldest);
    }
    const cw = bw + px * 2;
    const ch = bh + px * 4;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const bctx = canvas.getContext('2d')!;
    bctx.imageSmoothingEnabled = false;

    const bx = px;
    const by = px;
    bctx.fillStyle = '#05070c';
    bctx.fillRect(bx - px, by, bw + px * 2, bh);
    bctx.fillRect(bx, by - px, bw, bh + px * 2);

    bctx.fillStyle = borderColor;
    bctx.fillRect(bx, by, bw, bh);

    bctx.fillStyle = bgColor;
    bctx.fillRect(bx + px, by + px, bw - px * 2, bh - px * 2);

    const tx = Math.round(cw / 2) - px;
    const ty = by + bh;
    bctx.fillStyle = '#05070c';
    bctx.fillRect(tx - px, ty, px * 4, px * 2);
    bctx.fillRect(tx, ty + px * 2, px * 2, px);
    bctx.fillStyle = borderColor;
    bctx.fillRect(tx, ty, px * 2, px * 2);
    bctx.fillStyle = bgColor;
    bctx.fillRect(tx, ty - px, px * 2, px);

    drawPixelText(bctx, text, Math.round(cw / 2), by + padY, s, textColor, '#05070c', 'center');
    entry = { canvas, tailOffsetY: ch };
    BUBBLE_SPRITE_CACHE.set(key, entry);
  }

  const drawX = Math.round(anchorX - entry.canvas.width / 2);
  const drawY = Math.round(anchorY - bh - 6 * s - px);
  ctx.drawImage(entry.canvas, drawX, drawY);
}
