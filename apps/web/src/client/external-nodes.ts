import { ADULT_SOURCE_NAMESPACES } from '@touched/shared';
import {
  EXTERNAL_NODE_CACHE_TTL_MS,
  EXTERNAL_NODE_FETCH_TIMEOUT_MS,
  EXTERNAL_NODE_ITEMS_MAX,
  EXTERNAL_NODES_CACHE_KEY,
  EXTERNAL_NODES_MAX,
  EXTERNAL_NODES_STORAGE_KEY,
} from '../utils/external-nodes.js';
import { TOUCHED_FOLLOWING_V1, TOUCHED_PROTOCOL_V1 } from '../utils/touched-protocol.js';

export function renderExternalNodesRuntimeScript(): string {
  return `    let syncExternalNodesPanelVisibility = () => {};
    const tpExternalNodes = (() => {
      const STORAGE_KEY = ${JSON.stringify(EXTERNAL_NODES_STORAGE_KEY)};
      const CACHE_KEY = ${JSON.stringify(EXTERNAL_NODES_CACHE_KEY)};
      const MAX_NODES = ${EXTERNAL_NODES_MAX};
      const MAX_ITEMS = ${EXTERNAL_NODE_ITEMS_MAX};
      const CACHE_TTL_MS = ${EXTERNAL_NODE_CACHE_TTL_MS};
      const TIMEOUT_MS = ${EXTERNAL_NODE_FETCH_TIMEOUT_MS};
      const PROTOCOL_V1 = ${JSON.stringify(TOUCHED_PROTOCOL_V1)};
      const FOLLOWING_V1 = ${JSON.stringify(TOUCHED_FOLLOWING_V1)};
      const ADULT_NS = new Set(${JSON.stringify(ADULT_SOURCE_NAMESPACES)});
      const RAW_ENUMS = new Set(['wish','doing','done','on_hold','dropped','plan_to_watch','completed','watching','playing','reading']);
      const asObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
      const cleanStr = (v, max) => {
        if (typeof v !== 'string') return '';
        const s = v.replace(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F]/g, '').trim();
        return s.length > max ? s.slice(0, max).trim() : s;
      };
      const parseUrlSafe = (raw) => {
        if (typeof raw !== 'string') return null;
        const s = raw.trim();
        if (!s || s.length > 2048 || /[\\u0000-\\u001F\\u007F]/.test(s)) return null;
        if (typeof URL.canParse === 'function' && !URL.canParse(s)) return null;
        try { return new URL(s); } catch (err) {
          console.warn('[touched.page] Invalid external URL:', err);
          return null;
        }
      };
      const sanitizeHttpUrl = (raw) => {
        const u = parseUrlSafe(raw);
        if (!u || (u.protocol !== 'https:' && u.protocol !== 'http:')) return null;
        if (u.username || u.password) return null;
        return u.toString();
      };
      const normalizeNodeUrl = (raw) => {
        const u = parseUrlSafe(raw);
        if (!u || u.username || u.password) return null;
        const isLocal = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
        if (u.protocol !== 'https:' && !(u.protocol === 'http:' && isLocal)) return null;
        u.hash = '';
        const p = u.pathname || '/';
        if (p === '/') u.pathname = '/touched.json';
        else if (!p.toLowerCase().endsWith('.json') && /\\/@[^/]+\\/?$/.test(p)) u.pathname = p.replace(/\\/+$/, '') + '/touched.json';
        return u.toString();
      };
      const normalizeIso = (raw) => {
        const s = String(raw || '').trim();
        if (!s) return new Date(0).toISOString();
        if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return s + 'T00:00:00.000Z';
        const ms = Date.parse(s);
        return Number.isNaN(ms) ? new Date(0).toISOString() : new Date(ms).toISOString();
      };
      const sanitizeStatus = (raw) => {
        const s = cleanStr(raw, 120);
        return s && !RAW_ENUMS.has(s.toLowerCase()) ? s : '';
      };
      const deriveHandle = (urlStr) => {
        const u = parseUrlSafe(urlStr);
        const m = u ? /\\/@([^/]+)/.exec(u.pathname) : null;
        if (!m || !m[1]) return 'node';
        try { return cleanStr(decodeURIComponent(m[1]), 64) || 'node'; } catch (err) {
          console.warn('[touched.page] Failed to decode external handle:', err);
          return cleanStr(m[1], 64) || 'node';
        }
      };
      const deriveSibling = (sourceUrl, suffix) => {
        const u = parseUrlSafe(sourceUrl);
        if (!u) return sourceUrl;
        const base = u.pathname.replace(/\\/touched\\.json$/i, '').replace(/\\/+$/, '');
        u.pathname = (base + suffix) || '/';
        u.search = '';
        u.hash = '';
        return u.toString();
      };
      const parsePayload = (raw, sourceUrl) => {
        const safeUrl = sanitizeHttpUrl(sourceUrl);
        const root = asObj(raw);
        const rp = root && root.protocol === PROTOCOL_V1 ? asObj(root.profile) : null;
        if (!safeUrl || !root || !rp) return null;
        const host = new URL(safeUrl).host;
        const handle = cleanStr(rp.handle, 64).replace(/^@+/, '') || deriveHandle(safeUrl);
        const displayName = cleanStr(rp.displayName, 80) || handle;
        const rawTiers = asObj(rp.tierLabels);
        const tierLabels = {};
        if (rawTiers) {
          ['5', '4', '3', '2', '1'].forEach((k) => {
            const val = cleanStr(rawTiers[k], 24);
            if (val) tierLabels[k] = val;
          });
        }
        const profile = {
          handle, displayName, host,
          avatarUrl: sanitizeHttpUrl(rp.avatarUrl),
          spaceUrl: sanitizeHttpUrl(rp.spaceUrl) || deriveSibling(safeUrl, ''),
          rssUrl: sanitizeHttpUrl(rp.rssUrl) || deriveSibling(safeUrl, '/rss.xml'),
          touchedJsonUrl: sanitizeHttpUrl(rp.touchedJsonUrl) || safeUrl,
          tierLabels,
        };
        const reviews = [];
        const rawReviews = Array.isArray(root.reviews) ? root.reviews : [];
        for (let i = 0; i < rawReviews.length && reviews.length < MAX_ITEMS; i++) {
          const item = asObj(rawReviews[i]);
          const rw = item ? asObj(item.work) : null;
          const workTitle = rw ? cleanStr(rw.title, 300) : '';
          if (!item || !rw || !workTitle) continue;
          const rating = typeof item.rating === 'number' && Number.isInteger(item.rating) && item.rating >= 1 && item.rating <= 5 ? item.rating : null;
          const note = cleanStr(item.note, 4000);
          if (rating === null && !note) continue;
          const updatedAt = normalizeIso(typeof item.updatedAt === 'string' ? item.updatedAt : '');
          const publicId = cleanStr(rw.publicId, 64);
          const titlesI18n = {};
          const rawI18n = asObj(rw.titlesI18n);
          if (rawI18n) {
            Object.keys(rawI18n).slice(0, 12).forEach((lk) => {
              if (Array.isArray(rawI18n[lk])) {
                const vals = rawI18n[lk].map((x) => cleanStr(x, 300)).filter(Boolean).slice(0, 8);
                if (vals.length) titlesI18n[cleanStr(lk, 16)] = vals;
              }
            });
          }
          const sources = [];
          if (Array.isArray(rw.sources)) {
            for (let j = 0; j < rw.sources.length && sources.length < 10; j++) {
              const sObj = asObj(rw.sources[j]);
              const cUrl = sObj ? sanitizeHttpUrl(sObj.canonicalUrl) : null;
              if (!sObj || !cUrl) continue;
              const ns = cleanStr(sObj.namespace, 40) || 'web';
              sources.push({ namespace: ns, externalId: cleanStr(sObj.externalId, 120), canonicalUrl: cUrl, label: cleanStr(sObj.label, 40) || ns });
            }
          }
          const isNsfw = cleanStr(item.contentWarning, 32).toLowerCase() === 'nsfw' || sources.some((s) => ADULT_NS.has(s.namespace.toLowerCase()));
          reviews.push({
            id: cleanStr(item.id, 120) || ('ext-rev-' + (publicId || workTitle) + '-' + updatedAt),
            rating,
            tierLabel: cleanStr(item.tierLabel, 24) || (rating && tierLabels[String(rating)] ? tierLabels[String(rating)] : null),
            statusText: sanitizeStatus(item.statusText),
            note,
            updatedAt,
            isNsfw,
            contentWarning: isNsfw ? 'nsfw' : undefined,
            work: {
              publicId, title: workTitle, titlesI18n,
              category: cleanStr(rw.category, 32) || 'other',
              coverUrl: sanitizeHttpUrl(rw.coverUrl),
              workUrl: sanitizeHttpUrl(rw.workUrl),
              sources,
            },
          });
        }
        const posts = [];
        const rawPosts = Array.isArray(root.posts) ? root.posts : [];
        for (let i = 0; i < rawPosts.length && posts.length < MAX_ITEMS; i++) {
          const item = asObj(rawPosts[i]);
          const title = item ? cleanStr(item.title, 240) : '';
          const url = item ? sanitizeHttpUrl(item.url) : null;
          if (!item || !title || !url) continue;
          const rawDate = typeof item.publishedAt === 'string' && item.publishedAt.trim() ? item.publishedAt : (typeof item.updatedAt === 'string' ? item.updatedAt : '');
          const postSources = [];
          if (Array.isArray(item.workSources)) {
            for (const rawSource of item.workSources) {
              const source = asObj(rawSource);
              const namespace = source ? cleanStr(source.namespace, 40) : '';
              if (namespace) postSources.push({ namespace, externalId: cleanStr(source.externalId, 120) });
            }
          }
          const isNsfw = cleanStr(item.contentWarning, 32).toLowerCase() === 'nsfw' || postSources.some((s) => ADULT_NS.has(s.namespace.toLowerCase()));
          const slug = cleanStr(item.slug, 120) || null;
          posts.push({
            id: cleanStr(item.id, 120) || slug || url,
            slug,
            title,
            summary: cleanStr(item.summary, 600),
            url,
            publishedAt: normalizeIso(rawDate),
            isNsfw,
            contentWarning: isNsfw ? 'nsfw' : undefined,
            workSources: postSources,
          });
        }
        return { protocol: PROTOCOL_V1, fetchedFromUrl: safeUrl, profile, reviews, posts };
      };
      const loadNodes = () => {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const arr = raw ? JSON.parse(raw) : null;
          if (!Array.isArray(arr)) return [];
          const out = [];
          const seen = new Set();
          for (let i = 0; i < arr.length && out.length < MAX_NODES; i++) {
            const item = asObj(arr[i]);
            const url = item ? normalizeNodeUrl(String(item.url || '')) : null;
            if (!item || !url || seen.has(url)) continue;
            seen.add(url);
            const handle = cleanStr(item.handle, 64).replace(/^@+/, '') || deriveHandle(url);
            out.push({
              url, handle,
              displayName: cleanStr(item.displayName, 80) || handle,
              avatarUrl: sanitizeHttpUrl(item.avatarUrl),
              spaceUrl: sanitizeHttpUrl(item.spaceUrl) || deriveSibling(url, ''),
              rssUrl: sanitizeHttpUrl(item.rssUrl) || deriveSibling(url, '/rss.xml'),
              host: new URL(url).host,
              addedAt: normalizeIso(typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString()),
            });
          }
          return out;
        } catch (err) {
          console.warn('[touched.page] Failed to read external nodes from localStorage:', err);
          return [];
        }
      };
      const saveNodes = (list) => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_NODES))); return true; } catch (err) {
          console.warn('[touched.page] Failed to save external nodes to localStorage:', err);
          return false;
        }
      };
      const upsertNode = (payload) => {
        const list = loadNodes();
        const entry = {
          url: payload.fetchedFromUrl,
          handle: payload.profile.handle,
          displayName: payload.profile.displayName,
          avatarUrl: payload.profile.avatarUrl,
          spaceUrl: payload.profile.spaceUrl,
          rssUrl: payload.profile.rssUrl,
          host: payload.profile.host,
          addedAt: new Date().toISOString(),
        };
        const idx = list.findIndex((n) => n.url === entry.url);
        if (idx >= 0) {
          entry.addedAt = list[idx].addedAt || entry.addedAt;
          list[idx] = entry;
          saveNodes(list);
          return { ok: true, node: entry, updated: true };
        }
        if (list.length >= MAX_NODES) return { ok: false, reason: 'limit_reached' };
        list.unshift(entry);
        saveNodes(list);
        return { ok: true, node: entry, updated: false };
      };
      const removeNode = (url) => {
        const next = loadNodes().filter((n) => n.url !== url);
        saveNodes(next);
        deleteCache(url);
        return next;
      };
      const readCache = (url) => {
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          const map = raw ? asObj(JSON.parse(raw)) : null;
          const entry = map ? asObj(map[url]) : null;
          if (!entry || typeof entry.fetchedAt !== 'number') return null;
          if (Date.now() - entry.fetchedAt > CACHE_TTL_MS) return null;
          return parsePayload(entry.payload, url);
        } catch (err) {
          console.warn('[touched.page] Failed to read external node cache:', err);
          return null;
        }
      };
      const writeCache = (url, payload) => {
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          const prev = raw ? asObj(JSON.parse(raw)) : null;
          const next = {};
          const now = Date.now();
          if (prev) {
            Object.keys(prev).forEach((k) => {
              const e = asObj(prev[k]);
              if (e && typeof e.fetchedAt === 'number' && now - e.fetchedAt <= CACHE_TTL_MS) next[k] = e;
            });
          }
          next[url] = { fetchedAt: now, payload };
          localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        } catch (err) {
          console.warn('[touched.page] Failed to write external node cache:', err);
        }
      };
      const deleteCache = (url) => {
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          const prev = raw ? asObj(JSON.parse(raw)) : null;
          if (!prev || !Object.prototype.hasOwnProperty.call(prev, url)) return;
          delete prev[url];
          localStorage.setItem(CACHE_KEY, JSON.stringify(prev));
        } catch (err) {
          console.warn('[touched.page] Failed to clear external node cache:', err);
        }
      };
      const fetchNode = async (rawUrl, opts) => {
        const url = normalizeNodeUrl(rawUrl);
        if (!url) return { ok: false, reason: 'invalid_url' };
        if (!opts || !opts.force) {
          const cached = readCache(url);
          if (cached) return { ok: true, payload: cached, cached: true };
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
        let shouldTryBridge = false;
        try {
          const res = await fetch(url, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
            headers: { Accept: 'application/json' },
            signal: controller ? controller.signal : undefined,
          });
          if (!res.ok) {
            shouldTryBridge = true;
          } else {
            const data = await res.json().catch((err) => {
              console.warn('[touched.page] External node JSON parse failed:', err);
              return null;
            });
            const parsed = parsePayload(data, url);
            if (!parsed) return { ok: false, reason: 'invalid_payload' };
            writeCache(url, parsed);
            return { ok: true, payload: parsed, cached: false };
          }
        } catch (err) {
          console.warn('[touched.page] External node CORS fetch failed:', err);
          shouldTryBridge = true;
        } finally {
          if (timer) clearTimeout(timer);
        }
        if (
          shouldTryBridge &&
          typeof hasLocalFetchBridge === 'function' &&
          hasLocalFetchBridge() &&
          url.startsWith('https://') &&
          typeof fetchPublicTextViaBridge === 'function'
        ) {
          try {
            const bridgeRes = await fetchPublicTextViaBridge(url, { accept: 'application/json', timeoutMs: TIMEOUT_MS });
            if (bridgeRes && bridgeRes.status >= 200 && bridgeRes.status < 300) {
              let data = null;
              try {
                data = JSON.parse(bridgeRes.body);
              } catch (jsonErr) {
                console.warn('[touched.page] External node bridge JSON parse failed:', jsonErr);
                return { ok: false, reason: 'invalid_payload' };
              }
              const parsed = parsePayload(data, url);
              if (!parsed) return { ok: false, reason: 'invalid_payload' };
              writeCache(url, parsed);
              return { ok: true, payload: parsed, cached: false, viaBridge: true };
            }
          } catch (bridgeErr) {
            console.warn('[touched.page] External node local bridge fetch failed:', bridgeErr);
          }
        }
        return { ok: false, reason: 'fetch_failed' };
      };
      const xmlEscape = (v) => String(v || '').replace(/[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      const mergeFollowingJson = (serverPayload, nodes) => {
        const base = Array.isArray(serverPayload && serverPayload.following) ? serverPayload.following.slice() : [];
        const seen = new Set();
        base.forEach((it) => {
          if (it && it.touchedJsonUrl) seen.add(String(it.touchedJsonUrl).trim().toLowerCase());
          if (it && it.spaceUrl) seen.add(String(it.spaceUrl).trim().toLowerCase());
        });
        (nodes || []).forEach((n) => {
          const jUrl = sanitizeHttpUrl(n.url), sUrl = sanitizeHttpUrl(n.spaceUrl), rUrl = sanitizeHttpUrl(n.rssUrl);
          if (!jUrl || !sUrl || !rUrl) return;
          if (seen.has(jUrl.toLowerCase()) || seen.has(sUrl.toLowerCase())) return;
          seen.add(jUrl.toLowerCase()); seen.add(sUrl.toLowerCase());
          base.push({ handle: n.handle, displayName: n.displayName, spaceUrl: sUrl, touchedJsonUrl: jUrl, rssUrl: rUrl, followedAt: normalizeIso(n.addedAt) });
        });
        return { protocol: (serverPayload && serverPayload.protocol) || FOLLOWING_V1, generatedAt: (serverPayload && serverPayload.generatedAt) || new Date().toISOString(), ownerHandle: (serverPayload && serverPayload.ownerHandle) || '', following: base };
      };
      const mergeFollowingOpml = (serverXml, nodes) => {
        const existing = new Set();
        const re = /\\bxmlUrl="([^"]+)"/g;
        let m;
        while ((m = re.exec(serverXml)) !== null) existing.add(m[1].replace(/&amp;/g, '&').trim().toLowerCase());
        const lines = [];
        (nodes || []).forEach((n) => {
          const rUrl = sanitizeHttpUrl(n.rssUrl), sUrl = sanitizeHttpUrl(n.spaceUrl);
          if (!rUrl || !sUrl || existing.has(rUrl.toLowerCase())) return;
          existing.add(rUrl.toLowerCase());
          const label = (n.displayName && n.displayName.trim()) ? (n.displayName.trim() + ' (@' + n.handle + ' · ' + n.host + ')') : ('@' + n.handle + ' · ' + n.host);
          lines.push('    <outline text="' + xmlEscape(label) + '" title="' + xmlEscape(label) + '" type="rss" xmlUrl="' + xmlEscape(rUrl) + '" htmlUrl="' + xmlEscape(sUrl) + '" />');
        });
        if (!lines.length) return serverXml;
        const idx = serverXml.lastIndexOf('</body>');
        if (idx === -1) return serverXml;
        return serverXml.slice(0, idx).replace(/\\s*$/, '') + '\\n' + lines.join('\\n') + '\\n  ' + serverXml.slice(idx);
      };
      const normalizeDedupTitle = (raw) => {
        const s = String(raw || '').trim();
        if (!s) return '';
        const norm = typeof s.normalize === 'function' ? s.normalize('NFKC') : s;
        return norm.toLowerCase().replace(/[\\s\\u3000《》「」『』【】()（）[\\]{}<>·•・:：\\-—–_.,，。!！?？'"“”‘’/\\\\]+/g, '');
      };
      const collectWorkNormTitles = (primaryTitle, titlesI18n) => {
        const set = new Set();
        const add = (raw) => {
          const t = String(raw || '').trim();
          if (!t) return;
          const full = normalizeDedupTitle(t);
          if (full) set.add(full);
          const stripped = t.replace(/\\s*\\([^)]*\\)\\s*$/, '').trim();
          if (stripped && stripped !== t) {
            const c = normalizeDedupTitle(stripped);
            if (c) set.add(c);
          }
        };
        add(primaryTitle);
        const i18nObj = asObj(titlesI18n);
        if (i18nObj) {
          Object.keys(i18nObj).forEach((k) => {
            if (Array.isArray(i18nObj[k])) i18nObj[k].forEach(add);
          });
        }
        return Array.from(set).slice(0, 24);
      };
      const loadFollowedNodes = () => {
        try {
          const el = document.getElementById('tp-followed-nodes-data');
          if (!el || !el.textContent) return [];
          const arr = JSON.parse(el.textContent);
          if (!Array.isArray(arr)) return [];
          const out = [];
          const seen = new Set();
          for (let i = 0; i < arr.length && out.length < MAX_NODES; i++) {
            const item = asObj(arr[i]);
            const url = item ? normalizeNodeUrl(String(item.nodeUrl || '')) : null;
            const handle = item ? cleanStr(item.handle, 64).replace(/^@+/, '') : '';
            if (!url || !handle || seen.has(url)) continue;
            seen.add(url);
            out.push({
              handle,
              displayName: cleanStr(item.displayName, 80) || handle,
              nodeUrl: url,
              host: new URL(url).host,
            });
          }
          return out;
        } catch (err) {
          console.warn('[touched.page] Failed to parse followed direct nodes:', err);
          return [];
        }
      };
      const api = { STORAGE_KEY, CACHE_KEY, MAX_NODES, sanitizeHttpUrl, normalizeNodeUrl, normalizeDedupTitle, collectWorkNormTitles, parsePayload, loadNodes, loadFollowedNodes, saveNodes, upsertNode, removeNode, readCache, writeCache, deleteCache, fetchNode, mergeFollowingJson, mergeFollowingOpml };
      if (typeof window !== 'undefined') window.__tpExternalNodes = api;
      return api;
    })();
`;
}
