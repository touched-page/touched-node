/**
 * Pure client-side title/media matching and ranking helpers for the
 * Add Work Studio 1-click "关联已有" destination picker.
 */
export function renderCatalogLinkRankingScript(): string {
  return `    const normalizeWsMediaCat = (raw) => {
      const v = String(raw || '').trim().toLowerCase();
      if (v === 'film' || v === 'screen' || v === 'movie' || v === 'anime' || v === 'tv') return 'screen';
      if (v === 'audio' || v === 'music' || v === 'album') return 'audio';
      if (v === 'game' || v === 'visual_novel' || v === 'vn' || v === 'rpg') return 'game';
      if (v === 'book' || v === 'novel' || v === 'manga') return 'book';
      return '';
    };

    const normTitleCompact = (s) => String(s || '').toLowerCase().replace(/[\\s\\p{P}\\p{S}]+/gu, '');
    const splitTitleTokens = (s) => String(s || '').toLowerCase().split(/[\\s\\p{P}\\p{S}]+/u).filter(Boolean);
    const extractCjkBigrams = (compact) => {
      const cjk = Array.from(compact).filter((ch) => (ch.codePointAt(0) || 0) > 0x2e7f);
      const out = new Set();
      for (let i = 0; i < cjk.length - 1; i += 1) out.add(cjk[i] + cjk[i + 1]);
      return out;
    };

    const scoreTitlePair = (a, b) => {
      const ca = normTitleCompact(a), cb = normTitleCompact(b);
      if (!ca || !cb) return 0;
      if (ca === cb) return 100;
      const shorter = ca.length <= cb.length ? ca : cb;
      const longer = ca.length <= cb.length ? cb : ca;
      const isCjkShort = Array.from(shorter).some((ch) => (ch.codePointAt(0) || 0) > 0x2e7f);
      if ((isCjkShort && shorter.length >= 2) || (!isCjkShort && shorter.length >= 4)) {
        if (longer.includes(shorter)) return longer.startsWith(shorter) ? 80 : 70;
      }
      const ta = splitTitleTokens(a).filter((t) => t.length >= 3 || (t.codePointAt(0) || 0) > 0x2e7f);
      const tbSet = new Set(splitTitleTokens(b).filter((t) => t.length >= 3 || (t.codePointAt(0) || 0) > 0x2e7f));
      let best = 0;
      if (ta.length && tbSet.size) {
        let hits = 0;
        ta.forEach((t) => { if (tbSet.has(t)) hits += 1; });
        if (hits > 0) best = Math.max(best, Math.round(48 * (hits / Math.max(ta.length, tbSet.size)) + Math.min(20, hits * 10)));
      }
      const ba = extractCjkBigrams(ca), bb = extractCjkBigrams(cb);
      if (ba.size && bb.size) {
        let hits = 0;
        ba.forEach((g) => { if (bb.has(g)) hits += 1; });
        if (hits > 0) best = Math.max(best, Math.round(54 * (hits / Math.min(ba.size, bb.size))));
      }
      return best;
    };

    const collectCandidateTitles = (c) => {
      const out = [];
      const push = (v) => { const s = typeof v === 'string' ? v.trim() : ''; if (s && !out.includes(s)) out.push(s); };
      if (!c) return out;
      push(c.title); push(c.primaryTitle); push(c.originalTitle);
      [c.altTitles, c.localizedTitles].forEach((map) => {
        if (map && typeof map === 'object') Object.values(map).forEach((arr) => { if (Array.isArray(arr)) arr.forEach(push); });
      });
      return out;
    };

    const rankLinkTargetsForCandidate = (list, candidate) => {
      const candTitles = collectCandidateTitles(candidate);
      const candCat = normalizeWsMediaCat(candidate?.mediaType || candidate?.category || '');
      const candYear = Number(candidate?.releaseYear) > 0 ? String(candidate.releaseYear) : '';
      const hintPublicId = String(candidate?.relatedWorkHint?.publicId || '').trim();
      const hintWorkId = String(candidate?.relatedWorkHint?.workId || '').trim();
      const matched = [], other = [];
      (list || []).forEach((w, idx) => {
        const wTitles = [w.title, ...(Array.isArray(w.aliases) ? w.aliases : [])].filter(Boolean);
        let titleScore = 0;
        for (const ct of candTitles) {
          for (const wt of wTitles) {
            const sc = scoreTitlePair(ct, wt);
            if (sc > titleScore) titleScore = sc;
          }
        }
        const exactHintMatch = Boolean(w.id && ((hintPublicId && w.id === hintPublicId) || (hintWorkId && w.id === hintWorkId)));
        if (exactHintMatch) titleScore = Math.max(titleScore, 140);
        const workCat = normalizeWsMediaCat(w.category || w.cat || '');
        const mediaMatch = Boolean(candCat && workCat && candCat === workCat);
        const yearMatch = Boolean(candYear && w.year && candYear === w.year);
        const entry = {
          w, idx, titleScore, mediaMatch,
          total: titleScore + (mediaMatch ? 24 : 0) + (yearMatch ? 8 : 0) + (w.inLibrary ? 4 : 0),
        };
        if (titleScore > 0) matched.push(entry);
        else other.push(entry);
      });
      matched.sort((a, b) => (b.total - a.total) || (b.titleScore - a.titleScore) || (a.idx - b.idx));
      other.sort((a, b) => (Number(b.mediaMatch) - Number(a.mediaMatch)) || (Number(b.w.inLibrary) - Number(a.w.inLibrary)) || (a.idx - b.idx));
      return { matched: matched.map((e) => e.w), other: other.map((e) => e.w) };
    };
`;
}
