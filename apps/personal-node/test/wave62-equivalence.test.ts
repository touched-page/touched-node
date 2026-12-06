import { describe, expect, it } from 'vitest';
import { createPersonalNode } from '../src/index.js';

describe('Wave 62: Personal Node Equivalence Hard-Mutex & Anti-URL Creator Sanitizer', () => {
  it('rejects cross-media and single/album linking & merging with 409 and strips URL-like creators', async () => {
    const node = await createPersonalNode({ dataDir: ':memory:', ownerKey: 'tp_live_wave62_node_test' });
    try {
      const album = await node.repo.captureWork({
        namespace: 'spotify',
        externalId: 'album/7zZ3KwEGtfIyMf0C2IJqdm',
        url: 'https://open.spotify.com/album/7zZ3KwEGtfIyMf0C2IJqdm',
        title: 'One Last Kiss',
        category: 'audio',
        subtype: 'album',
        creatorText: 'https://open.spotify.com/artist/7lbSsjYACZHn1MSDXPxNF2',
        rating: 5,
      });
      const track = await node.repo.captureWork({
        namespace: 'spotify',
        externalId: 'track/5RhWszHMSKzb7KiXk4Ae0M',
        url: 'https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M',
        title: 'One Last Kiss',
        category: 'audio',
        subtype: 'single',
        creatorText: 'Hikaru Utada',
        rating: 5,
      });
      if (!album.ok || !track.ok) throw new Error('Expected captured works');

      // Anti-URL creator sanitizer stripped the artist URL on capture while preserving real artist
      expect(album.work.creatorText).toBe('');
      expect(track.work.creatorText).toBe('Hikaru Utada');

      // Linking single onto album -> 409 audio_single_album_mismatch
      const linkSingle = await node.repo.linkWorkSource('owner', album.work.id, {
        namespace: 'musicbrainz',
        externalId: 'recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3',
        canonicalUrl: 'https://musicbrainz.org/recording/3d5f5b21-c05f-4c7d-8ae2-76b56292f7c3',
        title: 'One Last Kiss',
        category: 'audio',
        subtype: 'single',
      });
      expect(linkSingle).toMatchObject({ ok: false, status: 409, error: 'audio_single_album_mismatch' });

      // Linking Steam game onto audio album -> 409 work_media_mismatch
      const linkGame = await node.repo.linkWorkSource('owner', album.work.id, {
        sourceInput: 'steam:632470',
      });
      expect(linkGame).toMatchObject({ ok: false, status: 409, error: 'work_media_mismatch' });

      // Merging album and track -> 409 audio_single_album_mismatch
      const mergeRes = await node.repo.mutateWorkMerge('owner', album.work.id, {
        kind: 'merge',
        otherWorkId: track.work.id,
        primaryWorkId: album.work.id,
      });
      expect(mergeRes).toMatchObject({ ok: false, status: 409, error: 'audio_single_album_mismatch' });
    } finally {
      await node.close();
    }
  }, 20_000);
});
