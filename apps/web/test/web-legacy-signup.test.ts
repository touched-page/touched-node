import { expect, it } from 'vitest';
import { createWebApp } from '../src/index.js';

it('bridges public-email signup to BetterAuth and creates a locked personal study', async () => {
  let requests = 0;
  const authFetch: typeof fetch = async (input, init) => {
    requests++;
    expect(String(input)).toContain('/api/auth/sign-up/email');
    const body = JSON.parse(String(init?.body));
    expect(body.email).toBe('reader@gmail.com');
    expect(body.password).toBe('long-password-123');
    return Response.json({ user: { id: 'verified-auth-reader', name: body.name, email: body.email } }, { headers: { 'set-cookie': 'better-auth.session_token=server-session; Path=/; HttpOnly; SameSite=Lax' } });
  };
  const accountApp = createWebApp({ defaultUserHandle: null, authFetch });
  const post = (email: string) => accountApp.request('/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, handle: 'myreader', displayName: '新读者', password: 'long-password-123' }) });
  const invalid = await post('me@custom.org');
  expect(invalid.status).toBe(400);
  expect(requests).toBe(0);
  const registered = await post('Reader+notes@gmail.com');
  expect(registered.status).toBe(303);
  expect(registered.headers.get('location')).toBe('/@myreader');
  expect(requests).toBe(1);
  const cookie = registered.headers.getSetCookie().find(value => value.startsWith('tp_session_user='))!.split(';')[0];
  const study = await (await accountApp.request('/@myreader', { headers: { cookie } })).text();
  expect(study).toContain('新读者');
  expect(study).not.toContain('已累计活跃');
  expect(study).not.toContain('已累计 0/30 个创作与记录活跃日');
  const settings = await (await accountApp.request('/settings', { headers: { cookie } })).text();
  expect(settings).toContain('尚未解锁公开发布');
  expect(settings).toContain('(0/30)');
  expect(settings).toContain('reader@gmail.com');
  expect(await (await accountApp.request('/articles/art-disco-1')).text()).toContain('library_600x900.jpg');
});
