import { escapeHtml, type WorkCategory } from '@touched/widgets';
import { t } from '../i18n.js';

export interface AudioPreviewSourceLike {
  namespace?: string | null;
  externalId?: string | null;
  canonicalUrl?: string | null;
}

export interface ParsedAudioPreviewSources {
  appleMusic?: { kind: 'song' | 'album'; id: string };
  applePodcastId?: string;
  spotify?: { kind: 'track' | 'album' | 'episode' | 'show'; id: string };
  netease?: { kind: 'song' | 'album'; id: string };
  podcastRssUrl?: string;
  podcastFallbackUrl?: string;
}

export interface AudioPreviewConfig extends ParsedAudioPreviewSources {
  workId: string;
  title: string;
  primaryTitle?: string;
  creator?: string;
  subtype?: string;
  isPodcast: boolean;
}

const APPLE_ID_RE = /^(\d{4,16})$/;
const APPLE_SONG_ID_RE = /^song\/(\d{4,16})$/i;
const SPOTIFY_EXT_RE = /^(track|album|episode|show)\/([A-Za-z0-9]{10,32})$/;
const SPOTIFY_ID_ONLY_RE = /^[A-Za-z0-9]{10,32}$/;
const NETEASE_EXT_RE = /^(song|album)\/(\d{1,16})$/i;
const NETEASE_ID_ONLY_RE = /^\d{1,16}$/;

export function sanitizeAudioHttpsUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return undefined;
    return parsed.href;
  } catch (error) {
    console.warn('[touched.page] Invalid audio URL ignored:', error);
    return undefined;
  }
}

export function buildSpotifyEmbedUrl(
  kind: string,
  id: string,
  theme: 'dark' | 'light' = 'dark',
): string | null {
  if (kind !== 'track' && kind !== 'album' && kind !== 'episode' && kind !== 'show') return null;
  if (!SPOTIFY_ID_ONLY_RE.test(id)) return null;
  const suffix = theme === 'light' ? 'utm_source=generator' : 'utm_source=generator&theme=0';
  return `https://open.spotify.com/embed/${kind}/${id}?${suffix}`;
}

export function buildNeteaseEmbedUrl(kind: string, id: string): string | null {
  if (kind !== 'song' && kind !== 'album') return null;
  if (!NETEASE_ID_ONLY_RE.test(id)) return null;
  const typeParam = kind === 'album' ? '1' : '2';
  const heightParam = kind === 'album' ? '90' : '66';
  return `https://music.163.com/outchain/player?type=${typeParam}&id=${id}&auto=0&height=${heightParam}`;
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      return cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    });
}

/** Extracts the first HTTPS audio enclosure and optional episode title from a Podcast RSS/Atom XML document. */
export function parsePodcastRssFirstAudio(xml: string): { title: string; audioUrl: string } | null {
  if (!xml || typeof xml !== 'string') return null;
  const itemMatch = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/i.exec(xml);
  const block = itemMatch ? itemMatch[1] : xml;
  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(block);
  const title = titleMatch
    ? decodeXmlEntities(titleMatch[1]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)
    : '';
  const encRe = /<enclosure\b([^>]*?)\/?>/gi;
  let match: RegExpExecArray | null;
  let fallbackUrl = '';
  while ((match = encRe.exec(block)) !== null) {
    const attrs = match[1];
    const urlMatch = /\burl\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
    const typeMatch = /\btype\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(attrs);
    const rawUrl = decodeXmlEntities(urlMatch?.[1] ?? urlMatch?.[2] ?? '').trim();
    const safeUrl = sanitizeAudioHttpsUrl(rawUrl);
    if (!safeUrl) continue;
    const mime = (typeMatch?.[1] ?? typeMatch?.[2] ?? '').trim().toLowerCase();
    if (mime.startsWith('audio/') || /\.(?:mp3|m4a|aac|ogg|opus|wav)(?:$|[?#])/i.test(safeUrl)) {
      return { title, audioUrl: safeUrl };
    }
    if (!fallbackUrl) fallbackUrl = safeUrl;
  }
  return fallbackUrl ? { title, audioUrl: fallbackUrl } : null;
}

export function parseAudioPreviewSources(
  sourceRefs: readonly AudioPreviewSourceLike[] | null | undefined,
): ParsedAudioPreviewSources {
  const out: ParsedAudioPreviewSources = {};
  let xiaoyuzhouUrl: string | undefined;
  let firstHttpsUrl: string | undefined;

  for (const sr of sourceRefs ?? []) {
    const ns = (sr.namespace ?? '').trim().toLowerCase();
    const ext = (sr.externalId ?? '').trim();
    const safeUrl = sanitizeAudioHttpsUrl(sr.canonicalUrl);
    if (safeUrl && !firstHttpsUrl) firstHttpsUrl = safeUrl;

    if (!out.appleMusic && (ns === 'applemusic' || (safeUrl && /(?:music|itunes)\.apple\.com/i.test(safeUrl)))) {
      const songM = APPLE_SONG_ID_RE.exec(ext);
      if (songM) {
        out.appleMusic = { kind: 'song', id: songM[1] };
      } else if (APPLE_ID_RE.test(ext)) {
        out.appleMusic = { kind: 'album', id: ext };
      } else if (safeUrl) {
        const parsed = new URL(safeUrl);
        const pathSong = /^\/(?:[a-z]{2}\/)?song\/(?:[^/]+\/)?(\d{4,16})/i.exec(parsed.pathname);
        const trackI = parsed.searchParams.get('i') ?? '';
        const pathAlbum = /^\/(?:[a-z]{2}\/)?album\/(?:[^/]+\/)?(\d{4,16})/i.exec(parsed.pathname);
        if (pathSong) out.appleMusic = { kind: 'song', id: pathSong[1] };
        else if (pathAlbum && APPLE_ID_RE.test(trackI)) out.appleMusic = { kind: 'song', id: trackI };
        else if (pathAlbum) out.appleMusic = { kind: 'album', id: pathAlbum[1] };
      }
    }

    if (!out.applePodcastId && (ns === 'applepodcasts' || (safeUrl && /podcasts\.apple\.com/i.test(safeUrl)))) {
      if (APPLE_ID_RE.test(ext)) {
        out.applePodcastId = ext;
      } else if (safeUrl) {
        const podM = /\/id(\d{4,16})(?:[/?#]|$)/i.exec(safeUrl);
        if (podM) out.applePodcastId = podM[1];
      }
      if (safeUrl && !out.podcastFallbackUrl) out.podcastFallbackUrl = safeUrl;
    }

    if (!out.spotify && (ns === 'spotify' || (safeUrl && /open\.spotify\.com/i.test(safeUrl)))) {
      const spM = SPOTIFY_EXT_RE.exec(ext);
      if (spM) {
        out.spotify = { kind: spM[1] as 'track' | 'album' | 'episode' | 'show', id: spM[2] };
      } else if (safeUrl) {
        const urlM = /\/(?:intl-[a-z-]+\/)?(track|album|episode|show)\/([A-Za-z0-9]{10,32})(?:[/?#]|$)/.exec(safeUrl);
        if (urlM) out.spotify = { kind: urlM[1] as 'track' | 'album' | 'episode' | 'show', id: urlM[2] };
      }
    }

    if (!out.netease && (ns === 'netease' || (safeUrl && /music\.163\.com/i.test(safeUrl)))) {
      const neM = NETEASE_EXT_RE.exec(ext);
      if (neM) {
        out.netease = { kind: neM[1].toLowerCase() as 'song' | 'album', id: neM[2] };
      } else if (safeUrl) {
        const parsed = new URL(safeUrl);
        const q = parsed.hash.includes('?') ? parsed.hash.split('?')[1] : parsed.search.slice(1);
        const kind = (/#\/(album|song)\b/i.exec(parsed.hash)?.[1] ?? /^\/(album|song)\b/i.exec(parsed.pathname)?.[1])?.toLowerCase();
        const idVal = new URLSearchParams(q).get('id') ?? '';
        if ((kind === 'song' || kind === 'album') && NETEASE_ID_ONLY_RE.test(idVal)) {
          out.netease = { kind, id: idVal };
        }
      }
    }

    if (!out.podcastRssUrl && ns === 'podcast_rss' && safeUrl) {
      out.podcastRssUrl = safeUrl;
    }
    if (!xiaoyuzhouUrl && ns === 'xiaoyuzhou' && safeUrl) {
      xiaoyuzhouUrl = safeUrl;
    }
  }

  if (!out.podcastFallbackUrl) {
    out.podcastFallbackUrl =
      (out.applePodcastId ? `https://podcasts.apple.com/podcast/id${out.applePodcastId}` : undefined)
      || xiaoyuzhouUrl
      || (out.spotify && (out.spotify.kind === 'show' || out.spotify.kind === 'episode')
        ? `https://open.spotify.com/${out.spotify.kind}/${out.spotify.id}`
        : undefined)
      || out.podcastRssUrl
      || firstHttpsUrl;
  }

  return out;
}

export interface BuildAudioPreviewInput {
  workId: string;
  category: WorkCategory | string;
  subtype?: string | null;
  title: string;
  primaryTitle?: string | null;
  creator?: string | null;
  sourceRefs?: readonly AudioPreviewSourceLike[] | null;
}

export function buildAudioPreviewConfig(input: BuildAudioPreviewInput): AudioPreviewConfig | null {
  if (input.category !== 'audio') return null;
  const parsed = parseAudioPreviewSources(input.sourceRefs);
  const subtype = (input.subtype ?? '').trim().toLowerCase() || undefined;
  const isPodcast = Boolean(
    subtype === 'podcast'
    || parsed.applePodcastId
    || parsed.podcastRssUrl
    || parsed.spotify?.kind === 'show'
    || parsed.spotify?.kind === 'episode',
  );
  const cleanTitle = input.title.trim();
  const cleanPrimary = (input.primaryTitle ?? '').trim();
  const cleanCreator = (input.creator ?? '').trim();
  return {
    workId: input.workId,
    title: cleanTitle,
    ...(cleanPrimary && cleanPrimary !== cleanTitle ? { primaryTitle: cleanPrimary } : {}),
    ...(cleanCreator ? { creator: cleanCreator } : {}),
    ...(subtype ? { subtype } : {}),
    isPodcast,
    ...(parsed.appleMusic ? { appleMusic: parsed.appleMusic } : {}),
    ...(parsed.applePodcastId ? { applePodcastId: parsed.applePodcastId } : {}),
    ...(parsed.spotify ? { spotify: parsed.spotify } : {}),
    ...(parsed.netease ? { netease: parsed.netease } : {}),
    ...(parsed.podcastRssUrl ? { podcastRssUrl: parsed.podcastRssUrl } : {}),
    ...(isPodcast && parsed.podcastFallbackUrl ? { podcastFallbackUrl: parsed.podcastFallbackUrl } : {}),
  };
}

const PLAY_ICON_SVG =
  '<svg class="tp-ap-svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
const CHEVRON_ICON_SVG =
  '<svg class="tp-ap-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
const LIST_ICON_SVG =
  '<svg class="tp-ap-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>';

export function renderWorkAudioPreviewHtml(
  input: BuildAudioPreviewInput & { surface?: 'work' | 'stage' },
): string {
  const cfg = buildAudioPreviewConfig(input);
  if (!cfg) return '';
  const surface = input.surface ?? 'work';
  const startLabel = cfg.isPodcast ? t('audioPreview.playPodcast') : t('audioPreview.play30s');
  const embedBtns = [
    cfg.spotify
      ? `<button type="button" class="tp-ap-pill tp-ap-embed-btn" data-ap-embed-toggle="spotify" aria-expanded="false"><span>${escapeHtml(t('audioPreview.spotifyEmbed'))}</span>${CHEVRON_ICON_SVG}</button>`
      : '',
    cfg.netease
      ? `<button type="button" class="tp-ap-pill tp-ap-embed-btn" data-ap-embed-toggle="netease" aria-expanded="false"><span>${escapeHtml(t('audioPreview.neteaseEmbed'))}</span>${CHEVRON_ICON_SVG}</button>`
      : '',
  ].filter(Boolean).join('');

  return `<div class="tp-audio-preview is-surface-${surface}" data-audio-preview data-audio-config="${escapeHtml(JSON.stringify(cfg))}" role="region" aria-label="${escapeHtml(t('audioPreview.regionAria'))}">
  <div class="tp-ap-bar" data-ap-bar hidden>
    <div class="tp-ap-track-caption" data-ap-caption hidden></div>
    <div class="tp-ap-controls">
      <button type="button" class="tp-ap-icon-btn" data-ap-toggle aria-label="${escapeHtml(t('audioPreview.playAria'))}" title="${escapeHtml(t('audioPreview.playAria'))}">${PLAY_ICON_SVG}</button>
      <div class="tp-ap-scrub" data-ap-scrub role="slider" tabindex="0" aria-label="${escapeHtml(t('audioPreview.scrubAria'))}" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0"><div class="tp-ap-scrub-track"><div class="tp-ap-scrub-fill" data-ap-scrub-fill></div></div></div>
      <span class="tp-ap-time" data-ap-time>0:00 / 0:30</span>
    </div>
  </div>
  <div class="tp-ap-actions" data-ap-actions>
    <button type="button" class="tp-ap-pill tp-ap-start-btn" data-ap-start>${PLAY_ICON_SVG}<span data-ap-start-label>${escapeHtml(startLabel)}</span></button>
    <button type="button" class="tp-ap-pill tp-ap-tracks-btn" data-ap-tracks-toggle aria-expanded="false" hidden>${LIST_ICON_SVG}<span data-ap-tracks-label></span>${CHEVRON_ICON_SVG}</button>
    ${embedBtns}
  </div>
  <div class="tp-ap-status" data-ap-status role="status" hidden></div>
  <div class="tp-ap-tracklist" data-ap-tracklist hidden></div>
  <div class="tp-ap-embed-slot" data-ap-embed-slot hidden></div>
</div>`;
}

export function renderStageAudioPreviewSlotHtml(input: BuildAudioPreviewInput): string {
  const inner = renderWorkAudioPreviewHtml({ ...input, surface: 'stage' });
  return `<div id="pn-stage-audio-preview" class="pn-stage-audio-slot"${inner ? '' : ' hidden'}>${inner}</div>`;
}

export function renderSidebarAudioPreviewAttr(input: BuildAudioPreviewInput): string {
  const cfg = buildAudioPreviewConfig(input);
  return cfg ? ` data-pn-audio-preview="${escapeHtml(JSON.stringify(cfg))}"` : '';
}
