import { isAllowedBaseProxyUrl, isVerifiedImageHostUrl, stripUrlFragment } from '@touched/shared';
import type { QueryRunner } from './db.js';
import { OWNER_CONFIG_ID } from './schema.js';

export async function isAllowedPersonalNodeImageProxyUrl(db: QueryRunner, rawUrl: string): Promise<boolean> {
  const trimmed = stripUrlFragment(rawUrl);
  if (!isAllowedBaseProxyUrl(trimmed)) return false;

  const [nsfwDirect, nsfwCustom] = await Promise.all([
    db.query(
      `SELECT 1 FROM works WHERE is_nsfw = true AND (cover_url = $1 OR backdrop_url = $1) LIMIT 1`,
      [trimmed],
    ),
    db.query(
      `SELECT 1
       FROM work_states ws
       INNER JOIN works w ON w.id = ws.work_id
       WHERE (w.is_nsfw = true OR COALESCE(ws.custom_nsfw, false) = true)
         AND (ws.custom_cover_url = $1 OR ws.custom_backdrop_url = $1)
       LIMIT 1`,
      [trimmed],
    ),
  ]);
  if (nsfwDirect.rows.length > 0 || nsfwCustom.rows.length > 0) return false;

  if (isVerifiedImageHostUrl(trimmed)) return true;

  const [safeDirect, safeCustom, ownerAvatar] = await Promise.all([
    db.query(
      `SELECT 1 FROM works WHERE is_nsfw = false AND (cover_url = $1 OR backdrop_url = $1) LIMIT 1`,
      [trimmed],
    ),
    db.query(
      `SELECT 1
       FROM work_states ws
       INNER JOIN works w ON w.id = ws.work_id
       WHERE w.is_nsfw = false
         AND COALESCE(ws.custom_nsfw, false) = false
         AND (ws.custom_cover_url = $1 OR ws.custom_backdrop_url = $1)
       LIMIT 1`,
      [trimmed],
    ),
    db.query(
      `SELECT 1 FROM node_config WHERE id = $1 AND avatar_url = $2 LIMIT 1`,
      [OWNER_CONFIG_ID, trimmed],
    ),
  ]);
  return safeDirect.rows.length > 0 || safeCustom.rows.length > 0 || ownerAvatar.rows.length > 0;
}
