// All copy for the landing page lives here, and components only lay it out.
// Every claim about the exporter comes from its README on the `tool` / `app`
// branches: check there before changing what it says it does.
import { Globe, Palette, Image, Link2, Type, Layers } from "olum-icons/lucide";
import { Github } from "olum-icons/fontawesome/brands";

export const REPO_URL = "https://github.com/getxscrolla/page-to-book";

export const logoContent = { name: "Page to Book" };

export const navbarContent = {
  primaryNavLabel: "Primary",
  skipToContent: "Skip to content",
  getStarted: "Get the code",
  themeToggleLabel: { whenDark: "Switch to light theme", whenLight: "Switch to dark theme" },
  menuLabel: { open: "Open menu", close: "Close menu" },
};

// Keep in the same order as the sections in src/page.html.
export const navLinks = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "What it keeps" },
  { href: "#config", label: "Config" },
  { href: "#faq", label: "FAQ" },
];

export const heroContent = {
  title: "Your website, bound as an ebook.",
  description:
    "Write each chapter as a web page, styled with the CSS you already know. One command opens every route in headless Chrome and packs what it drew into an EPUB 3 file that looks the way it does in the browser.",
  primaryCta: "Get the code",
  secondaryCta: "See how it works",
  ctaNote: "Runs on your machine with Node. Pages are served on localhost and never uploaded.",
};

// The terminal in the hero. The lines follow the exporter's real output; the
// book and its numbers are a made-up example, marked as such on the page.
export const heroTerminal = {
  title: "~/field-guide",
  command: "npm run epub",
  lines: [
    { text: 'epub: field-guide.epub (1.2 MB) -- "Field Guide"', tone: "ok" },
    { text: "  pages  12/12 + title page", tone: "plain" },
    { text: "  assets 2 css, 18 images, 3 fonts, 0 media", tone: "plain" },
    { text: "  remote stylesheet dropped: fonts.googleapis.com", tone: "warn" },
  ],
  sampleNote: "Example output",
};

export const heroBook = { title: "Field Guide", author: "Acme", format: "EPUB 3" };

export const howItWorksContent = {
  title: "Routes in, chapters out",
  subtitle: "Every route of your site becomes one chapter. The root comes first, then the rest by path, unless you set the order yourself.",
};

// The README's own example of how routes map to chapters.
export const routeMap = [
  { src: "src/page.html", route: "/", chapter: "Chapter 1" },
  { src: "src/page-2/page.html", route: "/page-2", chapter: "Chapter 2" },
  { src: "src/guide/intro/page.html", route: "/guide/intro", chapter: "Chapter 3" },
];

export const steps = [
  { n: 1, title: "Build your pages", desc: "Write each chapter as a route in any framework, with Tailwind or plain CSS. The build prerenders every route into dist/." },
  { n: 2, title: "Run one command", desc: "npm run epub serves dist/ on localhost, opens each page in headless Chrome with JavaScript off, and keeps what it rendered." },
  { n: 3, title: "Open the EPUB", desc: "You get one EPUB 3 file with a nav, an NCX for older readers, a page list and a cover taken from a screenshot of page 1." },
];

export const featuresContent = {
  title: "It keeps what the browser drew",
  subtitle: "The exporter is white label. It reads whatever HTML and CSS your build produces, so nothing in it is tied to one book, brand or client.",
};

export const features = [
  { icon: Globe, title: "Rendered by Chrome", desc: "Each page's body is serialized as well-formed XHTML, so loose HTML, &copy; entities, bare boolean attributes and inline SVG all come out valid." },
  { icon: Palette, title: "Your styles, in order", desc: "Local <link>s, inline <style>s and their @imports are kept in the order the page loads them, plus any book-only overrides you add." },
  { icon: Image, title: "Every asset packed", desc: "Images, srcset, inline url(), fonts, audio and video are copied in and re-pointed. Remote media is packed from the copy Chrome downloaded." },
  { icon: Link2, title: "Links between chapters", desc: "/page-2, ../ and page-10.html#top all point at the matching chapter. Links to pages outside the book are dropped, with a warning." },
  { icon: Type, title: "Only the fonts you use", desc: "It keeps just the @font-face rules for fonts a page actually loaded, so the book doesn't carry every weight you declared." },
  { icon: Layers, title: "Any framework", desc: "Astro, Next export, Eleventy, Hugo, Vite SSG or plain HTML. For a client-rendered SPA, turn on --js and Chrome runs the app first." },
];

export const configContent = {
  title: "One file, every key optional",
  subtitle: "A flag with the same name overrides any key, and --config switches files, so one project can ship several branded editions.",
  fileLabel: "epub.config.json",
  cliLabel: "Or from the command line",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Select and copy",
};

export const configSample = `{
  "title": "Field Guide",
  "author": "Acme",
  "lang": "en",
  "out": "field-guide.epub",
  "pages": ["/", "/page-2"],
  "exclude": ["/404"],
  "remove": [".theme-switch"],
  "css": ["epub.css"],
  "cover": "auto",
  "layout": "reflowable",
  "fonts": "used"
}`;

export const cliSample = `node scripts/epub.mjs --input ../my-site/dist \\
  --title "Field Guide" --author "Acme" --out field-guide.epub`;

export const configKeys = [
  { key: "pages", desc: "Reading order. Without it, the root comes first, then the rest by path, so page-2 comes before page-10." },
  { key: "remove", desc: "CSS selectors stripped from every page, for site chrome a book doesn't need." },
  { key: "layout", desc: "\"reflowable\" for e-readers, or \"fixed\" for pre-paginated pages at your viewport size." },
  { key: "cover", desc: "\"auto\" uses a screenshot of page 1. Or pass a path to your own image, or \"none\"." },
];

export const faqContent = {
  title: "What an EPUB can't carry",
  subtitle: "The exporter prints a warning for everything it leaves out. These are the ones people hit first.",
};

export const faqs = [
  {
    q: "Does it work with my framework?",
    a: "Yes, as long as the build writes a folder of HTML. Point --input at it. Prerendered and static sites work as they are. For a client-rendered SPA, pass --js and list the routes in \"pages\": a route with no file of its own is served the app's index.html, the same fallback an SPA host uses.",
  },
  {
    q: "Why did my Google Fonts disappear?",
    a: "An EPUB can't load remote stylesheets, so a remote <link> or @import is dropped with a warning. Self-host the font and use a local @font-face instead.",
  },
  {
    q: "Why don't my responsive breakpoints apply?",
    a: "Reflowable readers use their own page size, so md: and up usually won't fire. Add book-only overrides with \"css\", or use \"layout\": \"fixed\" with a viewport that matches the design.",
  },
  {
    q: "What about <canvas> and scripts?",
    a: "Readers don't run the book's JavaScript, so scripts, on* handlers and javascript: URLs are removed, and anything drawn only by script at read time won't survive.",
  },
  {
    q: "How do I know what was skipped?",
    a: "Read the warnings after each export. They list missing files, file types an EPUB can't carry, pages that rendered empty, dropped links, and remote images the browser never loaded.",
  },
];

export const ctaContent = {
  title: "Turn your next site into a book.",
  subtitle: "Get the exporter from GitHub, replace the sample pages with your own, and run one command.",
  cta: "Get the code on GitHub",
  command: "npm run epub",
  note: "Needs Node and npm. Puppeteer installs Chrome for you.",
};

export const footerContent = {
  tagline: "An HTML/CSS to EPUB exporter. Build any web app, export it as an ebook.",
  columns: [
    { title: "On this page", links: navLinks },
    { title: "Project", links: [{ href: REPO_URL, label: "Source on GitHub", external: true }] },
  ],
  copyright: `© ${new Date().getFullYear()} Page to Book`,
};

export const socialLinks = [{ name: "GitHub", url: REPO_URL, icon: Github }];
