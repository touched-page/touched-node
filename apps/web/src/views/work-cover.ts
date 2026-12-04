import { escapeHtml } from '@touched/widgets';
import { makeEditorialCoverDataUri } from '../data.js';
import { t, workImageUrl } from '../i18n.js';
import { buildNsfwCoverPresentation, renderNsfwMiniThumbHtml, shouldBlurNsfwCover, type NsfwDisplayMode } from '../utils/nsfw.js';
import { resolvePersonalCoverUrl } from '../utils/personal-overlay.js';

export interface ResolveWorkCoverOptions {
  coverUrl?: string | null;
  customCoverUrl?: string | null;
  isOwner?: boolean;
  fallbackTitle: string;
  fallbackCategory?: string;
  isNsfw?: boolean | null;
  noProxy?: boolean;
}

export interface ResolvedWorkCover {
  rawUrl: string;
  src: string;
  hasArtwork: boolean;
  isNsfw: boolean;
  noProxy: boolean;
}

export function resolveWorkCoverUrl(opts: ResolveWorkCoverOptions): ResolvedWorkCover {
  const picked =
    opts.customCoverUrl !== undefined
      ? resolvePersonalCoverUrl({ customCoverUrl: opts.customCoverUrl, globalCoverUrl: opts.coverUrl, isOwner: Boolean(opts.isOwner) })
      : (opts.coverUrl || '').trim();
  const trimmed = picked.trim();
  const hasArtwork = Boolean(trimmed) && !/^data:image\/svg\+xml/i.test(trimmed);
  const rawUrl = trimmed || makeEditorialCoverDataUri(opts.fallbackTitle, opts.fallbackCategory ? opts.fallbackCategory.toUpperCase() : undefined);
  const isNsfw = Boolean(opts.isNsfw);
  const noProxy = Boolean(opts.noProxy || isNsfw);
  return { rawUrl, src: workImageUrl(rawUrl, noProxy), hasArtwork, isNsfw, noProxy };
}

export interface WorkCoverImgOptions {
  src?: string;
  coverUrl?: string | null;
  customCoverUrl?: string | null;
  isOwner?: boolean;
  fallbackTitle?: string;
  fallbackCategory?: string;
  alt?: string;
  rawAlt?: boolean;
  title?: string;
  id?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  width?: number | string;
  height?: number | string;
  attrs?: string;
  isNsfw?: boolean | null;
  noProxy?: boolean;
}

function resolveImgSource(opts: WorkCoverImgOptions): { src: string; hasArtwork: boolean; isNsfw: boolean; noProxy: boolean } {
  const isNsfw = Boolean(opts.isNsfw);
  const noProxy = Boolean(opts.noProxy || isNsfw);
  if (opts.src !== undefined) {
    const trimmed = opts.src.trim();
    return { src: noProxy ? workImageUrl(trimmed, true) : trimmed, hasArtwork: Boolean(trimmed) && !/^data:image\/svg\+xml/i.test(trimmed), isNsfw, noProxy };
  }
  return resolveWorkCoverUrl({ coverUrl: opts.coverUrl, customCoverUrl: opts.customCoverUrl, isOwner: opts.isOwner, fallbackTitle: opts.fallbackTitle ?? (opts.alt || ''), fallbackCategory: opts.fallbackCategory, isNsfw, noProxy });
}

export function renderWorkCoverImg(opts: WorkCoverImgOptions): string {
  const { src, isNsfw, noProxy } = resolveImgSource(opts);
  const altAttr = opts.rawAlt ? (opts.alt ?? '') : escapeHtml(opts.alt ?? '');
  return `<img referrerpolicy="no-referrer"${opts.id ? ` id="${escapeHtml(opts.id)}"` : ''}${opts.className ? ` class="${escapeHtml(opts.className)}"` : ''} src="${escapeHtml(src)}" alt="${altAttr}"${opts.title ? ` title="${escapeHtml(opts.title)}"` : ''}${opts.width !== undefined ? ` width="${opts.width}"` : ''}${opts.height !== undefined ? ` height="${opts.height}"` : ''}${opts.loading ? ` loading="${opts.loading}"` : ''}${opts.attrs ? ` ${opts.attrs}` : ''}${noProxy ? ' data-no-proxy="1"' : ''}${isNsfw ? ' data-nsfw-img="1"' : ''} />`;
}

export interface WorkCoverBoxOptions extends WorkCoverImgOptions {
  tag?: 'a' | 'div' | 'span';
  href?: string;
  wrapId?: string;
  wrapClass: string;
  wrapAttrs?: string;
  unblurredWrapAttrs?: string;
  compact?: boolean;
  interactive?: boolean;
  modeOverride?: NsfwDisplayMode | null;
  revealLabel?: string;
  hideLabel?: string;
  blurOnlyWithArtwork?: boolean;
  blurredTag?: 'div' | 'span';
  wrapOnlyWhenBlurred?: boolean;
  beforeImgHtml?: string;
  afterVeilHtml?: string;
  lightbox?: boolean;
}

export function renderWorkCoverBox(opts: WorkCoverBoxOptions): string {
  const resolved = resolveImgSource(opts);
  const nc = buildNsfwCoverPresentation(
    opts.blurOnlyWithArtwork ? resolved.isNsfw && resolved.hasArtwork : resolved.isNsfw,
    { compact: opts.compact, interactive: opts.interactive, modeOverride: opts.modeOverride, revealLabel: opts.revealLabel ?? t('nsfw.veilRevealAria'), hideLabel: opts.hideLabel ?? t('nsfw.veilHideAria') },
  );
  const imgHtml = renderWorkCoverImg({ ...opts, src: resolved.src, isNsfw: resolved.isNsfw, noProxy: resolved.noProxy });
  if (opts.wrapOnlyWhenBlurred && !nc.blurred) return imgHtml;
  const tag = nc.blurred && opts.blurredTag ? opts.blurredTag : (opts.tag ?? 'div');
  const hrefAttr = tag === 'a' && opts.href ? ` href="${escapeHtml(opts.href)}"` : '';
  const idAttr = opts.wrapId ? ` id="${escapeHtml(opts.wrapId)}"` : '';
  const extraAttrs = opts.wrapAttrs ? ` ${opts.wrapAttrs}` : '';
  const unblurredAttrs = !nc.blurred && opts.unblurredWrapAttrs ? ` ${opts.unblurredWrapAttrs}` : '';
  const canLightbox = Boolean(opts.lightbox && resolved.hasArtwork);
  const lightboxLabel = canLightbox ? t('coverLightbox.openAria') : '';
  const lightboxAlt = canLightbox ? (opts.rawAlt ? (opts.alt ?? '') : escapeHtml(opts.alt ?? '')) : '';
  const lightboxCls = canLightbox ? ' tp-cover-zoomable' : '';
  const lightboxAttrs = canLightbox
    ? ` data-cover-lightbox="1" data-cover-lightbox-src="${escapeHtml(resolved.src)}" data-cover-lightbox-alt="${lightboxAlt}" data-cover-lightbox-nsfw="${resolved.isNsfw ? '1' : '0'}" data-cover-lightbox-label="${escapeHtml(lightboxLabel)}"${!nc.blurred ? ` role="button" tabindex="0" aria-label="${escapeHtml(lightboxLabel)}" title="${escapeHtml(lightboxLabel)}"` : ''}`
    : '';
  return `<${tag}${idAttr}${hrefAttr} class="${escapeHtml(opts.wrapClass)}${nc.wrapClass}${lightboxCls}"${nc.wrapAttrs}${lightboxAttrs}${extraAttrs}${unblurredAttrs}>${opts.beforeImgHtml ?? ''}${imgHtml}${nc.veilHtml}${opts.afterVeilHtml ?? ''}</${tag}>`;
}

export function renderWorkMiniThumb(opts: {
  coverUrl?: string | null;
  customCoverUrl?: string | null;
  isOwner?: boolean;
  fallbackTitle?: string;
  fallbackCategory?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  isNsfw?: boolean | null;
  noProxy?: boolean;
  modeOverride?: NsfwDisplayMode | null;
}): string {
  const cls = opts.className ?? 'pn-list-thumb';
  if (opts.isNsfw && shouldBlurNsfwCover(opts.modeOverride)) return renderNsfwMiniThumbHtml(cls);
  return renderWorkCoverImg({ ...opts, alt: '', className: cls });
}
