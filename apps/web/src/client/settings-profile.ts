import { renderSettingsProtocolEvents } from './settings-protocol.js';
import { renderSettingsAccountModalsScript } from './settings-account-modals.js';

export function renderSettingsProfileEvents(): string {
  return `${renderSettingsProtocolEvents()}${renderSettingsAccountModalsScript()}
    const resolvePreviewAvatarSrc = (rawUrl) => {
      const trimmed = String(rawUrl || '').trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('/api/proxy/image?')) return trimmed;
      if (!/^https?:\\/\\//i.test(trimmed)) return '';
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
        const href = parsed.toString();
        return /^https?:\\/\\/[^/]*\\.(?:doubanio\\.com|pximg\\.net|hdslb\\.com)\\//i.test(href)
          ? '/api/proxy/image?url=' + encodeURIComponent(href)
          : href;
      } catch (err) {
        console.warn('[touched.page] Invalid avatar preview URL:', err && err.name ? err.name : 'invalid_url');
        return '';
      }
    };
    const syncSettingsAvatarUi = (form) => {
      if (!form) return;
      const input = form.querySelector('[data-settings-avatar-input], input[name="avatarUrl"]');
      if (!input) return;
      const currentVal = String(input.value || '').trim();
      const previewSrc = resolvePreviewAvatarSrc(currentVal);
      form.querySelectorAll('[data-avatar-pick-url]').forEach((btn) => {
        const active = Boolean(currentVal && btn.getAttribute('data-avatar-pick-url') === currentVal);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-selected', active);
      });
      form.querySelectorAll('[data-avatar-pick-reset]').forEach((btn) => {
        const active = !currentVal;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-selected', active);
      });
      document.querySelectorAll('[data-settings-avatar-preview]').forEach((wrap) => {
        const avatarEl = wrap.querySelector('.author-avatar');
        if (!avatarEl) return;
        if (previewSrc) {
          avatarEl.classList.add('has-avatar-img');
          avatarEl.removeAttribute('data-avatar-hue');
          let img = avatarEl.querySelector('img.tp-avatar-img');
          if (!img) {
            avatarEl.textContent = '';
            img = document.createElement('img');
            img.className = 'tp-avatar-img';
            img.setAttribute('referrerpolicy', 'no-referrer');
            img.alt = '';
            avatarEl.appendChild(img);
          }
          if (img.getAttribute('src') !== previewSrc) img.setAttribute('src', previewSrc);
        } else {
          avatarEl.classList.remove('has-avatar-img');
          const hue = wrap.getAttribute('data-avatar-hue') || '0';
          const monogram = wrap.getAttribute('data-avatar-monogram') || 'T';
          avatarEl.setAttribute('data-avatar-hue', hue);
          avatarEl.textContent = monogram;
        }
      });
    };
    const markSettingsDirty = (e) => {
      if (e.target.closest?.('[data-oauth-visibility-toggle], [data-oauth-unbind-trigger], [data-handle-change-trigger], .tp-account-modal')) return;
      const form = e.target.closest?.('[data-settings-profile-form]');
      if (form) {
        form.setAttribute('data-form-dirty', 'true');
        const hint = form.querySelector('[data-settings-dirty-hint]');
        if (hint) hint.hidden = false;
        const mobDot = document.querySelector('[data-settings-mob-dirty-dot]');
        if (mobDot) mobDot.hidden = false;
        if (e.target.matches?.('[data-settings-avatar-input], input[name="avatarUrl"]')) {
          syncSettingsAvatarUi(form);
        }
      }
      const toggleCheck = e.target.closest?.('[data-blog-public-toggle] input[type="checkbox"], [data-node-public-toggle] input[type="checkbox"]');
      if (toggleCheck) {
        const wrap = toggleCheck.closest('[data-blog-public-toggle], [data-node-public-toggle]');
        const pill = wrap?.querySelector('[data-blog-public-status], [data-node-public-status]');
        if (pill) {
          const isPub = Boolean(toggleCheck.checked);
          pill.textContent = isPub ? (toggleCheck.dataset.labelPublic || 'Public') : (toggleCheck.dataset.labelPrivate || 'Private');
          pill.classList.toggle('is-ok', isPub);
        }
      }
    };
    document.addEventListener('input', markSettingsDirty);
    document.addEventListener('change', markSettingsDirty);
    document.addEventListener('click', async (e) => {
      const avatarChip = e.target.closest?.('[data-avatar-pick-url], [data-avatar-pick-reset]');
      if (avatarChip) {
        const form = avatarChip.closest('[data-settings-profile-form]');
        const input = form?.querySelector('[data-settings-avatar-input], input[name="avatarUrl"]');
        if (form && input) {
          const nextUrl = avatarChip.hasAttribute('data-avatar-pick-reset')
            ? ''
            : (avatarChip.getAttribute('data-avatar-pick-url') || '').trim();
          input.value = nextUrl;
          syncSettingsAvatarUi(form);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }
      const oauthToggle = e.target.closest?.('[data-oauth-visibility-toggle]');
      if (oauthToggle) {
        e.preventDefault();
        const provider = oauthToggle.getAttribute('data-provider') || '';
        const providerAccountId = oauthToggle.getAttribute('data-provider-account-id') || '';
        const nextPublic = oauthToggle.getAttribute('aria-checked') !== 'true';
        runOptimisticAction({
          label: 'OAuth visibility toggle',
          url: '/settings/oauth-visibility',
          body: { provider, providerAccountId, isPublic: nextPublic },
          lockEl: oauthToggle,
          lockMode: 'both',
          redirectOn401: false,
          validate: (data) => Boolean(data && data.ok),
          commit: (data) => {
            const confirmed = Boolean(data.isPublic);
            oauthToggle.setAttribute('aria-checked', confirmed ? 'true' : 'false');
            const row = oauthToggle.closest('.tp-oauth-account-row');
            const pill = row?.querySelector('[data-oauth-visibility-status]');
            if (pill) {
              pill.textContent = data.statusLabel || (confirmed ? oauthToggle.dataset.labelPublic : oauthToggle.dataset.labelPrivate) || '';
              pill.classList.toggle('is-ok', confirmed);
            }
            const hiddenNext = document.querySelector('[data-oauth-vis-next="' + provider + '"]');
            if (hiddenNext) hiddenNext.value = confirmed ? 'false' : 'true';
          },
        });
        return;
      }

      const randomBtn = e.target.closest?.('[data-onboarding-random-btn]');
      if (randomBtn) {
        e.preventDefault();
        const adj = ['misty', 'quiet', 'amber', 'cedar', 'mossy', 'lunar', 'velvet', 'linen', 'rainy', 'dusk', 'frost', 'coral', 'ivory', 'still', 'cobalt', 'faint', 'willow', 'harbor', 'silver', 'autumn'];
        const noun = ['lantern', 'notebook', 'sparrow', 'beacon', 'shore', 'pebble', 'meadow', 'window', 'ferry', 'voyager', 'folio', 'echo', 'ridge', 'grove', 'station', 'prism', 'archive', 'compass', 'garden', 'harbor'];
        const zhNames = ['微雨渡口', '琥珀提灯', '静海折页', '苔原长椅', '暮色站台', '旧书窗台', '霜叶书签', '浅蓝灯塔', '雾港旅人', '林间回声', '秋潮手记', '星落石阶', '风铃驿站', '白帆渡影', '晴夜星图'];
        const jaNames = ['雨音灯台', '静かな港', '琥珀の栞', '霧の駅舎', '夕凪ノート', '白樺の窓辺', '蒼い小径', '星降る岬'];
        const koNames = ['잔잔한항구', '호박등불', '안개정거장', '고요한서랍', '비오는창가', '은빛나침반', '가을여백', '숲속메아리'];
        const pickInt = (max) => {
          if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
            const buf = new Uint32Array(1);
            crypto.getRandomValues(buf);
            return buf[0] % max;
          }
          return Math.floor(Math.random() * max);
        };
        const a = adj[pickInt(adj.length)];
        let b = noun[pickInt(noun.length)];
        if (b === a) b = noun[(noun.indexOf(b) + 1) % noun.length];
        const digits = String(100 + pickInt(900));
        const handle = a + '_' + b + '_' + digits;
        const lang = (document.documentElement.lang || 'zh-CN').toLowerCase();
        const displayName = lang.startsWith('ja')
          ? jaNames[pickInt(jaNames.length)]
          : lang.startsWith('ko')
            ? koNames[pickInt(koNames.length)]
            : lang.startsWith('zh')
              ? zhNames[pickInt(zhNames.length)]
              : a.charAt(0).toUpperCase() + a.slice(1) + ' ' + b.charAt(0).toUpperCase() + b.slice(1);
        const handleInput = document.querySelector('[data-onboarding-handle]');
        const nameInput = document.querySelector('[data-onboarding-display-name]');
        if (handleInput) {
          handleInput.value = handle;
          handleInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (nameInput) {
          nameInput.value = displayName;
          nameInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.target?.closest?.('.tp-account-modal')) return;
      const form = document.querySelector('[data-settings-profile-form]');
      if (form && (e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === 's') {
        e.preventDefault();
        if (typeof form.requestSubmit === 'function') form.requestSubmit();
        else form.submit();
      }
    });
    document.addEventListener('submit', (e) => {
      if (e.target.matches?.('[data-settings-profile-form]')) {
        e.target.removeAttribute('data-form-dirty');
        const mobDot = document.querySelector('[data-settings-mob-dirty-dot]');
        if (mobDot) mobDot.hidden = true;
      }
    });
    if (typeof window !== 'undefined') window.addEventListener('beforeunload', (e) => {
      if (document.querySelector('[data-settings-profile-form][data-form-dirty="true"]')) {
        e.preventDefault(); e.returnValue = '';
      }
    });
`;
}
