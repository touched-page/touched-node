import { describe, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { createWebApp } from '../src/index.js';
import { GLOBAL_STUDY_CSS } from '../src/layout.js';
import { renderCommentsWriter } from '../src/client/comments-writer.js';
import { renderUserAvatarHtml, withDisplayContext } from '../src/i18n.js';

type HappyButton = { click(): void; textContent: string | null };
type HappyTextarea = {
  value: string;
  style: { height: string };
  scrollHeight: number;
  dispatchEvent(ev: Event): boolean;
};

describe('Option B article comments redesign & avatar halo fix', () => {
  it('omits data-avatar-hue and applies has-avatar-img when avatarUrl exists, keeping gradient hue only for text monograms', () => {
    const withImg = withDisplayContext({ locale: 'zh-CN', avatars: { lin: 'https://example.com/lin.png' } }, () =>
      renderUserAvatarHtml({ handle: 'lin', name: '林深', className: 'author-avatar tp-comment-avatar' }),
    );
    expect(withImg).toContain('has-avatar-img');
    expect(withImg).toContain('<img class="tp-avatar-img"');
    expect(withImg).not.toContain('data-avatar-hue=');

    const monogramOnly = withDisplayContext({ locale: 'zh-CN', avatars: {} }, () =>
      renderUserAvatarHtml({ handle: 'guest', name: '访客', className: 'author-avatar tp-comment-avatar' }),
    );
    expect(monogramOnly).not.toContain('has-avatar-img');
    expect(monogramOnly).not.toContain('<img');
    expect(monogramOnly).toMatch(/data-avatar-hue="[0-4]"/);
  });

  it('defines Option B borderless soft-tinted nested container, uniform ghost actions, avatar :has(img) reset, and integrated composer CSS', () => {
    expect(GLOBAL_STUDY_CSS).toContain('.author-avatar:has(img)');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-avatar:has(img)');
    expect(GLOBAL_STUDY_CSS).toContain('background: transparent; border: 1px solid var(--tp-border); box-shadow: none;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-row { display: flex; gap: 0.65rem; align-items: flex-start;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-avatar { width: 28px; height: 28px; min-width: 28px; flex: 0 0 28px;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-article-comment-item.is-child-comment .tp-comment-avatar { width: 22px; height: 22px; min-width: 22px; flex: 0 0 22px;');
    expect(GLOBAL_STUDY_CSS).toContain('margin-left: calc(28px + 0.65rem); padding: 0.65rem 0.75rem; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: none;');
    expect(GLOBAL_STUDY_CSS).toContain('html[data-theme="light"] .tp-comment-children { background: rgba(15, 23, 42, 0.035); }');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-children { margin-left: 2.1rem;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-actions-row .comment-action-btn {');
    expect(GLOBAL_STUDY_CSS).toContain('height: var(--tp-ctrl-xs); min-height: var(--tp-ctrl-xs);');
    expect(GLOBAL_STUDY_CSS).toContain('background: transparent; border: none;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-comment-composer-box { display: flex; flex-direction: column;');
    expect(GLOBAL_STUDY_CSS).toContain('resize: none !important;');
    expect(GLOBAL_STUDY_CSS).toContain('.tp-article-reply-form.is-inline-mounted { margin: 0.48rem 0 0.2rem; padding: 0; border-radius: 0; background: transparent; border: none; }');
  });

  it('renders SSR Option B 2-column rows, right-aligned subtle floor, unified zh-CN 回复 wording, and integrated composer', async () => {
    const app = createWebApp({ defaultUserHandle: 'lin', allowLiveFetch: false });
    app.store.studyFor('lin').avatarUrl = 'https://example.com/lin-photo.jpg';
    const art = app.store.studyFor('lin').articles[0];
    art.allowComments = true;
    art.comments = [
      { id: 'c1', authorHandle: 'lin', authorName: '林深', content: '顶楼观点。', createdAt: '2026-11-30 10:00' },
      { id: 'c2', authorHandle: 'haruka', authorName: '遥', content: '认同这一点。', pid: 'c1', rid: 'c1', createdAt: '2026-11-30 10:05' },
      { id: 'c3', authorHandle: 'lin', authorName: '林深', content: '补充一句细节。', pid: 'c2', rid: 'c1', createdAt: '2026-11-30 10:10' },
    ];

    const html = await (await app.request(`/articles/${art.id}?tab=comments&hl=zh-CN`)).text();
    const window = new Window({ url: `https://touched.page/articles/${art.id}?tab=comments&hl=zh-CN` });
    try {
      window.document.write(html);
      const section = window.document.querySelector('#comments.tp-article-comments-section')!;
      expect(section).not.toBeNull();
      // Unified Chinese wording: 回复 everywhere inside comments section, zero 回应 mixing
      expect(section.querySelector('h2')?.textContent).toContain('回复');
      expect(section.querySelector('h2')?.textContent).not.toContain('回应');
      expect(section.querySelector('textarea[name="content"]')?.getAttribute('placeholder')).toBe('写下回复…');

      // Integrated composer structure
      const composerBox = section.querySelector('.tp-article-reply-form .tp-comment-composer-box')!;
      expect(composerBox).not.toBeNull();
      expect(composerBox.querySelector('.tp-comment-composer-tools .tp-comment-md-toolbar')).not.toBeNull();
      expect(composerBox.querySelector('.tp-comment-composer-tools .tp-comment-mode-switch')).toBeNull();
      expect(composerBox.querySelector('.tp-article-reply-bar .tp-comment-mode-switch')).not.toBeNull();
      expect(composerBox.querySelector('[data-comment-mode="live"]')?.textContent?.trim()).toBe('富文本');
      expect(composerBox.querySelector('[data-comment-mode="markdown"]')?.textContent?.trim()).toBe('Markdown');
      expect(composerBox.querySelector('[data-comment-live-stage]')).not.toBeNull();
      expect(composerBox.querySelector('textarea[name="content"].tp-article-reply-textarea')).not.toBeNull();
      const sendBtn = composerBox.querySelector('.tp-article-reply-bar button[type="submit"]')!;
      expect(sendBtn.classList.contains('tp-btn-solid')).toBe(true);
      expect(sendBtn.classList.contains('tp-btn-sm')).toBe(true);

      // Top-level comment #1: image avatar without hue, 2-column row, author first, right-aligned #1, uniform ghost actions
      const rootItem = section.querySelector('[data-comment-item="c1"]')!;
      const rootRow = Array.from(rootItem.children).find(el => el.classList.contains('tp-comment-row'))!;
      const rootAvatar = Array.from(rootRow.children).find(el => el.classList.contains('tp-comment-avatar'))!;
      expect(rootAvatar.classList.contains('has-avatar-img')).toBe(true);
      expect(rootAvatar.hasAttribute('data-avatar-hue')).toBe(false);
      expect(rootAvatar.querySelector('img.tp-avatar-img')).not.toBeNull();

      const rootBody = Array.from(rootRow.children).find(el => el.classList.contains('tp-comment-body'))!;
      const rootHead = Array.from(rootBody.children).find(el => el.classList.contains('tp-comment-head'))!;
      expect(rootHead.firstElementChild?.classList.contains('tp-comment-author-meta')).toBe(true);
      expect(rootHead.lastElementChild?.classList.contains('tp-comment-floor')).toBe(true);
      expect(rootHead.lastElementChild?.textContent).toBe('#1');
      expect(rootRow.querySelector('.comment-reply-trigger span')?.textContent).toBe('回复');
      expect(rootRow.querySelector('[data-like-count]')?.textContent).toBe('');

      // Nested container sits as sibling after .tp-comment-row; <=3 replies render directly without a toggle drawer
      const childrenBox = Array.from(rootItem.children).find(el => el.getAttribute('data-comment-children') === 'c1')!;
      expect(childrenBox).not.toBeNull();
      expect(childrenBox.querySelector('details.tp-child-more-drawer')).toBeNull();

      // Child #2 (monogram avatar -> keeps hue) and Child #3 (image avatar -> no hue, quiet 回复 #2)
      const child2 = childrenBox.querySelector('[data-comment-item="c2"].is-child-comment')!;
      const child2Avatar = child2.querySelector('.tp-comment-row > .tp-comment-avatar')!;
      expect(child2Avatar.getAttribute('data-avatar-hue')).toMatch(/^[0-4]$/);
      expect(child2Avatar.classList.contains('has-avatar-img')).toBe(false);
      expect(child2.querySelector('.tp-comment-reply-to')).toBeNull();

      const child3 = childrenBox.querySelector('[data-comment-item="c3"].is-child-comment')!;
      const child3Avatar = child3.querySelector('.tp-comment-row > .tp-comment-avatar')!;
      expect(child3Avatar.classList.contains('has-avatar-img')).toBe(true);
      expect(child3Avatar.hasAttribute('data-avatar-hue')).toBe(false);
      const replyTarget = child3.querySelector('.tp-comment-author-meta .tp-comment-reply-to')!;
      expect(replyTarget.textContent).toBe('回复 #2');
      expect(replyTarget.getAttribute('data-reply-target-floor')).toBe('#2');
      expect(replyTarget.classList.contains('comment-mention')).toBe(false);
    } finally {
      await window.happyDOM.close();
    }
  });

  it('maintains 100% SSR/client DOM parity for nested replies, auto-grow composer, and zero-count like hiding', async () => {
    const window = new Window({ url: 'https://touched.page/articles/demo' });
    try {
      window.document.body.innerHTML = `<section id="comments" class="comment-list tp-article-comments-section">
        <span data-comment-count>2</span>
        <div data-reply-form-home hidden></div>
        <form class="comment-reply-form tp-article-reply-form" data-inline-reply-form data-target-type="article" data-target-id="demo">
          <div class="comment-replying-bar" data-replying-bar hidden><span data-replying-label></span></div>
          <div class="tp-comment-composer-box">
            <textarea name="content" data-comment-input class="tp-article-reply-textarea" placeholder="写下回复…"></textarea>
            <div class="tp-article-reply-bar">
              <span class="tp-comment-char-count" data-comment-char-count>0 / 2000</span>
              <button type="button" class="tp-btn-ghost tp-btn-sm tp-comment-cancel-btn" data-replying-cancel>取消</button>
              <button type="submit" class="tp-btn-solid tp-btn-sm comment-reply-btn">发送</button>
            </div>
          </div>
        </form>
        <div data-article-comments-items>
          <div class="comment-item tp-article-comment-item" data-comment-item="c1" data-root-id="c1">
            <div class="tp-comment-row">
              <span class="author-avatar tp-comment-avatar has-avatar-img"></span>
              <div class="tp-comment-body">
                <div class="tp-comment-head"><span class="tp-comment-author-meta"><strong class="tp-comment-author-name">林深</strong></span><span class="tp-comment-floor" data-comment-floor="#1">#1</span></div>
                <div class="comment-prose">顶楼</div>
                <div class="comment-meta tp-comment-actions-row">
                  <button type="button" class="comment-action-btn comment-reply-trigger" data-reply-to="林深" data-comment-id="c1" data-reply-rid="c1"><span>回复</span></button>
                </div>
              </div>
            </div>
            <div class="tp-comment-children" data-comment-children="c1">
              <details class="comment-more-drawer tp-child-more-drawer" open>
                <summary class="comment-more-summary"><span class="tp-replies-expand-label">展开 1 条回复</span><span class="tp-replies-collapse-label">折叠 1 条回复</span></summary>
                <div class="comment-more-items">
                  <div class="comment-item tp-article-comment-item is-child-comment" data-comment-item="c2" data-root-id="c1">
                    <div class="tp-comment-row">
                      <span class="author-avatar tp-comment-avatar" data-avatar-hue="1">遥</span>
                      <div class="tp-comment-body">
                        <div class="tp-comment-head"><span class="tp-comment-author-meta"><strong class="tp-comment-author-name">遥</strong></span><span class="tp-comment-floor" data-comment-floor="#2">#2</span></div>
                        <div class="comment-prose">沙发回复</div>
                        <div class="comment-meta tp-comment-actions-row">
                          <button type="button" class="comment-action-btn comment-reply-trigger" data-reply-to="遥" data-comment-id="c2" data-reply-rid="c1"><span>回复</span></button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>`;

      window.fetch = vi.fn(async () => ({
        ok: true,
        json: async () => ({ comment: { id: 'c3', rid: 'c1', createdAt: '2026-11-30T11:00:00Z' } }),
      })) as unknown as typeof window.fetch;

      const parts = renderCommentsWriter({
        locale: 'zh-CN',
        currentUserHandle: 'lin',
        currentUserAvatarUrl: 'https://example.com/lin.png',
        i18nStrings: {
          replyMarkup: '<strong>林深</strong><span>刚刚</span>',
          justNow: '刚刚',
          replyLabel: '回复',
          deleteCommentLabel: '删除',
        },
      } as Parameters<typeof renderCommentsWriter>[0]);
      window.eval(`${parts.after}\ndocument.addEventListener('click', e => { ${parts.clicks.discover} });\ndocument.addEventListener('submit', e => { ${parts.submit} });`);

      // Click Reply on child #2 -> inline composer mounts right after #2's action bar inside .tp-comment-body
      const replyC2 = window.document.querySelector('[data-comment-item="c2"] [data-reply-to]') as unknown as HappyButton;
      replyC2.click();
      const form = window.document.querySelector('form.tp-article-reply-form')!;
      expect(form.classList.contains('is-inline-mounted')).toBe(true);
      expect(form.parentElement?.classList.contains('tp-comment-body')).toBe(true);
      const siblings = Array.from(form.parentElement!.children);
      expect(siblings[siblings.indexOf(form) - 1]?.classList.contains('tp-comment-actions-row')).toBe(true);

      // Typing toggles has-content and auto-grows textarea height
      const ta = form.querySelector('textarea[name="content"]') as unknown as HappyTextarea;
      Object.defineProperty(ta, 'scrollHeight', { value: 112, configurable: true });
      ta.value = '实时回复 #2 的测试内容';
      ta.dispatchEvent(new window.Event('input', { bubbles: true }));
      const composerBox = form.querySelector('.tp-comment-composer-box')!;
      expect(composerBox.classList.contains('has-content')).toBe(true);
      expect(ta.style.height).toBe('112px');

      // Submit reply to #2 -> client-inserted DOM matches SSR structure identically
      form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(composerBox.classList.contains('has-content')).toBe(false);
      expect(ta.style.height).toBe('');
      const created = window.document.querySelector('[data-comment-item="c3"].is-child-comment')!;
      expect(created).not.toBeNull();
      const avatar = created.querySelector('.tp-comment-row > .tp-comment-avatar')!;
      expect(avatar.classList.contains('has-avatar-img')).toBe(true);
      expect(avatar.hasAttribute('data-avatar-hue')).toBe(false);
      expect(created.querySelector('.tp-comment-head > .tp-comment-floor')?.textContent).toBe('#3');
      const targetBadge = created.querySelector('.tp-comment-author-meta .tp-comment-reply-to')!;
      expect(targetBadge.textContent).toBe('回复 #2');
      expect(targetBadge.getAttribute('data-reply-target-floor')).toBe('#2');
      expect(created.querySelector('.comment-reply-trigger span')?.textContent).toBe('回复');
      expect(window.document.querySelector('.tp-replies-collapse-label')?.textContent).toBe('折叠 2 条回复');
    } finally {
      await window.happyDOM.close();
    }
  });

  it('mounts inline reply form after .tp-comment-row (full child-comment width) on mobile <= 768px while preserving cancel and thread submit', async () => {
    const window = new Window({ url: 'https://touched.page/articles/demo', width: 360, height: 700 });
    try {
      window.document.body.innerHTML = `<section id="comments" class="comment-list tp-article-comments-section">
        <span data-comment-count>2</span>
        <div data-reply-form-home hidden></div>
        <form class="comment-reply-form tp-article-reply-form" data-inline-reply-form data-target-type="article" data-target-id="demo">
          <div class="comment-replying-bar" data-replying-bar hidden><span data-replying-label></span></div>
          <div class="tp-comment-composer-box">
            <textarea name="content" data-comment-input class="tp-article-reply-textarea" placeholder="Write a reply…"></textarea>
            <div class="tp-article-reply-bar">
              <button type="button" class="tp-btn-ghost tp-btn-sm tp-comment-cancel-btn" data-replying-cancel>Cancel</button>
              <button type="submit" class="tp-btn-solid tp-btn-sm comment-reply-btn">Send</button>
            </div>
          </div>
        </form>
        <div data-article-comments-items>
          <div class="comment-item tp-article-comment-item" data-comment-item="c1" data-root-id="c1">
            <div class="tp-comment-row">
              <span class="author-avatar tp-comment-avatar">L</span>
              <div class="tp-comment-body">
                <div class="tp-comment-head"><span class="tp-comment-author-meta"><strong class="tp-comment-author-name">Lin</strong></span><span class="tp-comment-floor" data-comment-floor="#1">#1</span></div>
                <div class="comment-prose">Root</div>
                <div class="comment-meta tp-comment-actions-row">
                  <button type="button" class="comment-action-btn comment-reply-trigger" data-reply-to="Lin" data-comment-id="c1" data-reply-rid="c1"><span>Reply</span></button>
                </div>
              </div>
            </div>
            <div class="tp-comment-children" data-comment-children="c1">
              <div class="comment-item tp-article-comment-item is-child-comment" data-comment-item="c2" data-root-id="c1">
                <div class="tp-comment-row">
                  <span class="author-avatar tp-comment-avatar">H</span>
                  <div class="tp-comment-body">
                    <div class="tp-comment-head"><span class="tp-comment-author-meta"><strong class="tp-comment-author-name">Haruka</strong></span><span class="tp-comment-floor" data-comment-floor="#2">#2</span></div>
                    <div class="comment-prose">Child</div>
                    <div class="comment-meta tp-comment-actions-row">
                      <button type="button" class="comment-action-btn comment-reply-trigger" data-reply-to="Haruka" data-comment-id="c2" data-reply-rid="c1"><span>Reply</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>`;

      window.fetch = vi.fn(async () => ({
        ok: true,
        json: async () => ({ comment: { id: 'c3', rid: 'c1', createdAt: '2026-12-05T10:00:00Z' } }),
      })) as unknown as typeof window.fetch;

      const parts = renderCommentsWriter({
        locale: 'en',
        currentUserHandle: 'lin',
        i18nStrings: { replyMarkup: '<strong>Lin</strong><span>Just now</span>', justNow: 'Just now', replyLabel: 'Reply', deleteCommentLabel: 'Delete' },
      } as Parameters<typeof renderCommentsWriter>[0]);
      window.eval(`${parts.after}\ndocument.addEventListener('click', e => { ${parts.clicks.discover} });\ndocument.addEventListener('submit', e => { ${parts.submit} });`);

      const form = window.document.querySelector('form.tp-article-reply-form')!;
      const child2 = window.document.querySelector('[data-comment-item="c2"]')!;
      (child2.querySelector('[data-reply-to]') as unknown as HappyButton).click();

      // Mounted as sibling right after .tp-comment-row inside .is-child-comment (NOT inside .tp-comment-body)
      expect(form.classList.contains('is-inline-mounted')).toBe(true);
      expect(form.parentElement).toBe(child2);
      const childSiblings = Array.from(form.parentElement!.children);
      expect(childSiblings[childSiblings.indexOf(form) - 1]?.classList.contains('tp-comment-row')).toBe(true);

      // Cancel returns form home cleanly
      (form.querySelector('[data-replying-cancel]') as unknown as HappyButton).click();
      expect(form.classList.contains('is-inline-mounted')).toBe(false);
      const homeSiblings = Array.from(form.parentElement!.children);
      expect(homeSiblings[homeSiblings.indexOf(form) - 1]?.hasAttribute('data-reply-form-home')).toBe(true);

      // Re-open on child #2 and submit -> appends child reply under root c1 and restores form home
      (child2.querySelector('[data-reply-to]') as unknown as HappyButton).click();
      expect(form.parentElement).toBe(child2);
      const ta = form.querySelector('textarea[name="content"]') as unknown as HappyTextarea;
      ta.value = 'Mobile nested reply';
      form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(window.document.querySelector('[data-comment-children="c1"] [data-comment-item="c3"].is-child-comment')).not.toBeNull();
      expect(form.classList.contains('is-inline-mounted')).toBe(false);
      const afterSubmitSiblings = Array.from(form.parentElement!.children);
      expect(afterSubmitSiblings[afterSubmitSiblings.indexOf(form) - 1]?.hasAttribute('data-reply-form-home')).toBe(true);
    } finally {
      await window.happyDOM.close();
    }
  });
});
