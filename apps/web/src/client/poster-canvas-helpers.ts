/**
 * Helper functions for the Single-Canvas WYSIWYG Poster Studio renderer:
 * cover request resolution (strict NSFW zero-proxy), in-memory image cache,
 * live CSS theme token reading (`getComputedStyle`), text wrapping & card drawing.
 */
export function renderPosterCanvasHelpersScript(): string {
  return `    const POSTER_LOGICAL_W = 1080;
    const POSTER_MAX_PIXELS = 36000000;
    const POSTER_PROXY_RE = /^\\/api\\/(?:proxy\\/image|image-proxy)\\/?$/i;
    const posterCoverCache = new Map();

    const isPosterProxyUrl = (src) => {
      const trimmed = String(src || '').trim();
      if (!trimmed) return false;
      if (typeof URL.canParse === 'function' && !URL.canParse(trimmed, location.href)) return true;
      try {
        return POSTER_PROXY_RE.test(new URL(trimmed, location.href).pathname);
      } catch (error) {
        console.warn('[touched.page] Invalid poster cover URL:', error);
        return true;
      }
    };

    const isSameOriginPosterUrl = (rawUrl) => {
      const trimmed = String(rawUrl || '').trim();
      if (!trimmed || /^data:/i.test(trimmed)) return true;
      try {
        return new URL(trimmed, location.href).origin === location.origin;
      } catch (error) {
        console.warn('[touched.page] Poster URL origin check failed:', error);
        return false;
      }
    };

    const resolvePosterCoverRequest = (item) => {
      const raw = String(item && item.coverUrl ? item.coverUrl : '').trim();
      const isNsfw = Boolean(item && (item.isNsfw || item.noProxy));
      if (!raw || !item.hasArtwork || /^data:image\\/svg\\+xml/i.test(raw)) return null;
      if (isNsfw) {
        if (isPosterProxyUrl(raw)) return null;
        if (/^data:image\\//i.test(raw)) return { url: raw, cors: false, isNsfw: true };
        try {
          const u = new URL(raw, location.href);
          if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
          return { url: u.href, cors: u.origin !== location.origin, isNsfw: true };
        } catch (error) {
          console.warn('[touched.page] Ignored invalid NSFW cover URL:', error);
          return null;
        }
      }
      if (/^data:image\\//i.test(raw)) return { url: raw, cors: false, isNsfw: false };
      try {
        const u = new URL(raw, location.href);
        if (u.origin === location.origin) {
          return { url: u.pathname + u.search, cors: false, isNsfw: false };
        }
        if (u.protocol === 'http:' || u.protocol === 'https:') {
          return { url: '/api/proxy/image?url=' + encodeURIComponent(u.href), cors: false, isNsfw: false };
        }
        return null;
      } catch (error) {
        console.warn('[touched.page] Ignored invalid safe cover URL:', error);
        return null;
      }
    };

    const loadPosterCoverCached = (spec) => {
      if (!spec || !spec.url) return Promise.resolve(null);
      const useCors = Boolean(spec.cors && !isSameOriginPosterUrl(spec.url));
      const useBridge = Boolean(spec.isNsfw || useCors);
      const cacheKey = (useCors ? 'cors:' : 'same:') + spec.url;
      const existing = posterCoverCache.get(cacheKey);
      if (existing) {
        if (existing.status === 'loaded') return Promise.resolve(existing.img);
        if (existing.status === 'failed' || existing.status === 'cors_blocked') return Promise.resolve(null);
        return existing.promise;
      }
      const timeoutMs = spec.isNsfw ? 2500 : 8000;
      const entry = { status: 'loading', img: null, promise: null, withReadyBridge: Boolean(typeof isPosterExtBridgeReady === 'function' && isPosterExtBridgeReady()) };
      if (useBridge && typeof loadNoProxyPosterCoverWithBridge === 'function') {
        entry.promise = loadNoProxyPosterCoverWithBridge(spec).then((res) => {
          if (res && res.status === 'loaded' && res.img) {
            entry.status = 'loaded';
            entry.img = res.img;
            return res.img;
          }
          entry.status = (res && res.status) ? res.status : 'cors_blocked';
          entry.img = null;
          return null;
        }).catch((error) => {
          console.warn('[touched.page] No-proxy poster cover bridge failed:', error);
          entry.status = 'cors_blocked';
          entry.img = null;
          return null;
        });
        posterCoverCache.set(cacheKey, entry);
        return entry.promise;
      }
      entry.promise = new Promise((resolve) => {
        if (typeof Image !== 'function') {
          entry.status = 'failed';
          resolve(null);
          return;
        }
        const img = new Image();
        if (useCors) {
          img.crossOrigin = 'anonymous';
          img.referrerPolicy = 'no-referrer';
        }
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (ok && (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
            entry.status = 'loaded';
            entry.img = img;
            resolve(img);
          } else {
            entry.status = 'failed';
            entry.img = null;
            resolve(null);
          }
        };
        const timer = setTimeout(() => finish(false), timeoutMs);
        img.onload = () => finish(true);
        img.onerror = () => finish(false);
        img.src = spec.url;
        if (img.complete && (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
          finish(true);
        }
      });
      posterCoverCache.set(cacheKey, entry);
      return entry.promise;
    };

    const getCachedPosterCoverState = (spec) => {
      if (!spec || !spec.url) return { status: 'none', img: null };
      const useCors = Boolean(spec.cors && !isSameOriginPosterUrl(spec.url));
      const cacheKey = (useCors ? 'cors:' : 'same:') + spec.url;
      const existing = posterCoverCache.get(cacheKey);
      if (!existing) return { status: 'uncached', img: null };
      return { status: existing.status, img: existing.img };
    };

    const clearStalePosterCorsCache = () => {
      posterCoverCache.forEach((entry, key) => {
        if (key.startsWith('cors:') && entry.status !== 'loaded' && !entry.withReadyBridge) posterCoverCache.delete(key);
      });
    };

    const readPosterThemePalette = (stage, themeName) => {
      const isLight = themeName === 'light';
      const siteTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const targetEl = (stage && themeName !== siteTheme) ? stage : document.documentElement;
      const cs = typeof getComputedStyle === 'function' ? getComputedStyle(targetEl) : null;
      const tok = (name, fallback) => {
        const val = cs && typeof cs.getPropertyValue === 'function' ? cs.getPropertyValue(name).trim() : '';
        return val || fallback;
      };
      return {
        isLight,
        bg: tok('--tp-bg', isLight ? '#F4F5F8' : '#09090B'),
        bgSolid: tok('--tp-bg-solid', isLight ? '#FFFFFF' : '#131317'),
        bgInset: tok('--tp-bg-inset', isLight ? '#E9EDF4' : '#1A1A20'),
        ink: tok('--tp-ink', isLight ? '#0F172A' : '#F4F4F5'),
        inkSecondary: tok('--tp-ink-secondary', isLight ? '#475569' : '#A1A1AA'),
        inkMuted: tok('--tp-ink-muted', isLight ? '#64748B' : '#787882'),
        border: tok('--tp-border', isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.085)'),
        borderStrong: tok('--tp-border-strong', isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)'),
        posterHairline: tok('--tp-poster-hairline', isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)'),
        watermark: isLight ? 'rgba(71, 85, 105, 0.78)' : 'rgba(161, 161, 170, 0.78)',
        fontSans: tok('--tp-font-sans', '"Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans", "Pretendard", "Noto Sans SC", sans-serif'),
        fontMono: tok('--tp-font-mono', '"JetBrains Mono", "SFMono-Regular", Consolas, monospace'),
        tierSolid: {
          5: tok('--tp-tier-5-solid', isLight ? '#E11D48' : '#EF4444'),
          4: tok('--tp-tier-4-solid', isLight ? '#D97706' : '#F59E0B'),
          3: tok('--tp-tier-3-solid', isLight ? '#059669' : '#10B981'),
          2: tok('--tp-tier-2-solid', isLight ? '#475569' : '#94A3B8'),
          1: tok('--tp-tier-1-solid', isLight ? '#9F1239' : '#F43F5E'),
        },
        tierSoft: {
          5: tok('--tp-tier-5-soft', isLight ? 'rgba(225, 29, 72, 0.09)' : 'rgba(239, 68, 68, 0.18)'),
          4: tok('--tp-tier-4-soft', isLight ? 'rgba(217, 119, 6, 0.10)' : 'rgba(245, 158, 11, 0.18)'),
          3: tok('--tp-tier-3-soft', isLight ? 'rgba(5, 150, 105, 0.09)' : 'rgba(16, 185, 129, 0.16)'),
          2: tok('--tp-tier-2-soft', isLight ? 'rgba(71, 85, 105, 0.09)' : 'rgba(148, 163, 184, 0.16)'),
          1: tok('--tp-tier-1-soft', isLight ? 'rgba(159, 18, 57, 0.09)' : 'rgba(244, 63, 94, 0.16)'),
        },
        tierBorder: {
          5: tok('--tp-tier-5-border', isLight ? 'rgba(225, 29, 72, 0.32)' : 'rgba(248, 113, 113, 0.34)'),
          4: tok('--tp-tier-4-border', isLight ? 'rgba(217, 119, 6, 0.34)' : 'rgba(251, 191, 36, 0.32)'),
          3: tok('--tp-tier-3-border', isLight ? 'rgba(5, 150, 105, 0.32)' : 'rgba(52, 211, 153, 0.30)'),
          2: tok('--tp-tier-2-border', isLight ? 'rgba(71, 85, 105, 0.30)' : 'rgba(148, 163, 184, 0.30)'),
          1: tok('--tp-tier-1-border', isLight ? 'rgba(159, 18, 57, 0.32)' : 'rgba(251, 113, 133, 0.30)'),
        },
        tierInk: {
          5: tok('--tp-tier-5-ink', isLight ? '#BE123C' : '#FCA5A5'),
          4: tok('--tp-tier-4-ink', isLight ? '#B45309' : '#FCD34D'),
          3: tok('--tp-tier-3-ink', isLight ? '#047857' : '#6EE7B7'),
          2: tok('--tp-tier-2-ink', isLight ? '#334155' : '#CBD5E1'),
          1: tok('--tp-tier-1-ink', isLight ? '#881337' : '#FDA4AF'),
        },
      };
    };

    const traceRoundedRect = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, r);
        return;
      }
      const rad = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    };

    const truncateSingleLine = (ctx, text, maxW) => {
      const s = String(text || '').trim();
      if (!s || ctx.measureText(s).width <= maxW) return s;
      let out = '';
      for (const ch of Array.from(s)) {
        if (ctx.measureText(out + ch + '…').width <= maxW) out += ch;
        else break;
      }
      return out.trimEnd() + '…';
    };

    const wrapPosterLines = (ctx, text, maxW, maxLines) => {
      const normalized = String(text || '').replace(/\\r\\n?/g, '\\n');
      const paragraphs = normalized.split('\\n').map((ln) => ln.trim()).filter(Boolean);
      if (!paragraphs.length || !maxLines || maxLines <= 0) return [];
      const lines = [];
      for (let pIdx = 0; pIdx < paragraphs.length && lines.length < maxLines; pIdx += 1) {
        const clean = paragraphs[pIdx].replace(/\\s+/g, ' ').trim();
        const tokens = clean.match(/[A-Za-z0-9'’:.-]+|\\s+|./g) || [];
        let cur = '';
        let idx = 0;
        while (idx < tokens.length && lines.length < maxLines) {
          const tok = tokens[idx];
          if (!cur && /^\\s+$/.test(tok)) { idx += 1; continue; }
          const next = cur + tok;
          if (ctx.measureText(next.trim()).width <= maxW) {
            cur = next;
            idx += 1;
          } else if (lines.length === maxLines - 1) {
            const rest = cur + tokens.slice(idx).join('');
            lines.push(truncateSingleLine(ctx, rest, maxW));
            cur = '';
            idx = tokens.length;
            break;
          } else if (!cur.trim()) {
            let chunk = '';
            for (const ch of Array.from(tok)) {
              if (ctx.measureText(chunk + ch).width <= maxW) chunk += ch;
              else break;
            }
            lines.push(chunk || tok.slice(0, 1));
            const rem = tok.slice((chunk || tok.slice(0, 1)).length);
            if (rem) tokens[idx] = rem;
            else idx += 1;
          } else {
            lines.push(cur.trim());
            cur = '';
          }
        }
        if (cur.trim() && lines.length < maxLines) {
          if (lines.length === maxLines - 1 && pIdx < paragraphs.length - 1) {
            lines.push(truncateSingleLine(ctx, cur.trim() + '…', maxW));
          } else {
            lines.push(cur.trim());
          }
        }
      }
      return lines;
    };

    const drawCoverObjectFit = (ctx, img, x, y, w, h, zoom) => {
      const iw = img.naturalWidth || img.width || 1;
      const ih = img.naturalHeight || img.height || 1;
      const scale = Math.max(w / iw, h / ih) * (zoom || 1);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    };

    const drawNsfwFrostedCard = (ctx, x, y, w, h, palette, blurredImg, canBlur) => {
      if (blurredImg && canBlur) {
        ctx.filter = 'blur(18px) saturate(0.74) brightness(0.78)';
        drawCoverObjectFit(ctx, blurredImg, x, y, w, h, 1.2);
        ctx.filter = 'none';
        ctx.fillStyle = palette.isLight ? 'rgba(241, 245, 249, 0.30)' : 'rgba(9, 9, 11, 0.30)';
        ctx.fillRect(x, y, w, h);
      } else {
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, palette.isLight ? '#EAEEF5' : '#22222A');
        g.addColorStop(1, palette.isLight ? '#DCE2EE' : '#141419');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = palette.isLight ? 'rgba(255, 255, 255, 0.36)' : 'rgba(255, 255, 255, 0.035)';
        ctx.beginPath();
        ctx.moveTo(x, y + h * 0.22);
        ctx.lineTo(x + w, y + h * 0.04);
        ctx.lineTo(x + w, y + h * 0.38);
        ctx.lineTo(x, y + h * 0.56);
        ctx.closePath();
        ctx.fill();
      }
      const largeCard = w >= 280;
      const pillW = largeCard ? 120 : 104, pillH = largeCard ? 40 : 34;
      const px = x + (w - pillW) / 2, py = y + (h - pillH) / 2;
      ctx.fillStyle = palette.isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(12, 12, 16, 0.82)';
      ctx.strokeStyle = palette.isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.20)';
      ctx.lineWidth = 1;
      traceRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.stroke();

      const iconInk = palette.isLight ? '#334155' : '#E4E4E7';
      const ex = px + (largeCard ? 28 : 24), ey = py + pillH / 2;
      ctx.save();
      ctx.strokeStyle = iconInk;
      ctx.lineWidth = largeCard ? 1.9 : 1.7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 7.5, ey);
      ctx.quadraticCurveTo(ex, ey - 6, ex + 7.5, ey);
      ctx.quadraticCurveTo(ex, ey + 6, ex - 7.5, ey);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex - 6.5, ey - 6.5);
      ctx.lineTo(ex + 6.5, ey + 6.5);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = iconInk;
      ctx.font = '700 ' + (largeCard ? '15.5px ' : '13.5px ') + palette.fontMono;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('NSFW', px + (largeCard ? 46 : 40), py + pillH / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';
    };

    const drawEditorialFallbackCard = (ctx, x, y, w, h, title, category, accentColor, palette) => {
      const largeCard = w >= 280;
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, palette.isLight ? '#FFFFFF' : '#1B1B22');
      g.addColorStop(1, palette.isLight ? '#EDF1F7' : '#121217');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = accentColor;
      ctx.fillRect(x, y, w, largeCard ? 5 : 4);

      ctx.fillStyle = palette.inkMuted;
      ctx.font = '600 ' + (largeCard ? '14px ' : '12px ') + palette.fontMono;
      ctx.textAlign = 'left';
      ctx.fillText(String(category || 'WORK').toUpperCase(), x + 18, y + (largeCard ? 36 : 30));

      ctx.fillStyle = palette.ink;
      ctx.font = '700 ' + (largeCard ? '26px ' : '22px ') + palette.fontSans;
      ctx.textAlign = 'center';
      const lines = wrapPosterLines(ctx, title || 'touched.page', w - 40, 3);
      const lineH = largeCard ? 36 : 30;
      const startY = y + h * 0.50 - ((lines.length - 1) * lineH) / 2;
      lines.forEach((ln, idx) => ctx.fillText(ln, x + w / 2, startY + idx * lineH));

      ctx.fillStyle = palette.inkMuted;
      ctx.font = '700 ' + (largeCard ? '16px ' : '14px ') + palette.fontMono;
      ctx.textAlign = 'right';
      ctx.fillText('t.', x + w - 18, y + h - 18);
      ctx.textAlign = 'start';
    };
`;
}
