import { escapeHtml } from '@touched/widgets';
import type { PublicBinding } from '../data/types.js';
import { deriveNodeSpaceUrl, normalizeExternalNodeUrl } from './node-url.js';

export type PublicDisplayProvider = 'linuxdo' | 'github';

export function isPubliclyDisplayableProvider(provider: string): provider is PublicDisplayProvider {
  return provider === 'linuxdo' || provider === 'github';
}

export function buildPublicBinding(input: {
  provider: string;
  username?: string | null;
  isPublic?: boolean | null;
}): PublicBinding | null {
  if (!input.isPublic) return null;
  if (!isPubliclyDisplayableProvider(input.provider)) return null;
  const cleanUsername = (input.username ?? '').trim().replace(/^@+/, '');
  if (!cleanUsername || /[\s/\\?#]/.test(cleanUsername)) return null;
  const profileUrl =
    input.provider === 'github'
      ? `https://github.com/${encodeURIComponent(cleanUsername)}`
      : `https://linux.do/u/${encodeURIComponent(cleanUsername)}`;
  return {
    provider: input.provider,
    username: cleanUsername,
    profileUrl,
  };
}

export function renderLinuxDoLogoSvg(size = 16, extraClass = ''): string {
  const cls = extraClass ? `tp-linuxdo-logo ${extraClass}` : 'tp-linuxdo-logo';
  return `<svg class="${escapeHtml(cls)}" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none" aria-hidden="true" data-linuxdo-logo="tricolor"><circle class="tp-linuxdo-ring" cx="60" cy="60" r="52" fill="#F0F0F0" stroke="var(--tp-linuxdo-ring, rgba(15, 23, 42, 0.16))" stroke-width="5"/><path d="M17.47 40 A47 47 0 0 1 102.53 40 Z" fill="#1C1C1E"/><path d="M102.53 80 A47 47 0 0 1 17.47 80 Z" fill="#FFB003"/></svg>`;
}

export function renderPublicBindingIconSvg(provider: string): string {
  const attrs =
    'width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  if (provider === 'github') {
    return `<svg ${attrs}><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>`;
  }
  if (provider === 'linuxdo') {
    return renderLinuxDoLogoSvg(14);
  }
  return `<svg ${attrs}><circle cx="12" cy="12" r="9"/><path d="M2.5 12h19"/><path d="M12 3a14 14 0 0 1 3.6 9A14 14 0 0 1 12 21a14 14 0 0 1-3.6-9A14 14 0 0 1 12 3z"/></svg>`;
}

function safePublicHttpUrl(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch (error) {
    console.warn('[touched.page] Skipping invalid public URL:', error instanceof Error ? error.name : 'invalid_url');
    return '';
  }
}

function formatPublicBlogHost(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/+$/, '') : '';
    return `${parsed.host}${path}`;
  } catch (error) {
    console.warn('[touched.page] Fallback blog host format:', error instanceof Error ? error.name : 'invalid_url');
    return url.replace(/^https?:\/\//, '');
  }
}

export function renderPublicProfileLinksHtml(input: {
  blogUrl?: string;
  blogUrlPublic?: boolean;
  nodeUrl?: string;
  nodeUrlPublic?: boolean;
  publicBindings?: PublicBinding[];
}): string {
  const pills: string[] = [];

  for (const binding of input.publicBindings ?? []) {
    if (!isPubliclyDisplayableProvider(binding.provider)) continue;
    const href = safePublicHttpUrl(binding.profileUrl);
    const cleanUser = binding.username.trim().replace(/^@+/, '');
    if (!href || !cleanUser) continue;
    const providerLabel = binding.provider === 'github' ? 'GitHub' : 'Linux.DO';
    pills.push(
      `<a class="np-binding-pill" data-public-binding="${escapeHtml(binding.provider)}" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(`${providerLabel} @${cleanUser}`)}">${renderPublicBindingIconSvg(binding.provider)}<span class="np-binding-provider">${escapeHtml(providerLabel)}</span><span class="np-binding-handle">@${escapeHtml(cleanUser)}</span></a>`,
    );
  }

  const publicBlogHref = input.blogUrlPublic ? safePublicHttpUrl(input.blogUrl) : '';
  if (publicBlogHref) {
    const label = formatPublicBlogHost(publicBlogHref);
    pills.push(
      `<a class="np-binding-pill np-profile-blog" data-public-binding="blog" href="${escapeHtml(publicBlogHref)}" target="_blank" rel="noopener noreferrer">${renderPublicBindingIconSvg('blog')}<span>${escapeHtml(label)}</span><span class="sr-only">${escapeHtml(publicBlogHref)}</span></a>`,
    );
  }

  const validPublicNode = input.nodeUrlPublic && input.nodeUrl ? normalizeExternalNodeUrl(input.nodeUrl) : null;
  const publicNodeSpace = validPublicNode ? deriveNodeSpaceUrl(validPublicNode) : null;
  if (publicNodeSpace && validPublicNode) {
    const host = new URL(validPublicNode).host;
    pills.push(
      `<a class="np-binding-pill np-profile-node" data-public-binding="node" href="${escapeHtml(publicNodeSpace)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(validPublicNode)}">${renderPublicBindingIconSvg('node')}<span>${escapeHtml(host)}</span><span class="sr-only">${escapeHtml(validPublicNode)}</span></a>`,
    );
  }

  if (pills.length === 0) return '';
  return `<div class="np-public-links" data-public-bindings>${pills.join('')}</div>`;
}
