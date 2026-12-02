import { DeclarativeRuleBadgeSchema, type DeclarativeRuleBadge } from '../site-rules/index.js';
import { escapeHtml } from '@touched/widgets';
import { MONOGRAM_STROKE_GLYPHS, renderMonogramStrokeBody } from './source-badge-glyphs.js';

export const DEFAULT_UNVERIFIED_BADGE: DeclarativeRuleBadge = {
  label: 'WEB',
  bg: '#334155',
  fg: '#FFFFFF',
  icon: 'globe',
};

const CIRCLE_24 = 'M12 0a12 12 0 1 0 0 24a12 12 0 1 0 0-24Z';

const STEAM_OFFICIAL_D =
  'M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z';

const SPOTIFY_OFFICIAL_D =
  'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z';

const BILIBILI_OFFICIAL_D =
  'M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.071.134.142.187.213h4.267a.836.836 0 0 1 .16-.213l2.853-2.747c.267-.249.573-.373.92-.373.347 0 .662.151.929.4.267.249.391.551.391.907 0 .355-.124.657-.373.906zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.689.4-.947.249-.257.56-.386.933-.386Z';

const DOUBAN_OFFICIAL_D =
  'M.51 3.06h22.98V.755H.51V3.06Zm20.976 2.537v9.608h-2.137l-1.669 5.76H24v2.28H0v-2.28h6.32l-1.67-5.76H2.515V5.597h18.972Zm-5.066 9.608H7.58l1.67 5.76h5.501l1.67-5.76ZM18.367 7.9H5.634v5.025h12.733V7.9Z';

/**
 * Monochrome SVG inner glyphs for iconic brands and fallback globe.
 * Each glyph uses `{{FG}}` and `{{BG}}` placeholders replaced strictly with validated 6-digit hex colors.
 */
const ICONIC_BADGE_GLYPHS: Record<string, { viewBox: string; body: string }> = {
  steam: {
    viewBox: '0 0 24 24',
    body:
      '<circle cx="12" cy="12" r="12" fill="{{BG}}"/>' +
      `<path fill="{{FG}}" fill-rule="evenodd" d="${CIRCLE_24} ${STEAM_OFFICIAL_D}"/>`,
  },
  douban: {
    viewBox: '0 0 32 32',
    body:
      '<circle cx="16" cy="16" r="16" fill="{{BG}}"/>' +
      `<g fill="{{FG}}" transform="translate(6.6,6.6) scale(0.78)"><path d="${DOUBAN_OFFICIAL_D}"/></g>`,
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
      `<g fill="{{FG}}" transform="translate(6.4,6.4) scale(0.8)"><path d="${BILIBILI_OFFICIAL_D}"/></g>`,
  },
  spotify: {
    viewBox: '0 0 24 24',
    body:
      '<circle cx="12" cy="12" r="12" fill="{{BG}}"/>' +
      `<path fill="{{FG}}" fill-rule="evenodd" d="${CIRCLE_24} ${SPOTIFY_OFFICIAL_D}"/>`,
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
 * Renders a declarative circular SVG badge (zero remote URLs, zero untrusted SVG/HTML, zero `<text>`).
 * Iconic brand keys render official vector glyphs; all other badges render VN-style rounded geometric stroke monograms.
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

  const strokeBody = renderMonogramStrokeBody(badge.label, badge.fg);
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" data-badge-monogram="${escapeHtml(badge.label.toUpperCase())}" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="${badge.bg}"/>${strokeBody}</svg>`;
}

/**
 * Emits the single-source-of-truth client JS badge renderer shared by library stage & work editor scripts.
 */
export function renderClientSourceBadgeHelpers(): string {
  return `    const TP_BADGE_GLYPHS = ${JSON.stringify(ICONIC_BADGE_GLYPHS)};
    const TP_MONOGRAM_GLYPHS = ${JSON.stringify(MONOGRAM_STROKE_GLYPHS)};
    const TP_DEFAULT_BADGE = ${JSON.stringify(DEFAULT_UNVERIFIED_BADGE)};
    const TP_HEX_RE = /^#[0-9A-Fa-f]{6}$/;
    const TP_LABEL_RE = /^[A-Za-z0-9.+]{1,3}$/;
    const escapeBadgeAttr = (val) => String(val ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const renderMonogramStrokeClient = (label, fg) => {
      const chars = Array.from(String(label || '').toUpperCase()).filter((ch) => Object.prototype.hasOwnProperty.call(TP_MONOGRAM_GLYPHS, ch));
      if (!chars.length) return '';
      const gap = chars.length >= 3 ? 2.1 : 2.5;
      let totalW = 0;
      let paths = '';
      for (let i = 0; i < chars.length; i += 1) {
        const g = TP_MONOGRAM_GLYPHS[chars[i]];
        const ox = Number(totalW.toFixed(2));
        paths += ox === 0 ? '<path d="' + g.d + '"/>' : '<path d="' + g.d + '" transform="translate(' + ox + ',0)"/>';
        totalW += g.w + (i < chars.length - 1 ? gap : 0);
      }
      const baseScale = chars.length === 1 ? 1.08 : chars.length === 2 ? 0.98 : 0.78;
      const maxW = chars.length >= 3 ? 21.6 : 19.6;
      const scale = Math.min(baseScale, maxW / Math.max(totalW, 1));
      const visualStroke = chars.length >= 3 ? 2.0 : 2.3;
      const sw = Number((visualStroke / scale).toFixed(2));
      const tx = Number(((32 - totalW * scale) / 2).toFixed(2));
      const ty = Number(((32 - 10 * scale) / 2).toFixed(2));
      const s = Number(scale.toFixed(4));
      return '<g transform="translate(' + tx + ',' + ty + ') scale(' + s + ')" fill="none" stroke="' + fg + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round">' + paths + '</g>';
    };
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
      return '<svg class="pn-source-icon" width="32" height="32" viewBox="0 0 32 32" data-badge-monogram="' + escapeBadgeAttr(label.toUpperCase()) + '" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="' + bg + '"/>' + renderMonogramStrokeClient(label, fg) + '</svg>';
    };
`;
}
