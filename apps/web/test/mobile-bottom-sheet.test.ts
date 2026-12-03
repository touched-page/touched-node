import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { GLOBAL_STUDY_CSS } from '../src/styles/index.js';

describe('mobile bottom-sheet geometry', () => {
  it.each([360, 768])('keeps the Follow dialog full-width at %ipx in both themes', async (width) => {
    const window = new Window({ width, height: 700 });
    try {
      const { document } = window;
      const style = document.createElement('style');
      style.textContent = GLOBAL_STUDY_CSS;
      document.head.append(style);
      const dialog = document.createElement('dialog');
      dialog.className = 'pn-mob-dialog np-follow-dialog';
      dialog.open = true;
      document.body.append(dialog);

      for (const theme of ['dark', 'light']) {
        document.documentElement.dataset.theme = theme;
        const css = window.getComputedStyle(dialog);
        expect(css.position).toBe('fixed');
        expect(css.width).toBe('100%');
        expect(css.maxWidth).toBe(`${width}px`);
        expect(css.boxSizing).toBe('border-box');
        expect(css.margin).toBe('0px');
        expect(css.borderRadius).toBe('20px 20px 0px 0px');
        expect([css.borderLeftWidth, css.borderRightWidth, css.borderBottomWidth]).toEqual(['0px', '0px', '0px']);
      }
    } finally {
      await window.happyDOM.close();
    }
  });

  it('anchors the shared mobile sheet to both edges and reserves the bottom safe area', () => {
    const sheet = GLOBAL_STUDY_CSS.match(/@media \(max-width: 768px\)\s*\{\s*dialog\.pn-mob-dialog\s*\{([^}]+)\}/)?.[1];
    expect(sheet).toMatch(/\binset:\s*auto 0 0 0;/);
    expect(sheet).toMatch(/\bpadding-bottom:\s*calc\(1\.25rem \+ env\(safe-area-inset-bottom, 0px\)\);/);
  });
});
