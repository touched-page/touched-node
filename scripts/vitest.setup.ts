import vm from 'node:vm';
import { Document, HTMLLinkElement, HTMLScriptElement } from 'happy-dom';
import { afterAll, afterEach, vi } from 'vitest';

type AppAssetsProvider = { getAppJs: () => string; getAppJsPath: () => string };
const APP_ASSETS_PROVIDER_KEY = Symbol.for('touched.appAssetsProvider');
const BRIDGE_INSTALLED_KEY = Symbol.for('touched.happyDomAssetBridgeInstalled');
const APP_CSS_RE = /\/assets\/app\.[0-9a-f]{12}\.css(?=["'\s>]|$)/;
const APP_JS_RE = /\/assets\/app\.[0-9a-f]{12}\.js(?=["'\s>]|$)/;
const SKIP_FETCH_SCRIPT_RE = /^(?:\/assets\/app\.[0-9a-f]{12}\.js|\/widgets\.js)$/;

function installHappyDomAppAssetBridge(): void {
  const g = globalThis as Record<symbol, unknown>;
  if (g[BRIDGE_INSTALLED_KEY]) return;
  g[BRIDGE_INSTALLED_KEY] = true;
  let cachedScript: vm.Script | null = null;
  let cachedScriptPath = '';
  const bootedWindows = new WeakSet<object>();
  const getCompiledAppScript = (): vm.Script | null => {
    const provider = g[APP_ASSETS_PROVIDER_KEY] as AppAssetsProvider | undefined;
    if (!provider) return null;
    const path = provider.getAppJsPath();
    if (!cachedScript || cachedScriptPath !== path) {
      cachedScript = new vm.Script(provider.getAppJs(), { filename: path });
      cachedScriptPath = path;
    }
    return cachedScript;
  };
  const linkConnectSym = Object.getOwnPropertySymbols(HTMLLinkElement.prototype).find(s => s.description === 'connectedToDocument');
  if (linkConnectSym) {
    const proto = HTMLLinkElement.prototype as unknown as Record<symbol, (this: HTMLLinkElement) => void>;
    const origLinkConnect = proto[linkConnectSym];
    if (typeof origLinkConnect === 'function') {
      proto[linkConnectSym] = function (this: HTMLLinkElement) {
        const href = this.getAttribute('href') || '';
        const settings = (this.ownerDocument?.defaultView as { happyDOM?: { settings?: { disableCSSFileLoading?: boolean } } } | null)?.happyDOM?.settings;
        if (settings && APP_CSS_RE.test(href)) {
          const prev = settings.disableCSSFileLoading;
          settings.disableCSSFileLoading = true;
          try { return origLinkConnect.call(this); } finally { settings.disableCSSFileLoading = prev; }
        }
        return origLinkConnect.call(this);
      };
    }
  }
  const scriptConnectSym = Object.getOwnPropertySymbols(HTMLScriptElement.prototype).find(s => s.description === 'connectedToDocument');
  if (scriptConnectSym) {
    const proto = HTMLScriptElement.prototype as unknown as Record<symbol, (this: HTMLScriptElement) => void>;
    const origScriptConnect = proto[scriptConnectSym];
    if (typeof origScriptConnect === 'function') {
      proto[scriptConnectSym] = function (this: HTMLScriptElement) {
        const src = this.getAttribute('src') || '';
        const settings = (this.ownerDocument?.defaultView as { happyDOM?: { settings?: { disableJavaScriptFileLoading?: boolean } } } | null)?.happyDOM?.settings;
        if (settings && SKIP_FETCH_SCRIPT_RE.test(src)) {
          const prev = settings.disableJavaScriptFileLoading;
          settings.disableJavaScriptFileLoading = true;
          try { return origScriptConnect.call(this); } finally { settings.disableJavaScriptFileLoading = prev; }
        }
        return origScriptConnect.call(this);
      };
    }
  }
  const origWrite = Document.prototype.write;
  Document.prototype.write = function (this: Document, ...args: string[]) {
    const html = args.join('');
    const win = this.defaultView as (vm.Context & { happyDOM?: { settings?: { disableCSSFileLoading?: boolean; disableJavaScriptFileLoading?: boolean; disableJavaScriptEvaluation?: boolean } } }) | null;
    const hasAppAsset = APP_CSS_RE.test(html) || APP_JS_RE.test(html);
    const settings = win?.happyDOM?.settings;
    const prevCss = settings?.disableCSSFileLoading;
    const prevJsFile = settings?.disableJavaScriptFileLoading;
    if (hasAppAsset && settings) {
      settings.disableCSSFileLoading = true;
      settings.disableJavaScriptFileLoading = true;
    }
    let result: unknown;
    try { result = origWrite.apply(this, args); } finally {
      if (hasAppAsset && settings) {
        settings.disableCSSFileLoading = prevCss;
        settings.disableJavaScriptFileLoading = prevJsFile;
      }
    }
    if (win && APP_JS_RE.test(html) && !settings?.disableJavaScriptEvaluation && !bootedWindows.has(win)) {
      const compiled = getCompiledAppScript();
      if (compiled) { bootedWindows.add(win); compiled.runInContext(win); }
    }
    return result as void;
  };
}

installHappyDomAppAssetBridge();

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
