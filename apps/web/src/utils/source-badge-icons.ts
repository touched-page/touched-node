import { DeclarativeRuleBadgeSchema, type DeclarativeRuleBadge } from '../site-rules/index.js';
import { escapeHtml } from '@touched/widgets';

export const DEFAULT_UNVERIFIED_BADGE: DeclarativeRuleBadge = {
  label: 'WEB',
  bg: '#334155',
  fg: '#FFFFFF',
  icon: 'globe',
};

/**
 * Monochrome SVG inner glyphs for iconic brands and fallback globe.
 * Each glyph uses `{{FG}}` and `{{BG}}` placeholders replaced strictly with validated 6-digit hex colors.
 */
const ICONIC_BADGE_GLYPHS: Record<string, { viewBox: string; body: string }> = {
  steam: {
    viewBox: '0 0 24 24',
    body:
      '<circle cx="12" cy="12" r="12" fill="{{BG}}"/>' +
      '<path fill="{{FG}}" d="M15.907 4.386c-2.496 0-4.524 2.029-4.524 4.524v.059l-2.861 4.142c-.063-.002-.125-.006-.188-.006-.709 0-1.367.219-1.912.59L.022 11.037C-.007 11.355 0 14.12 0 14.12l5.048 2.084c.315 1.554 1.696 2.727 3.331 2.727 1.875 0 3.39-1.521 3.39-3.396 0-.054-.004-.107-.004-.159l4.076-2.911h.105c2.494 0 4.524-2.028 4.524-4.525s-2.03-4.527-4.524-4.527zm-8.367 13.824l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012zm8.4-6.288c-1.665 0-3.015-1.35-3.015-3.015 0-1.662 1.35-3.015 3.015-3.015 1.662 0 3.015 1.353 3.015 3.015 0 1.665-1.352 3.015-3.015 3.015zm0-5.28c-1.252 0-2.265 1.014-2.265 2.266 0 1.251 1.012 2.265 2.265 2.265 1.249 0 2.266-1.014 2.266-2.265 0-1.252-1.017-2.266-2.266-2.266z"/>',
  },
  douban: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<g fill="{{FG}}" transform="translate(5.8, 5.8) scale(0.85)"><path d="M15.64 15.72l-.912 3.168H9.216l-.984-3.168h7.408zM21.6 3.6v2.4H2.4V3.6h19.2zm-2.184 4.104v7.992H18l-.888 3.192h4.488V21.6H2.4v-2.712h4.608l-.984-3.192H4.584V7.704h14.832zm-2.808 2.4H7.392v3.192h9.216v-3.192z"/></g>',
  },
  bangumi: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<path d="M11.5 6.8L14.6 10h2.8l3.1-3.2" fill="none" stroke="{{FG}}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="7" y="10" width="18" height="14" rx="4.2" fill="{{FG}}"/>' +
      '<rect x="9.5" y="12.4" width="13" height="9.2" rx="2.4" fill="{{BG}}"/>' +
      '<rect x="12.2" y="14.6" width="1.8" height="3.6" rx="0.9" fill="{{FG}}"/>' +
      '<rect x="18" y="14.6" width="1.8" height="3.6" rx="0.9" fill="{{FG}}"/>',
  },
  vndb: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<path d="M7.2 11.2L11 21l3.8-9.8M17.2 21V11.2L23.8 21V11.2" fill="none" stroke="{{FG}}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  bilibili: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<path d="M11.2 8.2L14 11h4l2.8-2.8" fill="none" stroke="{{FG}}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="7.5" y="11" width="17" height="12.6" rx="3.4" fill="none" stroke="{{FG}}" stroke-width="2"/>' +
      '<path d="M12.5 15.6v2.6M19.5 15.6v2.6" fill="none" stroke="{{FG}}" stroke-width="2.1" stroke-linecap="round"/>',
  },
  spotify: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<path d="M9.5 12.6c4.3-1.2 9.4-.9 13.2 1.2M10.4 16.4c3.6-1 7.8-.7 11 1.1M11.4 20c2.9-.7 6.3-.5 8.9.9" fill="none" stroke="{{FG}}" stroke-width="2.1" stroke-linecap="round"/>',
  },
  netease: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<path d="M14.5 20.5a2.6 2.6 0 1 1-2.6-2.6c.5 0 1 .15 1.4.4V10.5l7-1.6v9.1a2.6 2.6 0 1 1-2.6-2.6c.5 0 1 .15 1.4.4v-4.3l-4.6 1.1v7.9z" fill="{{FG}}"/>',
  },
  globe: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      '<circle cx="16" cy="16" r="9" fill="none" stroke="{{FG}}" stroke-width="1.8"/>' +
      '<path d="M7.6 13h16.8M7.6 19h16.8M16 7a14 14 0 0 1 0 18M16 7a14 14 0 0 0 0 18" fill="none" stroke="{{FG}}" stroke-width="1.6"/>',
  },
};

export function sanitizeDeclarativeBadge(badge?: unknown): DeclarativeRuleBadge {
  const parsed = DeclarativeRuleBadgeSchema.safeParse(badge);
  return parsed.success ? parsed.data : DEFAULT_UNVERIFIED_BADGE;
}

/**
 * Renders a declarative circular SVG badge (zero remote URLs, zero untrusted SVG/HTML).
 * Iconic brand keys render crisp monochrome vector glyphs; all other badges render crisp centered monograms.
 */
export function renderSourceBadgeSvg(
  rawBadge: unknown,
  options: { size?: number; className?: string } = {},
): string {
  const badge = sanitizeDeclarativeBadge(rawBadge);
  const size = options.size ?? 32;
  const cls = escapeHtml(options.className ?? 'pn-source-icon');
  const useGlobeOnly = badge.icon === 'globe' && badge.label === 'WEB';
  const iconic = badge.icon && (badge.icon !== 'globe' || useGlobeOnly) ? ICONIC_BADGE_GLYPHS[badge.icon] : undefined;

  if (iconic) {
    const inner = iconic.body.replace(/\{\{BG\}\}/g, badge.bg).replace(/\{\{FG\}\}/g, badge.fg);
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="${iconic.viewBox}" aria-hidden="true">${inner}</svg>`;
  }

  const fontSize = badge.label.length >= 3 ? '9.5' : badge.label.length === 2 ? '11.5' : '13';
  const letterSpacing = badge.label.length >= 3 ? '-0.4' : '-0.2';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="${badge.bg}"/><text x="16" y="16.5" text-anchor="middle" dominant-baseline="central" fill="${badge.fg}" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="${letterSpacing}">${escapeHtml(badge.label)}</text></svg>`;
}

/**
 * Emits the single-source-of-truth client JS badge renderer shared by library stage & work editor scripts.
 */
export function renderClientSourceBadgeHelpers(): string {
  return `    const TP_BADGE_GLYPHS = ${JSON.stringify(ICONIC_BADGE_GLYPHS)};
    const TP_DEFAULT_BADGE = ${JSON.stringify(DEFAULT_UNVERIFIED_BADGE)};
    const TP_HEX_RE = /^#[0-9A-Fa-f]{6}$/;
    const TP_LABEL_RE = /^[A-Za-z0-9.+]{1,3}$/;
    const escapeBadgeAttr = (val) => String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const renderSourceBadgeSvgClient = (rawBadge) => {
      const b = rawBadge && typeof rawBadge === 'object' ? rawBadge : TP_DEFAULT_BADGE;
      const bg = typeof b.bg === 'string' && TP_HEX_RE.test(b.bg) ? b.bg : TP_DEFAULT_BADGE.bg;
      const fg = typeof b.fg === 'string' && TP_HEX_RE.test(b.fg) ? b.fg : TP_DEFAULT_BADGE.fg;
      const label = typeof b.label === 'string' && TP_LABEL_RE.test(b.label) ? b.label : TP_DEFAULT_BADGE.label;
      const icon = typeof b.icon === 'string' ? b.icon : '';
      const useGlobeOnly = icon === 'globe' && label === 'WEB';
      const glyph = icon && (icon !== 'globe' || useGlobeOnly) ? TP_BADGE_GLYPHS[icon] : null;
      if (glyph) {
        return '<svg class="pn-source-icon" width="32" height="32" viewBox="' + glyph.viewBox + '" aria-hidden="true">' + glyph.body.replace(/\\{\\{BG\\}\\}/g, bg).replace(/\\{\\{FG\\}\\}/g, fg) + '</svg>';
      }
      const fs = label.length >= 3 ? '9.5' : label.length === 2 ? '11.5' : '13';
      const ls = label.length >= 3 ? '-0.4' : '-0.2';
      return '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="' + bg + '"/><text x="16" y="16.5" text-anchor="middle" dominant-baseline="central" fill="' + fg + '" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="' + fs + '" font-weight="800" letter-spacing="' + ls + '">' + escapeBadgeAttr(label) + '</text></svg>';
    };
`;
}
