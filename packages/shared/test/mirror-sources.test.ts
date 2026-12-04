import { describe, expect, it } from 'vitest';
import {
  findMirrorFallbackForSource,
  findMirrorRuleByHost,
  isKnownMirrorHost,
  isVerifiedSourceHost,
  isVerifiedSourceUrl,
  matchMirrorSourceUrl,
  MIRROR_SOURCE_RULES,
  resolveCanonicalMirrorUrl,
  VERIFIED_SOURCE_HOSTS,
} from '../src/index.ts';

const CANONICAL_13255 = 'https://erogamescape.dyndns.org/~ap2/ero/toukei_kaiseki/game.php?game=13255';

describe('@touched/shared — declarative mirror source registry', () => {
  it('never adds mirror hosts to VERIFIED_SOURCE_HOSTS / verified host checks', () => {
    expect(MIRROR_SOURCE_RULES.length).toBeGreaterThanOrEqual(1);
    expect(VERIFIED_SOURCE_HOSTS).not.toContain('koko.kyara.top');
    expect(isVerifiedSourceHost('koko.kyara.top')).toBe(false);
    expect(isVerifiedSourceUrl('https://koko.kyara.top/game.php?game=13255')).toBe(false);
    expect(isKnownMirrorHost('koko.kyara.top')).toBe(true);
    expect(isKnownMirrorHost('Koko.Kyara.Top.')).toBe(true);
    expect(isKnownMirrorHost('https://koko.kyara.top/game.php?game=13255')).toBe(true);
    expect(isKnownMirrorHost('https://koko.kyara.top/covers/13255.jpg')).toBe(true);
    expect(isKnownMirrorHost('https://user:pass@koko.kyara.top/game.php?game=13255')).toBe(false);
    expect(isKnownMirrorHost('evil-koko.kyara.top')).toBe(false);
    expect(findMirrorRuleByHost('koko.kyara.top')?.id).toBe('erogamescape-koko-mirror');
  });

  it('matches koko.kyara.top game URLs, strips trailing dots, and rejects credentials or invalid paths/schemes', () => {
    const matched = matchMirrorSourceUrl('http://Koko.Kyara.Top./game.php?foo=1&game=13255#frag');
    expect(matched).toEqual({
      ruleId: 'erogamescape-koko-mirror',
      namespace: 'erogamescape',
      externalId: '13255',
      canonicalUrl: CANONICAL_13255,
      mirrorHost: 'koko.kyara.top',
      mirrorFetchUrl: 'https://koko.kyara.top/game.php?game=13255',
      requiredTitlePattern: /ErogameScape/i,
      mediaTypeHint: 'game',
      subtypeHint: 'visual_novel',
      isAdultNamespace: true,
    });
    expect(resolveCanonicalMirrorUrl('https://koko.kyara.top/game.php?game=13255')).toBe(CANONICAL_13255);
    expect(resolveCanonicalMirrorUrl('https://store.steampowered.com/app/632470/')).toBe('https://store.steampowered.com/app/632470/');

    expect(matchMirrorSourceUrl('https://user:pass@koko.kyara.top/game.php?game=13255')).toBeNull();
    expect(matchMirrorSourceUrl('ftp://koko.kyara.top/game.php?game=13255')).toBeNull();
    expect(matchMirrorSourceUrl('https://koko.kyara.top/brand.php?brand=1')).toBeNull();
    expect(matchMirrorSourceUrl('https://koko.kyara.top/game.php?game=13255abc')).toBeNull();
    expect(matchMirrorSourceUrl('not a url')).toBeNull();
  });

  it('builds mirror fallback metadata from official namespace + externalId', () => {
    expect(findMirrorFallbackForSource('erogamescape', '13255')).toEqual({
      ruleId: 'erogamescape-koko-mirror',
      namespace: 'erogamescape',
      externalId: '13255',
      canonicalUrl: CANONICAL_13255,
      mirrorHost: 'koko.kyara.top',
      mirrorFetchUrl: 'https://koko.kyara.top/game.php?game=13255',
      requiredTitlePattern: /ErogameScape/i,
    });
    expect(findMirrorFallbackForSource('erogamescape', 'not-digits')).toBeNull();
    expect(findMirrorFallbackForSource('steam', '632470')).toBeNull();
  });
});
