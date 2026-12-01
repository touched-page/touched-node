import {
  cleanText,
  extractNativeShareMetadata,
  isProxyImagePath,
  parseBridgePayload,
  safeDirectHttpUrl,
  type NativePageMetadataPayload,
  type ResolvedNativeShareMetadata,
  type TouchedNativeBridge,
} from './pwa-share-native-extract.js';

export {
  cleanNativeShareTitle,
  extractNativeShareMetadata,
  isProxyImagePath,
  resolveNativeMediaType,
  resolvePlatformLabel,
  safeDirectHttpUrl,
  type NativePageMetadataPayload,
  type ResolvedNativeShareMetadata,
  type TouchedNativeBridge,
} from './pwa-share-native-extract.js';

export interface NativeShareFormState {
  userEditedTitle: boolean;
  userEditedMedia: boolean;
  userEditedSource: boolean;
  userEditedNsfw: boolean;
}

interface NativeWindowLike {
  TouchedNative?: Partial<TouchedNativeBridge>;
  __tpNativeResolveMetadata?: (reqId: string, jsonPayload: string | NativePageMetadataPayload) => void;
  __tpNativeOnResolveMetadata?: (reqId: string, jsonPayload: string | NativePageMetadataPayload) => void;
}

const DEFAULT_NATIVE_TIMEOUT_MS = 10_000;
let bridgeSeq = 0;

export async function invokeNativeMetadataBridge(
  win: NativeWindowLike,
  url: string,
  timeoutMs = DEFAULT_NATIVE_TIMEOUT_MS,
): Promise<NativePageMetadataPayload | null> {
  const native = win.TouchedNative;
  if (!native || native.isNativeShell !== true) return null;
  const safeUrl = safeDirectHttpUrl(url);
  if (!safeUrl) return null;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<null>(resolve => {
    timer = setTimeout(() => resolve(null), Math.max(100, timeoutMs));
  });

  try {
    if (typeof native.fetchPageMetadata === 'function') {
      const raw = await Promise.race([
        Promise.resolve(native.fetchPageMetadata(safeUrl)),
        timeoutPromise,
      ]);
      const parsed = parseBridgePayload(raw);
      return parsed?.ok ? parsed : null;
    }

    if (typeof native.fetchPageHtml === 'function') {
      const reqId = `tp_share_${Date.now()}_${++bridgeSeq}`;
      const callbackPromise = new Promise<NativePageMetadataPayload | null>(resolve => {
        const prevResolver = win.__tpNativeResolveMetadata;
        const prevHook = win.__tpNativeOnResolveMetadata;
        const handlePayload = (incomingId: string, payload: string | NativePageMetadataPayload) => {
          if (incomingId !== reqId) return false;
          resolve(parseBridgePayload(payload));
          return true;
        };
        const restore = () => {
          win.__tpNativeOnResolveMetadata = prevHook;
          if (prevResolver) win.__tpNativeResolveMetadata = prevResolver;
        };
        win.__tpNativeOnResolveMetadata = (incomingId, payload) => {
          if (handlePayload(incomingId, payload)) {
            restore();
            return;
          }
          prevHook?.(incomingId, payload);
        };
        if (typeof prevResolver !== 'function') {
          win.__tpNativeResolveMetadata = (incomingId, payload) => {
            if (handlePayload(incomingId, payload)) {
              win.__tpNativeResolveMetadata = undefined;
              win.__tpNativeOnResolveMetadata = prevHook;
              return;
            }
            prevHook?.(incomingId, payload);
          };
        }
        try {
          native.fetchPageHtml?.(reqId, safeUrl);
        } catch (error) {
          console.warn('[touched.page] TouchedNative.fetchPageHtml threw:', error);
          restore();
          resolve(null);
        }
      });
      const parsed = await Promise.race([callbackPromise, timeoutPromise]);
      return parsed?.ok ? parsed : null;
    }
    return null;
  } catch (error) {
    console.warn('[touched.page] TouchedNative metadata fetch failed:', error);
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function parseJsonAttr(el: Element, attr: string): Record<string, string> {
  const raw = el.getAttribute(attr);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch (error) {
    console.warn(`[touched.page] Failed parsing ${attr}:`, error);
    return {};
  }
}

export function syncSharePreviewNsfwVisual(form: HTMLFormElement, isNsfw: boolean, doc: Document = document): void {
  const posterWrap = form.querySelector<HTMLElement>('[data-pwa-share-preview-poster-wrap]');
  const previewImg = form.querySelector<HTMLImageElement>('[data-pwa-share-preview-img]');
  const nsfwBadge = form.querySelector<HTMLElement>('[data-pwa-share-nsfw-badge]');
  const veil = posterWrap?.querySelector<HTMLElement>('[data-nsfw-veil]');
  const reblurChip = posterWrap?.querySelector<HTMLElement>('[data-nsfw-reblur-chip]');
  const viewerMode = doc.documentElement.getAttribute('data-nsfw-mode') || 'blur';
  const shouldBlur = isNsfw && viewerMode !== 'show';

  if (nsfwBadge) nsfwBadge.hidden = !shouldBlur;
  if (previewImg) {
    previewImg.setAttribute('referrerpolicy', 'no-referrer');
    if (isNsfw) {
      previewImg.setAttribute('data-no-proxy', '1');
      previewImg.setAttribute('data-nsfw-img', '1');
      if (isProxyImagePath(previewImg.getAttribute('src') || '')) {
        previewImg.removeAttribute('src');
        previewImg.hidden = true;
      }
    } else {
      previewImg.removeAttribute('data-no-proxy');
      previewImg.removeAttribute('data-nsfw-img');
    }
  }
  if (!posterWrap) return;
  if (shouldBlur) {
    const revealLbl = form.getAttribute('data-nsfw-reveal-label') || 'Reveal NSFW cover';
    const hideLbl = form.getAttribute('data-nsfw-hide-label') || 'Blur NSFW cover';
    posterWrap.classList.add('tp-nsfw-cover', 'is-nsfw-blurred', 'is-nsfw-compact');
    posterWrap.classList.remove('is-nsfw-revealed');
    posterWrap.setAttribute('data-nsfw-cover', '1');
    posterWrap.setAttribute('data-nsfw-revealed', 'false');
    posterWrap.setAttribute('data-nsfw-reveal-label', revealLbl);
    posterWrap.setAttribute('data-nsfw-hide-label', hideLbl);
    posterWrap.setAttribute('role', 'button');
    posterWrap.setAttribute('tabindex', '0');
    posterWrap.setAttribute('aria-pressed', 'false');
    posterWrap.setAttribute('aria-label', revealLbl);
    posterWrap.setAttribute('title', revealLbl);
    if (veil) veil.hidden = false;
    if (reblurChip) reblurChip.hidden = false;
  } else {
    posterWrap.classList.remove('tp-nsfw-cover', 'is-nsfw-blurred', 'is-nsfw-revealed', 'is-nsfw-compact');
    posterWrap.setAttribute('data-nsfw-cover', '0');
    posterWrap.removeAttribute('data-nsfw-revealed');
    posterWrap.removeAttribute('role');
    posterWrap.removeAttribute('tabindex');
    posterWrap.removeAttribute('aria-pressed');
    posterWrap.removeAttribute('aria-label');
    posterWrap.removeAttribute('title');
    if (veil) veil.hidden = true;
    if (reblurChip) reblurChip.hidden = true;
  }
}

export function applyNativeMetadataToForm(
  form: HTMLFormElement,
  meta: ResolvedNativeShareMetadata,
  state: NativeShareFormState,
  doc: Document = document,
): void {
  const titleInput = form.querySelector<HTMLInputElement>('[data-pwa-share-title-input]');
  const sourceInput = form.querySelector<HTMLInputElement>('[data-pwa-share-url-input]');
  const mediaSelect = form.querySelector<HTMLSelectElement>('[data-pwa-share-media-select]');
  const coverInput = form.querySelector<HTMLInputElement>('[data-pwa-share-cover-input]');
  const origTitleInput = form.querySelector<HTMLInputElement>('[data-pwa-share-orig-title-input]');
  const yearInput = form.querySelector<HTMLInputElement>('[data-pwa-share-year-input]');
  const creatorInput = form.querySelector<HTMLInputElement>('[data-pwa-share-creator-input]');
  const nsfwCheckbox = form.querySelector<HTMLInputElement>('[data-pwa-share-nsfw-input]');
  const previewWrap = form.querySelector<HTMLElement>('[data-pwa-share-preview]');
  const posterWrap = form.querySelector<HTMLElement>('[data-pwa-share-preview-poster-wrap]');
  const previewImg = form.querySelector<HTMLImageElement>('[data-pwa-share-preview-img]');
  const previewTitle = form.querySelector<HTMLElement>('[data-pwa-share-preview-title]');
  const previewMeta = form.querySelector<HTMLElement>('[data-pwa-share-preview-meta]');
  const platformBadge = form.querySelector<HTMLElement>('[data-pwa-share-platform-badge]');
  const enrichBadge = form.querySelector<HTMLElement>('[data-pwa-share-enrich-badge]');

  const mediaLabels = parseJsonAttr(form, 'data-media-labels');
  if (titleInput && !state.userEditedTitle && meta.title) titleInput.value = meta.title;
  if (sourceInput && !state.userEditedSource && meta.canonicalUrl) sourceInput.value = meta.canonicalUrl;
  if (mediaSelect && !state.userEditedMedia && meta.mediaType) {
    mediaSelect.value = meta.mediaType;
    const EventCtor = doc.defaultView?.Event ?? Event;
    mediaSelect.dispatchEvent(new EventCtor('change', { bubbles: true }));
  }
  const directCover = safeDirectHttpUrl(meta.coverUrl, true);
  if (coverInput) coverInput.value = directCover;
  if (origTitleInput && meta.originalTitle) origTitleInput.value = meta.originalTitle;
  if (yearInput && meta.releaseYear > 0) yearInput.value = String(meta.releaseYear);
  if (creatorInput && meta.creatorText) creatorInput.value = meta.creatorText;
  if (nsfwCheckbox && !state.userEditedNsfw && meta.isNsfw) nsfwCheckbox.checked = true;

  const effectiveNsfw = Boolean(nsfwCheckbox ? nsfwCheckbox.checked : meta.isNsfw);
  if (previewWrap) {
    if (platformBadge) {
      platformBadge.textContent = meta.sourceLabel;
      platformBadge.hidden = !meta.sourceLabel;
    }
    if (enrichBadge) {
      const tpl = form.getAttribute('data-enriched-tpl') || '{source}';
      enrichBadge.textContent = tpl.replace('{source}', meta.sourceLabel);
      enrichBadge.hidden = !meta.sourceLabel;
    }
    if (previewTitle) previewTitle.textContent = meta.title || titleInput?.value || '';
    if (previewMeta) {
      const mediaLabel = meta.mediaType ? mediaLabels[meta.mediaType] || '' : '';
      previewMeta.textContent = [
        mediaLabel,
        meta.creatorText,
        meta.releaseYear > 0 ? String(meta.releaseYear) : '',
        meta.originalTitle,
      ]
        .filter(Boolean)
        .join(' · ');
    }
    if (previewImg) {
      previewImg.setAttribute('referrerpolicy', 'no-referrer');
      if (directCover) {
        previewImg.setAttribute('src', directCover);
        previewImg.alt = meta.title || '';
        previewImg.hidden = false;
        if (posterWrap) posterWrap.hidden = false;
      } else {
        previewImg.removeAttribute('src');
        previewImg.hidden = true;
        if (posterWrap) posterWrap.hidden = true;
      }
    }
    syncSharePreviewNsfwVisual(form, effectiveNsfw, doc);
    previewWrap.hidden = false;
  }
}

export async function initPwaShareNativeBridge(
  doc: Document = document,
  win: NativeWindowLike = window as unknown as NativeWindowLike,
  opts: { timeoutMs?: number } = {},
): Promise<boolean> {
  const form = doc.querySelector<HTMLFormElement>('[data-pwa-share-form]');
  if (!form) return false;

  const nsfwCheckbox = form.querySelector<HTMLInputElement>('[data-pwa-share-nsfw-input]');
  const titleInput = form.querySelector<HTMLInputElement>('[data-pwa-share-title-input]');
  const sourceInput = form.querySelector<HTMLInputElement>('[data-pwa-share-url-input]');
  const mediaSelect = form.querySelector<HTMLSelectElement>('[data-pwa-share-media-select]');
  const statusEl = form.querySelector<HTMLElement>('[data-pwa-share-enrich-status]');

  const state: NativeShareFormState = {
    userEditedTitle: false,
    userEditedMedia: false,
    userEditedSource: false,
    userEditedNsfw: false,
  };
  let programmaticMediaChange = false;

  titleInput?.addEventListener('input', () => { state.userEditedTitle = true; });
  sourceInput?.addEventListener('input', () => { state.userEditedSource = true; });
  mediaSelect?.addEventListener('change', () => {
    if (!programmaticMediaChange) state.userEditedMedia = true;
  });
  nsfwCheckbox?.addEventListener('change', () => {
    state.userEditedNsfw = true;
    syncSharePreviewNsfwVisual(form, Boolean(nsfwCheckbox.checked), doc);
  });

  if (form.getAttribute('data-already-matched') === 'true') return false;
  if (win.TouchedNative?.isNativeShell !== true) return false;

  const shareUrl = cleanText(form.getAttribute('data-share-url'), 2048);
  if (!shareUrl) return false;

  form.setAttribute('data-native-bridge-active', 'true');
  if (statusEl) {
    statusEl.textContent = form.getAttribute('data-native-enriching-label')
      || form.getAttribute('data-enriching-label')
      || '';
    statusEl.classList.add('is-loading');
    statusEl.hidden = false;
  }

  const payload = await invokeNativeMetadataBridge(win, shareUrl, opts.timeoutMs);
  if (statusEl) statusEl.classList.remove('is-loading');
  if (state.userEditedSource) {
    if (statusEl) statusEl.hidden = true;
    return false;
  }

  if (!payload) {
    if (statusEl) {
      const fallbackText = form.getAttribute('data-native-fallback-label') || '';
      statusEl.textContent = fallbackText;
      statusEl.hidden = !fallbackText;
    }
    return false;
  }

  const sourceNames = parseJsonAttr(form, 'data-source-names');
  const resolved = await extractNativeShareMetadata(shareUrl, payload, sourceNames);
  if (!resolved) {
    if (statusEl) {
      const fallbackText = form.getAttribute('data-native-fallback-label') || '';
      statusEl.textContent = fallbackText;
      statusEl.hidden = !fallbackText;
    }
    return false;
  }

  if (statusEl) statusEl.hidden = true;
  programmaticMediaChange = true;
  try {
    applyNativeMetadataToForm(form, resolved, state, doc);
  } finally {
    programmaticMediaChange = false;
  }
  return true;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !(window as unknown as { __TP_DISABLE_AUTO_NATIVE_SHARE__?: boolean }).__TP_DISABLE_AUTO_NATIVE_SHARE__) {
  const boot = () => {
    void initPwaShareNativeBridge(document, window as unknown as NativeWindowLike);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
