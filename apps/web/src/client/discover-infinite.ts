import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderDiscoverInfiniteScript(config: ClientScriptConfig): ClientScriptParts {
  const inf = config.i18nStrings.infiniteFeed;
  const soc = config.i18nStrings.social;
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';
  return {
    setup: `    const tpFeedInFlight = { latest: false, following: false };
    const getActiveDiscoverFeedKind = () => {
      const btn = document.querySelector('[data-feed-filter].is-active');
      const v = btn ? (btn.getAttribute('data-feed-filter') || 'all') : 'all';
      if (v === 'review' || v === 'footprint') return 'reviews';
      if (v === 'article') return 'posts';
      return 'all';
    };
    const loadDiscoverFeedPage = async (panelKey, opts) => {
      const o = opts || {};
      const panel = document.querySelector('[data-tab-panel="' + panelKey + '"]');
      if (!panel) return;
      const stream = panel.querySelector('[data-feed-stream="' + panelKey + '"]') || panel.querySelector('.tp-discover-stream');
      if (!stream) return;
      if (tpFeedInFlight[panelKey]) return;
      if (!o.replace && panel.getAttribute('data-feed-has-more') !== 'true') return;
      const layout = document.querySelector('.tp-discover-layout');
      const lang = (layout && layout.getAttribute('data-discover-lang')) || 'all';
      const tabParam = panelKey === 'following' ? 'following' : 'recommended';
      const kindParam = getActiveDiscoverFeedKind();
      const params = new URLSearchParams();
      params.set('tab', tabParam);
      params.set('kind', kindParam);
      params.set('lang', lang);
      params.set('limit', '20');
      if (tabParam === 'recommended') {
        const prefVal = typeof o.personalizedOverride === 'boolean'
          ? (o.personalizedOverride ? '1' : '0')
          : (panel.getAttribute('data-feed-personalized') || '');
        if (prefVal === '0' || prefVal === '1') params.set('personalized', prefVal);
      }
      if (!o.replace) {
        const cursor = panel.getAttribute('data-feed-next-cursor') || '';
        if (cursor) params.set('cursor', cursor);
        const existingIds = Array.from(stream.querySelectorAll('[data-feed-entry-id]'))
          .map((el) => el.getAttribute('data-feed-entry-id') || '')
          .filter(Boolean);
        if (existingIds.length) params.set('exclude', existingIds.slice(-300).join(','));
        const lastDay = panel.getAttribute('data-feed-last-day') || '';
        if (lastDay) params.set('lastDay', lastDay);
      }
      const loadingEl = panel.querySelector('[data-feed-loading="' + panelKey + '"]');
      const errorEl = panel.querySelector('[data-feed-error="' + panelKey + '"]');
      const endEl = panel.querySelector('[data-feed-end="' + panelKey + '"]');
      tpFeedInFlight[panelKey] = true;
      if (loadingEl) loadingEl.hidden = false;
      if (errorEl) errorEl.hidden = true;
      try {
        const res = await fetch('/api/discover/feed?' + params.toString(), {
          headers: { accept: 'application/json', 'x-requested-with': 'fetch' },
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const tpl = document.createElement('template');
        tpl.innerHTML = String(data.html || '');
        if (o.replace) {
          stream.textContent = '';
          stream.appendChild(tpl.content);
          stream.hidden = stream.querySelectorAll('article').length === 0;
          const emptyRow = panel.querySelector('[data-discover-empty-row]');
          if (emptyRow) emptyRow.hidden = stream.querySelectorAll('article').length > 0;
          const subsEmpty = panel.querySelector('[data-discover-subs-empty]');
          if (subsEmpty) subsEmpty.hidden = stream.querySelectorAll('article').length > 0;
        } else {
          const seenIds = new Set(
            Array.from(stream.querySelectorAll('[data-feed-entry-id]')).map((el) => el.getAttribute('data-feed-entry-id')),
          );
          const sepNodes = stream.querySelectorAll('.tp-feed-day-sep');
          const lastSepDay = sepNodes.length ? (sepNodes[sepNodes.length - 1].getAttribute('data-feed-day') || '') : '';
          const frag = document.createDocumentFragment();
          let firstSepChecked = false;
          Array.from(tpl.content.children).forEach((node) => {
            if (node.classList.contains('tp-feed-day-sep')) {
              const d = node.getAttribute('data-feed-day') || '';
              if (!firstSepChecked && d && d === lastSepDay) {
                firstSepChecked = true;
                return;
              }
              firstSepChecked = true;
              frag.appendChild(node);
              return;
            }
            firstSepChecked = true;
            const entryId = node.getAttribute('data-feed-entry-id') || '';
            if (entryId && seenIds.has(entryId)) return;
            if (entryId) seenIds.add(entryId);
            frag.appendChild(node);
          });
          stream.appendChild(frag);
          if (stream.querySelectorAll('article').length > 0) stream.hidden = false;
        }
        const nextHasMore = Boolean(data.hasMore);
        panel.setAttribute('data-feed-next-cursor', data.nextCursor ? String(data.nextCursor) : '');
        panel.setAttribute('data-feed-has-more', nextHasMore ? 'true' : 'false');
        panel.setAttribute('data-feed-last-day', data.lastDayKey ? String(data.lastDayKey) : '');
        if (endEl) {
          endEl.hidden = nextHasMore || stream.querySelectorAll('article:not([data-muted-hidden="1"])').length === 0;
        }
        if (panelKey === 'following' && typeof window.__tpRefreshExternalNodesFeed === 'function') {
          window.__tpRefreshExternalNodesFeed();
        }
        if (typeof applyDiscoverFilters === 'function') applyDiscoverFilters();
        if (typeof syncWebScrollbar === 'function') requestAnimationFrame(syncWebScrollbar);
      } catch (error) {
        console.warn('[touched.page] Discover feed load failed:', error);
        if (errorEl) errorEl.hidden = false;
      } finally {
        tpFeedInFlight[panelKey] = false;
        if (loadingEl) loadingEl.hidden = true;
      }
    };
    if (typeof window !== 'undefined') window.__tpLoadDiscoverFeedPage = loadDiscoverFeedPage;
`,
    clicks: {
      infinite: `      const prefToggleBtn = e.target.closest('[data-personalization-toggle], [data-settings-personalization-toggle]');
      if (prefToggleBtn) {
        e.preventDefault();
        if (prefToggleBtn.disabled) return;
        const prev = prefToggleBtn.getAttribute('aria-checked') === 'true';
        const next = !prev;
        const isDiscoverBtn = prefToggleBtn.hasAttribute('data-personalization-toggle');
        const applyPrefUi = (enabled) => {
          document.querySelectorAll('[data-personalization-toggle]').forEach((btn) => {
            btn.classList.toggle('is-on', enabled);
            btn.setAttribute('aria-checked', String(enabled));
            const tip = enabled ? btn.getAttribute('data-tooltip-on') : btn.getAttribute('data-tooltip-off');
            if (tip) btn.setAttribute('title', tip);
          });
          document.querySelectorAll('[data-settings-personalization-toggle]').forEach((btn) => {
            btn.setAttribute('aria-checked', String(enabled));
            const stEl = document.querySelector('[data-settings-personalization-status]');
            if (stEl) {
              stEl.classList.toggle('is-ok', enabled);
              stEl.textContent = enabled ? (btn.getAttribute('data-label-on') || '') : (btn.getAttribute('data-label-off') || '');
            }
          });
          const latestPanel = document.querySelector('[data-tab-panel="latest"]');
          if (latestPanel) latestPanel.setAttribute('data-feed-personalized', enabled ? '1' : '0');
        };
        prefToggleBtn.disabled = true;
        applyPrefUi(next);
        fetch('/api/me/preferences', {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ personalizationEnabled: next }),
        })
          .then(async (res) => {
            if (res.status === 401) {
              applyPrefUi(prev);
              location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase)} + encodeURIComponent(location.pathname + location.search);
              return;
            }
            const data = await res.json().catch((error) => {
              console.warn('[touched.page] Preferences response JSON parse fallback:', error);
              return null;
            });
            if (!res.ok || !data || !data.ok) throw new Error('HTTP ' + res.status);
            const persisted = Boolean(data.personalizationEnabled);
            applyPrefUi(persisted);
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            if (isDiscoverBtn) {
              await loadDiscoverFeedPage('latest', { replace: true, personalizedOverride: persisted });
            }
            if (typeof showToast === 'function') {
              showToast({
                message: persisted ? ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.prefEnabledToast || ''", inf.prefEnabledToast)} : ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.prefDisabledToast || ''", inf.prefDisabledToast)},
              });
            }
          })
          .catch((error) => {
            applyPrefUi(prev);
            console.warn('[touched.page] Personalization preference toggle failed:', error);
            if (typeof showToast === 'function') showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.prefSaveFailed || ''", inf.prefSaveFailed)}, tone: 'error' });
          })
          .finally(() => { prefToggleBtn.disabled = false; });
        return;
      }
      const batchPosterBtn = e.target.closest('[data-batch-poster-idx]');
      if (batchPosterBtn) {
        e.preventDefault();
        const card = batchPosterBtn.closest('.tp-feed-batch-card');
        if (!card) return;
        const idx = Number(batchPosterBtn.getAttribute('data-batch-poster-idx') || 0);
        let items = [];
        try { items = JSON.parse(card.getAttribute('data-batch-items') || '[]'); } catch (error) {
          console.warn('[touched.page] Batch items JSON parse failed:', error);
          return;
        }
        const item = items[idx];
        if (!item) return;
        card.querySelectorAll('[data-batch-poster-idx]').forEach((btn, i) => {
          const sel = i === idx;
          btn.classList.toggle('is-selected', sel);
          btn.setAttribute('aria-pressed', String(sel));
        });
        const fmtTitleRef = (title) => {
          const hl = (document.documentElement.lang || '').toLowerCase();
          if (hl.startsWith('zh')) return '《' + title + '》';
          if (hl.startsWith('ja')) return '『' + title + '』';
          if (hl.startsWith('ko')) return '〈' + title + '〉';
          return title;
        };
        const link = card.querySelector('[data-batch-drawer-link]');
        if (link) {
          link.setAttribute('href', item.workHref ?? '/works/' + encodeURIComponent(item.workId));
          link.textContent = fmtTitleRef(item.title);
        }
        const tierEl = card.querySelector('[data-batch-drawer-tier]');
        if (tierEl) {
          tierEl.setAttribute('data-tier', String(item.rating));
          tierEl.textContent = item.tierLabel || '';
        }
        const statusEl = card.querySelector('[data-batch-drawer-status]');
        if (statusEl) {
          statusEl.textContent = item.statusText || '';
          statusEl.hidden = !item.statusText;
        }
        const actionsEl = card.querySelector('[data-batch-drawer-actions]');
        if (actionsEl) {
          actionsEl.textContent = '';
          const collectWorkId = item.collectWorkId === undefined ? item.workId : item.collectWorkId;
          if (collectWorkId && item.inLibrary) {
            const tag = document.createElement('span');
            tag.className = 'tp-feed-collected-tag';
            tag.setAttribute('data-batch-drawer-collect', '');
            tag.setAttribute('data-pn-collect-work', collectWorkId);
            tag.setAttribute('data-collect-surface', 'feed');
            tag.setAttribute('data-collect-title', item.title);
            tag.setAttribute('data-collected', 'true');
            tag.textContent = '✓ ' + ${cfgJs(config, "TP_CFG.i18nStrings?.social?.feedInLibrary || ''", soc.feedInLibrary)};
            actionsEl.appendChild(tag);
          } else if (collectWorkId) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tp-feed-collect-btn';
            btn.setAttribute('data-batch-drawer-collect', '');
            btn.setAttribute('data-pn-collect-work', collectWorkId);
            btn.setAttribute('data-collect-surface', 'feed');
            btn.setAttribute('data-collect-title', item.title);
            btn.setAttribute('data-collected', 'false');
            btn.textContent = ${cfgJs(config, "TP_CFG.i18nStrings?.social?.feedCollect || ''", soc.feedCollect)};
            actionsEl.appendChild(btn);
          }
        }
        const workMuteItem = card.querySelector('[data-mute-action="work"]');
        if (workMuteItem) {
          workMuteItem.setAttribute('data-mute-work-id', item.workId);
          workMuteItem.setAttribute('data-mute-label', item.title);
          const span = workMuteItem.querySelector('span');
          if (span) span.textContent = ${cfgJs(config, "TP_CFG.i18nStrings?.infiniteFeed?.hideWorkTpl || ''", inf.hideWorkTpl)}.replace('{title}', item.title);
        }
        const reportItem = card.querySelector('[data-report-trigger]');
        if (reportItem) {
          reportItem.setAttribute('data-report-target-id', item.workId);
          reportItem.setAttribute('data-report-work-id', item.workId);
          reportItem.setAttribute('data-report-label', fmtTitleRef(item.title));
        }
        return;
      }
      const retryBtn = e.target.closest('[data-feed-retry]');
      if (retryBtn) {
        e.preventDefault();
        const key = retryBtn.getAttribute('data-feed-retry');
        if (key === 'latest' || key === 'following') void loadDiscoverFeedPage(key);
        return;
      }
`,
    },
    after: `    let tpDiscoverObserver = null;
    const teardownDiscoverInfiniteObserver = () => {
      if (tpDiscoverObserver) {
        try { tpDiscoverObserver.disconnect(); } catch (error) { console.warn('[touched.page] Discover observer disconnect fallback:', error); }
        tpDiscoverObserver = null;
      }
      tpFeedInFlight.latest = false;
      tpFeedInFlight.following = false;
    };
    const initDiscoverInfiniteMount = () => {
      teardownDiscoverInfiniteObserver();
      if (typeof IntersectionObserver !== 'function') return;
      const sentinels = Array.from(document.querySelectorAll('[data-feed-sentinel]'));
      if (!sentinels.length) return;
      tpDiscoverObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const key = entry.target.getAttribute('data-feed-sentinel');
            if (key !== 'latest' && key !== 'following') return;
            const panel = document.querySelector('[data-tab-panel="' + key + '"]');
            if (!panel || panel.style.display === 'none') return;
            const searchIn = document.getElementById('np-discover-search');
            if (searchIn && searchIn.value && searchIn.value.trim()) return;
            if (panel.getAttribute('data-feed-has-more') === 'true') {
              void loadDiscoverFeedPage(key);
            }
          });
        },
        { rootMargin: '400px 0px' },
      );
      sentinels.forEach((s) => tpDiscoverObserver.observe(s));
    };
    if (typeof tpDeferInitToMount === 'undefined') initDiscoverInfiniteMount();
`,
  };
}
