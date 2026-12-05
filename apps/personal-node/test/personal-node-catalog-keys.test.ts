import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

describe('Personal Node — Encrypted Catalog BYOK Sync (owner_catalog_keys)', () => {
  it('stores AES-256-GCM encrypted catalog keys for owner session, rejects Bearer API key with 403, and excludes from export', async () => {
    const ownerKey = 'tp_live_personal_node_owner_0001_key';
    const node = await createPersonalNode({ dataDir: ':memory:', handle: 'owner', ownerKey });
    try {
      // Unlock owner session cookie
      const unlockRes = await node.app.request('http://127.0.0.1/unlock', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1' },
        body: JSON.stringify({ ownerKey }),
      });
      expect(unlockRes.status).toBe(303);
      const cookie = (unlockRes.headers.get('set-cookie') || '').split(';')[0];
      expect(cookie).toContain('tp_owner=');

      // Bearer OWNER_KEY is rejected on /api/me/catalog-keys (session-only)
      const bearerRes = await node.app.request('http://127.0.0.1/api/me/catalog-keys', {
        headers: { Authorization: `Bearer ${ownerKey}` },
      });
      expect(bearerRes.status).toBe(403);
      expect(await bearerRes.json()).toEqual({ ok: false, error: 'api_key_not_allowed' });

      // PUT via owner cookie encrypts and stores in owner_catalog_keys
      const secret = 'bgm_pn_secret_991';
      const putRes = await node.app.request('http://127.0.0.1/api/me/catalog-keys', {
        method: 'PUT',
        headers: { cookie, origin: 'http://127.0.0.1', 'content-type': 'application/json' },
        body: JSON.stringify({ bangumiToken: secret, tmdbToken: 'tmdb_pn_1' }),
      });
      expect(putRes.status).toBe(200);

      const rawRow = await node.db.queryOne<{ encrypted_payload: string }>(
        `SELECT encrypted_payload FROM owner_catalog_keys WHERE id = 'owner'`,
      );
      expect(rawRow?.encrypted_payload.startsWith('v1.')).toBe(true);
      expect(rawRow?.encrypted_payload).not.toContain(secret);

      // GET decrypts cleanly
      const getRes = await node.app.request('http://127.0.0.1/api/me/catalog-keys', {
        headers: { cookie },
      });
      expect(getRes.status).toBe(200);
      expect(await getRes.json()).toMatchObject({
        ok: true,
        enabled: true,
        keys: { bangumiToken: secret, tmdbToken: 'tmdb_pn_1', omdbKey: '', googleBooksKey: '' },
      });

      // Backup export & /settings HTML never leak plaintext
      const expText = await (
        await node.app.request('http://127.0.0.1/api/me/export.json', { headers: { cookie } })
      ).text();
      expect(expText).not.toContain(secret);
      const settingsHtml = await (
        await node.app.request('http://127.0.0.1/settings', { headers: { cookie } })
      ).text();
      expect(settingsHtml).toContain('data-byok-sync-enabled="true"');
      expect(settingsHtml).not.toContain(secret);

      // DELETE wipes row
      const delRes = await node.app.request('http://127.0.0.1/api/me/catalog-keys', {
        method: 'DELETE',
        headers: { cookie, origin: 'http://127.0.0.1' },
      });
      expect(delRes.status).toBe(200);
      expect(
        await node.db.queryOne(`SELECT id FROM owner_catalog_keys WHERE id = 'owner'`),
      ).toBeNull();
    } finally {
      await node.close();
    }
  });
});
