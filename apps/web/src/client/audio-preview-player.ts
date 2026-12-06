import type { ClientScriptConfig, ClientScriptParts } from './index.js';
import { isStaticRuntimeConfig } from './runtime-config.js';
import { renderAudioPreviewResolversScript } from './audio-preview-resolvers.js';

const AUDIO_PREVIEW_DEFAULTS = {
  regionAria: 'Audio preview',
  play30s: 'Preview 30s',
  playPodcast: 'Play latest episode',
  loading: 'Loading preview…',
  playAria: 'Play preview',
  pauseAria: 'Pause preview',
  scrubAria: 'Preview progress',
  tracksToggle: 'Tracks {count}',
  notFound: 'No preview available',
  podcastCorsFallback: 'Podcast feed blocks in-page playback',
  openPodcastLink: 'Listen on source',
  playbackError: 'Could not play audio',
  spotifyEmbed: 'Spotify player',
  neteaseEmbed: 'NetEase player',
};

export function renderAudioPreviewClientScript(config: ClientScriptConfig): ClientScriptParts {
  const staticMode = isStaticRuntimeConfig(config);
  const strObj = { ...AUDIO_PREVIEW_DEFAULTS, ...(config.i18nStrings.audioPreview || {}) };
  const strExpr = staticMode
    ? `new Proxy(${JSON.stringify(AUDIO_PREVIEW_DEFAULTS)}, { get: (t, k) => { const a = TP_CFG.i18nStrings?.audioPreview; return a && a[k] !== undefined ? a[k] : t[k]; } })`
    : JSON.stringify(strObj);

  return {
    setup: `    const TP_AP_STR = ${strExpr};
    const TP_AP_PLAY_SVG = '<svg class="tp-ap-svg tp-ap-play-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    const TP_AP_PAUSE_SVG = '<svg class="tp-ap-svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
    const TP_AP_SPIN_SVG = '<svg class="tp-ap-svg tp-ap-spinner" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
    const TP_AP_CHEV_SVG = '<svg class="tp-ap-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    const TP_AP_EXT_SVG = '<svg class="tp-ap-svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

    let tpApAudio = null;
    let tpApActiveRoot = null;
    let tpApAbort = null;

    const tpApSafeHttps = (raw) => {
      const s = String(raw || '').trim();
      if (!s || s.length > 2048 || /[\\s\\u0000-\\u001f\\u007f]/.test(s)) return '';
      try {
        const u = new URL(s);
        return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
      } catch (error) {
        console.warn('[touched.page] Invalid audio preview URL skipped:', error);
        return '';
      }
    };

    const tpApFormatSec = (rawSec) => {
      const n = Number.isFinite(rawSec) && rawSec >= 0 ? Math.floor(rawSec) : 0;
      const hrs = Math.floor(n / 3600);
      const mins = Math.floor((n % 3600) / 60);
      const secs = n % 60;
      const ss = secs < 10 ? ('0' + secs) : String(secs);
      if (hrs > 0) return hrs + ':' + (mins < 10 ? '0' + mins : String(mins)) + ':' + ss;
      return mins + ':' + ss;
    };

    const tpApReadConfig = (root) => {
      if (!root) return null;
      if (root._tpApCfg) return root._tpApCfg;
      try {
        const parsed = JSON.parse(root.getAttribute('data-audio-config') || 'null');
        if (parsed && typeof parsed === 'object') {
          root._tpApCfg = parsed;
          return parsed;
        }
      } catch (error) {
        console.warn('[touched.page] Audio preview config parse skipped:', error);
      }
      return null;
    };

    const tpApSyncCardOpen = (root) => {
      if (!root) return;
      const bar = root.querySelector('[data-ap-bar]');
      const slot = root.querySelector('[data-ap-embed-slot]');
      const isOpen = Boolean((bar && !bar.hidden) || (slot && !slot.hidden));
      root.classList.toggle('is-card-open', isOpen);
    };

    const tpApSyncActionsVisibility = (root) => {
      if (!root) return;
      const actions = root.querySelector('[data-ap-actions]');
      if (!actions) return;
      const anyVisible = Array.from(actions.children).some((el) => !el.hidden);
      actions.hidden = !anyVisible;
      tpApSyncCardOpen(root);
    };

    const tpApSetStatus = (root, text, linkHref, linkLabel) => {
      if (!root) return;
      const statusEl = root.querySelector('[data-ap-status]');
      if (!statusEl) return;
      if (!text) {
        statusEl.innerHTML = '';
        statusEl.hidden = true;
        return;
      }
      const safeHref = linkHref ? tpApSafeHttps(linkHref) : '';
      statusEl.innerHTML = '<span>' + escapeClientHtml(text) + '</span>'
        + (safeHref ? ('<a href="' + escapeClientHtml(safeHref) + '" target="_blank" rel="noopener noreferrer" class="tp-ap-fallback-link"><span>' + escapeClientHtml(linkLabel || TP_AP_STR.openPodcastLink) + '</span>' + TP_AP_EXT_SVG + '</a>') : '');
      statusEl.hidden = false;
    };

    const tpApSyncPlayStateUi = (root, isPlaying) => {
      if (!root) return;
      root.classList.toggle('is-playing', Boolean(isPlaying));
      const btn = root.querySelector('[data-ap-toggle]');
      if (btn) {
        btn.classList.toggle('is-playing', Boolean(isPlaying));
        btn.innerHTML = isPlaying ? TP_AP_PAUSE_SVG : TP_AP_PLAY_SVG;
        const aria = isPlaying ? TP_AP_STR.pauseAria : TP_AP_STR.playAria;
        btn.setAttribute('aria-label', aria);
        btn.setAttribute('title', aria);
      }
    };

    const tpApSyncProgressUi = (root, currentSec, durationSec) => {
      if (!root) return;
      const dur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 30;
      const cur = Number.isFinite(currentSec) && currentSec >= 0 ? Math.min(currentSec, dur) : 0;
      const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
      const fill = root.querySelector('[data-ap-scrub-fill]');
      if (fill) fill.style.width = pct.toFixed(2) + '%';
      const scrub = root.querySelector('[data-ap-scrub]');
      if (scrub) {
        scrub.setAttribute('aria-valuemax', String(Math.round(dur)));
        scrub.setAttribute('aria-valuenow', String(Math.round(cur)));
      }
      const timeEl = root.querySelector('[data-ap-time]');
      if (timeEl) timeEl.textContent = tpApFormatSec(cur) + ' / ' + tpApFormatSec(dur);
    };

    const tpApPauseAudioOnly = () => {
      if (tpApAudio) {
        try { tpApAudio.pause(); } catch (error) { console.warn('[touched.page] Audio pause fallback:', error); }
      }
      if (tpApActiveRoot) tpApSyncPlayStateUi(tpApActiveRoot, false);
    };

    const tpApStopAll = () => {
      if (tpApAbort) {
        try { tpApAbort.abort(); } catch (error) { console.warn('[touched.page] Audio lookup abort skipped:', error); }
        tpApAbort = null;
      }
      if (tpApAudio) {
        try {
          tpApAudio.pause();
          tpApAudio.removeAttribute('src');
          tpApAudio.load();
        } catch (error) {
          console.warn('[touched.page] Audio teardown fallback:', error);
        }
      }
      if (tpApActiveRoot) {
        tpApSyncPlayStateUi(tpApActiveRoot, false);
        tpApSyncProgressUi(tpApActiveRoot, 0, tpApActiveRoot._tpApDuration || 30);
        tpApActiveRoot = null;
      }
    };

    const tpApEnsureAudio = () => {
      if (tpApAudio || typeof Audio !== 'function') return tpApAudio;
      const el = new Audio();
      el.preload = 'none';
      el.addEventListener('play', () => { if (tpApActiveRoot) tpApSyncPlayStateUi(tpApActiveRoot, true); });
      el.addEventListener('pause', () => { if (tpApActiveRoot) tpApSyncPlayStateUi(tpApActiveRoot, false); });
      el.addEventListener('ended', () => {
        if (!tpApActiveRoot) return;
        tpApSyncPlayStateUi(tpApActiveRoot, false);
        tpApSyncProgressUi(tpApActiveRoot, 0, Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 30);
      });
      el.addEventListener('loadedmetadata', () => {
        if (!tpApActiveRoot) return;
        const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 30;
        tpApActiveRoot._tpApDuration = dur;
        tpApSyncProgressUi(tpApActiveRoot, el.currentTime, dur);
      });
      el.addEventListener('timeupdate', () => {
        if (!tpApActiveRoot) return;
        const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (tpApActiveRoot._tpApDuration || 30);
        tpApSyncProgressUi(tpApActiveRoot, el.currentTime, dur);
      });
      el.addEventListener('error', () => {
        if (!tpApActiveRoot || !el.getAttribute('src')) return;
        tpApSyncPlayStateUi(tpApActiveRoot, false);
        tpApSetStatus(tpApActiveRoot, TP_AP_STR.playbackError);
      });
      tpApAudio = el;
      return tpApAudio;
    };

    const tpApCloseEmbed = (root) => {
      if (!root) return;
      const slot = root.querySelector('[data-ap-embed-slot]');
      if (slot) {
        slot.innerHTML = '';
        slot.hidden = true;
        slot.removeAttribute('data-active-provider');
      }
      root.querySelectorAll('[data-ap-embed-toggle]').forEach((btn) => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-expanded', 'false');
      });
      tpApSyncCardOpen(root);
    };

    const tpApPlayTrackAt = (root, idx) => {
      const tracks = root && root._tpApTracks;
      if (!Array.isArray(tracks) || !tracks[idx]) return;
      const track = tracks[idx];
      const audio = tpApEnsureAudio();
      if (!audio) return;
      if (tpApActiveRoot && tpApActiveRoot !== root) {
        tpApSyncPlayStateUi(tpApActiveRoot, false);
      }
      tpApCloseEmbed(root);
      tpApSetStatus(root, '');
      tpApActiveRoot = root;
      root._tpApTrackIdx = idx;
      const cfg = tpApReadConfig(root);
      const bar = root.querySelector('[data-ap-bar]');
      if (bar) bar.hidden = false;
      const startBtn = root.querySelector('[data-ap-start]');
      if (startBtn) startBtn.hidden = true;
      tpApSyncActionsVisibility(root);
      const cap = root.querySelector('[data-ap-caption]');
      if (cap) {
        const capText = track.title || String(cfg?.title || '');
        cap.textContent = capText;
        cap.hidden = !capText;
      }
      root.querySelectorAll('[data-ap-track-idx]').forEach((row) => {
        const active = Number(row.getAttribute('data-ap-track-idx')) === idx;
        row.classList.toggle('is-active', active);
        row.setAttribute('aria-current', active ? 'true' : 'false');
      });
      const defaultDur = cfg && cfg.isPodcast ? 0 : 30;
      root._tpApDuration = defaultDur || 30;
      tpApSyncProgressUi(root, 0, root._tpApDuration);
      if (audio.src !== track.previewUrl) {
        audio.src = track.previewUrl;
      } else {
        audio.currentTime = 0;
      }
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((error) => {
          console.warn('[touched.page] Audio preview play failed:', error);
          tpApSyncPlayStateUi(root, false);
        });
      }
    };

    const tpApRenderTracklist = (root, tracks) => {
      const listEl = root.querySelector('[data-ap-tracklist]');
      const toggleBtn = root.querySelector('[data-ap-tracks-toggle]');
      const labelEl = root.querySelector('[data-ap-tracks-label]');
      if (!listEl || !toggleBtn) return;
      if (!Array.isArray(tracks) || tracks.length < 2) {
        listEl.innerHTML = '';
        listEl.hidden = true;
        toggleBtn.hidden = true;
        tpApSyncActionsVisibility(root);
        return;
      }
      if (labelEl) labelEl.textContent = String(TP_AP_STR.tracksToggle || 'Tracks {count}').replace('{count}', String(tracks.length));
      toggleBtn.hidden = false;
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.classList.remove('is-active');
      listEl.hidden = true;
      listEl.innerHTML = tracks.map((tr, i) => {
        const num = tr.trackNumber || (i + 1);
        const durText = tr.durationMs > 0 ? tpApFormatSec(Math.round(tr.durationMs / 1000)) : '0:30';
        return '<button type="button" class="tp-ap-track-row' + (i === 0 ? ' is-active' : '') + '" data-ap-track-idx="' + i + '" aria-current="' + (i === 0 ? 'true' : 'false') + '">'
          + '<span class="tp-ap-track-slot"><span class="tp-ap-track-num">' + (num < 10 ? ('0' + num) : String(num)) + '</span><span class="tp-ap-eq" aria-hidden="true"><i></i><i></i><i></i></span></span>'
          + '<span class="tp-ap-track-name">' + escapeClientHtml(tr.title || ('Track ' + (i + 1))) + '</span>'
          + '<span class="tp-ap-track-dur">' + escapeClientHtml(durText) + '</span>'
          + '</button>';
      }).join('');
      tpApSyncActionsVisibility(root);
    };
${renderAudioPreviewResolversScript()}
    const tpApStartPreview = async (root) => {
      const cfg = tpApReadConfig(root);
      if (!cfg) return;
      if (Array.isArray(root._tpApTracks) && root._tpApTracks.length > 0) {
        tpApPlayTrackAt(root, root._tpApTrackIdx || 0);
        return;
      }
      if (tpApAbort) {
        try { tpApAbort.abort(); } catch (e) { console.warn('[touched.page] Audio lookup abort:', e); }
      }
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      tpApAbort = ctrl;
      const startBtn = root.querySelector('[data-ap-start]');
      const prevHtml = startBtn ? startBtn.innerHTML : '';
      if (startBtn) {
        startBtn.disabled = true;
        startBtn.innerHTML = TP_AP_SPIN_SVG + '<span>' + escapeClientHtml(TP_AP_STR.loading) + '</span>';
      }
      tpApSetStatus(root, '');
      try {
        if (cfg.isPodcast) {
          const res = await tpApResolvePodcast(cfg, ctrl ? ctrl.signal : undefined);
          if (ctrl && tpApAbort !== ctrl) return;
          if (res.tracks.length > 0) {
            root._tpApTracks = res.tracks;
            tpApRenderTracklist(root, res.tracks);
            tpApPlayTrackAt(root, 0);
          } else {
            tpApSetStatus(root, res.corsBlocked ? TP_AP_STR.podcastCorsFallback : TP_AP_STR.notFound, res.fallbackLink, TP_AP_STR.openPodcastLink);
          }
        } else {
          const tracks = await tpApResolveMusic(cfg, ctrl ? ctrl.signal : undefined);
          if (ctrl && tpApAbort !== ctrl) return;
          if (tracks.length > 0) {
            root._tpApTracks = tracks;
            tpApRenderTracklist(root, tracks);
            tpApPlayTrackAt(root, 0);
          } else {
            tpApSetStatus(root, TP_AP_STR.notFound);
          }
        }
      } catch (error) {
        if (!error || error.name !== 'AbortError') {
          console.warn('[touched.page] Audio preview resolve failed:', error);
          if (!ctrl || tpApAbort === ctrl) tpApSetStatus(root, TP_AP_STR.notFound, cfg.isPodcast ? cfg.podcastFallbackUrl : '', TP_AP_STR.openPodcastLink);
        }
      } finally {
        if (!ctrl || tpApAbort === ctrl) tpApAbort = null;
        if (startBtn) {
          startBtn.disabled = false;
          startBtn.innerHTML = prevHtml;
        }
      }
    };

    const tpApSeekFromRatio = (root, ratio) => {
      const audio = tpApAudio;
      if (!audio || tpApActiveRoot !== root) return;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (root._tpApDuration || 30);
      const clamped = Math.max(0, Math.min(1, ratio));
      const target = clamped * dur;
      try { audio.currentTime = target; } catch (error) { console.warn('[touched.page] Audio seek skipped:', error); }
      tpApSyncProgressUi(root, target, dur);
    };

    if (typeof window !== 'undefined') {
      window.__tpStopAudioPreview = tpApStopAll;
      window.__tpSyncStageAudioPreview = tpApSyncStageFromMetaEl;
    }
`,
    clicks: {
      audioPreview: `      const apStart = e.target.closest('[data-ap-start]');
      if (apStart) {
        e.preventDefault();
        const root = apStart.closest('[data-audio-preview]');
        if (root && !apStart.disabled) void tpApStartPreview(root);
        return;
      }
      const apToggle = e.target.closest('[data-ap-toggle]');
      if (apToggle) {
        e.preventDefault();
        const root = apToggle.closest('[data-audio-preview]');
        if (!root) return;
        const audio = tpApEnsureAudio();
        if (!audio) return;
        if (tpApActiveRoot === root && audio.src) {
          if (audio.paused) {
            tpApCloseEmbed(root);
            const p = audio.play();
            if (p && typeof p.catch === 'function') p.catch((err) => console.warn('[touched.page] Audio resume failed:', err));
          } else {
            audio.pause();
          }
        } else {
          tpApPlayTrackAt(root, root._tpApTrackIdx || 0);
        }
        return;
      }
      const apTrackRow = e.target.closest('[data-ap-track-idx]');
      if (apTrackRow) {
        e.preventDefault();
        const root = apTrackRow.closest('[data-audio-preview]');
        const idx = Number(apTrackRow.getAttribute('data-ap-track-idx'));
        if (root && Number.isInteger(idx) && idx >= 0) {
          if (tpApActiveRoot === root && root._tpApTrackIdx === idx && tpApAudio && tpApAudio.src && !tpApAudio.paused) {
            tpApAudio.pause();
          } else {
            tpApPlayTrackAt(root, idx);
          }
        }
        return;
      }
      const apTracksToggle = e.target.closest('[data-ap-tracks-toggle]');
      if (apTracksToggle) {
        e.preventDefault();
        const root = apTracksToggle.closest('[data-audio-preview]');
        const listEl = root && root.querySelector('[data-ap-tracklist]');
        if (!listEl) return;
        const nextOpen = listEl.hidden;
        listEl.hidden = !nextOpen;
        apTracksToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        apTracksToggle.classList.toggle('is-active', nextOpen);
        return;
      }
      const apEmbedToggle = e.target.closest('[data-ap-embed-toggle]');
      if (apEmbedToggle) {
        e.preventDefault();
        const root = apEmbedToggle.closest('[data-audio-preview]');
        const provider = apEmbedToggle.getAttribute('data-ap-embed-toggle') || '';
        if (root && provider) tpApToggleEmbed(root, provider, apEmbedToggle);
        return;
      }
      const apScrub = e.target.closest('[data-ap-scrub]');
      if (apScrub) {
        e.preventDefault();
        const root = apScrub.closest('[data-audio-preview]');
        const rect = apScrub.getBoundingClientRect();
        if (root && rect.width > 0) {
          tpApSeekFromRatio(root, (e.clientX - rect.left) / rect.width);
        }
        return;
      }
`,
    },
    after: `    if (typeof document !== 'undefined') {
      let tpApDragScrub = null;
      let tpApDragPid = null;
      const tpApSeekFromPointer = (scrub, clientX) => {
        const root = scrub && scrub.closest ? scrub.closest('[data-audio-preview]') : null;
        const rect = scrub && typeof scrub.getBoundingClientRect === 'function' ? scrub.getBoundingClientRect() : null;
        if (root && rect && rect.width > 0) tpApSeekFromRatio(root, (clientX - rect.left) / rect.width);
      };
      const tpApEndDrag = () => {
        if (tpApDragScrub) tpApDragScrub.classList.remove('is-dragging');
        tpApDragScrub = null;
        tpApDragPid = null;
      };
      document.addEventListener('pointerdown', (e) => {
        const scrub = e.target && e.target.closest ? e.target.closest('[data-ap-scrub]') : null;
        if (!scrub || (e.pointerType === 'mouse' && typeof e.button === 'number' && e.button !== 0)) return;
        tpApDragScrub = scrub;
        tpApDragPid = e.pointerId;
        scrub.classList.add('is-dragging');
        if (typeof scrub.setPointerCapture === 'function') {
          try { scrub.setPointerCapture(e.pointerId); } catch (err) { console.warn('[touched.page] Audio scrub capture fallback:', err); }
        }
        tpApSeekFromPointer(scrub, e.clientX);
      });
      document.addEventListener('pointermove', (e) => {
        if (!tpApDragScrub || e.pointerId !== tpApDragPid) return;
        tpApSeekFromPointer(tpApDragScrub, e.clientX);
      });
      document.addEventListener('pointerup', (e) => { if (e.pointerId === tpApDragPid) tpApEndDrag(); });
      document.addEventListener('pointercancel', (e) => { if (e.pointerId === tpApDragPid) tpApEndDrag(); });
      document.addEventListener('keydown', (e) => {
        const scrub = e.target && e.target.closest ? e.target.closest('[data-ap-scrub]') : null;
        if (!scrub || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        const root = scrub.closest('[data-audio-preview]');
        if (!root || tpApActiveRoot !== root || !tpApAudio) return;
        e.preventDefault();
        const dur = Number.isFinite(tpApAudio.duration) && tpApAudio.duration > 0 ? tpApAudio.duration : (root._tpApDuration || 30);
        const delta = e.key === 'ArrowRight' ? 5 : -5;
        const next = Math.max(0, Math.min(dur, (tpApAudio.currentTime || 0) + delta));
        tpApSeekFromRatio(root, dur > 0 ? next / dur : 0);
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', tpApStopAll);
    }
`,
  };
}
