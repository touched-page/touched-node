import { escapeHtml } from '@touched/widgets';

const PRIVATE_LOCK_ICON_SVG =
  '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

/**
 * Renders the compact 22x22 monochrome private lock icon pill (no visible text;
 * preserves accessible `title`, `aria-label`, and `.sr-only` text across all 5 locales).
 */
export function renderPrivateLockBadgeHtml(
  label: string,
  options: { className?: string; attrs?: string } = {},
): string {
  const safeLabel = escapeHtml(label);
  const cls = escapeHtml(options.className || 'tp-note-private-badge');
  const attrs = options.attrs ? ` ${options.attrs.trim()}` : '';
  return `<span class="${cls}"${attrs} title="${safeLabel}" aria-label="${safeLabel}">${PRIVATE_LOCK_ICON_SVG}<span class="sr-only">${safeLabel}</span></span>`;
}
