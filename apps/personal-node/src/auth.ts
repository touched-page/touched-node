import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Context, Hono, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import {
  renderPageLayout,
  sanitizeSafeRelativePath,
  SlidingWindowRateLimiter,
  type WebAppContext,
} from '@touched/web';

const COOKIE = 'tp_owner';
const COOKIE_AGE = 7 * 24 * 60 * 60;
const LOOPBACK_PEER_RE = /^(?:127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/i;
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '[::1]', '::1', 'localhost']);
const FORWARDED_HEADERS = [
  'forwarded',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'cf-connecting-ip',
];

export interface OwnerAuthOptions {
  ownerKey?: string;
  allowOpenLocalWrite?: boolean;
}

function remoteAddress(c: Context): string | undefined {
  return (c.env as { incoming?: IncomingMessage } | undefined)?.incoming?.socket.remoteAddress;
}

function parseHostnameFromHostHeader(hostHeader?: string): string | null {
  if (!hostHeader) return null;
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']');
    return end > 0 ? trimmed.slice(0, end + 1) : null;
  }
  return trimmed.split(':')[0] || null;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest();

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!
  ));
}

function safeBrowserOrigin(c: Context, publicOrigin: string): boolean {
  if (c.req.header('sec-fetch-site') === 'cross-site') return false;
  const origin = c.req.header('origin');
  return !origin || origin === publicOrigin;
}

export function createOwnerAuth(options: OwnerAuthOptions) {
  const trimmedKey = options.ownerKey?.trim() || '';
  const hasOwnerKey = Boolean(trimmedKey);
  const ownerDigest = hasOwnerKey ? sha256(trimmedKey) : undefined;
  const signingKey = hasOwnerKey
    ? createHmac('sha256', trimmedKey).update('touched.page/personal-node/owner-cookie/v1').digest()
    : randomBytes(32);

  const sign = (exp: string) => createHmac('sha256', signingKey).update(exp).digest('base64url');

  const matchesKey = (input: string) =>
    Boolean(ownerDigest && timingSafeEqual(sha256(input), ownerDigest));

  const hasBearer = (c: Context) => {
    const token = /^Bearer\s+(\S+)$/i.exec((c.req.header('authorization') || '').trim())?.[1];
    return Boolean(token && matchesKey(token));
  };

  const issueCookieValue = () => {
    const exp = String(Math.floor(Date.now() / 1000) + COOKIE_AGE);
    return `${exp}.${sign(exp)}`;
  };

  const isOwner = (c: Context): boolean => {
    if (hasOwnerKey) {
      if (hasBearer(c)) return true;
      const cookie = getCookie(c, COOKIE);
      const parts = /^(\d{1,12})\.([a-zA-Z0-9_-]{43})$/.exec(cookie || '');
      if (!parts || Number(parts[1]) <= Math.floor(Date.now() / 1000)) return false;
      const expected = Buffer.from(sign(parts[1]));
      const actual = Buffer.from(parts[2]);
      return expected.length === actual.length && timingSafeEqual(actual, expected);
    }
    if (options.allowOpenLocalWrite) return true;
    const urlHost = new URL(c.req.url).hostname.toLowerCase();
    const headerHost = parseHostnameFromHostHeader(c.req.header('host'));
    const peer = remoteAddress(c);
    const hostOk = LOOPBACK_HOSTS.has(urlHost) && (!headerHost || LOOPBACK_HOSTS.has(headerHost));
    const peerOk = !peer || LOOPBACK_PEER_RE.test(peer);
    const noProxyHeaders = !FORWARDED_HEADERS.some(name => c.req.header(name) !== undefined);
    return hostOk && peerOk && noProxyHeaders;
  };

  const canMutate = (c: Context, origin: string) =>
    isOwner(c) && (hasBearer(c) || safeBrowserOrigin(c, origin));

  return { hasOwnerKey, isOwner, canMutate, matchesKey, issueCookieValue };
}

export type OwnerAuth = ReturnType<typeof createOwnerAuth>;

interface UnlockCopy {
  title: string;
  keyLabel: string;
  keyPlaceholder: string;
  submitLabel: string;
  backLabel: string;
  readOnlyHint: string;
  invalidKey: string;
  tooManyAttempts: string;
}

function getUnlockCopy(locale: string): UnlockCopy {
  if (locale === 'en') {
    return {
      title: 'Owner Unlock',
      keyLabel: 'Owner Key',
      keyPlaceholder: 'Enter OWNER_KEY',
      submitLabel: 'Unlock Node',
      backLabel: 'Back to Space',
      readOnlyHint: 'This personal node is read-only from remote addresses. Configure OWNER_KEY to unlock remotely.',
      invalidKey: 'Invalid owner key.',
      tooManyAttempts: 'Too many attempts. Please try again later.',
    };
  }
  if (locale === 'ja') {
    return {
      title: 'オーナーロック解除',
      keyLabel: 'オーナーキー',
      keyPlaceholder: 'OWNER_KEY を入力',
      submitLabel: 'ロック解除',
      backLabel: 'スペースに戻る',
      readOnlyHint: 'このアドレスからは閲覧のみ可能です。リモート編集するには OWNER_KEY を設定してください。',
      invalidKey: 'オーナーキーが正しくありません。',
      tooManyAttempts: '試行回数が多すぎます。しばらくしてから再試行してください。',
    };
  }
  if (locale === 'ko') {
    return {
      title: '소유자 잠금 해제',
      keyLabel: '소유자 키',
      keyPlaceholder: 'OWNER_KEY 입력',
      submitLabel: '잠금 해제',
      backLabel: '공간으로 돌아가기',
      readOnlyHint: '현재 주소에서는 읽기 전용입니다. 원격 편집을 사용하려면 OWNER_KEY를 설정하세요.',
      invalidKey: '소유자 키가 올바르지 않습니다.',
      tooManyAttempts: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도하세요.',
    };
  }
  if (locale === 'zh-TW') {
    return {
      title: '主人解鎖',
      keyLabel: '擁有者金鑰',
      keyPlaceholder: '請輸入 OWNER_KEY',
      submitLabel: '解鎖節點',
      backLabel: '返回個人空間',
      readOnlyHint: '目前位址僅供瀏覽。如需遠端編輯，請在伺服器設定 OWNER_KEY。',
      invalidKey: '金鑰不正確。',
      tooManyAttempts: '嘗試次數過多，請稍後再試。',
    };
  }
  return {
    title: '主人解锁',
    keyLabel: '所有者密钥',
    keyPlaceholder: '请输入 OWNER_KEY',
    submitLabel: '解锁节点',
    backLabel: '返回个人空间',
    readOnlyHint: '当前地址仅可浏览。如需远程编辑，请在环境变量中配置 OWNER_KEY。',
    invalidKey: '密钥不正确。',
    tooManyAttempts: '尝试次数过多，请稍后再试。',
  };
}

export function mountUnlockRoutes(app: Hono, ctx: WebAppContext, auth: OwnerAuth) {
  const limiter = new SlidingWindowRateLimiter({ limit: 10, windowMs: 60_000, maxKeys: 1000 });
  const cookieOptions = (c: Context) => ({
    httpOnly: true,
    secure: ctx.publicOrigin(c).startsWith('https:'),
    sameSite: 'Lax' as const,
    path: '/',
  });

  const renderUnlock = async (
    c: Context,
    returnTo: string,
    error?: string,
    status: 200 | 401 | 403 | 429 = 200,
  ) => {
    const display = await ctx.buildDisplayContext();
    const copy = getUnlockCopy(display.locale);
    const lockIcon =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
    const bodyHtml = `<div class="tp-auth-shell" data-personal-node-unlock>
      <div class="tp-settings-header">
        <h1 class="serif-heading" style="font-size:1.4rem;margin:0;display:inline-flex;align-items:center;gap:0.45rem;">${lockIcon}<span>${escapeHtml(copy.title)}</span></h1>
        <div class="tp-settings-header-links">
          <a href="/" class="tp-link-muted">${escapeHtml(copy.backLabel)}</a>
        </div>
      </div>
      ${error ? `<p class="tp-settings-toast is-error" role="alert">${escapeHtml(error)}</p>` : ''}
      ${auth.hasOwnerKey
        ? `<section class="tp-settings-group">
            <form class="tp-settings-form" method="post" action="/unlock" data-unlock-form>
              <input type="hidden" name="returnTo" value="${escapeHtml(returnTo)}" />
              <label class="tp-field-compact">
                <span>${escapeHtml(copy.keyLabel)}</span>
                <input type="password" name="ownerKey" required class="tp-input" placeholder="${escapeHtml(copy.keyPlaceholder)}" autocomplete="current-password" autofocus />
              </label>
              <div class="tp-auth-actions">
                <button type="submit" class="tp-btn-solid" data-unlock-submit>${escapeHtml(copy.submitLabel)}</button>
              </div>
            </form>
          </section>`
        : `<section class="tp-settings-group">
            <p class="tp-oauth-empty-hint">${escapeHtml(copy.readOnlyHint)}</p>
          </section>`}
    </div>`;
    return c.html(
      renderPageLayout({
        title: copy.title,
        locale: display.locale,
        customSpaceTabs: [],
        currentUser: null,
        bodyHtml,
      }),
      status,
    );
  };

  app.get('/unlock', c => {
    const returnTo = sanitizeSafeRelativePath(c.req.query('returnTo')) || '/';
    return auth.isOwner(c) ? c.redirect(returnTo, 302) : renderUnlock(c, returnTo);
  });

  app.post('/unlock', async c => {
    if (!safeBrowserOrigin(c, ctx.publicOrigin(c))) return c.json({ error: 'invalid_origin' }, 403);
    if (!auth.hasOwnerKey) return c.json({ error: 'owner_key_required' }, 401);
    const display = await ctx.buildDisplayContext();
    const copy = getUnlockCopy(display.locale);
    const limit = limiter.check(remoteAddress(c) || 'local');
    if (!limit.allowed) {
      c.header('Retry-After', String(limit.retryAfterSec));
      return renderUnlock(c, '/', copy.tooManyAttempts, 429);
    }
    const body = await ctx.readMutationBody(c);
    const candidate = body.ownerKey ?? body.key;
    const returnTo = sanitizeSafeRelativePath(typeof body.returnTo === 'string' ? body.returnTo : '') || '/';
    if (typeof candidate !== 'string' || !auth.matchesKey(candidate)) {
      return renderUnlock(c, returnTo, copy.invalidKey, 401);
    }
    setCookie(c, COOKIE, auth.issueCookieValue(), { ...cookieOptions(c), maxAge: COOKIE_AGE });
    return c.redirect(returnTo, 303);
  });

  const handleLock = (c: Context) => {
    if (!safeBrowserOrigin(c, ctx.publicOrigin(c))) return c.json({ error: 'invalid_origin' }, 403);
    deleteCookie(c, COOKIE, cookieOptions(c));
    if (c.req.header('accept')?.includes('application/json') || c.req.header('x-requested-with') === 'fetch') {
      return c.json({ ok: true }, 200);
    }
    return c.redirect('/', 303);
  };

  app.post('/unlock/logout', handleLock);
}

export function requireOwner(auth: OwnerAuth, publicOrigin: (c: Context) => string): MiddlewareHandler {
  return async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    if (!auth.isOwner(c)) return c.json({ error: 'owner_key_required' }, 401);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && !auth.canMutate(c, publicOrigin(c))) {
      return c.json({ error: 'invalid_origin' }, 403);
    }
    await next();
  };
}
