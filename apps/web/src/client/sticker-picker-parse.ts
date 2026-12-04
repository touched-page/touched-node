/**
 * Client-side sticker pack parser (`touched.stickers/v1` & OwO.json),
 * strict `https://` image URL validator, and `localStorage` (`tp-sticker-packs-v1`) store.
 */
export function renderStickerPickerDataHelpers(): string {
  return `    const TP_STICKER_STORAGE_KEY = 'tp-sticker-packs-v1';
    let tpStickerServerPacks = null;
    let tpStickerServerPromise = null;
    const tpStickerCustomCache = new Map();

    const sanitizeClientStickerHttpsUrl = (raw) => {
      if (typeof raw !== 'string') return '';
      let s = raw.trim();
      if (!s || s.length > 2300) return '';
      if (s.includes('<')) {
        const m = /<img\\b[^>]*\\bsrc\\s*=\\s*(?:"([^"]+)"|'([^']+)')/i.exec(s);
        if (!m) return '';
        s = (m[1] || m[2] || '').trim();
      }
      if (!s || s.length > 2048 || /[\\s\\u0000-\\u001f\\u007f"'<>]/.test(s) || !/^https:\\/\\//i.test(s)) return '';
      try {
        const u = new URL(s);
        if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return '';
        if (/^\\/api\\/(?:proxy\\/image|image-proxy)(?:\\/|$)/i.test(u.pathname)) return '';
        return u.href;
      } catch (error) {
        console.warn('[touched.page] Invalid custom sticker URL skipped:', error);
        return '';
      }
    };
    const cleanStickerLabel = (raw, fallback) =>
      String(raw ?? '').replace(/[\\r\\n\\t]+/g, ' ').replace(/[\\[\\]()<>\\x60]/g, '').replace(/\\s+/g, ' ').trim().slice(0, 40) || fallback;
    const parseStickerPacksClient = (data, idPrefix) => {
      if (!data || typeof data !== 'object') return [];
      const packs = [];
      const pushNative = (arr) => {
        for (let i = 0; i < arr.length && packs.length < 20; i++) {
          const p = arr[i];
          if (!p || typeof p !== 'object' || !Array.isArray(p.items)) continue;
          const rt = String(p.type || '').toLowerCase();
          const type = rt === 'emoji' ? 'emoji' : (rt === 'kaomoji' || rt === 'emoticon' ? 'kaomoji' : (rt === 'image' ? 'image' : ''));
          if (!type) continue;
          const items = [];
          for (let j = 0; j < p.items.length && items.length < 200; j++) {
            const it = p.items[j];
            if (!it || typeof it !== 'object') continue;
            if (type === 'image') {
              const url = sanitizeClientStickerHttpsUrl(it.value || it.url || it.src || it.icon);
              if (!url) continue;
              const lbl = cleanStickerLabel(it.label || it.text || it.code, 'sticker-' + (items.length + 1));
              items.push({ code: lbl, label: lbl, value: url, insertText: '![sticker:' + lbl + '](' + url + ')' });
            } else if (type === 'emoji') {
              const code = String(it.code || '').trim().replace(/^:|:$/g, '').toLowerCase();
              const val = String(it.value || it.icon || '').trim();
              if (!code || !/^[a-z0-9_+-]{1,32}$/i.test(code) || !val || val.length > 16 || /[<>]/.test(val)) continue;
              items.push({ code, label: ':' + code + ':', value: val, insertText: ':' + code + ':' });
            } else {
              const val = String(it.value || it.icon || '').replace(/[\\r\\n\\u0000-\\u001f\\u007f]+/g, '').trim();
              if (!val || val.length > 80 || /<\\s*(?:script|iframe|img|svg)\\b|javascript:/i.test(val)) continue;
              items.push({ code: 'km-' + (items.length + 1), label: cleanStickerLabel(it.label || it.text || val, val), value: val, insertText: val });
            }
          }
          if (items.length) {
            const rawId = String(p.id || p.name || ('pack-' + (packs.length + 1))).trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-') || ('pack-' + (packs.length + 1));
            packs.push({ id: (idPrefix ? idPrefix + '-' : '') + rawId, name: cleanStickerLabel(p.name, 'Pack ' + (packs.length + 1)), type, items });
          }
        }
      };
      if (Array.isArray(data)) { pushNative(data); return packs; }
      if (Array.isArray(data.packs)) { pushNative(data.packs); return packs; }
      Object.entries(data).forEach(([name, grp]) => {
        if (packs.length >= 20 || !grp || typeof grp !== 'object' || !Array.isArray(grp.container)) return;
        const rt = String(grp.type || '').toLowerCase();
        const type = rt === 'image' ? 'image' : (rt === 'emoticon' || rt === 'kaomoji' || rt === 'emoji' ? 'kaomoji' : '');
        if (!type) return;
        const items = [];
        for (let j = 0; j < grp.container.length && items.length < 200; j++) {
          const row = grp.container[j];
          if (!row || typeof row !== 'object') continue;
          if (type === 'image') {
            const url = sanitizeClientStickerHttpsUrl(row.icon || row.value || row.url);
            if (!url) continue;
            const lbl = cleanStickerLabel(row.text || row.label, 'sticker-' + (items.length + 1));
            items.push({ code: lbl, label: lbl, value: url, insertText: '![sticker:' + lbl + '](' + url + ')' });
          } else {
            const val = String(row.icon || row.value || '').replace(/[\\r\\n\\u0000-\\u001f\\u007f]+/g, '').trim();
            if (!val || val.length > 80 || /<\\s*(?:script|iframe|img|svg)\\b|javascript:/i.test(val)) continue;
            items.push({ code: 'owo-' + (items.length + 1), label: cleanStickerLabel(row.text || row.label || val, val), value: val, insertText: val });
          }
        }
        if (items.length) {
          const rawId = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-') || ('owo-' + (packs.length + 1));
          packs.push({ id: (idPrefix ? idPrefix + '-' : '') + rawId, name: cleanStickerLabel(name, 'Pack ' + (packs.length + 1)), type, items });
        }
      });
      return packs;
    };
    const readSavedCustomStickerUrls = () => {
      try {
        if (typeof localStorage === 'undefined') return [];
        const raw = localStorage.getItem(TP_STICKER_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const out = [];
        for (const entry of parsed) {
          const u = sanitizeClientStickerHttpsUrl(typeof entry === 'string' ? entry : entry?.url);
          if (u && !out.includes(u) && out.length < 8) out.push(u);
        }
        return out;
      } catch (error) {
        console.warn('[touched.page] Sticker pack storage read skipped:', error);
        return [];
      }
    };
    const writeSavedCustomStickerUrls = (urls) => {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(TP_STICKER_STORAGE_KEY, JSON.stringify(urls.slice(0, 8)));
      } catch (error) {
        console.warn('[touched.page] Sticker pack storage write skipped:', error);
      }
    };
    const getAllLoadedStickerPacks = () => {
      const merged = [];
      const seen = new Set();
      (Array.isArray(tpStickerServerPacks) ? tpStickerServerPacks : []).forEach((p) => {
        if (!seen.has(p.id)) { seen.add(p.id); merged.push(p); }
      });
      readSavedCustomStickerUrls().forEach((url) => {
        (tpStickerCustomCache.get(url) || []).forEach((p) => {
          if (!seen.has(p.id)) { seen.add(p.id); merged.push(p); }
        });
      });
      return merged;
    };
    const loadServerStickersOnce = () => {
      if (tpStickerServerPacks) return Promise.resolve(tpStickerServerPacks);
      if (tpStickerServerPromise) return tpStickerServerPromise;
      tpStickerServerPromise = fetch('/api/stickers', { headers: { accept: 'application/json' } })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const parsed = parseStickerPacksClient(data, '');
          tpStickerServerPacks = parsed;
          return parsed;
        })
        .catch((error) => {
          console.warn('[touched.page] Sticker pack fetch failed:', error);
          tpStickerServerPromise = null;
          return [];
        });
      return tpStickerServerPromise;
    };
    const loadSavedCustomStickerPacks = async () => {
      const urls = readSavedCustomStickerUrls();
      await Promise.all(urls.map(async (url, idx) => {
        if (tpStickerCustomCache.has(url)) return;
        try {
          const res = await fetch(url, { headers: { accept: 'application/json' } });
          if (!res.ok) return;
          tpStickerCustomCache.set(url, parseStickerPacksClient(await res.json(), 'u' + idx));
        } catch (error) {
          console.warn('[touched.page] Custom sticker pack fetch skipped:', error);
        }
      }));
    };
`;
}
