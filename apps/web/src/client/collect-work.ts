import type { ClientScriptConfig } from './index.js';
import { cfgJs } from './runtime-config.js';

export function renderCollectWorkClickHandler(config: ClientScriptConfig): string {
  const soc = config.i18nStrings?.social;
  const stageCollectedLabel = '✓ ' + (config.i18nStrings?.stageCollectedLabel || 'In my library');
  const stageUncollectedLabel = '+ ' + (config.i18nStrings?.stageUncollectedLabel || 'Save to library');
  const mobCollectedLabel = '✓ ' + (config.i18nStrings?.mobCollectedLabel || 'Saved');
  const feedCollectedLabel = '✓ ' + (soc?.feedInLibrary || 'In library');
  const feedCollectLabel = soc?.feedCollect || '+ Save';
  const collectedToastTpl = soc?.collectedToast || 'Saved "{title}"';
  const collectedToLibToastTpl = soc?.collectedToLibToast || 'Saved "{title}" to your library';
  const goReviewCta = soc?.goReviewCta || 'Review →';
  const collectFailedMsg = soc?.collectFailed || config.i18nStrings?.saveFailed || 'Save failed';
  const viewerHandle = config.currentUserHandle || '';
  const loginReturnToBase = (config.loginPath || '/login') + '?returnTo=';

  return `      const collectBtn = e.target.closest('[data-pn-collect-work]');
      if (collectBtn) {
        e.preventDefault();
        if (collectBtn.getAttribute('data-collected') === 'true' || collectBtn.dataset.busy === '1') return;
        const targetWorkId = (collectBtn.getAttribute('data-pn-collect-work') || '').trim();
        if (!targetWorkId) return;
        const surface = collectBtn.getAttribute('data-collect-surface') || (collectBtn.id === 'pn-stage-collect-btn' ? 'library' : 'library');
        const workTitle = (collectBtn.getAttribute('data-collect-title')
          || document.querySelector('[data-pn-work-select="' + targetWorkId + '"]')?.getAttribute('data-pn-title')
          || document.getElementById('pn-stage-title')?.textContent?.trim()
          || '').trim();
        const matchingBtns = Array.from(document.querySelectorAll('[data-pn-collect-work="' + targetWorkId + '"]'));
        const prevBtnSnapshots = matchingBtns.map((el) => ({
          el,
          text: el.textContent,
          collected: el.getAttribute('data-collected'),
          cls: el.className,
          disabled: Boolean(el.disabled),
        }));
        const sidebarItems = Array.from(document.querySelectorAll('[data-pn-work-select="' + targetWorkId + '"]'));
        const prevSidebarSnapshots = sidebarItems.map((item) => ({
          item,
          inLib: item.getAttribute('data-pn-in-my-lib'),
          res: item.getAttribute('data-pn-resonance'),
        }));
        const mobCards = Array.from(document.querySelectorAll('.pn-mobile-card[data-mob-card-work="' + targetWorkId + '"]'));
        const prevMobSnapshots = mobCards.map((card) => ({
          card,
          res: card.getAttribute('data-mob-card-resonance'),
        }));
        const syncVisitorUnseenCounts = () => {
          const listPanel = document.querySelector('[data-pn-groups-panel="list"]');
          if (listPanel) {
            const unseenCount = listPanel.querySelectorAll('.pn-list-item[data-pn-resonance="unseen"]').length;
            document.querySelectorAll('[data-pn-res-count="unseen"]').forEach((el) => {
              el.textContent = String(unseenCount);
            });
          }
          if (typeof applyLibraryFilters === 'function') applyLibraryFilters();
          if (typeof applyMobileStreamFilters === 'function') applyMobileStreamFilters();
        };
        const applyCollectedUi = () => {
          matchingBtns.forEach((el) => {
            el.setAttribute('data-collected', 'true');
            el.dataset.busy = '1';
            const elSurface = el.getAttribute('data-collect-surface') || '';
            if (el.id === 'pn-stage-collect-btn') {
              el.textContent = ${cfgJs(config, "'✓ ' + (TP_CFG.i18nStrings?.stageCollectedLabel || 'In my library')", stageCollectedLabel)};
            } else if (elSurface === 'feed') {
              el.textContent = ${cfgJs(config, "'✓ ' + (TP_CFG.i18nStrings?.social?.feedInLibrary || 'In library')", feedCollectedLabel)};
              el.classList.remove('tp-feed-collect-btn');
              el.classList.add('tp-feed-collected-tag');
              if ('disabled' in el) el.disabled = true;
            } else if (elSurface === 'topic') {
              el.textContent = ${cfgJs(config, "'✓ ' + (TP_CFG.i18nStrings?.social?.feedInLibrary || 'In library')", feedCollectedLabel)};
              el.classList.remove('tp-btn-outline', 'tp-btn-xs', 'tp-track-collect-btn');
              el.classList.add('tp-track-collected-tag');
              if ('disabled' in el) el.disabled = true;
            } else {
              el.textContent = ${cfgJs(config, "'✓ ' + (TP_CFG.i18nStrings?.mobCollectedLabel || 'Saved')", mobCollectedLabel)};
              el.classList.remove('pn-mob-collect-btn');
              el.classList.add('pn-mob-collected-tag');
            }
          });
          sidebarItems.forEach((item) => {
            item.setAttribute('data-pn-in-my-lib', 'true');
            if (item.getAttribute('data-pn-resonance') === 'unseen') {
              item.setAttribute('data-pn-resonance', 'collected');
            }
          });
          mobCards.forEach((card) => {
            if (card.getAttribute('data-mob-card-resonance') === 'unseen') {
              card.setAttribute('data-mob-card-resonance', 'collected');
            }
          });
          syncVisitorUnseenCounts();
        };
        const rollbackCollectedUi = () => {
          prevBtnSnapshots.forEach((snap) => {
            delete snap.el.dataset.busy;
            if (snap.collected === null) snap.el.removeAttribute('data-collected');
            else snap.el.setAttribute('data-collected', snap.collected);
            snap.el.className = snap.cls;
            snap.el.textContent = snap.text || (snap.el.id === 'pn-stage-collect-btn' ? ${cfgJs(config, "'+ ' + (TP_CFG.i18nStrings?.stageUncollectedLabel || 'Save to library')", stageUncollectedLabel)} : ${cfgJs(config, "TP_CFG.i18nStrings?.social?.feedCollect || '+ Save'", feedCollectLabel)});
            if ('disabled' in snap.el) snap.el.disabled = snap.disabled;
          });
          prevSidebarSnapshots.forEach((snap) => {
            if (snap.inLib === null) snap.item.removeAttribute('data-pn-in-my-lib');
            else snap.item.setAttribute('data-pn-in-my-lib', snap.inLib);
            if (snap.res === null) snap.item.removeAttribute('data-pn-resonance');
            else snap.item.setAttribute('data-pn-resonance', snap.res);
          });
          prevMobSnapshots.forEach((snap) => {
            if (snap.res === null) snap.card.removeAttribute('data-mob-card-resonance');
            else snap.card.setAttribute('data-mob-card-resonance', snap.res);
          });
          syncVisitorUnseenCounts();
        };
        applyCollectedUi();
        fetch('/works/' + encodeURIComponent(targetWorkId) + '/mark', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-requested-with': 'fetch' },
          body: JSON.stringify({ systemList: 'ready', rating: 'ready' }),
        })
          .then((res) => {
            if (res.status === 401) {
              rollbackCollectedUi();
              location.href = ${cfgJs(config, "(TP_CFG.loginPath || '/login') + '?returnTo='", loginReturnToBase)} + encodeURIComponent(location.pathname + location.search);
              return null;
            }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            if (typeof window.__tpClearSoftNavCache === 'function') window.__tpClearSoftNavCache();
            matchingBtns.forEach((el) => { delete el.dataset.busy; });
            if (typeof showToast === 'function') {
              const tpl = surface === 'library' ? ${cfgJs(config, `TP_CFG.i18nStrings?.social?.collectedToLibToast || 'Saved "{title}" to your library'`, collectedToLibToastTpl)} : ${cfgJs(config, `TP_CFG.i18nStrings?.social?.collectedToast || 'Saved "{title}"'`, collectedToastTpl)};
              const msg = workTitle ? tpl.replace('{title}', workTitle) : ${cfgJs(config, "'✓ ' + (TP_CFG.i18nStrings?.stageCollectedLabel || 'In my library')", stageCollectedLabel)};
              const handle = ${cfgJs(config, "TP_CFG.currentUserHandle || ''", viewerHandle)};
              const editHref = handle ? ('/@' + encodeURIComponent(handle) + '/works/' + encodeURIComponent(targetWorkId) + '/edit') : ('/works/' + encodeURIComponent(targetWorkId) + '/edit');
              showToast({ message: msg, actionLabel: ${cfgJs(config, "TP_CFG.i18nStrings?.social?.goReviewCta || 'Review →'", goReviewCta)}, actionHref: editHref });
            }
            return true;
          })
          .catch((error) => {
            rollbackCollectedUi();
            console.warn('[touched.page] Collect work failed:', error);
            if (typeof showToast === 'function') {
              showToast({ message: ${cfgJs(config, "TP_CFG.i18nStrings?.social?.collectFailed || TP_CFG.i18nStrings?.saveFailed || 'Save failed'", collectFailedMsg)}, tone: 'error' });
            }
          });
        return;
      }
`;
}
