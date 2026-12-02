/**
 * VN-style rounded geometric stroke glyph table covering `[A-Za-z0-9.+]`
 * on a normalized `y ∈ [0, 10]` cap-height grid with optical proportional widths.
 * Shared verbatim between SSR (`renderSourceBadgeSvg`) and client JS (`renderClientSourceBadgeHelpers`)
 * so source circular badges never rely on system fonts or `<text>` elements.
 */
export interface MonogramGlyphDef {
  w: number;
  d: string;
}

export const MONOGRAM_STROKE_GLYPHS: Record<string, MonogramGlyphDef> = {
  A: { w: 6.8, d: 'M0.2 10L3.4 0L6.6 10M1.3 6.9H5.5' },
  B: { w: 6.2, d: 'M0.4 10V0H3.6C5 0 5.8 0.9 5.8 2.3C5.8 3.6 5 4.6 3.6 4.7H0.4M3.6 4.7H3.9C5.3 4.8 6.1 5.8 6.1 7.3C6.1 8.9 5.2 10 3.7 10H0.4' },
  C: { w: 6.4, d: 'M6.1 2.2C5.5 0.8 4.4 0 3.2 0C1.3 0 0.2 2 0.2 5C0.2 8 1.3 10 3.2 10C4.5 10 5.6 9.1 6.1 7.7' },
  D: { w: 6.4, d: 'M0.4 10V0H3C5.1 0 6.2 1.9 6.2 5C6.2 8.1 5.1 10 3 10H0.4' },
  E: { w: 5.6, d: 'M5.4 0H0.4V10H5.4M0.4 5H4.6' },
  F: { w: 5.4, d: 'M5.2 0H0.4V10M0.4 5H4.4' },
  G: { w: 6.6, d: 'M6.2 2.2C5.6 0.8 4.5 0 3.3 0C1.4 0 0.2 2 0.2 5C0.2 8 1.4 10 3.4 10C5.1 10 6.2 8.8 6.2 6.8V5.2H3.6' },
  H: { w: 6.4, d: 'M0.4 0V10M6 0V10M0.4 5H6' },
  I: { w: 2.0, d: 'M1 0V10' },
  J: { w: 5.2, d: 'M4.8 0V7.2C4.8 9 3.7 10 2.3 10C1.2 10 0.4 9.3 0.2 8.2' },
  K: { w: 6.2, d: 'M0.4 0V10M5.8 0L0.8 5.2M2.5 3.6L6 10' },
  L: { w: 5.4, d: 'M0.4 0V10H5.2' },
  M: { w: 7.8, d: 'M0.4 10V0L3.9 6.6L7.4 0V10' },
  N: { w: 6.6, d: 'M0.4 10V0L6.2 10V0' },
  O: { w: 6.8, d: 'M3.4 0C5.3 0 6.5 2 6.5 5C6.5 8 5.3 10 3.4 10C1.5 10 0.3 8 0.3 5C0.3 2 1.5 0 3.4 0Z' },
  P: { w: 6.0, d: 'M0.4 10V0H3.5C5 0 5.8 1.1 5.8 2.8C5.8 4.5 5 5.6 3.5 5.6H0.4' },
  Q: { w: 6.8, d: 'M3.4 0C5.3 0 6.5 2 6.5 5C6.5 8 5.3 10 3.4 10C1.5 10 0.3 8 0.3 5C0.3 2 1.5 0 3.4 0ZM4.4 7.6L6.6 10.2' },
  R: { w: 6.2, d: 'M0.4 10V0H3.5C5 0 5.8 1 5.8 2.6C5.8 4.2 5 5.2 3.5 5.2H0.4M3.5 5.2L5.9 10' },
  S: { w: 6.0, d: 'M5.6 2C5.2 0.7 4.2 0 3 0C1.4 0 0.4 1 0.4 2.4C0.4 3.8 1.3 4.4 3.1 4.9C4.9 5.4 5.8 6.1 5.8 7.5C5.8 9 4.7 10 2.9 10C1.5 10 0.5 9.2 0.2 7.9' },
  T: { w: 6.2, d: 'M0.2 0H6M3.1 0V10' },
  U: { w: 6.4, d: 'M0.4 0V6.8C0.4 8.8 1.5 10 3.2 10C4.9 10 6 8.8 6 6.8V0' },
  V: { w: 7.0, d: 'M0.2 0L3.5 10L6.8 0' },
  W: { w: 8.4, d: 'M0.2 0L2.1 10L4.2 3.4L6.3 10L8.2 0' },
  X: { w: 6.4, d: 'M0.3 0L6.1 10M6.1 0L0.3 10' },
  Y: { w: 6.4, d: 'M0.2 0L3.2 5.2L6.2 0M3.2 5.2V10' },
  Z: { w: 6.0, d: 'M0.3 0H5.7L0.3 10H5.7' },
  '0': { w: 6.4, d: 'M3.2 0C5 0 6.1 1.9 6.1 5C6.1 8.1 5 10 3.2 10C1.4 10 0.3 8.1 0.3 5C0.3 1.9 1.4 0 3.2 0Z' },
  '1': { w: 4.4, d: 'M0.7 2.2L2.6 0V10M0.6 10H4.2' },
  '2': { w: 6.0, d: 'M0.5 2.4C0.8 0.9 1.8 0 3.1 0C4.6 0 5.6 1 5.6 2.5C5.6 4.1 4.4 5.3 0.4 10H5.7' },
  '3': { w: 5.8, d: 'M0.5 1.8C1 0.6 1.9 0 3 0C4.4 0 5.4 0.9 5.4 2.3C5.4 3.6 4.5 4.6 3.1 4.8H2.2M3.1 4.8C4.7 5 5.6 6 5.6 7.4C5.6 9 4.5 10 2.9 10C1.6 10 0.7 9.3 0.3 8.1' },
  '4': { w: 6.4, d: 'M4.7 10V0L0.3 6.8H6.1' },
  '5': { w: 5.8, d: 'M5.3 0H0.8L0.5 4.4C1.1 3.9 1.9 3.6 2.9 3.6C4.6 3.6 5.6 4.8 5.6 6.7C5.6 8.7 4.4 10 2.8 10C1.5 10 0.6 9.3 0.3 8.2' },
  '6': { w: 6.0, d: 'M5.1 1.3C4.5 0.4 3.8 0 2.9 0C1.2 0 0.3 1.9 0.3 5.2C0.3 8.3 1.3 10 3.1 10C4.7 10 5.7 8.8 5.7 6.9C5.7 5.1 4.7 3.9 3.1 3.9C1.7 3.9 0.7 4.8 0.4 6.1' },
  '7': { w: 5.8, d: 'M0.4 0H5.5L2.1 10' },
  '8': { w: 6.2, d: 'M3.1 4.7C1.7 4.7 0.7 3.8 0.7 2.4C0.7 1 1.7 0 3.1 0C4.5 0 5.5 1 5.5 2.4C5.5 3.8 4.5 4.7 3.1 4.7ZM3.1 4.7C1.4 4.7 0.4 5.8 0.4 7.4C0.4 9 1.5 10 3.1 10C4.7 10 5.8 9 5.8 7.4C5.8 5.8 4.8 4.7 3.1 4.7Z' },
  '9': { w: 6.0, d: 'M0.9 8.7C1.5 9.6 2.2 10 3.1 10C4.8 10 5.7 8.1 5.7 4.8C5.7 1.7 4.7 0 2.9 0C1.3 0 0.3 1.2 0.3 3.1C0.3 4.9 1.3 6.1 2.9 6.1C4.3 6.1 5.3 5.2 5.6 3.9' },
  '.': { w: 1.6, d: 'M0.8 9.2V9.3' },
  '+': { w: 5.8, d: 'M2.9 2V8M0.2 5H5.6' },
};

/**
 * Renders 1-3 char badge label as crisp centered geometric rounded-stroke SVG paths in a 32x32 viewBox.
 */
export function renderMonogramStrokeBody(label: string, fgHex: string): string {
  const chars = Array.from(label.toUpperCase()).filter(ch => Object.prototype.hasOwnProperty.call(MONOGRAM_STROKE_GLYPHS, ch));
  if (chars.length === 0) return '';
  const gap = chars.length >= 3 ? 2.1 : 2.5;
  let totalW = 0;
  const parts: string[] = [];
  for (let i = 0; i < chars.length; i += 1) {
    const glyph = MONOGRAM_STROKE_GLYPHS[chars[i]];
    const ox = Number(totalW.toFixed(2));
    parts.push(ox === 0 ? `<path d="${glyph.d}"/>` : `<path d="${glyph.d}" transform="translate(${ox},0)"/>`);
    totalW += glyph.w + (i < chars.length - 1 ? gap : 0);
  }
  const baseScale = chars.length === 1 ? 1.08 : chars.length === 2 ? 0.98 : 0.78;
  const maxW = chars.length >= 3 ? 21.6 : 19.6;
  const scale = Math.min(baseScale, maxW / Math.max(totalW, 1));
  const visualStroke = chars.length >= 3 ? 2.0 : 2.3;
  const strokeWidth = Number((visualStroke / scale).toFixed(2));
  const tx = Number(((32 - totalW * scale) / 2).toFixed(2));
  const ty = Number(((32 - 10 * scale) / 2).toFixed(2));
  const s = Number(scale.toFixed(4));
  return `<g transform="translate(${tx},${ty}) scale(${s})" fill="none" stroke="${fgHex}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</g>`;
}
