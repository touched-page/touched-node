import { afterAll, afterEach, vi } from 'vitest';

vi.mock('node:dns/promises', () => {
  const lookup = async (hostname: string) => {
    const clean = hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (clean === 'localhost' || clean.endsWith('.localhost')) {
      return [{ address: '127.0.0.1', family: 4 }];
    }
    return [{ address: '93.184.216.34', family: 4 }];
  };
  return { default: { lookup }, lookup };
});

function resetDomState(): void {
  if (typeof document !== 'undefined') {
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.className = '';
    document.body.removeAttribute('data-theme');
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.clear();
      window.sessionStorage?.clear();
    } catch (error) {
      console.warn('[vitest.setup] Storage cleanup skipped:', error);
    }
  }
}

const AFTER_ALL_RELEASE_KEY = Symbol.for('touched.vitest.afterAllRelease');

async function releaseDanglingTestPools(): Promise<void> {
  const set = (globalThis as Record<symbol, Set<() => Promise<void>> | undefined>)[AFTER_ALL_RELEASE_KEY];
  if (!set || set.size === 0) return;
  await Promise.all([...set].map(fn => fn()));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetDomState();
});

afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetDomState();
  await releaseDanglingTestPools();
});
