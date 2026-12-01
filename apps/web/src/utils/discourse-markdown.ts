import { escapeHtml } from '@touched/widgets';
import type { DemoUserState, DemoUserStudy, DemoWork } from '../data.js';
import {
  cleanPersonName,
  cleanWorkTitle,
  getRatingSemanticLabel,
  getSystemList,
  localizedPersonName,
  localizedWorkTitle,
  t,
} from '../i18n.js';

export interface DiscourseMarkdownWorkItem {
  workId: string;
  title: string;
  category?: string;
  systemList?: string;
  rating?: number;
  topicScore?: number;
  tierLabel?: string;
  summaryNote?: string;
  contextNote?: string;
  visibility?: 'public' | 'private';
}

export interface FormatDiscourseMarkdownInput {
  heading: string;
  handle: string;
  origin: string;
  items: DiscourseMarkdownWorkItem[];
  tierLabels?: Record<string, string>;
  attributionPrefix?: string;
}

export interface SerializedDiscourseItem {
  workId: string;
  title: string;
  category: string;
  tier: string;
  note: string;
  topics: Record<string, { score: number; note: string }>;
}

export interface SerializedDiscourseExport {
  handle: string;
  ownerName: string;
  origin: string;
  defaultHeading: string;
  globalLabels: Record<string, string>;
  attributionPrefix: string;
  items: SerializedDiscourseItem[];
  topics: Array<{
    id: string;
    title: string;
    tierLabels: Record<string, string>;
  }>;
}

const TIER_SORT_WEIGHT: Record<string, number> = {
  '5': 5,
  '4': 4,
  '3': 3,
  '2': 2,
  '1': 1,
  ready: 0,
};

function sanitizeMarkdownTitle(raw: string): string {
  return cleanWorkTitle(raw)
    .replace(/\s+/g, ' ')
    .replace(/\[/g, '「')
    .replace(/\]/g, '」')
    .trim();
}

function sanitizeShortNote(raw?: string, maxChars = 140): string {
  if (!raw) return '';
  const compact = raw.replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  const chars = Array.from(compact);
  return chars.length > maxChars ? `${chars.slice(0, maxChars).join('').trimEnd()}…` : compact;
}

function resolveTierKey(item: DiscourseMarkdownWorkItem): string {
  if (item.systemList === 'archive') return 'archive';
  if (typeof item.topicScore === 'number' && item.topicScore >= 1 && item.topicScore <= 5) {
    return String(item.topicScore);
  }
  if (typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 5) {
    return String(item.rating);
  }
  if (item.systemList && ['5', '4', '3', '2', '1', 'ready'].includes(item.systemList)) {
    return item.systemList;
  }
  return 'ready';
}

export function buildPosterWatermarkSignature(handle: string): string {
  const clean = handle.replace(/^@+/, '').trim();
  return clean ? `touched.page/@${clean}` : 'touched.page';
}

/**
 * Formats a clean, Discourse-ready Markdown snippet (adapted for Linux.DO).
 * Privacy invariant: NEVER includes `visibility === 'private'` or `systemList === 'archive'` works.
 */
export function formatDiscourseMarkdown(input: FormatDiscourseMarkdownInput): string {
  const origin = input.origin.trim().replace(/\/+$/, '') || 'https://touched.page';
  const cleanHandle = input.handle.replace(/^@+/, '').trim();
  const attributionPrefix = (input.attributionPrefix || t('growth.attributionPrefix')).trim();

  const publicItems = input.items
    .filter(item => item.visibility !== 'private' && item.systemList !== 'archive')
    .map(item => {
      const tierKey = resolveTierKey(item);
      const label =
        item.tierLabel ||
        input.tierLabels?.[tierKey] ||
        (tierKey === 'ready' ? t('saved') : getRatingSemanticLabel(Number(tierKey)) || t('saved'));
      const title = sanitizeMarkdownTitle(item.title);
      const note = sanitizeShortNote(item.contextNote || item.summaryNote);
      return {
        workId: item.workId,
        title,
        tierKey,
        tierLabel: label,
        note,
        weight: TIER_SORT_WEIGHT[tierKey] ?? -1,
      };
    })
    .filter(item => Boolean(item.workId && item.title))
    .sort((a, b) => b.weight - a.weight);

  const lines: string[] = [`### ${input.heading.trim()}`, ''];
  for (const item of publicItems) {
    const workUrl = `${origin}/works/${encodeURIComponent(item.workId)}`;
    const badge = item.tierLabel ? `**[${item.tierLabel}]** ` : '';
    const suffix = item.note ? ` — ${item.note}` : '';
    lines.push(`- ${badge}[《${item.title}》](${workUrl})${suffix}`);
  }
  if (publicItems.length > 0) lines.push('');
  lines.push('---');
  const spacePath = cleanHandle ? `/@${encodeURIComponent(cleanHandle)}` : '';
  const signature = buildPosterWatermarkSignature(cleanHandle);
  lines.push(`${attributionPrefix} [${signature}](${origin}${spacePath})`);
  return lines.join('\n');
}

/**
 * Builds a strictly public, non-archived export payload for client-side Copy Discourse Markdown triggers.
 * Private and archived works are stripped server-side before serialization.
 */
export function buildDiscourseExportPayload(input: {
  study: DemoUserStudy;
  works: Record<string, DemoWork>;
  origin: string;
}): SerializedDiscourseExport {
  const { study, works, origin } = input;
  const ownerName = cleanPersonName(localizedPersonName(study.displayName, study.handle));
  const globalLabels: Record<string, string> = {
    '5': study.tierLabels?.['5'] || getRatingSemanticLabel(5)!,
    '4': study.tierLabels?.['4'] || getRatingSemanticLabel(4)!,
    '3': study.tierLabels?.['3'] || getRatingSemanticLabel(3)!,
    '2': study.tierLabels?.['2'] || getRatingSemanticLabel(2)!,
    '1': study.tierLabels?.['1'] || getRatingSemanticLabel(1)!,
    ready: t('saved'),
  };

  const publicStates: DemoUserState[] = [...study.states]
    .filter(st => st.visibility !== 'private' && getSystemList(st) !== 'archive')
    .sort((a, b) => (a.tierOrder ?? 0) - (b.tierOrder ?? 0));

  const topicMapByWork = new Map<string, Record<string, { score: number; note: string }>>();
  for (const tp of study.topics) {
    for (const item of tp.items) {
      const entry = topicMapByWork.get(item.workId) ?? {};
      entry[tp.id] = {
        score: item.topicScore && item.topicScore >= 1 && item.topicScore <= 5 ? item.topicScore : 0,
        note: sanitizeShortNote(item.contextNote),
      };
      topicMapByWork.set(item.workId, entry);
    }
  }

  const items: SerializedDiscourseItem[] = publicStates.map(st => {
    const w = works[st.workId];
    const rawTitle = st.sortTitle || localizedWorkTitle(w) || st.workTitle;
    return {
      workId: st.workId,
      title: sanitizeMarkdownTitle(rawTitle),
      category: st.category,
      tier: getSystemList(st),
      note: sanitizeShortNote(st.summaryNote),
      topics: topicMapByWork.get(st.workId) ?? {},
    };
  });

  return {
    handle: study.handle,
    ownerName,
    origin: origin.replace(/\/+$/, ''),
    defaultHeading: `${ownerName} · ${t('tasteBoard2')}`,
    globalLabels,
    attributionPrefix: t('growth.attributionPrefix'),
    items,
    topics: study.topics.map(tp => ({
      id: tp.id,
      title: tp.title,
      tierLabels: tp.tierLabels ? { ...tp.tierLabels } : {},
    })),
  };
}

export const COPY_MARKDOWN_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

export const COPY_MARKDOWN_COMPACT_ICON_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

export function renderCopyDiscourseButton(
  scope: string,
  opts: { className?: string; compact?: boolean } = {},
): string {
  const label = t('growth.copyDiscourseMd');
  const cls = opts.className || 'pill tp-icon-pill tp-icon-btn tp-copy-md-btn';
  const icon = opts.compact ? COPY_MARKDOWN_COMPACT_ICON_SVG : COPY_MARKDOWN_ICON_SVG;
  return `<button type="button" class="${escapeHtml(cls)}" data-copy-discourse-md="${escapeHtml(scope)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${icon}<span class="sr-only">${escapeHtml(label)}</span></button>`;
}
