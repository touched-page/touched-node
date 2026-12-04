import { escapeHtml, normalizeCategory, normalizeRating, normalizeStatus, normalizeSystemList, parseWorkCardSourcesAttr } from '@touched/widgets';
import { replaceEmojiShortcodes, sanitizeStickerImageUrl } from '@touched/shared';
import { parseWorkCards } from '../site-rules/index.js';
import MarkdownIt from 'markdown-it';
type MarkdownItInstance = InstanceType<typeof MarkdownIt>;
type MarkdownInlineState = Parameters<Parameters<MarkdownItInstance['inline']['ruler']['push']>[1]>[0];
import { makeEditorialCoverDataUri, type DemoWork } from '../data.js';
import type { AuthorWorkStateSummary } from '../data/article-reader-types.js';
import { cleanWorkTitle, localizedWorkTitle, renderInSiteWorkCardMarkup, t, tierLabelsContext, type CustomTierLabels } from '../i18n.js';
import { sanitizeEditorialStatus } from './format-editorial.js';
import { splitReviewQuoteAndBody } from './limits.js';
import { isAdultNamespace, isWorkNsfw } from './nsfw.js';
import { resolvePersonalCategory, resolvePersonalCoverUrl, resolvePersonalNsfw, resolvePersonalTitle } from './personal-overlay.js';
import { filterPublicSourceRefs, isVerifiedSourceUrl } from './verified-sources.js';
import { resolveWorkForCard } from './work-card-match.js';

export interface RenderArticleMarkdownOptions {
  hideNsfwCovers?: boolean;
  authorWorkStates?: Record<string, AuthorWorkStateSummary>;
  isAuthorViewer?: boolean;
  tierLabels?: CustomTierLabels;
  workKeyAliases?: Record<string, string>;
}

const SPOILER_PIPE_CODE = 0x7c;

function isMarkdownTextTerminator(ch: number): boolean {
  switch (ch) {
    case 10: case 33: case 35: case 36: case 37: case 38: case 42: case 43:
    case 45: case 58: case 60: case 61: case 62: case 64: case 91: case 92:
    case 93: case 94: case 95: case 96: case 123: case 124: case 125: case 126:
      return true;
    default:
      return false;
  }
}

function textWithPipeStop(state: MarkdownInlineState, silent: boolean): boolean {
  let pos = state.pos;
  while (pos < state.posMax && !isMarkdownTextTerminator(state.src.charCodeAt(pos))) pos += 1;
  if (pos === state.pos) return false;
  if (!silent) state.pending += state.src.slice(state.pos, pos);
  state.pos = pos;
  return true;
}

function tokenizeSpoiler(state: MarkdownInlineState, silent: boolean): boolean {
  const start = state.pos;
  if (state.src.charCodeAt(start) !== SPOILER_PIPE_CODE) return false;
  let count = 0;
  while (start + count < state.posMax && state.src.charCodeAt(start + count) === SPOILER_PIPE_CODE) {
    count += 1;
  }
  if (count !== 2) {
    if (!silent) state.pending += state.src.slice(start, start + count);
    state.pos = start + count;
    return true;
  }
  if (silent) {
    state.pos = start + 2;
    return true;
  }
  const token = state.push('text', '', 0);
  token.content = '||';
  state.delimiters.push({
    marker: SPOILER_PIPE_CODE,
    length: 0,
    token: state.tokens.length - 1,
    end: -1,
    open: true,
    close: true,
  });
  state.pos = start + 2;
  return true;
}

function applySpoilerDelimiters(state: MarkdownInlineState, delimiters: MarkdownInlineState['delimiters']): void {
  for (let i = 0; i < delimiters.length; i += 1) {
    const opener = delimiters[i];
    if (opener.marker !== SPOILER_PIPE_CODE || opener.end === -1) continue;
    const closer = delimiters[opener.end];
    if (!closer || closer.token <= opener.token + 1) continue;
    const openTok = state.tokens[opener.token];
    openTok.type = 'tp_spoiler_open';
    openTok.tag = 'span';
    openTok.nesting = 1;
    openTok.markup = '||';
    openTok.content = '';
    const closeTok = state.tokens[closer.token];
    closeTok.type = 'tp_spoiler_close';
    closeTok.tag = 'span';
    closeTok.nesting = -1;
    closeTok.markup = '||';
    closeTok.content = '';
  }
}

function postProcessSpoiler(state: MarkdownInlineState): boolean {
  applySpoilerDelimiters(state, state.delimiters);
  const tokensMeta = state.tokens_meta;
  for (let i = 0; i < tokensMeta.length; i += 1) {
    const meta = tokensMeta[i];
    if (meta && meta.delimiters) applySpoilerDelimiters(state, meta.delimiters);
  }
  return true;
}

/** Applies unified Wave 31 rules (`||spoiler||`, `:shortcode:` emoji, safe inline stickers) to a MarkdownIt instance. */
export function configureArticleMarkdownIt(instance: MarkdownItInstance): MarkdownItInstance {
  instance.inline.ruler.at('text', textWithPipeStop);
  instance.inline.ruler.before('emphasis', 'tp_spoiler', tokenizeSpoiler);
  instance.inline.ruler2.before('emphasis', 'tp_spoiler', postProcessSpoiler);
  instance.core.ruler.after('inline', 'tp_emoji', state => {
    for (const blockTok of state.tokens) {
      if (blockTok.type !== 'inline' || !blockTok.children) continue;
      let linkifyDepth = 0;
      for (const child of blockTok.children) {
        if (child.type === 'link_open' && child.markup === 'linkify') {
          linkifyDepth += 1;
          continue;
        }
        if (child.type === 'link_close' && linkifyDepth > 0) {
          linkifyDepth -= 1;
          continue;
        }
        if (child.type === 'text' && linkifyDepth === 0 && child.content.includes(':')) {
          child.content = replaceEmojiShortcodes(child.content);
        }
      }
    }
  });
  instance.renderer.rules.tp_spoiler_open = () =>
    `<span class="tp-spoiler" role="button" tabindex="0" data-spoiler-reveal title="${escapeHtml(t('spoiler.revealHint'))}">`;
  instance.renderer.rules.tp_spoiler_close = () => '</span>';

  const baseImageRule = instance.renderer.rules.image!;
  instance.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const src = token.attrGet('src') || '';
    const altText = token.children?.map(c => c.content).join('') || token.content || '';
    if (/^sticker:/i.test(altText)) {
      const label = altText.slice('sticker:'.length).trim() || 'sticker';
      const safeUrl = sanitizeStickerImageUrl(src);
      if (!safeUrl) return escapeHtml(`![${altText}](${src})`);
      return `<img class="tp-inline-sticker" src="${escapeHtml(safeUrl)}" alt="${escapeHtml(label)}" title="${escapeHtml(label)}" referrerpolicy="no-referrer" loading="lazy" decoding="async">`;
    }
    token.attrSet('referrerpolicy', 'no-referrer');
    token.attrSet('loading', 'lazy');
    return baseImageRule(tokens, index, options, env, renderer);
  };
  return instance;
}

const md = configureArticleMarkdownIt(new MarkdownIt({ html: false, linkify: true, breaks: false }));
md.renderer.rules.paragraph_open = () => '<p class="essay-p">';
md.renderer.rules.heading_open = (tokens, index) => (Number(tokens[index].tag.slice(1)) <= 2 ? '<h2 class="essay-h2">' : '<h3 class="essay-h3">');
md.renderer.rules.heading_close = (tokens, index) => (Number(tokens[index].tag.slice(1)) <= 2 ? '</h2>\n' : '</h3>\n');
md.renderer.rules.blockquote_open = () => '<blockquote class="essay-quote">';

function readRawCardAttr(rawCard: string, attrName: string): string | undefined {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*("[^"]*"|'[^']*')`, 'i');
  const m = re.exec(rawCard);
  if (!m?.[1]) return undefined;
  return parseWorkCards(`<touched-work-card note=${m[1]}></touched-work-card>`)[0]?.note;
}

/** Only our work-card vocabulary is interpreted as HTML; prose is always escaped. */
export function renderArticleMarkdownHtml(
  markdown: string,
  worksMap: Record<string, DemoWork>,
  opts?: RenderArticleMarkdownOptions,
): string {
  const renderInternal = (): string => {
    const renderProse = (text: string) => md.render(text);
    const hydrationActive = opts?.authorWorkStates !== undefined;
    const isAuthorViewer = Boolean(opts?.isAuthorViewer);
    const output: string[] = [];
    let cursor = 0;

    for (const match of markdown.matchAll(/<touched-work-card\b[^>]*>[\s\S]*?<\/touched-work-card\s*>(?:\s*<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>)?/gi)) {
      output.push(renderProse(markdown.slice(cursor, match.index)));
      const rawTag = match[0];
      const card = parseWorkCards(rawTag)[0] ?? {};
      const work = resolveWorkForCard(card, worksMap, opts?.workKeyAliases);

      const coverAttr = readRawCardAttr(rawTag, 'cover-url');
      const partAttr = readRawCardAttr(rawTag, 'part-context');
      const statusTextAttr = readRawCardAttr(rawTag, 'status-text');
      const systemListAttr = readRawCardAttr(rawTag, 'system-list');
      const subtypeAttr = readRawCardAttr(rawTag, 'subtype');

      const parsedAttrSources = filterPublicSourceRefs(parseWorkCardSourcesAttr(card['work-sources']));
      const verifiedWorkRefs = filterPublicSourceRefs(work?.sourceRefs ?? []);
      const workSources = verifiedWorkRefs
        .filter(sr => sr.canonicalUrl)
        .map(sr => ({ namespace: sr.namespace, label: sr.label, url: sr.canonicalUrl }));
      const mergedSources = workSources.length > 0 ? workSources : (parsedAttrSources.length > 0 ? parsedAttrSources : undefined);
      const rawCardWorkUrl = card['work-url'] || '';
      const safePublicWorkUrl =
        (rawCardWorkUrl && (isVerifiedSourceUrl(rawCardWorkUrl) || rawCardWorkUrl.startsWith('/works/')) ? rawCardWorkUrl : '') ||
        verifiedWorkRefs[0]?.canonicalUrl ||
        (work ? `/works/${encodeURIComponent(work.id)}` : '');

      const rawGlobalTitle = work ? localizedWorkTitle(work) : card['work-title'] || t('unnamedWork');
      const cleanedGlobalTitle = cleanWorkTitle(rawGlobalTitle);
      const globalNsfw = isWorkNsfw(work) || Boolean(mergedSources?.some(s => isAdultNamespace(s.namespace)));

      let cleanedTitle = cleanedGlobalTitle;
      let effectiveCategory = normalizeCategory(work?.category || card.category);
      let effectiveSubtype = work?.subtype || subtypeAttr;
      let cardIsNsfw = globalNsfw;
      let resolvedCover: string;
      let ratingVal: number | undefined;
      let systemListVal: 'ready' | '5' | '4' | '3' | '2' | '1' | 'archive' | undefined;
      let hideUnratedBadge = false;
      let statusVal: string | undefined;
      let statusTextVal: string | undefined;
      let noteVal: string | undefined;
      let partContextVal: string | undefined;

      if (hydrationActive) {
        const authorState = work ? opts!.authorWorkStates?.[work.id] : undefined;
        const canShowAuthorState = Boolean(
          authorState &&
          (isAuthorViewer || (authorState.visibility !== 'private' && authorState.systemList !== 'archive')),
        );
        cleanedTitle = canShowAuthorState ? resolvePersonalTitle(authorState, cleanedGlobalTitle) : cleanedGlobalTitle;
        effectiveCategory = canShowAuthorState
          ? resolvePersonalCategory(authorState, work)
          : normalizeCategory(work?.category || card.category);
        cardIsNsfw = canShowAuthorState
          ? resolvePersonalNsfw({ state: authorState, work, isOwner: isAuthorViewer }) ||
            Boolean(mergedSources?.some(s => isAdultNamespace(s.namespace)))
          : globalNsfw;
        const omitCover = Boolean(opts?.hideNsfwCovers && cardIsNsfw);
        const rawCover = canShowAuthorState
          ? resolvePersonalCoverUrl({
              customCoverUrl: authorState!.customCoverUrl,
              globalCoverUrl: work?.coverUrl,
              isOwner: isAuthorViewer,
            })
          : (work?.coverUrl || (work ? '' : (coverAttr || '')));
        resolvedCover = omitCover
          ? ''
          : (rawCover || makeEditorialCoverDataUri(cleanedTitle, effectiveCategory.toUpperCase()));

        if (canShowAuthorState) {
          const liveRating =
            typeof authorState!.rating === 'number' &&
            authorState!.rating >= 1 &&
            authorState!.rating <= 5 &&
            authorState!.systemList !== 'ready' &&
            authorState!.systemList !== 'archive'
              ? authorState!.rating
              : undefined;
          const liveStatusText =
            sanitizeEditorialStatus(authorState!.statusText) ||
            sanitizeEditorialStatus(authorState!.partContext);
          const rawAuthorNote = (authorState!.summaryNote || '').trim();
          const liveNote = rawAuthorNote ? splitReviewQuoteAndBody(rawAuthorNote).quote : '';
          ratingVal = liveRating;
          systemListVal = liveRating ? (String(liveRating) as '1' | '2' | '3' | '4' | '5') : undefined;
          hideUnratedBadge = !liveRating;
          statusVal = undefined;
          statusTextVal = liveStatusText;
          noteVal = liveNote;
          partContextVal = '';
        } else {
          ratingVal = undefined;
          systemListVal = undefined;
          hideUnratedBadge = true;
          statusVal = undefined;
          statusTextVal = '';
          noteVal = '';
          partContextVal = '';
        }
      } else {
        const omitCover = Boolean(opts?.hideNsfwCovers && cardIsNsfw);
        resolvedCover = omitCover
          ? ''
          : (coverAttr || work?.coverUrl || makeEditorialCoverDataUri(cleanedTitle, effectiveCategory.toUpperCase()));
        ratingVal = normalizeRating(card.rating);
        systemListVal = normalizeSystemList(systemListAttr);
        statusVal = normalizeStatus(card.status);
        statusTextVal = statusTextAttr;
        noteVal = card.note;
        partContextVal = partAttr;
      }

      const omitCoverFinal = Boolean(opts?.hideNsfwCovers && cardIsNsfw);
      const markup = renderInSiteWorkCardMarkup({
        workUrl: safePublicWorkUrl,
        sources: mergedSources,
        workTitle: cleanedTitle,
        category: effectiveCategory,
        subtype: effectiveSubtype,
        coverUrl: resolvedCover,
        rating: ratingVal,
        systemList: systemListVal,
        hideUnratedBadge,
        status: statusVal,
        statusText: statusTextVal,
        note: noteVal,
        partContext: partContextVal,
        discussUrl: work ? `/works/${encodeURIComponent(work.id)}` : card['discuss-url'],
        isNsfw: omitCoverFinal ? false : cardIsNsfw,
      });
      const rawAttr = hydrationActive ? '' : ` data-work-card-raw="${escapeHtml(rawTag)}"`;
      const srTitle = cleanedTitle !== rawGlobalTitle ? `<span class="sr-only">${escapeHtml(rawGlobalTitle)}</span>` : '';
      output.push(`<div class="essay-work-card" data-embedded-work-card${rawAttr} contenteditable="false">${markup}${srTitle}</div>`);
      cursor = match.index! + rawTag.length;
    }
    output.push(renderProse(markdown.slice(cursor)));
    return output.join('\n');
  };

  return opts?.tierLabels
    ? tierLabelsContext.run(opts.tierLabels, renderInternal)
    : renderInternal();
}
