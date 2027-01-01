# HTML/CSS → EPUB

Write a book as a web app and export it as an `.epub`, styled as it looks in the browser. The exporter is white label: it reads whatever HTML and CSS the build produces and knows nothing about the content, so the same command works for any book, brand or client.

The pages in `src/` (an [Olum.js](https://olumjs.top/) app with Tailwind) are the current book. Edit them, add more, or point the exporter at a different app altogether.

## Quick start

You need Node 22.12 or newer.

```bash
npm install
npm run dev     # edit src/page.html etc. with live reload
npm run epub    # build, prerender, export -> the file named in epub.config.json
```

`npm run epub` runs `npm run build` (Tailwind, then the Olum build, which prerenders every route into `dist/`) and then `node scripts/epub.mjs`. To repack an existing `dist/` without rebuilding, use `npm run epub:pack`.

## Pages

Every route is a page of the book, which becomes one chapter (one XHTML file):

| Source                      | Route          | Built to                      |
| --------------------------- | -------------- | ----------------------------- |
| `src/page.html`             | `/`            | `dist/index.html`             |
| `src/chapter-1/page.html`   | `/chapter-1`   | `dist/chapter-1/index.html`   |
| `src/guide/intro/page.html` | `/guide/intro` | `dist/guide/intro/index.html` |

The default reading order is the root first, then by path in natural order (`chapter-2` before `chapter-10`). To set the order yourself, list the routes in `"pages"`.

## What the exporter does

`scripts/epub.mjs` serves the input folder on localhost and opens each page in headless Chrome (Puppeteer). For each page it:

- serializes the rendered `<body>` as well-formed XHTML, so loose HTML (unclosed `<p>`, `&copy;`, bare boolean attributes, inline SVG) is fine;
- drops `<script>`, `<noscript>`, `<template>`, `on*=` handlers and `javascript:` URLs;
- keeps the page's stylesheets in order: local `<link>`s, inline `<style>`s (each written to its own file), and their `@import`s;
- copies in every file the page or its CSS references (images, `srcset`, inline `style="url()"`, fonts, audio and video) and rewrites each URL to point at its place in the book;
- packs remote images, audio and video from the copy Chrome downloaded, because an EPUB may not point at them;
- re-points links between pages (`/chapter-2`, `../`, `chapter-10.html#top`) at the matching chapter, and drops links to pages that aren't in the book or to bare files;
- keeps only the `@font-face` rules for fonts a page actually loaded (`fonts: "used"`);
- uses a screenshot of the first page as the cover (`cover: "auto"`).

It also writes the EPUB 3 package around the pages: the OPF, the nav, an NCX for older readers, a page list, and the `svg` manifest property. Pages are read with JavaScript off by default, because `dist/` already holds the prerendered DOM.

## Configuration: `epub.config.json`

Every key is optional. A flag of the same name (`--title`, `--out`, ...) overrides it, except for the lists `pages`, `exclude`, `remove` and `css`, which can only be set in the file. The flag for `titlePage` is `--title-page` or `--no-title-page`. `--config other.json` switches files, so one project can ship several branded editions. If you pass `--input` without `--config`, this file is not read, so another app's book never inherits this one's `id` or title.

```jsonc
{
  "title": "The Future of Reading", // default: first page's <h1>, then <title>, then package name
  "author": "Eissa Saber",
  "publisher": "",
  "description": "",
  "lang": "en",                   // default: <html lang> of the first page
  "dir": "ltr",                   // default: <html dir>, or rtl for ar/he/fa/ur/...
  "id": "urn:uuid:...",           // keep it fixed so readers keep bookmarks; default is derived from title + author
  "out": "the-future-of-reading.epub", // default: <title-slug>.epub
  "input": "dist",                // any folder of built HTML

  "pages": ["/", "/chapter-1"],   // reading order; also { "path": "/x", "title": "Contents label" }
  "exclude": ["/404"],
  "selector": "body",             // e.g. "main" to keep only the article
  "remove": [".theme-switch"],    // selectors to strip from every page (site chrome)
  "css": ["epub.css"],            // book-only overrides, added after the page CSS

  "cover": "auto",                // "auto" = screenshot of page 1, "none", or a path to an image
  "titlePage": true,              // plain title/author page first (--no-title-page)
  "layout": "reflowable",         // or "fixed" for pre-paginated pages of `viewport` size
  "viewport": "900x1300",         // browser size for rendering, the cover, and fixed layout
  "fonts": "used",                // "used" | "all" | "none"
  "js": false,                    // true: run the app's JS first (client-rendered SPAs)
  "wait": 0                       // ms to wait after load when js is on
}
```

## Using it with another web app

The exporter only needs a folder of HTML, so it works with any framework or static-site generator:

```bash
# A prerendered or static site (Astro, Next export, Eleventy, Hugo, Vite SSG, plain HTML)
node scripts/epub.mjs --input ../my-site/dist --title "Field Guide" --author "Acme" --out field-guide.epub

# A client-rendered SPA: list the routes, and let Chrome run the app first
node scripts/epub.mjs --input ../my-spa/dist --js --wait 300 --config my-spa.epub.json
```

With `--js`, a route that has no file of its own is served the app's `index.html`, the same fallback an SPA host uses.

## Notes and limits

- Remote stylesheets can't be packed. A remote `<link>` (for example Google Fonts) or a remote `@import` is dropped with a warning. To embed a font, self-host it: put it in `public/fonts/` and use a local `@font-face`. A remote image the browser never loaded (for example a lazy one far down the page) is dropped with a warning.
- Reflowable readers use their own page size, so responsive breakpoints (`md:` and up) usually won't apply. Use `css` overrides, or `layout: "fixed"` with a `viewport` that matches the design.
- `<canvas>` and anything drawn only by script at read time won't survive. Readers don't run the book's JS.
- The exporter prints a warning for anything it skips: missing files, file types an EPUB can't carry, pages that rendered empty, dropped links. Read them after each export.
