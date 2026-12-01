import { getRequestListener } from '@hono/node-server';
import type { Hono } from 'hono';
import { createBlogTemplateApp, type BlogTemplateOptions } from './app.js';

export const DEFAULT_VERCEL_API_BASE_URL = 'https://touched.page';
export const DEFAULT_VERCEL_CACHE_TTL_MS = 30_000;
export const DEFAULT_VERCEL_SWR_MS = 300_000;

function readEnv(name: string): string | undefined {
  return (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name];
}

function parsePositiveSeconds(raw?: string): number | undefined {
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

export function createVercelBlogApp(options: BlogTemplateOptions = {}): Hono {
  const apiUrl =
    options.apiUrl ??
    readEnv('TOUCHED_API_BASE_URL') ??
    readEnv('TOUCHED_API_URL') ??
    DEFAULT_VERCEL_API_BASE_URL;
  const apiKey = options.apiKey ?? readEnv('TOUCHED_API_KEY') ?? '';
  const siteUrl = options.siteUrl ?? readEnv('TOUCHED_SITE_URL') ?? apiUrl;
  const ttlSeconds = parsePositiveSeconds(readEnv('TOUCHED_CACHE_TTL_SECONDS'));
  const cacheTtlMs = options.cacheTtlMs ?? (ttlSeconds !== undefined ? ttlSeconds * 1000 : DEFAULT_VERCEL_CACHE_TTL_MS);
  const staleWhileRevalidateMs = options.staleWhileRevalidateMs ?? DEFAULT_VERCEL_SWR_MS;

  return createBlogTemplateApp({
    ...options,
    apiUrl,
    apiKey,
    siteUrl,
    cacheTtlMs,
    staleWhileRevalidateMs,
  });
}

export function createVercelNodeHandler(app: Hono = createVercelBlogApp()) {
  return getRequestListener(app.fetch);
}
