import { expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { createWebStore } from '../src/persistence.js';

function seedDirtyAvatars(store: ReturnType<typeof createWebStore>) {
  store.studyFor('lin').avatarUrl = store.state.works.frieren.coverUrl;
  store.studyFor('haruka').avatarUrl = 'data:image/svg+xml;charset=utf-8,legacy-work-cover';
  store.state.works.frieren.coverUrl = 'https://example.com/new-work-cover.jpg';
  store.studyFor('claire').avatarUrl = store.state.works.frieren.coverUrl;
  store.studyFor('chen').avatarUrl = 'https://example.com/personal-avatar.jpg';
  store.save();
}

function expectCleanAvatars(store: ReturnType<typeof createWebStore>, path: string) {
  const saved = JSON.parse(readFileSync(path, 'utf8'));
  for (const handle of ['lin', 'haruka', 'claire']) {
    expect(store.studyFor(handle).avatarUrl).toBeUndefined();
    expect(saved.studiesByHandle[handle].avatarUrl).toBeUndefined();
  }
  expect(saved.study.avatarUrl).toBeUndefined();
  expect(store.studyFor('chen').avatarUrl).toBe('https://example.com/personal-avatar.jpg');
}

it('removes persisted demo/current work covers and SVG avatars on file load without changing custom avatars', () => {
  const directory = mkdtempSync('/tmp/opencode/avatar-file-');
  const path = join(directory, 'state.json');
  try {
    seedDirtyAvatars(createWebStore(path));
    expectCleanAvatars(createWebStore(path), path);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
