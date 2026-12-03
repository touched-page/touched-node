import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { renderExternalNodesCardBuilders } from './external-nodes-cards.js';
import { cfgJs } from './runtime-config.js';

export function renderExternalNodesFeedScript(config: ClientScriptConfig): ClientScriptParts {
  return {
    setup: '',
    clicks: {},
    after: `    const initExternalNodesFeedMount = (signal) => {
      const panel = document.querySelector('[data-external-nodes-panel]');
      const getFollowingPanel = () => { const k = 'following'; return document.querySelector('[data-tab-panel="' + k + '"]'); };
      if ((!panel && !getFollowingPanel()) || typeof tpExternalNodes === 'undefined') {
        syncExternalNodesPanelVisibility = () => {};
        if (typeof window !== 'undefined') {
          window.__tpRefreshExternalNodesFeed = undefined;
          window.__tpHydrateDirectNodes = undefined;
        }
        return;
      }
      const evOpt = signal ? { signal } : undefined;
      const listEl = panel ? panel.querySelector('[data-external-nodes-list]') : null;
      const formEl = panel ? panel.querySelector('[data-external-node-form]') : null;
      const inputEl = panel ? panel.querySelector('[data-external-node-input]') : null;
      const submitBtn = panel ? panel.querySelector('[data-external-node-submit]') : null;
      const statusEl = panel ? panel.querySelector('[data-external-nodes-status]') : null;
      const countEl = panel ? panel.querySelector('[data-external-nodes-count]') : null;
      const toggleBtn = panel ? panel.querySelector('[data-ext-nodes-toggle]') : null;
      const payloadMap = new Map();
      const nodeStateMap = new Map();
      const directPayloadMap = new Map();
      const directStateMap = new Map();
      let hasHydrated = false;
      let userToggledPanel = false;
      const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const formatClientFeedDayLabel = (dayKey) => {
        if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dayKey)) return dayKey;
        const todayLbl = ${cfgJs(config, "TP_CFG.i18nStrings?.social?.feedToday || '今天'", config.i18nStrings?.social?.feedToday || '今天')};
        const yestLbl = ${cfgJs(config, "TP_CFG.i18nStrings?.social?.feedYesterday || '昨天'", config.i18nStrings?.social?.feedYesterday || '昨天')};
        const feedLocale = ${cfgJs(config, "TP_CFG.locale || 'zh-CN'", config.locale || 'zh-CN')};
        const now = new Date();
        const todayKey = now.toISOString().slice(0, 10);
        const yestKey = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
        if (dayKey === todayKey) return todayLbl;
        if (dayKey === yestKey) return yestLbl;
        const parts = dayKey.split('-');
        const y = Number(parts[0]), m = Number(parts[1]), d = Number(parts[2]);
        const sameYear = y === now.getUTCFullYear();
        if (feedLocale === 'en') {
          const mon = EN_MONTHS[m - 1] || parts[1];
          return sameYear ? (mon + ' ' + d) : (mon + ' ' + d + ', ' + y);
        }
        if (feedLocale === 'ko') return sameYear ? (m + '월 ' + d + '일') : (y + '년 ' + m + '월 ' + d + '일');
        return sameYear ? (m + '月' + d + '日') : (y + '年' + m + '月' + d + '日');
      };
${renderExternalNodesCardBuilders(config)}
      const setStatus = (msg, tone) => {
        if (!statusEl) return;
        if (!msg) { statusEl.textContent = ''; statusEl.hidden = true; statusEl.classList.remove('is-ok', 'is-err'); return; }
        statusEl.textContent = msg;
        statusEl.classList.remove('is-ok', 'is-err');
        if (tone === 'ok') statusEl.classList.add('is-ok');
        if (tone === 'err') statusEl.classList.add('is-err');
        statusEl.hidden = false;
      };
      const renderNodesList = () => {
        if (!listEl || !panel) return;
        const nodes = tpExternalNodes.loadNodes();
        if (countEl) {
          countEl.textContent = nodes.length > 0 ? '(' + nodes.length + ')' : '';
          countEl.hidden = nodes.length === 0;
        }
        if (!userToggledPanel) {
          const shouldCollapse = nodes.length === 0;
          panel.classList.toggle('is-collapsed', shouldCollapse);
          if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(!shouldCollapse));
        }
        listEl.textContent = '';
        nodes.forEach((node) => {
          const row = document.createElement('div');
          row.className = 'tp-ext-node-row';
          row.setAttribute('role', 'listitem');
          row.setAttribute('data-ext-node-row', node.url);
          const info = document.createElement('div');
          info.className = 'tp-ext-node-info';
          const nameLine = document.createElement('div');
          nameLine.className = 'tp-ext-node-name-line';
          nameLine.appendChild(makeExtAnchor(node.spaceUrl, 'tp-ext-node-name', node.displayName));
          const st = nodeStateMap.get(node.url);
          if (st === 'error' || st === 'loading') {
            const tag = document.createElement('span');
            tag.className = st === 'error' ? 'tp-ext-node-state-tag is-err' : 'tp-ext-node-state-tag';
            tag.textContent = st === 'error' ? EXT_TXT.errorTag : EXT_TXT.loadingTag;
            nameLine.appendChild(tag);
          }
          info.appendChild(nameLine);
          const hostEl = document.createElement('span');
          hostEl.className = 'tp-ext-node-host';
          hostEl.textContent = node.host;
          info.appendChild(hostEl);
          row.appendChild(info);

          const actions = document.createElement('div');
          actions.className = 'tp-ext-node-actions';
          const refBtn = document.createElement('button');
          refBtn.type = 'button';
          refBtn.className = 'tp-ext-node-icon-btn';
          refBtn.setAttribute('data-ext-node-refresh', node.url);
          refBtn.setAttribute('title', EXT_TXT.refresh);
          refBtn.setAttribute('aria-label', EXT_TXT.refresh);
          if (st === 'loading') refBtn.disabled = true;
          refBtn.appendChild(makeRefreshIcon());
          actions.appendChild(refBtn);

          const remBtn = document.createElement('button');
          remBtn.type = 'button';
          remBtn.className = 'tp-ext-node-icon-btn is-danger';
          remBtn.setAttribute('data-ext-node-remove', node.url);
          remBtn.setAttribute('title', EXT_TXT.remove);
          remBtn.setAttribute('aria-label', EXT_TXT.remove);
          remBtn.appendChild(makeRemoveIcon());
          actions.appendChild(remBtn);
          row.appendChild(actions);
          listEl.appendChild(row);
        });
      };
        const parseFeedTs = (el) => {
          const raw = el.getAttribute('data-feed-ts') || '';
          if (/^\\d+$/.test(raw)) return Number(raw);
          const parsed = Date.parse(raw);
          return Number.isNaN(parsed) ? 0 : parsed;
        };
        const splitAttrList = (el, name, sep) => {
          const raw = el.getAttribute(name) || '';
          return raw ? raw.split(sep).map((s) => s.trim().toLowerCase()).filter(Boolean) : [];
        };
        const listsOverlap = (a, b) => {
          if (!a.length || !b.length) return false;
          const s = new Set(a);
          return b.some((x) => s.has(x));
        };
        const slugsMatch = (a, b) => {
          const sa = String(a || '').trim().toLowerCase();
          const sb = String(b || '').trim().toLowerCase();
          if (!sa || !sb) return false;
          if (sa === sb) return true;
          return (
            (sa.length === sb.length + 9 && sa.startsWith(sb + '-') && /^[a-f0-9]{8}$/.test(sa.slice(-8))) ||
            (sb.length === sa.length + 9 && sb.startsWith(sa + '-') && /^[a-f0-9]{8}$/.test(sb.slice(-8)))
          );
        };
        const extractReviewSources = (sources) => {
          if (!Array.isArray(sources)) return [];
          const out = [];
          sources.forEach((s) => {
            const ns = s && s.namespace ? String(s.namespace).trim().toLowerCase() : '';
            const ext = s && s.externalId ? String(s.externalId).trim().toLowerCase() : '';
            if (ns && ext) out.push(ns + ':' + ext);
          });
          return out;
        };
      const renderMergedFeed = () => {
        const followingPanel = getFollowingPanel();
        const stream = followingPanel ? followingPanel.querySelector('[data-following-stream]') : null;
        if (!followingPanel || !stream) return;
        stream.querySelectorAll('[data-external-node-card], .tp-feed-day-sep').forEach((el) => el.remove());
        const nativeCards = Array.from(stream.children).filter((el) => el.tagName === 'ARTICLE');
        nativeCards.forEach((card) => {
          if (card.getAttribute('data-direct-dedup-hidden') === '1') {
            card.removeAttribute('data-direct-dedup-hidden');
            if (card.getAttribute('data-muted-hidden') !== '1') card.style.display = '';
          }
        });
        const hubMeta = nativeCards.map((card) => {
          const rawKind = card.getAttribute('data-feed-kind') || (card.hasAttribute('data-article-id') ? 'article' : 'review');
          const kind = rawKind === 'article' ? 'article' : 'review';
          const authorHandle = (card.getAttribute('data-feed-author-handle') || card.getAttribute('data-author-handle') || '').trim().toLowerCase();
          const isBatch = card.getAttribute('data-feed-batch') === 'true';
          let batchItems = [];
          if (isBatch) {
            try { batchItems = JSON.parse(card.getAttribute('data-batch-items') || '[]'); } catch (err) {
              console.warn('[touched.page] Batch dedup parse fallback:', err);
              batchItems = [];
            }
          }
          return {
            el: card, kind, authorHandle, isBatch, batchItems,
            sourceKeys: splitAttrList(card, 'data-feed-source-keys', ','),
            workNormTitles: splitAttrList(card, 'data-feed-work-norm', '|'),
            postSlug: (card.getAttribute('data-feed-post-slug') || '').trim().toLowerCase(),
            postTitleNorm: (card.getAttribute('data-feed-post-title-norm') || '').trim().toLowerCase(),
            tsMs: parseFeedTs(card),
            matchedBatchIndices: new Set(),
          };
        });
        const viewerNsfwMode = typeof getViewerNsfwMode === 'function' ? getViewerNsfwMode() : 'blur';
        const muteState = typeof window !== 'undefined' ? window.__tpViewerMutes : null;
        const isAuthorMuted = (handles) => Boolean(muteState && muteState.handles && handles.some((h) => h && muteState.handles.has(h)));
        const hasMutedSource = (sources) => Boolean(
          muteState && muteState.sourceKeys && Array.isArray(sources) &&
          sources.some((s) => s && s.namespace && s.externalId && (muteState.sourceKeys.has(s.namespace + ':' + s.externalId) || muteState.sourceKeys.has(String(s.namespace).toLowerCase() + ':' + String(s.externalId).toLowerCase()))),
        );
        const followedNodes = tpExternalNodes.loadFollowedNodes();
        const manualNodes = tpExternalNodes.loadNodes();
        const sourceSpecs = [];
        const seenSpecUrls = new Set();
        followedNodes.forEach((fn) => {
          const payload = directPayloadMap.get(fn.nodeUrl);
          if (!payload || seenSpecUrls.has(fn.nodeUrl)) return;
          seenSpecUrls.add(fn.nodeUrl);
          sourceSpecs.push({ payload, isDirect: true, followedHandle: fn.handle });
        });
        manualNodes.forEach((mn) => {
          const payload = payloadMap.get(mn.url);
          if (!payload || seenSpecUrls.has(mn.url)) return;
          seenSpecUrls.add(mn.url);
          sourceSpecs.push({ payload, isDirect: false, followedHandle: '' });
        });
        const keptDirectCards = [];
        const seenIncoming = [];
        const FRESHNESS_SKEW = 1000;
        const tryAcceptIncoming = (spec, meta, buildEl) => {
          const dup = seenIncoming.some((prev) => {
            if (prev.kind !== meta.kind || !listsOverlap(prev.authorHandles, meta.authorHandles)) return false;
            if (meta.kind === 'review') return listsOverlap(prev.sourceKeys, meta.sourceKeys) || listsOverlap(prev.workNormTitles, meta.workNormTitles);
            return slugsMatch(prev.postSlug, meta.postSlug) || Boolean(prev.postTitleNorm && meta.postTitleNorm && prev.postTitleNorm === meta.postTitleNorm);
          });
          if (dup) return;
          const matchedHubs = hubMeta.filter((h) => {
            if (h.isBatch || h.kind !== meta.kind || !h.authorHandle || !meta.authorHandles.includes(h.authorHandle)) return false;
            if (meta.kind === 'review') return listsOverlap(h.sourceKeys, meta.sourceKeys) || listsOverlap(h.workNormTitles, meta.workNormTitles);
            return slugsMatch(h.postSlug, meta.postSlug) || Boolean(h.postTitleNorm && meta.postTitleNorm && h.postTitleNorm === meta.postTitleNorm);
          });
          if (meta.kind === 'review') {
            hubMeta.forEach((h) => {
              if (!h.isBatch || !h.authorHandle || !meta.authorHandles.includes(h.authorHandle)) return;
              h.batchItems.forEach((bi, idx) => {
                const biSources = Array.isArray(bi.sourceKeys) ? bi.sourceKeys.map((k) => String(k).toLowerCase()) : [];
                const biNorms = Array.isArray(bi.workNormTitles) ? bi.workNormTitles.map((k) => String(k).toLowerCase()) : [tpExternalNodes.normalizeDedupTitle(bi.title || '')].filter(Boolean);
                if (listsOverlap(biSources, meta.sourceKeys) || listsOverlap(biNorms, meta.workNormTitles)) {
                  if (meta.tsMs >= h.tsMs - FRESHNESS_SKEW) h.matchedBatchIndices.add(idx);
                }
              });
            });
          }
          if (matchedHubs.length > 0) {
            const newestHubTs = Math.max.apply(null, matchedHubs.map((h) => h.tsMs));
            if (meta.tsMs >= newestHubTs - FRESHNESS_SKEW) {
              matchedHubs.forEach((h) => {
                h.el.setAttribute('data-direct-dedup-hidden', '1');
                h.el.style.display = 'none';
              });
              seenIncoming.push(meta);
              keptDirectCards.push(buildEl());
            }
            return;
          }
          seenIncoming.push(meta);
          keptDirectCards.push(buildEl());
        };
        sourceSpecs.forEach((spec) => {
          const payload = spec.payload;
          const authorHandles = Array.from(new Set([
            spec.followedHandle ? spec.followedHandle.toLowerCase() : '',
            payload.profile && payload.profile.handle ? payload.profile.handle.toLowerCase() : '',
          ].filter(Boolean)));
          if (isAuthorMuted(authorHandles)) return;
          payload.reviews.forEach((rev) => {
            if (viewerNsfwMode === 'hide' && rev.isNsfw === true) return;
            if (hasMutedSource(rev && rev.work && rev.work.sources)) return;
            const revTs = Date.parse(rev.updatedAt || '');
            const meta = {
              kind: 'review',
              authorHandles,
              sourceKeys: extractReviewSources(rev.work && rev.work.sources),
              workNormTitles: tpExternalNodes.collectWorkNormTitles(rev.work && rev.work.title, rev.work && rev.work.titlesI18n),
              postSlug: '',
              postTitleNorm: '',
              tsMs: Number.isNaN(revTs) ? 0 : revTs,
            };
            tryAcceptIncoming(spec, meta, () => buildReviewCard(payload, rev, { isDirect: spec.isDirect, followedHandle: spec.followedHandle }));
          });
          payload.posts.forEach((post) => {
            if (viewerNsfwMode === 'hide' && post.isNsfw === true) return;
            if (hasMutedSource(post && post.workSources)) return;
            const postTs = Date.parse(post.publishedAt || '');
            const meta = {
              kind: 'article',
              authorHandles,
              sourceKeys: [],
              workNormTitles: [],
              postSlug: String(post.slug || post.id || '').trim().toLowerCase(),
              postTitleNorm: tpExternalNodes.normalizeDedupTitle(post.title || ''),
              tsMs: Number.isNaN(postTs) ? 0 : postTs,
            };
            tryAcceptIncoming(spec, meta, () => buildPostCard(payload, post, { isDirect: spec.isDirect, followedHandle: spec.followedHandle }));
          });
        });
        hubMeta.forEach((h) => {
          if (h.isBatch && h.batchItems.length > 0 && h.matchedBatchIndices.size >= h.batchItems.length) {
            h.el.setAttribute('data-direct-dedup-hidden', '1');
            h.el.style.display = 'none';
          }
        });
        const hiddenNative = nativeCards.filter((c) => c.getAttribute('data-direct-dedup-hidden') === '1');
        const visibleNative = nativeCards.filter((c) => c.getAttribute('data-direct-dedup-hidden') !== '1');
        const visibleCards = visibleNative.concat(keptDirectCards);
        visibleCards.sort((a, b) => parseFeedTs(b) - parseFeedTs(a));
        const frag = document.createDocumentFragment();
        let lastDay = '';
        visibleCards.forEach((card) => {
          const dayKey = card.getAttribute('data-feed-day') || '';
          if (dayKey && dayKey !== lastDay) {
            const sep = document.createElement('div');
            sep.className = 'tp-feed-day-sep';
            sep.setAttribute('data-feed-day', dayKey);
            sep.setAttribute('role', 'separator');
            const lbl = formatClientFeedDayLabel(dayKey);
            sep.setAttribute('aria-label', lbl);
            const span = document.createElement('span');
            span.textContent = lbl;
            sep.appendChild(span);
            frag.appendChild(sep);
            lastDay = dayKey;
          }
          frag.appendChild(card);
        });
        hiddenNative.forEach((card) => frag.appendChild(card));
        stream.appendChild(frag);
        stream.hidden = visibleCards.length === 0;
        const subsEmpty = followingPanel.querySelector('[data-discover-subs-empty]');
        if (subsEmpty) subsEmpty.hidden = visibleCards.length > 0;
        if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
        if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
      };
      const syncOneNode = async (url, force) => {
        nodeStateMap.set(url, 'loading');
        renderNodesList();
        const res = await tpExternalNodes.fetchNode(url, { force: Boolean(force) });
        if (res.ok && res.payload) {
          payloadMap.set(url, res.payload);
          nodeStateMap.set(url, 'ok');
          tpExternalNodes.upsertNode(res.payload);
        } else {
          nodeStateMap.set(url, 'error');
        }
        renderNodesList();
        renderMergedFeed();
        return res;
      };
      const syncFollowedDirectNode = async (url, force) => {
        directStateMap.set(url, 'loading');
        const res = await tpExternalNodes.fetchNode(url, { force: Boolean(force) });
        if (res.ok && res.payload) {
          directPayloadMap.set(url, res.payload);
          directStateMap.set(url, 'ok');
        } else {
          directPayloadMap.delete(url);
          directStateMap.set(url, 'offline');
        }
        renderMergedFeed();
        return res;
      };
      const hydrateAll = async (force) => {
        const nodes = tpExternalNodes.loadNodes();
        const followed = tpExternalNodes.loadFollowedNodes();
        renderNodesList();
        if (!nodes.length && !followed.length) { renderMergedFeed(); return; }
        const toFetchManual = [];
        const toFetchDirect = [];
        const manualUrlSet = new Set();
        nodes.forEach((node) => {
          manualUrlSet.add(node.url);
          const cached = !force ? tpExternalNodes.readCache(node.url) : null;
          if (cached) {
            payloadMap.set(node.url, cached);
            nodeStateMap.set(node.url, 'ok');
          } else {
            nodeStateMap.set(node.url, 'loading');
            toFetchManual.push(node.url);
          }
        });
        followed.forEach((fn) => {
          const cached = !force ? tpExternalNodes.readCache(fn.nodeUrl) : null;
          if (cached) {
            directPayloadMap.set(fn.nodeUrl, cached);
            directStateMap.set(fn.nodeUrl, 'ok');
          } else {
            directStateMap.set(fn.nodeUrl, 'loading');
            toFetchDirect.push(fn.nodeUrl);
          }
        });
        renderNodesList();
        renderMergedFeed();
        const tasks = [
          ...toFetchDirect.map((u) => syncFollowedDirectNode(u, Boolean(force))),
          ...toFetchManual.filter((u) => !toFetchDirect.includes(u)).map((u) => syncOneNode(u, Boolean(force))),
        ];
        if (tasks.length) {
          await Promise.allSettled(tasks);
          // Reuse direct payload if same URL was also in manual list.
          manualUrlSet.forEach((u) => {
            if (!payloadMap.has(u) && directPayloadMap.has(u)) {
              payloadMap.set(u, directPayloadMap.get(u));
              nodeStateMap.set(u, 'ok');
            }
          });
          renderNodesList();
          renderMergedFeed();
        }
      };
      if (formEl) {
        formEl.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const normUrl = tpExternalNodes.normalizeNodeUrl(inputEl ? inputEl.value : '');
          if (!normUrl) {
            setStatus(EXT_TXT.invalidUrl, 'err');
            if (inputEl) inputEl.focus();
            return;
          }
          const existing = tpExternalNodes.loadNodes();
          if (!existing.some((n) => n.url === normUrl) && existing.length >= tpExternalNodes.MAX_NODES) {
            setStatus(EXT_TXT.limitReached, 'err');
            return;
          }
          if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = EXT_TXT.subscribing; }
          setStatus('', '');
          const res = await tpExternalNodes.fetchNode(normUrl, { force: true });
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = EXT_TXT.subscribe; }
          if (!res.ok || !res.payload) {
            setStatus(res.reason === 'invalid_payload' ? EXT_TXT.invalidPayload : EXT_TXT.fetchFailed, 'err');
            return;
          }
          const saved = tpExternalNodes.upsertNode(res.payload);
          if (!saved.ok) { setStatus(EXT_TXT.limitReached, 'err'); return; }
          payloadMap.set(normUrl, res.payload);
          nodeStateMap.set(normUrl, 'ok');
          if (inputEl) inputEl.value = '';
          setStatus(EXT_TXT.subscribedOk.replace('{name}', res.payload.profile.displayName), 'ok');
          renderNodesList();
          renderMergedFeed();
        }, evOpt);
      }
      if (panel) panel.addEventListener('click', async (ev) => {
        const refBtn = ev.target.closest?.('[data-ext-node-refresh]');
        if (refBtn) {
          ev.preventDefault();
          const u = refBtn.getAttribute('data-ext-node-refresh');
          if (!u) return;
          setStatus('', '');
          const res = await syncOneNode(u, true);
          if (res.ok && res.payload) setStatus(EXT_TXT.refreshedOk.replace('{name}', res.payload.profile.displayName), 'ok');
          else setStatus(EXT_TXT.fetchFailed, 'err');
          return;
        }
        const remBtn = ev.target.closest?.('[data-ext-node-remove]');
        if (remBtn) {
          ev.preventDefault();
          const u = remBtn.getAttribute('data-ext-node-remove');
          if (!u) return;
          tpExternalNodes.removeNode(u);
          payloadMap.delete(u);
          nodeStateMap.delete(u);
          setStatus('', '');
          renderNodesList();
          renderMergedFeed();
          return;
        }
        const togBtn = ev.target.closest?.('[data-ext-nodes-toggle]');
        if (togBtn) {
          ev.preventDefault();
          userToggledPanel = true;
          const collapsed = panel.classList.toggle('is-collapsed');
          togBtn.setAttribute('aria-expanded', String(!collapsed));
        }
      }, evOpt);
      const syncVisibility = (explicitTab) => {
        const followingPanel = getFollowingPanel();
        const isFollowing = explicitTab
          ? explicitTab === 'following'
          : Boolean(followingPanel && followingPanel.style.display !== 'none');
        if (panel) panel.hidden = !isFollowing;
        if (toggleBtn && panel) toggleBtn.setAttribute('aria-expanded', String(!panel.classList.contains('is-collapsed')));
        if (isFollowing && !hasHydrated) { hasHydrated = true; void hydrateAll(false); }
        else if (isFollowing) renderNodesList();
      };
      syncExternalNodesPanelVisibility = syncVisibility;
      if (typeof window !== 'undefined') {
        window.__tpRefreshExternalNodesFeed = renderMergedFeed;
        window.__tpHydrateDirectNodes = () => hydrateAll(true);
      }
      syncVisibility();
    };
    if (typeof tpDeferInitToMount === 'undefined') initExternalNodesFeedMount();
`,
  };
}
