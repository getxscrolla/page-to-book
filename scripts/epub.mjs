#!/usr/bin/env node
// HTML/CSS -> EPUB. Packs any built web app into one .epub, one page per route.
//
// It knows nothing about the book it packs. Point it at a folder of built HTML
// (dist/ by default). It serves that folder on localhost, opens every page in
// headless Chrome, and keeps what the browser drew:
//
//   * the page body, serialized by the browser as well-formed XHTML, without
//     scripts or event handlers, since no reader will run them;
//   * the page's own stylesheets, local <link>s and inline <style>s, in order;
//   * every file those pages and stylesheets reference (images, fonts, media),
//     copied in and re-pointed at their place inside the book;
//   * links between pages, re-pointed at the matching chapter.
//
// So a page opened from the unzipped book looks like the same page served from
// dist. Nothing here names this project's content: title, author, cover and
// page order come from epub.config.json, from flags, or from the pages
// themselves.
//
//   node scripts/epub.mjs [--config epub.config.json] [--input dist] [--out book.epub]
//                         [--title T] [--author A] [--lang en] [--dir ltr|rtl]
//                         [--id urn:uuid:...] [--cover auto|none|path/to/image]
//                         [--layout reflowable|fixed] [--viewport 1024x1366]
//                         [--fonts used|all|none] [--selector main]
//                         [--js] [--wait ms] [--no-title-page]
//
// Every flag has a key of the same name in epub.config.json, and flags win.
// The config file can also hold the lists that make no sense as flags:
//
//   "pages":   ["/", "/page-2"]           routes in reading order; each one a
//                                          string or { "path", "title" }.
//                                          Default: every .html file under the
//                                          input folder, root first, then by
//                                          name (page-2 before page-10).
//   "exclude": ["/404"]                    routes to leave out.
//   "remove":  [".theme-switch", "nav"]    CSS selectors stripped from every
//                                          page (site chrome a book doesn't need).
//   "css":     ["epub.css"]                extra stylesheets added after the
//                                          page's own, for book-only overrides.
//
// Pages are read with JavaScript off by default: dist already holds the
// prerendered DOM, and running the app again could change it. For a
// client-rendered app with no prerender, pass --js (and maybe --wait 500) so
// the browser renders each route first; list the routes in "pages", since
// they don't exist as files.
//
// No zip library: the container is written here (see writeZip), because an
// epub needs its mimetype stored first and uncompressed, which most zip
// libraries make awkward.

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { parseArgs } from "node:util";

// ------------------------------------------------------------------ options --

const { values: cli } = parseArgs({
  allowNegative: true,
  options: {
    config: { type: "string" },
    input: { type: "string" },
    out: { type: "string" },
    title: { type: "string" },
    author: { type: "string" },
    publisher: { type: "string" },
    description: { type: "string" },
    lang: { type: "string" },
    dir: { type: "string" },
    id: { type: "string" },
    cover: { type: "string" },
    layout: { type: "string" },
    viewport: { type: "string" },
    fonts: { type: "string" },
    selector: { type: "string" },
    js: { type: "boolean" },
    wait: { type: "string" },
    "title-page": { type: "boolean" },
  },
});

// The project's epub.config.json is read only when no --input is given: a run
// against some other app's folder must not inherit this book's id and title.
function loadConfig() {
  if (!cli.config && cli.input) return {};
  const file = path.resolve(cli.config || "epub.config.json");
  if (!fs.existsSync(file)) {
    if (cli.config) throw new Error(`config not found: ${file}`);
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${path.relative(process.cwd(), file)} is not valid JSON -- ${error.message}`);
  }
}

const config = loadConfig();
const { "title-page": titlePageFlag, ...flags } = cli;
const opts = {
  input: "dist",
  cover: "auto",
  layout: "reflowable",
  viewport: "1024x1366",
  fonts: "used",
  selector: "body",
  js: false,
  wait: 0,
  titlePage: true,
  pages: null,
  exclude: ["/404"],
  remove: [],
  css: [],
  ...config,
  ...Object.fromEntries(Object.entries(flags).filter(([k, v]) => v !== undefined && k !== "config")),
};
if (titlePageFlag !== undefined) opts.titlePage = titlePageFlag;

const ROOT = path.resolve(opts.input);
const [VIEW_W, VIEW_H] = String(opts.viewport).split("x").map(Number);
if (!VIEW_W || !VIEW_H) throw new Error(`viewport must look like 1024x1366, got "${opts.viewport}"`);
if (!["used", "all", "none"].includes(opts.fonts)) throw new Error(`fonts must be used, all or none`);
if (!["reflowable", "fixed"].includes(opts.layout)) throw new Error(`layout must be reflowable or fixed`);

const warnings = new Set();
const warn = (message) => warnings.add(message);

// ------------------------------------------------------------------ helpers --

const XML = '<?xml version="1.0" encoding="utf-8"?>\n';
const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sha1 = (s) => crypto.createHash("sha1").update(s).digest("hex");
const posix = path.posix;

// A path inside the book, made safe to drop into an href or url().
const encodePath = (p) => p.split("/").map((seg) => (seg === ".." || seg === "." ? seg : encodeURIComponent(seg))).join("/");
// From one file in the book to another, both given relative to OEBPS/.
const relFrom = (fromFile, toFile) => encodePath(posix.relative(posix.dirname(fromFile), toFile) || posix.basename(toFile));

// Same reading position across rebuilds: readers key bookmarks and notes off
// this id, so it is derived from the book, never random.
function stableId(seed) {
  const h = sha1(seed);
  return `urn:uuid:${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "book";

const RTL_LANGS = new Set(["ar", "he", "fa", "ur", "ps", "yi", "dv", "ckb", "sd", "ug"]);

const MEDIA_TYPES = {
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/mp4",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".vtt": "text/vtt",
};
// Not EPUB core media types: carried along, but some readers will not show them.
const NON_CORE = new Set([".avif", ".webm"]);

// ------------------------------------------------------------------ routing --

// One normal form per route, so /page-2, /page-2/ and /page-2/index.html are
// all the same chapter and a link written any of those ways finds it.
function normRoute(pathname) {
  let p = decodeURIComponent(pathname).replace(/\/index\.html?$/i, "/").replace(/\.html?$/i, "");
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

// The file a URL path names inside the input folder, or null. Directories
// serve their index.html and extensionless paths try .html, as static hosts do.
function resolveFile(pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const file = path.join(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  const candidates = [file, path.join(file, "index.html")];
  if (!path.extname(file)) candidates.push(`${file}.html`);
  return candidates.find((f) => fs.existsSync(f) && fs.statSync(f).isFile()) || null;
}

function discoverRoutes() {
  const found = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.html?$/i.test(entry.name)) found.push("/" + path.relative(ROOT, full).split(path.sep).join("/"));
    }
  })(ROOT);

  const collator = new Intl.Collator("en", { numeric: true });
  return found
    .map((file) => ({ path: file.replace(/(^|\/)index\.html?$/i, "$1"), route: normRoute(file) }))
    .sort((a, b) => (a.route === "/" ? -1 : b.route === "/" ? 1 : collator.compare(a.route, b.route)));
}

function plannedPages() {
  const excluded = new Set(opts.exclude.map(normRoute));
  const listed = opts.pages
    ? opts.pages.map((p) => (typeof p === "string" ? { path: p } : p)).map((p) => ({ ...p, route: normRoute(p.path) }))
    : discoverRoutes();

  const seen = new Set();
  const used = new Set(["nav", "title", "cover"]);
  return listed
    .filter((p) => !excluded.has(p.route) && !seen.has(p.route) && seen.add(p.route))
    .map((p) => {
      let base = p.route === "/" ? "index" : slugify(p.route);
      let name = base;
      for (let i = 2; used.has(name); i++) name = `${base}-${i}`;
      used.add(name);
      return { ...p, file: `pages/${name}.xhtml` };
    });
}

// ------------------------------------------------------------------- server --

function serve() {
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://x");
    const file = resolveFile(pathname) || (opts.js ? resolveFile("/index.html") : null);
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const type = /\.html?$/.test(ext) ? "text/html; charset=utf-8" : ext === ".js" || ext === ".mjs" ? "text/javascript" : MEDIA_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "content-type": type });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve({ origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }))
  );
}

// ---------------------------------------------------------------- resources --

// Everything that ends up in OEBPS/ besides the generated documents, keyed by
// its path there. Files from the input folder keep their own path under res/.
const resources = new Map();

function addFile(bookPath, file) {
  if (resources.has(bookPath)) return true;
  const ext = path.extname(file).toLowerCase();
  const media = MEDIA_TYPES[ext];
  if (!media) {
    warn(`left out ${posix.relative("res", bookPath)}: ${ext || "no extension"} is not a type an epub can carry`);
    return false;
  }
  if (NON_CORE.has(ext)) warn(`${posix.relative("res", bookPath)}: ${ext} is not an EPUB core media type; some readers will not show it`);
  resources.set(bookPath, { data: fs.readFileSync(file), media });
  return true;
}

// Where a same-origin URL's file lands in the book: res/ plus its own path.
const bookPathOf = (url) => posix.join("res", decodeURIComponent(url.pathname));

// The new value for a reference found at `from` (a file in OEBPS/), or
// undefined to leave it as it is, or null to drop it.
function mapUrl(raw, kind, ctx) {
  const { base, from, origin, pages } = ctx;
  const url = URL.parse(String(raw).trim(), base);
  if (!url) return undefined;
  if (!/^https?:$/.test(url.protocol)) return undefined; // data:, mailto:, tel:, ...
  if (url.origin !== origin) {
    if (kind !== "res") return undefined;
    // An epub may not point at remote images, so pack the copy the browser
    // fetched; failing that, drop the reference.
    const got = remoteFiles.get(url.href.split("#")[0]);
    if (got) {
      const bookPath = `res/remote/${sha1(url.href).slice(0, 12)}${got.ext}`;
      if (!resources.has(bookPath)) resources.set(bookPath, { data: got.data, media: got.media });
      return relFrom(from, bookPath);
    }
    warn(`remote resource dropped (the browser never loaded it): ${url.href}`);
    return null;
  }

  const page = pages.get(normRoute(url.pathname));
  if (page) {
    if (kind === "res") return undefined;
    if (page.file === from && url.hash) return url.hash;
    return relFrom(from, page.file) + url.hash;
  }

  const file = resolveFile(url.pathname);
  if (!file || /\.html?$/i.test(file)) {
    if (kind === "link") {
      warn(`link to ${url.pathname} dropped: ${file ? "that page is not in the book" : "no such page"}`);
      return null;
    }
    warn(`missing file: ${url.pathname} (referenced from ${posix.relative("pages", from) || from})`);
    return undefined;
  }
  if (kind === "link") {
    // Readers only open links into the reading order, not to bare files.
    warn(`link to ${url.pathname} dropped: it is a file, not a page`);
    return null;
  }
  const bookPath = bookPathOf(url);
  if (path.extname(file).toLowerCase() === ".css") {
    stylesheets.set(bookPath, { href: url.href, file });
    return relFrom(from, bookPath) + url.hash;
  }
  return addFile(bookPath, file) ? relFrom(from, bookPath) + url.hash : null;
}

// --------------------------------------------------------------------- css --

// Stylesheets are rewritten once every page has been read, because which
// @font-face rules to keep depends on what fonts any page loaded.
const stylesheets = new Map(); // bookPath -> { href, file } | { href, text }
const fontsLoaded = new Set(); // absolute URLs the browser fetched as fonts
const remoteFiles = new Map(); // remote URL -> { data, media, ext } the browser fetched

function processCss(css, ctx) {
  // @import comes first: local ones become their own file in the book.
  css = css.replace(/@import\s+(?:url\(\s*)?(['"]?)([^'")\s]+)\1\s*\)?([^;]*);/g, (whole, _q, href, media) => {
    const mapped = mapUrl(href, "css", ctx);
    const abs = URL.parse(href, ctx.base);
    if (mapped === undefined && abs && /^https?:$/.test(abs.protocol) && abs.origin !== ctx.origin) {
      warn(`remote @import dropped: ${abs.href}`);
      return "";
    }
    return mapped ? `@import url("${mapped}")${media};` : whole;
  });

  css = css.replace(/@font-face\s*\{[^}]*\}/g, (block) => {
    if (opts.fonts === "none") return "";
    if (opts.fonts === "used") {
      const urls = [...block.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => {
        try {
          return new URL(m[2], ctx.base).href;
        } catch {
          return m[2];
        }
      });
      if (urls.length && !urls.some((u) => fontsLoaded.has(u) || u.startsWith("data:"))) return "";
    }
    return block;
  });

  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, q, href) => {
    if (href.startsWith("#") || href.startsWith("data:")) return whole;
    const mapped = mapUrl(href, "res", ctx);
    return mapped === undefined ? whole : mapped === null ? "url()" : `url(${q}${mapped}${q})`;
  });
}

function writeStylesheets(ctx) {
  const done = new Set();
  // Imports discovered while processing add to the map, so loop until settled.
  for (let again = true; again; ) {
    again = false;
    for (const [bookPath, sheet] of stylesheets) {
      if (done.has(bookPath)) continue;
      done.add(bookPath);
      again = true;
      const text = sheet.text ?? fs.readFileSync(sheet.file, "utf8");
      const css = processCss(text, { ...ctx, base: sheet.href, from: bookPath });
      resources.set(bookPath, { data: css, media: "text/css" });
    }
  }
}

// ----------------------------------------------------------------- browser --

// Runs in the page. Strips what a reader can't use and reports every URL the
// page points at, so Node can decide where each one goes in the book.
function inspectPage({ selector, remove }) {
  for (const sel of remove) document.querySelectorAll(sel).forEach((el) => el.remove());
  document.querySelectorAll("script, noscript, template, base").forEach((el) => el.remove());

  let missing = false;
  if (selector && selector !== "body") {
    const root = document.querySelector(selector);
    if (root) document.body.replaceChildren(root);
    else missing = true;
  }

  for (const el of document.querySelectorAll("*")) {
    for (const attr of [...el.attributes]) {
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
      else if (/^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  }

  const styles = [];
  for (const el of document.querySelectorAll('link[rel~="stylesheet" i], style')) {
    if (el.localName === "style") styles.push({ text: el.textContent, media: el.media || "" });
    else if (el.href && !el.disabled) styles.push({ href: el.href, media: el.media || "" });
  }

  const refs = [];
  const base = document.baseURI;
  const add = (value, kind) => {
    const url = value && URL.parse(value.trim(), base);
    if (url) refs.push({ value: url.href, kind });
  };
  for (const el of document.body.querySelectorAll("*")) {
    const tag = el.localName;
    const isLink = tag === "a" || tag === "area";
    for (const name of ["src", "poster", "data"]) if (el.hasAttribute(name)) add(el.getAttribute(name), "res");
    if (el.hasAttribute("href")) add(el.getAttribute("href"), isLink ? "link" : "res");
    if (el.hasAttribute("xlink:href")) add(el.getAttribute("xlink:href"), isLink ? "link" : "res");
    if (el.hasAttribute("srcset"))
      for (const part of el.getAttribute("srcset").split(/,\s+/)) add(part.trim().split(/\s+/)[0], "res");
    if (el.hasAttribute("style"))
      for (const m of el.getAttribute("style").matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) add(m[2], "res");
  }

  const body = document.body;
  const empty = !body.innerText.trim() && !body.querySelector("img, svg, video, canvas, picture, object, iframe");
  const h1 = body.querySelector("h1");
  const html = document.documentElement;
  return {
    refs,
    styles,
    empty,
    missing,
    title: document.title.trim(),
    heading: h1 ? h1.textContent.replace(/\s+/g, " ").trim() : "",
    lang: html.lang || "",
    dir: html.dir || body.dir || "",
    htmlAttrs: [...html.attributes].filter((a) => /^(class|style|data-[\w-]+)$/.test(a.name)).map((a) => [a.name, a.value]),
  };
}

// Runs in the page. Re-points every reference, then serializes the body.
function serializePage({ map }) {
  const swap = (value, kind) => {
    const url = value && URL.parse(value.trim(), document.baseURI);
    if (!url) return value;
    const key = `${kind} ${url.href}`;
    return key in map ? map[key] : value;
  };
  for (const el of document.querySelectorAll('link, style')) el.remove();
  for (const el of document.body.querySelectorAll("*")) {
    const isLink = el.localName === "a" || el.localName === "area";
    for (const name of ["src", "poster", "data", "href", "xlink:href"]) {
      if (!el.hasAttribute(name)) continue;
      const next = swap(el.getAttribute(name), (name === "href" || name === "xlink:href") && isLink ? "link" : "res");
      if (next === null) el.removeAttribute(name);
      else el.setAttribute(name, next);
    }
    if (el.hasAttribute("srcset")) {
      const parts = el
        .getAttribute("srcset")
        .split(/,\s+/)
        .map((part) => {
          const [url, ...rest] = part.trim().split(/\s+/);
          const next = swap(url, "res");
          return next === null ? null : [next, ...rest].join(" ");
        })
        .filter(Boolean);
      el.setAttribute("srcset", parts.join(", "));
    }
    if (el.hasAttribute("style")) {
      el.setAttribute(
        "style",
        el.getAttribute("style").replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, q, url) => {
          const next = swap(url, "res");
          return next === null ? "url()" : `url(${q}${next}${q})`;
        })
      );
    }
  }
  return new XMLSerializer().serializeToString(document.body);
}

async function readPages(pages, origin) {
  let puppeteer;
  try {
    puppeteer = (await import("puppeteer")).default;
  } catch {
    throw new Error(`puppeteer is not installed -- run "npm install -D puppeteer"`);
  }
  const browser = await puppeteer.launch({ args: ["--no-sandbox", "--disable-setuid-sandbox"] });
  const byRoute = new Map(pages.map((p) => [p.route, p]));
  const read = [];

  try {
    const tab = await browser.newPage();
    await tab.setViewport({ width: VIEW_W, height: VIEW_H });
    await tab.setJavaScriptEnabled(Boolean(opts.js));
    const pending = [];
    const mediaToExt = Object.fromEntries(Object.entries(MEDIA_TYPES).reverse().map(([ext, media]) => [media, ext]));
    tab.on("requestfinished", (req) => {
      if (req.resourceType() === "font") fontsLoaded.add(req.url());
    });
    tab.on("response", (res) => {
      const url = res.url();
      if (!/^https?:/.test(url) || url.startsWith(origin) || remoteFiles.has(url) || !res.ok()) return;
      const media = (res.headers()["content-type"] || "").split(";")[0].trim().toLowerCase();
      const ext = mediaToExt[media];
      if (!ext || !/^(image|audio|video)\//.test(media)) return;
      pending.push(res.buffer().then((data) => remoteFiles.set(url, { data, media, ext }), () => {}));
    });

    for (const page of pages) {
      const response = await tab.goto(origin + page.path, { waitUntil: "networkidle0", timeout: 60_000 });
      if (!response || !response.ok()) {
        warn(`${page.path}: ${response ? `HTTP ${response.status()}` : "no response"} -- skipped`);
        continue;
      }
      if (opts.js && Number(opts.wait)) await new Promise((r) => setTimeout(r, Number(opts.wait)));
      await tab.evaluate(() => document.fonts.ready);
      await Promise.all(pending.splice(0));

      const info = await tab.evaluate(inspectPage, { selector: opts.selector, remove: opts.remove });
      if (info.missing) warn(`${page.path}: no element matches selector "${opts.selector}"; kept the whole body`);
      if (info.empty) {
        warn(`${page.path}: nothing rendered -- skipped (an unrendered SPA shell? build with prerendering, or pass --js)`);
        continue;
      }

      // The first page, as the reader will see it, makes the cover.
      if (opts.cover === "auto" && !read.length) {
        resources.set("cover.jpg", { data: Buffer.from(await tab.screenshot({ type: "jpeg", quality: 88 })), media: "image/jpeg", cover: true });
      }

      const base = await tab.evaluate(() => document.baseURI);
      const ctx = { base, from: page.file, origin, pages: byRoute };

      const map = {};
      for (const ref of info.refs) {
        const key = `${ref.kind} ${ref.value}`;
        if (key in map) continue;
        const next = mapUrl(ref.value, ref.kind, ctx);
        if (next !== undefined) map[key] = next;
      }

      // Each stylesheet the page uses, in the page's order. Inline <style>
      // blocks become files of their own, so no CSS has to be escaped as XML.
      const styles = [];
      for (const s of info.styles) {
        if (s.href) {
          const href = mapUrl(s.href, "css", ctx);
          if (href === undefined && !s.href.startsWith(origin)) warn(`remote stylesheet dropped: ${s.href}`);
          if (href) styles.push({ href, media: s.media });
        } else if (s.text.trim()) {
          const bookPath = `res/inline/${sha1(ctx.base + s.text).slice(0, 12)}.css`;
          stylesheets.set(bookPath, { href: ctx.base, text: s.text });
          styles.push({ href: relFrom(page.file, bookPath), media: s.media });
        }
      }

      const body = await tab.evaluate(serializePage, { map });
      read.push({ ...page, ...info, styles, body, title: page.title || info.title || info.heading || page.route });
    }
  } finally {
    await browser.close();
  }
  return read;
}

// -------------------------------------------------------------- documents --

function head(title, styles) {
  const links = styles
    .map((s) => `  <link rel="stylesheet" type="text/css" href="${esc(s.href)}"${s.media ? ` media="${esc(s.media)}"` : ""}/>`)
    .join("\n");
  const viewport = opts.layout === "fixed" ? `\n  <meta name="viewport" content="width=${VIEW_W}, height=${VIEW_H}"/>` : "";
  return `<head>
  <meta charset="utf-8"/>
  <title>${esc(title)}</title>${viewport}
${links}
</head>`;
}

function htmlOpen(book, attrs = []) {
  const extra = attrs.map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
  return `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${esc(book.lang)}" lang="${esc(book.lang)}" dir="${book.dir}"${extra}>`;
}

function pageDoc(page, number, book, extraCss) {
  const styles = [...page.styles, ...extraCss.map((p) => ({ href: relFrom(page.file, p), media: "" }))];
  // The serializer declares the XHTML namespace on <body>; <html> already does.
  const body = page.body
    .replace(/^<body xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/, "<body")
    .replace(/^(<body[^>]*>)/, `$1\n<span epub:type="pagebreak" role="doc-pagebreak" id="epub-page-${number}" aria-label="${number}"></span>`);

  return `${XML}<!DOCTYPE html>
${htmlOpen(book, page.htmlAttrs)}
${head(page.title, styles)}
${body}
</html>
`;
}

// A plain page with the title and author, styled on its own so it suits any
// book. Turn it off with --no-title-page, or replace it with a real cover.
function titleDoc(book) {
  const css = "body{margin:0;padding:0;text-align:center;font-family:sans-serif}" +
    "section{padding:30% 8% 0}h1{margin:0;font-size:2em;line-height:1.15;font-weight:800}" +
    "p{margin:1.5em 0 0;font-size:1em;opacity:.75}";
  return `${XML}<!DOCTYPE html>
${htmlOpen(book)}
<head>
  <meta charset="utf-8"/>
  <title>${esc(book.title)}</title>${opts.layout === "fixed" ? `\n  <meta name="viewport" content="width=${VIEW_W}, height=${VIEW_H}"/>` : ""}
  <style>${css}</style>
</head>
<body>
<section epub:type="titlepage" role="doc-titlepage">
  <h1>${esc(book.title)}</h1>${book.author ? `\n  <p>${esc(book.author)}</p>` : ""}
</section>
</body>
</html>
`;
}

function navDoc(book, pages) {
  const toc = pages.map((p) => `      <li><a href="${p.file}">${esc(p.title)}</a></li>`).join("\n");
  const pageList = pages.map((p, i) => `      <li><a href="${p.file}#epub-page-${i + 1}">${i + 1}</a></li>`).join("\n");

  return `${XML}<!DOCTYPE html>
${htmlOpen(book)}
<head>
  <meta charset="utf-8"/>
  <title>Contents</title>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Contents</h1>
    <ol>
${opts.titlePage ? `      <li><a href="title.xhtml">${esc(book.title)}</a></li>\n` : ""}${toc}
    </ol>
  </nav>
  <nav epub:type="page-list" id="page-list" hidden="hidden">
    <h1>Pages</h1>
    <ol>
${pageList}
    </ol>
  </nav>
  <nav epub:type="landmarks" id="landmarks" hidden="hidden">
    <h1>Landmarks</h1>
    <ol>
${opts.titlePage ? '      <li><a epub:type="titlepage" href="title.xhtml">Title page</a></li>\n' : ""}      <li><a epub:type="bodymatter" href="${pages[0].file}">Start reading</a></li>
    </ol>
  </nav>
</body>
</html>
`;
}

// Kept alongside the EPUB 3 nav for readers (and shops) that still want an NCX.
function ncxDoc(book, pages) {
  const entries = [...(opts.titlePage ? [{ title: book.title, file: "title.xhtml" }] : []), ...pages];
  const points = entries
    .map(
      (p, i) => `    <navPoint id="np-${i + 1}" playOrder="${i + 1}">
      <navLabel><text>${esc(p.title)}</text></navLabel>
      <content src="${p.file}"/>
    </navPoint>`
    )
    .join("\n");

  return `${XML}<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="${esc(book.lang)}">
  <head>
    <meta name="dtb:uid" content="${esc(book.id)}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${esc(book.title)}</text></docTitle>
  <navMap>
${points}
  </navMap>
</ncx>
`;
}

function opfDoc(book, pages) {
  const assetItems = [...resources]
    .map(([href, r], i) => {
      const id = r.cover ? "cover-image" : `res-${i + 1}`;
      return `    <item id="${id}" href="${encodePath(href)}" media-type="${r.media}"${r.cover ? ' properties="cover-image"' : ""}/>`;
    })
    .join("\n");
  const pageItems = pages
    .map((p, i) => {
      const props = /<svg[\s>]/.test(p.body) ? ' properties="svg"' : "";
      return `    <item id="page-${i + 1}" href="${p.file}" media-type="application/xhtml+xml"${props}/>`;
    })
    .join("\n");
  const spine = pages.map((_, i) => `    <itemref idref="page-${i + 1}"/>`).join("\n");
  const fixed =
    opts.layout === "fixed"
      ? `\n    <meta property="rendition:layout">pre-paginated</meta>\n    <meta property="rendition:spread">none</meta>`
      : "";
  const hasCover = [...resources.values()].some((r) => r.cover);

  return `${XML}<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/" version="3.0" unique-identifier="pub-id" xml:lang="${esc(book.lang)}">
  <metadata>
    <dc:identifier id="pub-id">${esc(book.id)}</dc:identifier>
    <dc:title>${esc(book.title)}</dc:title>${book.author ? `\n    <dc:creator id="creator">${esc(book.author)}</dc:creator>\n    <meta property="role" refines="#creator" scheme="marc:relators">aut</meta>` : ""}${book.publisher ? `\n    <dc:publisher>${esc(book.publisher)}</dc:publisher>` : ""}${book.description ? `\n    <dc:description>${esc(book.description)}</dc:description>` : ""}
    <dc:language>${esc(book.lang)}</dc:language>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>${fixed}${hasCover ? '\n    <meta name="cover" content="cover-image"/>' : ""}
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
${opts.titlePage ? '    <item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>\n' : ""}${assetItems}
${pageItems}
  </manifest>
  <spine toc="ncx" page-progression-direction="${book.dir}">
${opts.titlePage ? '    <itemref idref="title"/>\n' : ""}${spine}
  </spine>
</package>
`;
}

// ----------------------------------------------------------------- zip file --

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

// Minimal zip writer. Entries are written in the order given, and `store`
// entries go in uncompressed -- which the mimetype entry must be, first, for a
// reader to sniff the file as an epub without unpacking it.
function writeZip(entries, outPath) {
  const now = new Date();
  const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
  const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;

  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const raw = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, "utf8");
    const deflated = entry.store ? raw : zlib.deflateRawSync(raw, { level: 9 });
    const method = entry.store ? 0 : 8;
    const crc = crc32(raw);
    const flags = 0x0800; // names are UTF-8

    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28); // extra length
    name.copy(local, 30);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(deflated.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30); // extra
    central.writeUInt16LE(0, 32); // comment
    central.writeUInt16LE(0, 34); // disk
    central.writeUInt16LE(0, 36); // internal attrs
    central.writeUInt32LE(0, 38); // external attrs
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);

    locals.push(local, deflated);
    centrals.push(central);
    offset += local.length + deflated.length;
  }

  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4); // disk
  end.writeUInt16LE(0, 6); // start disk
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20); // comment

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.concat([...locals, directory, end]));
}

// ------------------------------------------------------------------- build --

async function build() {
  if (!fs.existsSync(ROOT)) throw new Error(`input folder not found: ${ROOT} -- build the site first`);

  const planned = plannedPages();
  if (!planned.length) throw new Error(`no pages: ${ROOT} holds no .html files, and the config lists none`);

  const { origin, close } = await serve();
  let pages;
  try {
    pages = await readPages(planned, origin);
  } finally {
    close();
  }
  if (!pages.length) throw new Error(`none of the ${planned.length} pages rendered anything -- see the warnings above`);

  // Links to a page that was planned but skipped would point at nothing.
  const kept = new Set(pages.map((p) => p.file));
  for (const gone of planned.filter((p) => !kept.has(p.file))) {
    const href = new RegExp(` href="${posix.basename(gone.file).replace(/[.-]/g, "\\$&")}(#[^"]*)?"`, "g");
    for (const page of pages) page.body = page.body.replace(href, "");
  }

  const pkg = fs.existsSync("package.json") ? JSON.parse(fs.readFileSync("package.json", "utf8")) : {};
  const first = pages[0];
  const lang = opts.lang || first.lang || "en";
  const book = {
    title: opts.title || first.heading || first.title || pkg.name || "Untitled",
    author: opts.author || "",
    publisher: opts.publisher || "",
    description: opts.description || "",
    lang,
    dir: opts.dir || first.dir || (RTL_LANGS.has(lang.split("-")[0].toLowerCase()) ? "rtl" : "ltr"),
  };
  book.id = opts.id || stableId(`${book.title}\n${book.author}`);
  const OUT = path.resolve(opts.out || `${slugify(book.title)}.epub`);

  // A cover image named in the config, or a screenshot taken above.
  if (opts.cover && opts.cover !== "auto" && opts.cover !== "none") {
    const file = path.resolve(opts.cover);
    const ext = path.extname(file).toLowerCase();
    if (!fs.existsSync(file)) throw new Error(`cover not found: ${file}`);
    if (!MEDIA_TYPES[ext]?.startsWith("image/")) throw new Error(`cover must be an image, got ${ext}`);
    resources.set(`cover${ext}`, { data: fs.readFileSync(file), media: MEDIA_TYPES[ext], cover: true });
  }

  // Book-only stylesheets from the config, added after each page's own. Their
  // url()s are read as root-relative to the input folder, like the site's.
  const extraCss = [];
  for (const [i, file] of opts.css.entries()) {
    const full = path.resolve(file);
    if (!fs.existsSync(full)) throw new Error(`css not found: ${full}`);
    const bookPath = `res/extra/${i + 1}-${path.basename(full)}`;
    stylesheets.set(bookPath, { href: `${origin}/`, text: fs.readFileSync(full, "utf8") });
    extraCss.push(bookPath);
  }

  writeStylesheets({ origin, pages: new Map(pages.map((p) => [p.route, p])) });

  const files = [
    // Order matters for the first two: mimetype stored, then the container.
    { name: "mimetype", data: "application/epub+zip", store: true },
    {
      name: "META-INF/container.xml",
      data: `${XML}<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`,
    },
    { name: "OEBPS/content.opf", data: opfDoc(book, pages) },
    { name: "OEBPS/nav.xhtml", data: navDoc(book, pages) },
    { name: "OEBPS/toc.ncx", data: ncxDoc(book, pages) },
    ...(opts.titlePage ? [{ name: "OEBPS/title.xhtml", data: titleDoc(book) }] : []),
    ...[...resources].map(([href, r]) => ({ name: `OEBPS/${href}`, data: r.data })),
    ...pages.map((page, i) => ({ name: `OEBPS/${page.file}`, data: pageDoc(page, i + 1, book, extraCss) })),
  ];

  writeZip(files, OUT);

  const count = (re) => [...resources.values()].filter((r) => re.test(r.media)).length;
  const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
  console.log(`epub: ${path.relative(process.cwd(), OUT)} (${kb} KB) -- "${book.title}"`);
  console.log(`  pages  ${pages.length}/${planned.length}${opts.titlePage ? " + title page" : ""}`);
  console.log(`  assets ${count(/css/)} css, ${count(/^image/)} images, ${count(/^font/)} fonts, ${count(/^(audio|video)/)} media`);
  if (warnings.size) console.warn(`\n  ${[...warnings].join("\n  ")}`);
}

build().catch((error) => {
  console.error(`epub: ${error.message}`);
  process.exit(1);
});
