import {
  codePointLength,
  parseCustomCategory,
  parseCustomNsfwMode,
  parseSubmittedCustomCreator,
  parseSubmittedCustomReleaseYear,
  parseSubmittedCustomSubtype,
  SORT_TITLE_MAX,
  stripOuterBookQuotes,
  t,
  truncateCodePoints,
} from '@touched/web';
import type { QueryRunner } from './db.js';
import type { WorkStateRow } from './repo-types.js';

export interface PersonalOverlayPatch {
  customTitle: string | null;
  customCategory: string | null;
  customSubtype: string | null;
  customCreator: string | null;
  customReleaseYear: number | null;
  customNsfw: boolean | null;
}

export function resolveWorkEditOverlayFields(
  body: Record<string, unknown>,
  prevState: WorkStateRow | null | undefined,
  defaultTitle: string,
): { ok: true; changed: boolean; values: PersonalOverlayPatch } | { ok: false; error: string } {
  let changed = false;
  let customTitle = prevState?.custom_title ?? null;
  let customCategory = prevState?.custom_category ?? null;
  let customSubtype = prevState?.custom_subtype ?? null;
  let customCreator = prevState?.custom_creator ?? null;
  let customReleaseYear = typeof prevState?.custom_release_year === 'number' ? prevState.custom_release_year : null;
  let customNsfw = typeof prevState?.custom_nsfw === 'boolean' ? prevState.custom_nsfw : null;

  if (body.customTitle !== undefined) {
    const raw = stripOuterBookQuotes(String(body.customTitle ?? ''));
    if (codePointLength(raw) > SORT_TITLE_MAX) return { ok: false, error: t('limits.sortTitleTooLong') };
    customTitle = raw && raw !== defaultTitle ? raw : null;
    changed = true;
  }
  if (body.customCategory !== undefined) {
    const raw = String(body.customCategory ?? '').trim().toLowerCase();
    if (!raw || raw === 'default') customCategory = null;
    else {
      const parsed = parseCustomCategory(raw);
      if (!parsed) return { ok: false, error: 'Invalid category' };
      customCategory = parsed;
    }
    changed = true;
  }
  const subtypeRes = parseSubmittedCustomSubtype(body, t('limits.customSubtypeTooLong'));
  if (!subtypeRes.ok) return { ok: false, error: subtypeRes.error };
  if (subtypeRes.provided) {
    customSubtype = subtypeRes.value;
    changed = true;
  }
  const creatorRes = parseSubmittedCustomCreator(body, t('limits.customCreatorTooLong'));
  if (!creatorRes.ok) return { ok: false, error: creatorRes.error };
  if (creatorRes.provided) {
    customCreator = creatorRes.value;
    changed = true;
  }
  const yearRes = parseSubmittedCustomReleaseYear(body, t('limits.customReleaseYearInvalid'));
  if (!yearRes.ok) return { ok: false, error: yearRes.error };
  if (yearRes.provided) {
    customReleaseYear = yearRes.value;
    changed = true;
  }
  if (body.customNsfw !== undefined) {
    const rawVal = Array.isArray(body.customNsfw) ? body.customNsfw[body.customNsfw.length - 1] : body.customNsfw;
    if (typeof rawVal === 'string' && !['', 'default', 'true', 'false', '1', '0'].includes(rawVal.trim().toLowerCase())) {
      return { ok: false, error: 'Invalid customNsfw value' };
    }
    customNsfw = parseCustomNsfwMode(rawVal);
    changed = true;
  }
  return { ok: true, changed, values: { customTitle, customCategory, customSubtype, customCreator, customReleaseYear, customNsfw } };
}

export function resolveCaptureOverlayFields(
  input: Record<string, unknown>,
  prevState: WorkStateRow,
): PersonalOverlayPatch | null {
  const hasAny = ['customTitle', 'customCategory', 'customSubtype', 'customCreator', 'customReleaseYear', 'customNsfw'].some(
    key => input[key] !== undefined,
  );
  if (!hasAny) return null;
  const subRes = parseSubmittedCustomSubtype(input, '');
  const creatorRes = parseSubmittedCustomCreator(input, '');
  const yearRes = parseSubmittedCustomReleaseYear(input, '');
  return {
    customTitle:
      input.customTitle !== undefined
        ? (String(input.customTitle ?? '').trim() ? truncateCodePoints(String(input.customTitle).trim(), SORT_TITLE_MAX) : null)
        : (prevState.custom_title ?? null),
    customCategory:
      input.customCategory !== undefined ? parseCustomCategory(input.customCategory) : (prevState.custom_category ?? null),
    customSubtype: subRes.ok && subRes.provided ? subRes.value : (prevState.custom_subtype ?? null),
    customCreator: creatorRes.ok && creatorRes.provided ? creatorRes.value : (prevState.custom_creator ?? null),
    customReleaseYear: yearRes.ok && yearRes.provided ? yearRes.value : (prevState.custom_release_year ?? null),
    customNsfw: input.customNsfw !== undefined ? parseCustomNsfwMode(input.customNsfw) : (prevState.custom_nsfw ?? null),
  };
}

export async function applyWorkStateOverlayColumns(
  runner: QueryRunner,
  stateId: string,
  values: PersonalOverlayPatch,
  fallbackRow: WorkStateRow,
): Promise<WorkStateRow> {
  const res = await runner.query<WorkStateRow>(
    `UPDATE work_states
     SET custom_title = $1, custom_category = $2, custom_subtype = $3,
         custom_creator = $4, custom_release_year = $5, custom_nsfw = $6
     WHERE id = $7 RETURNING *`,
    [
      values.customTitle,
      values.customCategory,
      values.customSubtype,
      values.customCreator,
      values.customReleaseYear,
      values.customNsfw,
      stateId,
    ],
  );
  return res.rows[0] ?? fallbackRow;
}
