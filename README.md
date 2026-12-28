# Page to Book

Write an ebook as a web app, then export it as an EPUB that keeps your own HTML and CSS.

**The project and its instructions are on the [`app` branch](https://github.com/getxscrolla/page-to-book/tree/app).** It runs on your machine; there is no online converter.

```bash
git clone -b app https://github.com/getxscrolla/page-to-book.git
cd page-to-book
npm install
npm run dev     # replace the sample chapters: src/page.html, src/page-2/page.html, ...
npm run epub    # build and export the EPUB named in epub.config.json
```

Step-by-step guide: [page2book.scrolla.top](https://page2book.scrolla.top/)

Supported by [Scrolla](https://www.scrolla.top/), a free online EPUB reader.

---

# This branch: the landing page

`main` holds only the website at page2book.scrolla.top. It is an [Olum.js](https://olumjs.top/) site with Tailwind: one component per section, all copy in one data file.

## Quick start

```bash
npm install
npm run dev     # live reload
npm run build   # Tailwind, then the Olum build; the prerendered site lands in docs/ with a CNAME for page2book.scrolla.top
```

## Where things are

| Path                     | What it holds                                                        |
| ------------------------ | -------------------------------------------------------------------- |
| `src/page.html`          | The page: the sections in order, and its `<head>` tags               |
| `src/components/`        | One component per section: Navbar, Hero, Guide, Features, Options, Faq, Night, Footer |
| `src/components/ui/`     | olum-ui primitives, not used by the page and left out of its CSS |
| `src/utils/data.js`      | All copy, links and lists. Change words here, not in the markup      |
| `src/main.css`           | Fonts, the colours of the page from sunrise to night, and the gradients between them |
| `public/fonts/`          | Self-hosted Literata, Schibsted Grotesk and JetBrains Mono |

## Keeping the copy true

Every claim on the page describes the exporter, so check it against the README on the `app` branch before changing it. If the exporter gains or loses a feature, update `guideContent`, `features`, `faqs` and `configKeys` in `src/utils/data.js`.
