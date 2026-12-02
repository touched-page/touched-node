import { escapeHtml, normalizeCategory, normalizeRating, normalizeStatus, parseWorkCardSourcesAttr } from '@touched/widgets';
import { parseWorkCards } from '../site-rules/index.js';
import MarkdownIt from 'markdown-it';
import { makeEditorialCoverDataUri, type DemoWork } from '../data.js';
import { cleanWorkTitle, localizedWorkTitle, renderInSiteWorkCardMarkup, t } from '../i18n.js';
import { isAdultNamespace, isWorkNsfw } from './nsfw.js';
import { filterPublicSourceRefs, isVerifiedSourceUrl } from './verified-sources.js';

const md = new MarkdownIt({ html: false, linkify: true, breaks: false });
md.renderer.rules.paragraph_open = () => '<p class="essay-p">';
md.renderer.rules.heading_open = (tokens, index) => (Number(tokens[index].tag.slice(1)) <= 2 ? '<h2 class="essay-h2">' : '<h3 class="essay-h3">');
md.renderer.rules.heading_close = (tokens, index) => (Number(tokens[index].tag.slice(1)) <= 2 ? '</h2>\n' : '</h3>\n');
md.renderer.rules.blockquote_open = () => '<blockquote class="essay-quote">';
const renderImage = md.renderer.rules.image!;
md.renderer.rules.image = (tokens, index, options, env, renderer) => {
  tokens[index].attrSet('referrerpolicy', 'no-referrer');
  tokens[index].attrSet('loading', 'lazy');
  return renderImage(tokens, index, options, env, renderer);
};

/** Only our work-card vocabulary is interpreted as HTML; prose is always escaped. */
export function renderArticleMarkdownHtml(
  markdown: string,
  worksMap: Record<string, DemoWork>,
  opts?: { hideNsfwCovers?: boolean },
): string {
  const renderProse = (text: string) => md.render(text);
  const output: string[] = [];
  let cursor = 0;
  for (const match of markdown.matchAll(/<touched-work-card\b[^>]*>[\s\S]*?<\/touched-work-card\s*>(?:\s*<script\b[^>]*\bsrc=["'][^"']*\/widgets\.js["'][^>]*>\s*<\/script\s*>)?/gi)) {
    output.push(renderProse(markdown.slice(cursor, match.index)));
    const card = parseWorkCards(match[0])[0] ?? {};
    const target = card['work-url']?.split(/[?#]/)[0].replace(/\/$/, '');
    const work = worksMap[card['work-id'] ?? ''] ?? Object.values(worksMap).find(w => w.sourceRefs.some(source => {
      const canonical = source.canonicalUrl.replace(/\/$/, '');
      return target === canonical || target?.startsWith(canonical + '/');
    }) || [w.primaryTitle, ...Object.values(w.titlesI18n).flat()].includes(card['work-title'] || ''));
    const part = /\bpart-context\s*=\s*("[^"]*"|'[^']*')/i.exec(match[0]);
    const cover = /\bcover-url\s*=\s*("[^"]*"|'[^']*')/i.exec(match[0]);
    const coverUrl = cover ? parseWorkCards(`<touched-work-card note=${cover[1]}></touched-work-card>`)[0]?.note : work?.coverUrl;
    const partContext = part ? parseWorkCards(`<touched-work-card note=${part[1]}></touched-work-card>`)[0]?.note : undefined;
    const rawTitle = work ? localizedWorkTitle(work) : card['work-title'] || t('unnamedWork');
    const cleanedTitle = cleanWorkTitle(rawTitle);
    const resolvedCover = coverUrl || work?.coverUrl || makeEditorialCoverDataUri(cleanedTitle, normalizeCategory(card.category || work?.category).toUpperCase());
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
    const cardIsNsfw = isWorkNsfw(work) || Boolean(mergedSources?.some(s => isAdultNamespace(s.namespace)));
    const omitCover = Boolean(opts?.hideNsfwCovers && cardIsNsfw);
    output.push(`<div class="essay-work-card" data-embedded-work-card data-work-card-raw="${escapeHtml(match[0])}" contenteditable="false">${renderInSiteWorkCardMarkup({
      workUrl: safePublicWorkUrl,
      sources: mergedSources,
      workTitle: cleanedTitle,
      category: normalizeCategory(card.category || work?.category), subtype: work?.subtype, coverUrl: omitCover ? '' : resolvedCover,
      rating: normalizeRating(card.rating), status: normalizeStatus(card.status), note: card.note, partContext,
      discussUrl: work ? `/works/${encodeURIComponent(work.id)}` : card['discuss-url'],
      isNsfw: omitCover ? false : cardIsNsfw,
    })}${cleanedTitle !== rawTitle ? `<span class="sr-only">${escapeHtml(rawTitle)}</span>` : ''}</div>`);
    cursor = match.index! + match[0].length;
  }
  output.push(renderProse(markdown.slice(cursor)));
  return output.join('\n');
}
