export interface CloudViewClientConfig {
  syncNowBtn: string;
  syncingBtn: string;
  connectBtn: string;
  connectingBtn: string;
  disconnectBtn: string;
  disconnectingBtn: string;
  connectedToast: string;
  disconnectedToast: string;
  syncDoneToast: string;
  requestFailed: string;
  syncSummaryTpl: string;
  statusConnected: string;
  statusOffline: string;
  neverSynced: string;
  keyPlaceholderNew: string;
  keyPlaceholderSaved: string;
  directNodeSaveBtn: string;
  directNodeSavingBtn: string;
  directNodeSavedToast: string;
  directNodePublishedToast: string;
  visPublic: string;
  visPrivate: string;
}

export function renderCloudManagementScript(clientConfig: CloudViewClientConfig): string {
  return `(() => {
        const cfg = ${JSON.stringify(clientConfig).replace(/</g, '\\u003c')};
        const root = document.querySelector('[data-cloud-page]');
        if (!root) return;
        const q = (sel) => root.querySelector(sel);
        const form = q('[data-cloud-connect-form]');
        const urlInput = document.getElementById('tp-cloud-api-url');
        const keyInput = document.getElementById('tp-cloud-api-key');
        const connectBtn = q('[data-cloud-connect-btn]');
        const connectLbl = q('[data-cloud-connect-label]');
        const disconnectBtn = q('[data-cloud-disconnect-btn]');
        const disconnectLbl = q('[data-cloud-disconnect-label]');
        const syncBtn = q('[data-cloud-sync-btn]');
        const syncLbl = q('[data-cloud-sync-label]');
        const feedbackEl = q('[data-cloud-feedback]');
        const statusPill = q('[data-cloud-status-pill]');
        const statusText = q('[data-cloud-status-text]');
        const connectedPanel = q('[data-cloud-connected-panel]');
        const offlinePanel = q('[data-cloud-offline-panel]');
        const urlDisplay = q('[data-cloud-url-display]');
        const keysLink = q('[data-cloud-keys-link]');
        const handleDisplay = q('[data-cloud-handle-display]');
        const keyDisplay = q('[data-cloud-key-display]');
        const keyBadge = q('[data-cloud-key-badge]');
        const lastSyncedEl = q('[data-cloud-last-synced]');
        const syncedWorksEl = q('[data-cloud-synced-works]');
        const nodeForm = q('[data-cloud-node-form]');
        const nodeUrlInput = document.getElementById('tp-cloud-node-url');
        const nodePubCheck = q('[data-cloud-node-public-check]');
        const nodePubStatus = q('[data-cloud-node-public-status]');
        const nodeSaveBtn = q('[data-cloud-node-save-btn]');
        const nodeSaveLbl = q('[data-cloud-node-save-label]');

        const safeHttpUrl = (raw) => {
          const trimmed = String(raw || '').trim();
          if (!trimmed || trimmed.length > 2048 || !/^https?:\\/\\//i.test(trimmed) || /[\\u0000-\\u001F\\u007F]/.test(trimmed)) return null;
          try {
            const parsed = new URL(trimmed);
            if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) return null;
            return parsed.toString();
          } catch (error) {
            console.warn('[personal-node/cloud] Ignored malformed URL:', error);
            return null;
          }
        };
        const buildCloudKeysUrl = (rawBase) => {
          const fallback = 'https://touched.page/settings#settings-keys';
          const safeBase = safeHttpUrl(rawBase);
          if (!safeBase) return fallback;
          const base = new URL(safeBase);
          const basePath = base.pathname.replace(/\\/+$/, '');
          const target = safeHttpUrl(base.origin + basePath + '/settings#settings-keys');
          if (!target || new URL(target).origin !== base.origin) return fallback;
          return target;
        };
        const syncKeysLinkHref = (rawBase) => {
          if (keysLink) keysLink.setAttribute('href', buildCloudKeysUrl(rawBase));
        };
        if (urlInput && keysLink) {
          const refreshFromInput = () => syncKeysLinkHref(urlInput.value);
          urlInput.addEventListener('change', refreshFromInput);
          keysLink.addEventListener('pointerdown', refreshFromInput);
          keysLink.addEventListener('focus', refreshFromInput);
        }
        const syncNodePubPill = () => {
          if (!nodePubCheck || !nodePubStatus) return;
          const pub = Boolean(nodePubCheck.checked);
          nodePubStatus.textContent = pub ? cfg.visPublic : cfg.visPrivate;
          nodePubStatus.classList.toggle('is-ok', pub);
        };
        if (nodePubCheck) nodePubCheck.addEventListener('change', syncNodePubPill);

        const formatUtc = (iso) => {
          if (!iso) return cfg.neverSynced;
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return cfg.neverSynced;
          const pad = (n) => String(n).padStart(2, '0');
          return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' UTC';
        };
        const setFeedback = (msg, tone) => {
          if (!feedbackEl) return;
          feedbackEl.textContent = msg || '';
          feedbackEl.classList.remove('is-ok', 'is-err');
          if (tone === 'ok') feedbackEl.classList.add('is-ok');
          if (tone === 'err') feedbackEl.classList.add('is-err');
          feedbackEl.hidden = !msg;
        };
        const applyState = (st) => {
          const linked = Boolean(st && st.linked);
          root.setAttribute('data-cloud-linked', linked ? '1' : '0');
          if (statusPill) statusPill.classList.toggle('is-ok', linked);
          if (statusText) statusText.textContent = linked ? cfg.statusConnected : cfg.statusOffline;
          if (connectedPanel) connectedPanel.hidden = !linked;
          if (offlinePanel) offlinePanel.hidden = linked;
          if (disconnectBtn) disconnectBtn.hidden = !linked;
          const nextCloudUrl = safeHttpUrl(st && st.cloudApiUrl);
          if (urlDisplay && nextCloudUrl) {
            urlDisplay.textContent = nextCloudUrl;
            urlDisplay.setAttribute('href', nextCloudUrl);
          }
          syncKeysLinkHref(nextCloudUrl || (urlInput ? urlInput.value : ''));
          if (handleDisplay) handleDisplay.textContent = st.cloudHandle ? ('@' + st.cloudHandle) : '—';
          if (keyDisplay) keyDisplay.textContent = st.maskedKey || '—';
          if (keyBadge) { keyBadge.textContent = st.maskedKey || ''; keyBadge.hidden = !(linked && st.maskedKey); }
          if (lastSyncedEl) lastSyncedEl.textContent = formatUtc(st.lastSyncedAt);
          if (keyInput) keyInput.placeholder = linked ? cfg.keyPlaceholderSaved : cfg.keyPlaceholderNew;
          if (nodeUrlInput && typeof st.nodeUrl === 'string') nodeUrlInput.value = st.nodeUrl;
          if (nodePubCheck && typeof st.nodeUrlPublic === 'boolean') { nodePubCheck.checked = st.nodeUrlPublic; syncNodePubPill(); }
        };
        const notify = (message, tone) => {
          if (typeof window.showToast === 'function') window.showToast({ message, tone });
        };

        if (form) {
          form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            if (!connectBtn || connectBtn.disabled) return;
            setFeedback('', '');
            connectBtn.disabled = true;
            if (connectLbl) connectLbl.textContent = cfg.connectingBtn;
            try {
              const res = await fetch('/api/cloud/connect', {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
                body: JSON.stringify({
                  cloudApiUrl: urlInput ? urlInput.value.trim() : '',
                  cloudApiKey: keyInput ? keyInput.value.trim() : '',
                }),
              });
              const data = await res.json().catch((err) => { console.warn('[personal-node/cloud] Parse error:', err); return null; });
              if (!res.ok || !data || !data.ok) {
                const errMsg = (data && data.message) || cfg.requestFailed;
                setFeedback(errMsg, 'err'); notify(errMsg, 'error'); return;
              }
              if (keyInput) keyInput.value = '';
              applyState(data.status || data);
              setFeedback(cfg.connectedToast, 'ok'); notify(cfg.connectedToast);
            } catch (error) {
              console.warn('[personal-node/cloud] Connect failed:', error);
              setFeedback(cfg.requestFailed, 'err'); notify(cfg.requestFailed, 'error');
            } finally {
              connectBtn.disabled = false;
              if (connectLbl) connectLbl.textContent = cfg.connectBtn;
            }
          });
        }

        if (nodeForm) {
          nodeForm.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            if (!nodeSaveBtn || nodeSaveBtn.disabled) return;
            setFeedback('', '');
            nodeSaveBtn.disabled = true;
            if (nodeSaveLbl) nodeSaveLbl.textContent = cfg.directNodeSavingBtn;
            try {
              const res = await fetch('/api/cloud/node-url', {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
                body: JSON.stringify({
                  nodeUrl: nodeUrlInput ? nodeUrlInput.value.trim() : '',
                  nodeUrlPublic: Boolean(nodePubCheck && nodePubCheck.checked),
                }),
              });
              const data = await res.json().catch((err) => { console.warn('[personal-node/cloud] Parse error:', err); return null; });
              if (!res.ok || !data || !data.ok) {
                const errMsg = (data && data.message) || cfg.requestFailed;
                setFeedback(errMsg, 'err'); notify(errMsg, 'error'); return;
              }
              if (data.status) applyState(data.status);
              const msg = data.publishedToCloud ? cfg.directNodePublishedToast : cfg.directNodeSavedToast;
              setFeedback(msg, 'ok'); notify(msg);
            } catch (error) {
              console.warn('[personal-node/cloud] Node URL save failed:', error);
              setFeedback(cfg.requestFailed, 'err'); notify(cfg.requestFailed, 'error');
            } finally {
              nodeSaveBtn.disabled = false;
              if (nodeSaveLbl) nodeSaveLbl.textContent = cfg.directNodeSaveBtn;
            }
          });
        }

        if (disconnectBtn) {
          disconnectBtn.addEventListener('click', async () => {
            if (disconnectBtn.disabled) return;
            setFeedback('', '');
            disconnectBtn.disabled = true;
            if (disconnectLbl) disconnectLbl.textContent = cfg.disconnectingBtn;
            try {
              const res = await fetch('/api/cloud/disconnect', { method: 'POST', headers: { accept: 'application/json', 'x-requested-with': 'fetch' } });
              const data = await res.json().catch((err) => { console.warn('[personal-node/cloud] Parse error:', err); return null; });
              if (!res.ok || !data || !data.ok) {
                const errMsg = (data && data.message) || cfg.requestFailed;
                setFeedback(errMsg, 'err'); notify(errMsg, 'error'); return;
              }
              if (keyInput) keyInput.value = '';
              applyState(data.status || { linked: false });
              setFeedback(cfg.disconnectedToast, 'ok'); notify(cfg.disconnectedToast);
            } catch (error) {
              console.warn('[personal-node/cloud] Disconnect failed:', error);
              setFeedback(cfg.requestFailed, 'err'); notify(cfg.requestFailed, 'error');
            } finally {
              disconnectBtn.disabled = false;
              if (disconnectLbl) disconnectLbl.textContent = cfg.disconnectBtn;
            }
          });
        }

        if (syncBtn) {
          syncBtn.addEventListener('click', async () => {
            if (syncBtn.disabled) return;
            setFeedback('', '');
            syncBtn.disabled = true;
            syncBtn.classList.add('is-syncing');
            syncBtn.setAttribute('aria-busy', 'true');
            if (syncLbl) syncLbl.textContent = cfg.syncingBtn;
            try {
              const res = await fetch('/api/cloud/sync', { method: 'POST', headers: { accept: 'application/json', 'x-requested-with': 'fetch' } });
              const data = await res.json().catch((err) => { console.warn('[personal-node/cloud] Parse error:', err); return null; });
              if (!res.ok || !data || !data.ok) {
                const errMsg = (data && data.message) || cfg.requestFailed;
                setFeedback(errMsg, 'err'); notify(errMsg, 'error'); return;
              }
              if (data.status) applyState(data.status);
              if (syncedWorksEl && data.stats) syncedWorksEl.textContent = String(data.stats.syncedWorks) + ' / ' + String(data.stats.totalWorks);
              setFeedback(cfg.syncSummaryTpl, 'ok');
              notify(cfg.syncDoneToast);
            } catch (error) {
              console.warn('[personal-node/cloud] Sync failed:', error);
              setFeedback(cfg.requestFailed, 'err'); notify(cfg.requestFailed, 'error');
            } finally {
              syncBtn.disabled = false;
              syncBtn.classList.remove('is-syncing');
              syncBtn.removeAttribute('aria-busy');
              if (syncLbl) syncLbl.textContent = cfg.syncNowBtn;
            }
          });
        }
      })();`;
}
