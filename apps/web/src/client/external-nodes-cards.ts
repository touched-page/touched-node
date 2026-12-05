import type { ClientScriptConfig } from './index.js';
import { cfgJs, isStaticRuntimeConfig } from './runtime-config.js';

export function renderExternalNodesCardBuilders(config: ClientScriptConfig): string {
  const staticMode = isStaticRuntimeConfig(config);
  const ext = config.i18nStrings.externalNodes;
  const extTxtExpr = staticMode
    ? "new Proxy({}, { get: (_t, k) => TP_CFG.i18nStrings?.externalNodes?.[k] ?? '' })"
    : JSON.stringify(ext);
  const tierNamesExpr = staticMode
    ? 'new Proxy({}, { get: (_t, k) => TP_CFG.tierNames?.[k] })'
    : JSON.stringify(config.tierNames);
  return `      const EXT_TXT = ${extTxtExpr};
      const TIER_NAMES = ${tierNamesExpr};
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const makeSvg = (size, paths) => {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.9');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        paths.forEach(([tag, attrs]) => {
          const el = document.createElementNS(SVG_NS, tag);
          Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
          svg.appendChild(el);
        });
        return svg;
      };
      const makeGlobeIcon = () => makeSvg(11, [
        ['circle', { cx: '12', cy: '12', r: '10' }],
        ['line', { x1: '2', y1: '12', x2: '22', y2: '12' }],
        ['path', { d: 'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z' }],
      ]);
      const makeDirectNodeIcon = () => makeSvg(11, [
        ['circle', { cx: '6', cy: '12', r: '3' }],
        ['circle', { cx: '18', cy: '6', r: '3' }],
        ['circle', { cx: '18', cy: '18', r: '3' }],
        ['line', { x1: '8.7', y1: '10.7', x2: '15.3', y2: '7.3' }],
        ['line', { x1: '8.7', y1: '13.3', x2: '15.3', y2: '16.7' }],
      ]);
      const makeRefreshIcon = () => makeSvg(13, [
        ['polyline', { points: '23 4 23 10 17 10' }],
        ['path', { d: 'M20.49 15a9 9 0 1 1-2.12-9.36L23 10' }],
      ]);
      const makeRemoveIcon = () => makeSvg(13, [
        ['line', { x1: '18', y1: '6', x2: '6', y2: '18' }],
        ['line', { x1: '6', y1: '6', x2: '18', y2: '18' }],
      ]);
      const formatDate = (iso) => {
        const m = /^(\\d{4}-\\d{2}-\\d{2})/.exec(String(iso || '').trim());
        return m ? m[1] : '';
      };
      const cleanTitle = (raw) => String(raw || '').replace(/\\s*\\([^)]*\\)\\s*$/, '').trim() || String(raw || '');
      const formatExtWorkRef = (title) => {
        const s = String(title || '').trim();
        if ((s.startsWith('《') && s.endsWith('》')) || (s.startsWith('『') && s.endsWith('』')) || (s.startsWith('〈') && s.endsWith('〉'))) return s;
        const hl = (document.documentElement.lang || '').toLowerCase();
        if (hl.startsWith('zh')) return '《' + title + '》';
        if (hl.startsWith('ja')) return '『' + title + '』';
        if (hl.startsWith('ko')) return '〈' + title + '〉';
        return title;
      };
      const appendRatedWorkHeadline = (parent, workHref, displayTitle) => {
        const isCjkQuoted = /^(zh|ja|ko)/i.test(document.documentElement.lang || 'zh-CN');
        const tpl = String(EXT_TXT.ratedWork || '将{work}评为');
        const parts = tpl.split('{work}');
        const prefix = parts[0] || '';
        const suffix = parts.length > 1 ? parts.slice(1).join('') : '';
        if (prefix) {
          const sp = document.createElement('span');
          sp.className = 'tp-feed-action-verb is-rated-prefix';
          sp.textContent = prefix;
          parent.appendChild(sp);
        }
        parent.appendChild(makeExtAnchor(workHref, isCjkQuoted ? 'tp-feed-work-link is-cjk-quoted' : 'tp-feed-work-link', formatExtWorkRef(displayTitle)));
        if (suffix) {
          const sp = document.createElement('span');
          sp.className = 'tp-feed-action-verb is-rated-suffix';
          sp.textContent = suffix;
          parent.appendChild(sp);
        }
      };
      const makeExtAnchor = (href, cls, text) => {
        const a = document.createElement('a');
        const safe = tpExternalNodes.sanitizeHttpUrl(href);
        if (safe) a.setAttribute('href', safe);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        if (cls) a.className = cls;
        if (text !== undefined) a.textContent = text;
        return a;
      };
      const formatProfileName = (profile) => (String((profile && profile.displayName) || '').trim() || String((profile && profile.handle) || '').trim()).replace(/^@+/, '').trim();
      const makeAvatar = (profile) => {
        const name = formatProfileName(profile) || 'T';
        const safeAvatar = tpExternalNodes.sanitizeHttpUrl(profile.avatarUrl);
        const safeSpace = tpExternalNodes.sanitizeHttpUrl(profile.spaceUrl);
        const cls = (safeAvatar ? 'author-avatar has-avatar-img' : 'author-avatar') + (safeSpace ? ' tp-avatar-link' : '');
        const el = safeSpace ? makeExtAnchor(safeSpace, cls) : document.createElement('span');
        if (safeSpace) {
          el.setAttribute('aria-label', name);
        } else {
          el.className = cls;
          el.setAttribute('aria-hidden', 'true');
        }
        if (safeAvatar) {
          const img = document.createElement('img');
          img.className = 'tp-avatar-img';
          img.setAttribute('referrerpolicy', 'no-referrer');
          img.setAttribute('loading', 'lazy');
          img.setAttribute('alt', '');
          img.setAttribute('src', safeAvatar);
          el.appendChild(img);
        } else {
          const hue = Array.from(name).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 5;
          el.setAttribute('data-avatar-hue', String(hue));
          el.textContent = (name.charAt(0) || 'T').toUpperCase();
        }
        return el;
      };
      const makeNodeBadge = (profile, isDirect) => {
        const cls = isDirect ? 'badge-mono tp-external-node-badge tp-direct-node-badge' : 'badge-mono tp-external-node-badge';
        const badge = makeExtAnchor(profile.spaceUrl, cls);
        if (isDirect) badge.setAttribute('data-direct-node-badge', '1');
        badge.appendChild(isDirect ? makeDirectNodeIcon() : makeGlobeIcon());
        const txt = document.createElement('span');
        const prefix = isDirect ? (EXT_TXT.directBadgePrefix || EXT_TXT.badgePrefix) : EXT_TXT.badgePrefix;
        txt.textContent = prefix + ' · ' + profile.host;
        badge.appendChild(txt);
        return badge;
      };
      const makeCardMetaRow = (profile, isoDate, leftExtras, rightExtras, isDirect) => {
        const metaRow = document.createElement('div');
        metaRow.className = 'card-meta-row';
        metaRow.appendChild(makeAvatar(profile));
        const metaMain = document.createElement('div');
        metaMain.className = 'tp-card-meta-main';
        const topLine = document.createElement('div');
        topLine.style.cssText = 'display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;';
        const strong = document.createElement('strong');
        const authorLink = makeExtAnchor(profile.spaceUrl, '', formatProfileName(profile));
        authorLink.style.cssText = 'color:var(--tp-ink);font-size:0.9rem;';
        strong.appendChild(authorLink);
        topLine.appendChild(strong);
        (leftExtras || []).forEach((node) => { if (node) topLine.appendChild(node); });
        topLine.appendChild(makeNodeBadge(profile, isDirect));
        (rightExtras || []).forEach((node) => { if (node) topLine.appendChild(node); });
        metaMain.appendChild(topLine);
        const dateSpan = document.createElement('span');
        dateSpan.style.cssText = 'font-size:0.74rem;color:var(--tp-ink-muted);margin-top:0.15rem;';
        dateSpan.textContent = formatDate(isoDate);
        metaMain.appendChild(dateSpan);
        metaRow.appendChild(metaMain);
        return metaRow;
      };
      const buildReviewBodyEl = (rawNote) => {
        const trimmed = String(rawNote || '').trim();
        if (!trimmed) return null;
        const split = typeof splitReviewQuoteAndBodyClient === 'function'
          ? splitReviewQuoteAndBodyClient(trimmed)
          : { quote: trimmed, quoteTruncated: false, body: '' };
        if (!split.quote) return null;
        if (!split.body && !split.quoteTruncated) {
          const p = document.createElement('p');
          p.className = 'tp-review-lead';
          if (typeof renderReviewInlineClient === 'function') p.innerHTML = renderReviewInlineClient(split.quote);
          else p.textContent = split.quote;
          return p;
        }
        const wrap = document.createElement('div');
        wrap.className = split.quoteTruncated ? 'tp-review-card-content is-truncated-lead' : 'tp-review-card-content';
        wrap.setAttribute('data-review-expand-root', '');
        const lead = document.createElement('p');
        lead.className = 'tp-review-lead';
        if (typeof renderReviewInlineClient === 'function') lead.innerHTML = renderReviewInlineClient(split.quote);
        else lead.textContent = split.quote;
        wrap.appendChild(lead);
        const bodyDiv = document.createElement('div');
        const clamped = Boolean(split.quoteTruncated) || (typeof shouldClampStageBodyClient === 'function' && shouldClampStageBodyClient(split.body));
        bodyDiv.className = clamped ? 'impression-body tp-review-card-body is-clamped' : 'impression-body tp-review-card-body';
        bodyDiv.setAttribute('data-review-body', '');
        String(split.body || '').replace(/\\r\\n?/g, '\\n').split(/\\n{2,}/).map((p) => p.trim()).filter(Boolean).forEach((para) => {
          const pEl = document.createElement('p');
          pEl.className = 'tp-review-p';
          if (typeof renderReviewInlineClient === 'function') pEl.innerHTML = renderReviewInlineClient(para);
          else pEl.textContent = para;
          bodyDiv.appendChild(pEl);
        });
        wrap.appendChild(bodyDiv);
        if (clamped) {
          const expandLbl = ${cfgJs(config, "TP_CFG.i18nStrings?.externalNodes?.expandFull || ''", ext.expandFull)};
          const collapseLbl = ${cfgJs(config, "TP_CFG.i18nStrings?.externalNodes?.collapse || ''", ext.collapse)};
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tp-review-expand-btn';
          btn.setAttribute('data-review-expand', '');
          btn.setAttribute('aria-expanded', 'false');
          btn.setAttribute('data-expand-label', expandLbl);
          btn.setAttribute('data-collapse-label', collapseLbl);
          btn.textContent = expandLbl;
          wrap.appendChild(btn);
        }
        return wrap;
      };
      const makeNsfwBadge = () => {
        const badge = document.createElement('span');
        badge.className = 'tp-nsfw-tag';
        badge.setAttribute('data-nsfw-badge', '');
        badge.textContent = 'NSFW';
        return badge;
      };
      const addNsfwCoverVeil = (coverLink) => {
        coverLink.classList.add('tp-nsfw-cover', 'is-nsfw-blurred', 'is-nsfw-compact');
        coverLink.setAttribute('data-nsfw-cover', '1');
        coverLink.setAttribute('data-nsfw-revealed', 'false');
        coverLink.setAttribute('title', ${cfgJs(config, "TP_CFG.i18nStrings?.nsfw?.veilRevealAria || ''", config.i18nStrings.nsfw.veilRevealAria)});
        const veil = document.createElement('span');
        veil.className = 'tp-nsfw-veil';
        veil.setAttribute('data-nsfw-veil', '');
        veil.setAttribute('aria-hidden', 'true');
        const pill = document.createElement('span');
        pill.className = 'tp-nsfw-veil-pill';
        const chip = document.createElement('span');
        chip.className = 'tp-nsfw-reblur-chip';
        chip.setAttribute('data-nsfw-reblur-chip', '');
        chip.setAttribute('aria-hidden', 'true');
        const eye = makeSvg(13, [
          ['path', { d: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z' }],
          ['circle', { cx: '12', cy: '12', r: '3' }],
        ]);
        eye.setAttribute('class', 'tp-nsfw-eye-icon');
        const eyeOff = makeSvg(13, [
          ['path', { d: 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24' }],
          ['line', { x1: '1', y1: '1', x2: '23', y2: '23' }],
        ]);
        eyeOff.setAttribute('class', 'tp-nsfw-eye-icon');
        pill.append(eye, document.createTextNode('NSFW'));
        chip.append(eyeOff, document.createTextNode('NSFW'));
        veil.appendChild(pill);
        coverLink.append(veil, chip);
      };
      const makeReviewCoverEl = (review, workHref, displayTitle, wrapClass) => {
        const safeCover = tpExternalNodes.sanitizeHttpUrl(review.work.coverUrl);
        const isProxyCover = safeCover && /^\\/api\\/(?:proxy\\/image|image-proxy)\\/?$/i.test(new URL(safeCover).pathname);
        if (safeCover && !isProxyCover) {
          const coverLink = makeExtAnchor(workHref, wrapClass);
          coverLink.setAttribute('aria-hidden', 'true');
          const img = document.createElement('img');
          img.setAttribute('referrerpolicy', 'no-referrer');
          img.setAttribute('loading', 'lazy');
          img.setAttribute('alt', '');
          if (review.isNsfw) {
            img.setAttribute('data-no-proxy', '1');
            img.setAttribute('data-nsfw-img', '1');
          }
          img.setAttribute('src', safeCover);
          coverLink.appendChild(img);
          if (review.isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient()) addNsfwCoverVeil(coverLink);
          return coverLink;
        }
        const fb = makeExtAnchor(workHref, wrapClass + ' tp-external-cover-fallback');
        fb.setAttribute('aria-hidden', 'true');
        const cap = document.createElement('span');
        cap.textContent = displayTitle.slice(0, 16);
        fb.appendChild(cap);
        return fb;
      };
      const buildReviewCard = (payload, review, opts) => {
        const isDirect = Boolean(opts && opts.isDirect);
        const profile = payload.profile;
        const densityInfo = typeof estimateDiscoverReviewDensityClient === 'function'
          ? estimateDiscoverReviewDensityClient(review.note)
          : { density: (review.note || '').trim() ? 'full' : 'rating', estimatedLines: 0, hasBody: false };
        const isCompact = densityInfo.density !== 'full';
        const posterVariant = densityInfo.density === 'rating'
          ? 'rating'
          : (!densityInfo.hasBody && densityInfo.estimatedLines <= 1 ? 'compact-1' : 'compact-2');
        const art = document.createElement('article');
        const baseCls = isDirect ? 'study-card tp-external-card tp-direct-node-card' : 'study-card tp-external-card';
        art.className = isCompact
          ? baseCls + ' tp-feed-micro-card tp-compact-end-card is-density-' + posterVariant
          : baseCls + ' tp-steam-review-card';
        art.setAttribute('data-external-node-card', '1');
        if (isDirect) art.setAttribute('data-direct-node-card', '1');
        art.setAttribute('data-external-node-url', payload.fetchedFromUrl);
        art.setAttribute('data-author-handle', (opts && opts.followedHandle) || profile.handle || '');
        art.setAttribute('data-feed-kind', 'review');
        art.setAttribute('data-feed-density', densityInfo.density);
        art.setAttribute('data-feed-lines', String(densityInfo.estimatedLines));
        if (isCompact) art.setAttribute('data-feed-compact', 'true');
        art.setAttribute('data-feed-ts', review.updatedAt);
        const revDay = formatDate(review.updatedAt);
        if (revDay) art.setAttribute('data-feed-day', revDay);
        if (review.rating) art.setAttribute('data-tier', String(review.rating));
        const aliases = Object.values(review.work.titlesI18n || {}).reduce((acc, arr) => acc.concat(arr), []).join(' ');
        if (aliases) art.setAttribute('data-work-aliases', aliases);
        const workHref = review.work.workUrl || profile.spaceUrl;
        const displayTitle = cleanTitle(review.work.title);
        const makeRatingNode = () => {
          if (!(review.rating && review.rating >= 1 && review.rating <= 5)) return null;
          const ratingDiv = document.createElement('div');
          ratingDiv.className = 'rating';
          ratingDiv.setAttribute('data-rating', String(review.rating));
          const scoreSpan = document.createElement('span');
          scoreSpan.className = 'rating-score';
          scoreSpan.setAttribute('data-tier', String(review.rating));
          scoreSpan.textContent = review.tierLabel || TIER_NAMES[String(review.rating)] || String(review.rating);
          ratingDiv.appendChild(scoreSpan);
          return ratingDiv;
        };
        if (isCompact) {
          const outer = document.createElement('div');
          outer.className = 'compact-end';
          const mainCol = document.createElement('div');
          mainCol.className = 'tp-micro-main compact-end-main';
          const headline = document.createElement('div');
          headline.className = 'tp-micro-headline';
          const headlineMain = document.createElement('div');
          headlineMain.className = 'tp-micro-headline-main';
          const av = makeAvatar(profile);
          av.classList.add('tp-micro-avatar');
          headlineMain.appendChild(av);
          const copy = document.createElement('div');
          copy.className = 'tp-micro-copy';
          const strong = document.createElement('strong');
          strong.appendChild(makeExtAnchor(profile.spaceUrl, 'tp-feed-author-link', formatProfileName(profile)));
          copy.appendChild(strong);
          appendRatedWorkHeadline(copy, workHref, displayTitle);
          const rNode = makeRatingNode();
          if (rNode) copy.appendChild(rNode);
          if (review.statusText) {
            const stBadge = document.createElement('span');
            stBadge.className = 'badge-mono badge-accent';
            stBadge.textContent = review.statusText;
            copy.appendChild(stBadge);
          }
          headlineMain.appendChild(copy);
          headline.appendChild(headlineMain);
          mainCol.appendChild(headline);
          const bodyEl = densityInfo.density === 'compact' ? buildReviewBodyEl(review.note) : null;
          if (bodyEl) {
            const revWrap = document.createElement('div');
            revWrap.className = 'compact-end-review';
            revWrap.appendChild(bodyEl);
            mainCol.appendChild(revWrap);
          }
          const foot = document.createElement('div');
          foot.className = 'tp-micro-footer';
          const footLeft = document.createElement('div');
          footLeft.className = 'tp-micro-footer-left';
          const timeEl = document.createElement('time');
          timeEl.className = 'tp-feed-time';
          timeEl.textContent = formatDate(review.updatedAt);
          footLeft.appendChild(timeEl);
          footLeft.appendChild(makeNodeBadge(profile, isDirect));
          foot.appendChild(footLeft);
          mainCol.appendChild(foot);
          outer.appendChild(mainCol);
          outer.appendChild(makeReviewCoverEl(review, workHref, displayTitle, 'tp-micro-poster compact-end-poster'));
          art.appendChild(outer);
          return art;
        }
        const metaRow = document.createElement('div');
        metaRow.className = 'card-meta-row tp-steam-meta-row';
        metaRow.appendChild(makeAvatar(profile));
        const metaMain = document.createElement('div');
        metaMain.className = 'tp-card-meta-main';
        const headlineDiv = document.createElement('div');
        headlineDiv.className = 'tp-feed-card-headline tp-feed-action-headline';
        const authorStrong = document.createElement('strong');
        authorStrong.appendChild(makeExtAnchor(profile.spaceUrl, 'tp-feed-author-link', formatProfileName(profile)));
        headlineDiv.appendChild(authorStrong);
        appendRatedWorkHeadline(headlineDiv, workHref, displayTitle);
        const fullRating = makeRatingNode();
        if (fullRating) headlineDiv.appendChild(fullRating);
        metaMain.appendChild(headlineDiv);
        const sublineDiv = document.createElement('div');
        sublineDiv.className = 'tp-feed-card-subline tp-feed-review-subline';
        const timeEl = document.createElement('time');
        timeEl.className = 'tp-feed-time';
        timeEl.textContent = formatDate(review.updatedAt);
        sublineDiv.appendChild(timeEl);
        sublineDiv.appendChild(makeNodeBadge(profile, isDirect));
        if (review.statusText) {
          const stBadge = document.createElement('span');
          stBadge.className = 'badge-mono badge-accent';
          stBadge.textContent = review.statusText;
          sublineDiv.appendChild(stBadge);
        }
        metaMain.appendChild(sublineDiv);
        metaRow.appendChild(metaMain);
        art.appendChild(metaRow);
        const mediaLayout = document.createElement('div');
        mediaLayout.className = 'feed-media-layout';
        const leftCol = document.createElement('div');
        leftCol.className = 'feed-media-main';
        const bodyEl = buildReviewBodyEl(review.note);
        if (bodyEl) leftCol.appendChild(bodyEl);
        mediaLayout.appendChild(makeReviewCoverEl(review, workHref, displayTitle, 'feed-mini-poster'));
        mediaLayout.appendChild(leftCol);
        art.appendChild(mediaLayout);
        return art;
      };
      const buildPostCard = (payload, post, opts) => {
        const isDirect = Boolean(opts && opts.isDirect);
        const profile = payload.profile;
        const art = document.createElement('article');
        art.className = isDirect ? 'study-card tp-external-card tp-direct-node-card' : 'study-card tp-external-card';
        art.setAttribute('data-external-node-card', '1');
        if (isDirect) art.setAttribute('data-direct-node-card', '1');
        art.setAttribute('data-external-node-url', payload.fetchedFromUrl);
        art.setAttribute('data-author-handle', (opts && opts.followedHandle) || profile.handle || '');
        art.setAttribute('data-feed-kind', 'article');
        art.setAttribute('data-feed-ts', post.publishedAt);
        const postDay = formatDate(post.publishedAt);
        if (postDay) art.setAttribute('data-feed-day', postDay);
        art.appendChild(makeCardMetaRow(profile, post.publishedAt, [], [], isDirect));
        const h3 = document.createElement('h3');
        h3.className = 'serif-heading';
        h3.style.cssText = 'font-size:1.05rem;margin:0.25rem 0 0.3rem;';
        const titleLink = makeExtAnchor(post.url, '', post.title);
        titleLink.style.color = 'var(--tp-ink)';
        h3.appendChild(titleLink);
        if (post.isNsfw && typeof shouldBlurNsfwClient === 'function' && shouldBlurNsfwClient()) h3.append(' ', makeNsfwBadge());
        art.appendChild(h3);
        if (post.summary) {
          const p = document.createElement('p');
          p.className = 'impression-body essay-excerpt-clamp';
          p.style.color = 'var(--tp-ink-secondary)';
          const excerptLink = makeExtAnchor(post.url, 'tp-post-excerpt-link', post.summary.length > 140 ? (post.summary.slice(0, 140).trim() + '…') : post.summary);
          p.appendChild(excerptLink);
          art.appendChild(p);
        }
        const foot = document.createElement('div');
        foot.style.cssText = 'display:flex;align-items:center;justify-content:space-between;font-size:0.76rem;margin-top:0.55rem;';
        const readLink = makeExtAnchor(post.url, '', EXT_TXT.readMore + ' ↗');
        readLink.style.fontWeight = '600';
        foot.appendChild(readLink);
        art.appendChild(foot);
        return art;
      };
`;
}
