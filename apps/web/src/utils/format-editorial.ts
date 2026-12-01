const RAW_STATUS_ENUMS = new Set([
  'wish',
  'doing',
  'done',
  'on_hold',
  'dropped',
  'plan_to_watch',
  'completed',
  'watching',
  'playing',
  'reading',
]);

/**
 * Formats any ISO UTC timestamp or date string into a clean editorial date (`YYYY-MM-DD`).
 * Never leaks raw `T...Z` UTC suffixes into reading UI.
 */
export function formatEditorialDate(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const isoDate = /^(\d{4}-\d{2}-\d{2})(?:$|[T\s])/.exec(trimmed);
  if (isoDate) return isoDate[1];
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return trimmed;
  return new Date(parsed).toISOString().slice(0, 10);
}

/**
 * Formats a timestamp for comment timelines without ever exposing raw ISO `T...Z` suffixes.
 */
export function formatEditorialDateTime(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const iso = /^(\d{4})-(\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?/.exec(trimmed);
  if (iso) {
    const [, year, md, hm, sec] = iso;
    if (hm === '00:00' && (!sec || sec === '00')) return `${year}-${md}`;
    return year === '2026' ? `${md} ${hm}` : `${year}-${md} ${hm}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const cy = /^2026-(\d{2}-\d{2}\s+\d{2}:\d{2})/.exec(trimmed);
  if (cy) return cy[1];
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return trimmed;
  return formatEditorialDateTime(new Date(parsed).toISOString());
}

/**
 * Strips raw internal consumption-status enum keys (`wish`, `doing`, `done`, `on_hold`, `dropped`)
 * so they never leak into CJKE reading UI, while preserving user-authored free-form status text.
 */
export function sanitizeEditorialStatus(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (RAW_STATUS_ENUMS.has(trimmed.toLowerCase())) return '';
  return trimmed;
}

/**
 * Resolves non-duplicated status & fallback metadata for footprint / impression cards.
 * Ensures raw status enums never render and the rating tier label is never shown twice.
 */
export function resolveFootprintBadges(
  fp: { partProgressText?: string | null; statusAtLog?: string | null; ratingAtLog?: number | null },
  tierLabel?: string | null,
  fallbackLabel = '',
): { statusText: string; showFallback: boolean } {
  const cleanStatus = sanitizeEditorialStatus(fp.partProgressText) || sanitizeEditorialStatus(fp.statusAtLog);
  const cleanTier = (tierLabel ?? '').trim();
  if (cleanStatus && cleanStatus !== cleanTier) {
    return { statusText: cleanStatus, showFallback: false };
  }
  return {
    statusText: '',
    showFallback: !cleanTier && Boolean(fallbackLabel),
  };
}
