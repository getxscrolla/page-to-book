# Page to Book: landing page 

The landing page for Page to Book, the HTML/CSS to EPUB exporter. It is an [Olum.js](https://olumjs.top/) site with Tailwind, structured like the Scrolla landing site (one component per section, all copy in one data file, olum-ui primitives) but with its own look: cobalt and signal yellow on white, Schibsted Grotesk, and a light theme by default with a dark toggle.

The exporter itself is not on this branch. It lives on the `app` and `tool` branches.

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
| `src/components/`        | One component per section: Navbar, Hero, HowItWorks, Features, Config, Faq, Cta, Footer |
| `src/components/ui/`     | olum-ui primitives (Anchor, Badge, Button, Card, Accordion, Icon)    |
| `src/utils/data.js`      | All copy, links and lists. Change words here, not in the markup      |
| `src/utils/theme.js`     | The light/dark store; `public/index.html` sets the class before first paint |
| `src/main.css`           | Fonts, colour tokens (paper, ink, cobalt, signal, night) and the `.dark` overrides |
| `public/fonts/`          | Self-hosted Schibsted Grotesk and JetBrains Mono                     |

## Keeping the copy true

Every claim on the page describes the exporter, so check it against the README on the `app` / `tool` branch before changing it. If the exporter gains or loses a feature, update `features`, `faqs` and `configKeys` in `src/utils/data.js`.
