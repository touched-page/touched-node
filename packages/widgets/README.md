# @touched/widgets

Standalone `<touched-work-card>` Web Component for embedding rated game, film, book, and music cards inside any website or static blog.

## What You Can Do

- **Drop into any site**: Works in Hugo, Astro, Hexo, WordPress, or plain HTML with zero runtime dependencies.
- **Isolated styles**: Uses Shadow DOM so card styling never clashes with your blog CSS.
- **Clean media display**: Shows cover artwork, title, subjective tier, personal status, short review note, and links to the work page.

## Quick Start (3 Steps)

1. Build the browser bundle:

```bash
pnpm --filter @touched/widgets build
```

2. Include `dist/widgets.browser.js` in your page:

```html
<script src="/widgets.browser.js" defer></script>
```

3. Place `<touched-work-card>` anywhere in your HTML or Markdown:

```html
<touched-work-card
  work-title="Disco Elysium"
  category="game"
  rating="5"
  status="2nd playthrough done"
  note="Sharpest branching dialogue I have ever played."
  work-url="https://store.steampowered.com/app/632470/"
  discuss-url="https://touched.page/works/k7m4p9x2"
></touched-work-card>
```

## Links & License

- Main site: [https://touched.page](https://touched.page) · [Frontend & Widgets Guide](https://touched-page.github.io/guide/frontend)
- License: [Apache-2.0](./LICENSE) with [NOTICE](./NOTICE)
