import { describe, expect, it } from 'vitest';
import { createWebApp, GLOBAL_STUDY_CSS } from '../src/index.js';

describe('Wave 43 Live Hotfixes — Profile Single-Column Timeline & Memory Repo Tier/Work-Edit updatedAt', () => {
  it('centers single-column profile timeline and resets desktop .gh-timeline-meta .rating margin-left', () => {
    expect(GLOBAL_STUDY_CSS).toMatch(/\.gh-home-split\.is-single-col\s+\.gh-footprints-col\s*\{[^}]*max-width:\s*720px;[^}]*margin-inline:\s*auto;/s);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.gh-home-split\.is-single-col\s+\.gh-timeline-rail\s*\{[^}]*max-width:\s*100%;/s);
    expect(GLOBAL_STUDY_CSS).toMatch(/\.gh-timeline-meta\s+\.rating\s*\{[^}]*margin-left:\s*0;/s);
  });

  it('memory repo saveTierBatch and work-edit preserve updatedAt for untouched, reordered, and media/curation-only saves', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    const study = app.store.studyFor('lin');
    const states = study.states.slice(0, 5);
    expect(states.length).toBeGreaterThanOrEqual(5);

    const oldDates = [
      '2025-01-01T00:00:00.000Z',
      '2025-01-02T00:00:00.000Z',
      '2025-01-03T00:00:00.000Z',
      '2025-01-04T00:00:00.000Z',
      '2025-01-05T00:00:00.000Z',
    ];
    states[0].systemList = '5'; states[0].rating = 5; states[0].tierOrder = 0; states[0].updatedAt = oldDates[0];
    states[1].systemList = '5'; states[1].rating = 5; states[1].tierOrder = 1; states[1].updatedAt = oldDates[1];
    states[2].systemList = '4'; states[2].rating = 4; states[2].tierOrder = 0; states[2].updatedAt = oldDates[2];
    states[3].systemList = '4'; states[3].rating = 4; states[3].tierOrder = 1; states[3].updatedAt = oldDates[3];
    states[4].systemList = 'ready'; states[4].rating = undefined; states[4].tierOrder = 0; states[4].updatedAt = oldDates[4];

    const res = await app.request('/@lin/tier-batch', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
      body: JSON.stringify({
        tiers: {
          '5': [states[1].workId, states[0].workId],
          '4': [states[2].workId],
          '3': [states[3].workId],
          '2': [],
          '1': [],
          ready: [states[4].workId],
        },
      }),
    });
    expect(res.status).toBe(200);
    expect(states[0].tierOrder).toBe(1);
    expect(states[1].tierOrder).toBe(0);
    expect(states[0].updatedAt).toBe(oldDates[0]);
    expect(states[1].updatedAt).toBe(oldDates[1]);
    expect(states[2].updatedAt).toBe(oldDates[2]);
    expect(Date.parse(states[3].updatedAt)).toBeGreaterThan(Date.parse(oldDates[3]));
    expect(states[4].updatedAt).toBe(oldDates[4]);

    // Media-only and curation-only edits preserve updatedAt
    const mediaRes = await app.request(`/@lin/works/${encodeURIComponent(states[0].workId)}/edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
      body: JSON.stringify({ activeTab: 'media', customTitle: 'Mem Custom Title' }),
    });
    expect(mediaRes.status).toBe(200);
    expect(states[0].updatedAt).toBe(oldDates[0]);

    const curationRes = await app.request(`/@lin/works/${encodeURIComponent(states[0].workId)}/edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-requested-with': 'fetch' },
      body: JSON.stringify({ activeTab: 'curation', topicTitle: 'Mem Topic' }),
    });
    expect(curationRes.status).toBe(200);
    expect(states[0].updatedAt).toBe(oldDates[0]);
  });
});
