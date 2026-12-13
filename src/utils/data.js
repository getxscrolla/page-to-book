// All copy for the landing page lives here, and components only lay it out.
// Every claim about the exporter comes from its README on the `tool` / `app`
// branches: check there before changing what it says it does.
import { BookOpen, Globe, Palette, Image, Link2, Type, Layers, LayoutTemplate, Terminal, FolderOpen, Package } from "olum-icons/lucide";
import { Github } from "olum-icons/fontawesome/brands";

export const REPO_URL = "https://github.com/getxscrolla/page-to-book";

export const logoContent = { name: "Page to Book" };

export const navbarContent = {
  primaryNavLabel: "Primary",
  skipToContent: "Skip to content",
  getStarted: "Get the code",
  themeToggleLabel: { whenLight: "Switch to dark theme", whenDark: "Switch to light theme" },
  menuLabel: { open: "Open menu", close: "Close menu" },
};

// Keep in the same order as the sections in src/page.html.
export const navLinks = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#config", label: "Config" },
  { href: "#faq", label: "FAQ" },
];

export const heroContent = {
  badge: "HTML/CSS to EPUB",
  titleLead: "Write a book as a web app.",
  titleHighlight: "Ship it as an EPUB.",
  description:
    "Page to Book opens every route of your built site in headless Chrome and packs what the browser drew, with its markup, CSS, fonts, images and links, into one EPUB 3 file. It knows nothing about your content, so the same command works for any book, brand or client.",
  primaryCta: "Get the code",
  secondaryCta: "See how it works",
  ctaNote: "Runs on your machine with Node. Your pages are served on localhost and never uploaded.",
  command: "npm run epub",
  frameLabel: "localhost/page-2",
  fileName: "my-book.epub",
  fileNote: "EPUB 3, ready for any reader",
};

export const howItWorksContent = {
  eyebrow: "How it works",
  title: "From routes to a finished book",
  subtitle: "A page opened from the unzipped book looks like the same page served from your build folder.",
};

export const steps = [
  { n: 1, title: "Build your pages", desc: "Write each chapter as a route in any framework, with Tailwind or plain CSS. The build prerenders every route into dist/." },
  { n: 2, title: "Run one command", desc: "npm run epub serves dist/ on localhost, opens each page in headless Chrome with JavaScript off, and keeps what it rendered." },
  { n: 3, title: "Open the EPUB", desc: "You get one EPUB 3 file with a nav, an NCX for older readers, a page list and a cover taken from a screenshot of page 1." },
];

export const toneClasses = {
  amber: "bg-amber/10 text-amber",
  teal: "bg-teal/10 text-teal",
};

export const featuresContent = {
  eyebrow: "Features",
  title: "It keeps what the browser drew",
  subtitle: "The exporter is white label: it reads whatever HTML and CSS your build produces, so nothing in it is tied to one book.",
};

export const features = [
  { icon: Globe, tone: "amber", title: "Rendered by Chrome", desc: "Each page's body is serialized as well-formed XHTML, so loose HTML, &copy; entities, bare boolean attributes and inline SVG all come out valid." },
  { icon: Palette, tone: "teal", title: "Your styles, in order", desc: "Local <link>s, inline <style>s and their @imports are kept in the order the page loads them, plus any book-only overrides you add." },
  { icon: Image, tone: "amber", title: "Every asset packed", desc: "Images, srcset, inline url(), fonts, audio and video are copied in and re-pointed. Remote media is packed from the copy Chrome downloaded." },
  { icon: Link2, tone: "teal", title: "Links between chapters", desc: "/page-2, ../ and page-10.html#top all point at the matching chapter. Links to pages outside the book are dropped, with a warning." },
  { icon: Type, tone: "amber", title: "Only the fonts you use", desc: "It keeps just the @font-face rules for fonts a page actually loaded, so the book doesn't carry every weight you declared." },
  { icon: Layers, tone: "teal", title: "Any framework", desc: "Astro, Next export, Eleventy, Hugo, Vite SSG or plain HTML. For a client-rendered SPA, turn on --js and Chrome runs the app first." },
];

export const configContent = {
  eyebrow: "Config",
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
  { icon: FolderOpen, key: "pages", desc: "Reading order. Without it, the root comes first, then the rest by path, so page-2 comes before page-10." },
  { icon: Terminal, key: "remove", desc: "CSS selectors stripped from every page, for site chrome a book doesn't need." },
  { icon: LayoutTemplate, key: "layout", desc: "\"reflowable\" for e-readers, or \"fixed\" for pre-paginated pages at your viewport size." },
  { icon: Package, key: "cover", desc: "\"auto\" uses a screenshot of page 1. Or pass a path to your own image, or \"none\"." },
];

export const faqContent = {
  title: "Questions",
  subtitle: "What an EPUB can carry, and what it can't.",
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
    a: "The exporter prints a warning for everything it leaves out: missing files, file types an EPUB can't carry, pages that rendered empty, dropped links, and remote images the browser never loaded. Read them after each export.",
  },
];

export const ctaContent = {
  title: "Turn your next site into a book",
  subtitle: "Get the exporter from GitHub, replace the sample pages with your own, and run npm run epub.",
  cta: "Get the code on GitHub",
  note: "Needs Node and npm. Puppeteer installs Chrome for you.",
};

export const footerContent = {
  tagline: "An HTML/CSS to EPUB exporter. Build any web app, export it as an ebook.",
  columns: [
    { title: "Product", links: navLinks },
    { title: "Project", links: [{ href: REPO_URL, label: "Source on GitHub", external: true }] },
  ],
  copyright: `© ${new Date().getFullYear()} Page to Book`,
};

export const socialLinks = [{ name: "GitHub", url: REPO_URL, icon: Github }];

export const logoIcon = BookOpen;
