import { Window } from 'happy-dom';
import { describe, expect, it, vi } from 'vitest';
import { NAV_SWIPE_SCRIPT } from '../src/client/nav-swipe.js';

describe('tab swipe starting on a poster', () => {
  it.each([
    { name: 'fitting wall', width: 320, start: 0, end: 0, dx: -100, next: 'blog' },
    { name: 'minor overflow', width: 328, start: 0, end: 0, dx: -100, next: 'blog' },
    { name: 'scrollable towards the left', width: 640, start: 80, end: 80, dx: -100 },
    { name: 'scrollable towards the right', width: 640, start: 80, end: 80, dx: 100 },
    { name: 'strip moved and then reached the edge', width: 640, start: 185, end: 320, dx: -100 },
    { name: 'strip moved even though it started at the edge', width: 640, start: 320, end: 300, dx: -100 },
    { name: 'already at the right edge', width: 640, start: 319, end: 320, dx: -100, next: 'blog' },
    { name: 'already at the left edge', width: 640, start: 2, end: 0, dx: 100, next: 'me' },
  ])('$name', async ({ width, start, end, dx, next }) => {
    const win = new Window();
    try {
      const doc = win.document;
      doc.body.innerHTML = `<div data-carousel-track style="overflow-x:auto"><a href="/works/test"><img alt=""></a></div>
        <button id="me"></button><button id="blog"></button>`;
      const track = doc.querySelector('[data-carousel-track]')!;
      Object.defineProperties(track, { scrollWidth: { value: width }, clientWidth: { value: 320 } });
      track.scrollLeft = start;
      const tabs = [...doc.querySelectorAll('button')];
      tabs[dx < 0 ? 0 : 1].classList.add('is-active');
      const activate = vi.fn();
      new Function('document', 'getComputedStyle', 'getVisiblePillTabs', 'activatePillTabByElement', NAV_SWIPE_SCRIPT)(
        doc, win.getComputedStyle.bind(win), () => tabs, activate,
      );
      const poster = track.querySelector('img')!;
      const dispatch = (type: string, points: string, clientX: number) => {
        poster.dispatchEvent(Object.assign(new win.Event(type, { bubbles: true }), {
          [points]: [{ clientX, clientY: 150 }],
        }));
      };
      dispatch('touchstart', 'touches', 150);
      track.scrollLeft = end;
      dispatch('touchend', 'changedTouches', 150 + dx);
      if (next) expect(activate).toHaveBeenCalledExactlyOnceWith(doc.getElementById(next));
      else expect(activate).not.toHaveBeenCalled();
    } finally {
      await win.happyDOM.close();
    }
  });
});
