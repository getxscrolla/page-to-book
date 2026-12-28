// All copy for the landing page lives here, and components only lay it out.
// Every claim about the exporter comes from its README on the `app` branch:
// check there before changing what it says it does.

export const REPO_URL = "https://github.com/getxscrolla/page-to-book";
// The exporter is on `app`. The default branch is this landing page, so every
// "get the code" link and the clone command have to name the branch.
export const APP_URL = `${REPO_URL}/tree/app`;
export const README_URL = `${REPO_URL}/blob/app/README.md`;
export const CLONE_COMMAND = `git clone -b app ${REPO_URL}.git`;
export const OLUM_URL = "https://olumjs.top/";
// The canonical host: scrolla.top itself redirects here.
export const SCROLLA_URL = "https://www.scrolla.top/";

export const logoContent = { name: "Page to Book" };

export const navbarContent = {
  primaryNavLabel: "Primary",
  skipToContent: "Skip to content",
  getStarted: "Get the code",
};

// Keep in the same order as the sections in src/page.html.
export const navLinks = [
  { href: "#start", label: "Make a book" },
  { href: "#features", label: "What it keeps" },
  { href: "#config", label: "Config" },
  { href: "#faq", label: "FAQ" },
];

export const heroContent = {
  titleLines: ["Write it for the web.", "Read it as a book."],
  description: "Page to Book is a public repo you clone. Write each chapter as a web page, run npm run epub on your own machine, and get an EPUB in your own HTML and CSS.",
  primaryCta: "Make your book",
  secondaryCta: "Open the app branch",
  supportedBy: "Supported by",
  supporter: "Scrolla, the online EPUB reader",
};

// The hero window: a file, and the page it becomes. Lines are either markup
// (tag) or the reader's words (text), which are set bolder.
export const heroSample = {
  file: "src/page.html",
  output: "field-guide.epub",
  heading: "Finding north",
  body: "Take the two stars at the end of the Plough. Follow the line they make, and you reach Polaris.",
  code: [
    { tag: '<main class="p-8">' },
    { tag: '  <h1 class="font-serif text-5xl">' },
    { text: "    Finding north" },
    { tag: "  </h1>" },
    { tag: '  <img src="/assets/plough.svg">' },
    { tag: '  <p class="mt-6 text-lg">' },
    { text: "    Take the two stars at the end" },
    { text: "    of the Plough. Follow the line" },
    { text: "    they make, and you reach Polaris." },
    { tag: "  </p>" },
    { tag: "</main>" },
  ],
};

export const copyLabels = { copy: "Copy", copied: "Copied", failed: "Select and copy" };

export const guideContent = {
  title: "Make your book",
  subtitle: "The app branch is a working Olum project with a sample book inside. Swap the sample for your own pages and export.",
  clone: { title: "Get the project", desc: "Clone the app branch, where the project lives. The main branch only holds this website." },
  dev: { title: "Start the live preview", desc: "Open localhost:3000, or the port it prints if 3000 is taken. The book reloads in your browser each time you save." },
  write: {
    title: "Write your pages",
    desc: "Replace the sample in src/page.html with your first chapter. It is plain HTML with Tailwind, and the <title> becomes the chapter's name in the contents.",
    more: "The sample has a second chapter in src/page-2/page.html. Replace it with yours, or delete the folder so it doesn't end up in your book. Images go in public/assets. Each folder with a page.html adds a chapter, sorted by path unless you list the order in \"pages\".",
  },
  name: { title: "Name your book", desc: "Replace the sample's epub.config.json, including its id, which belongs to the sample book. Without an id, the exporter derives one from your title and author. Set your own if those might change, so readers keep their bookmarks." },
  run: {
    title: "Export the EPUB",
    desc: "Stop the preview with Ctrl+C, then run this. It builds every page and writes field-guide.epub, the name set in \"out\", to the project folder. Open it in any EPUB reader, or read it in the browser with",
    link: "Scrolla",
  },
  readme: "Every option is in the app branch README",
  olum: "Olum documentation",
  agentTitle: "Using a coding agent?",
  agentDesc: "Give it this prompt along with your text, or the web app you want to turn into a book.",
};

export const cloneCommands = `${CLONE_COMMAND}
cd page-to-book
npm install`;

export const pageSample = `<head>
  <title>Finding north</title>
</head>

<main class="mx-auto max-w-2xl p-8">
  <h1 class="text-4xl font-bold">Finding north</h1>
  <p class="mt-4 text-lg">
    Take the two stars at the end of the Plough.
  </p>
</main>`;

export const configSample = `{
  "title": "Field Guide",
  "author": "Your Name",
  "lang": "en",
  "out": "field-guide.epub"
}`;

export const agentPrompt = `Make an EPUB from my content with Page to Book.
Read the instructions first: https://raw.githubusercontent.com/getxscrolla/page-to-book/app/README.md
Clone the project: ${CLONE_COMMAND}
Replace the sample pages in src/ with my book, one page.html per chapter, and delete any sample page left over.
In epub.config.json, set my title, author and out, and remove the sample's id.
Then run npm run epub and fix any warnings it prints.`;

// The README's example routes, in the exporter's default order.
export const routeMap = [
  { src: "src/page.html", chapter: "Chapter 1" },
  { src: "src/guide/intro/page.html", chapter: "Chapter 2" },
  { src: "src/page-2/page.html", chapter: "Chapter 3" },
];

export const featuresContent = {
  title: "It keeps what the browser drew",
};

export const features = [
  { title: "Rendered by Chrome", desc: "Each page's body is serialized as well-formed XHTML, so loose HTML, &copy; entities, bare boolean attributes and inline SVG all come out valid." },
  { title: "Your styles, in order", desc: "Local <link>s, inline <style>s and their @imports are kept in the order the page loads them, plus any book-only overrides you add." },
  { title: "Every asset packed", desc: "Images, srcset, inline url(), fonts, audio and video are copied in and re-pointed. Remote media is packed from the copy Chrome downloaded." },
  { title: "Links between chapters", desc: "/page-2, ../ and page-10.html#top all point at the matching chapter. Links to pages outside the book are dropped, with a warning." },
  { title: "Only the fonts you use", desc: "It keeps just the @font-face rules for fonts a page actually loaded, so the book doesn't carry every weight you declared." },
  { title: "Real components", desc: "Pages are an Olum app, so chapters can share headers, figures and data. JavaScript runs at build time, and the book gets the finished HTML." },
];

export const configContent = {
  title: "More control when you want it",
  subtitle: "Title and author are enough to start. Every key in epub.config.json is optional. Single values such as title, out or layout can also be passed as flags, which win over the file.",
  fileLabel: "epub.config.json",
  commandLabel: "Another edition from the same pages",
  note: "For a second edition, keep a second config file with its own title and out, and name it with --config. epub:pack exports the last build again without rebuilding.",
};

export const fullConfigSample = `{
  "title": "Field Guide",
  "author": "Your Name",
  "lang": "en",
  "out": "field-guide.epub",
  "pages": ["/", "/page-2"],
  "exclude": ["/404"],
  "remove": [".theme-switch"],
  "cover": "auto",
  "layout": "reflowable",
  "fonts": "used"
}`;

export const configCommand = "npm run epub:pack -- --config other-edition.json";

export const configKeys = [
  { key: "pages", desc: "Reading order. Without it, the root comes first, then the rest by path, so page-2 comes before page-10." },
  { key: "remove", desc: "CSS selectors stripped from every page, for site chrome a book doesn't need." },
  { key: "layout", desc: "\"reflowable\" for e-readers, or \"fixed\" for pre-paginated pages at the size set in \"viewport\", such as 900x1300." },
  { key: "cover", desc: "\"auto\" uses a screenshot of page 1. Or pass a path to your own image, or \"none\"." },
];

export const faqContent = {
  title: "Good to know",
};

export const faqs = [
  {
    q: "Can I make the EPUB online, here?",
    a: "No. This website only explains the project. The work happens in the repo's app branch: clone it, write your pages, run npm run epub, and the EPUB is written to your disk. Your pages are served on localhost and never uploaded.",
  },
  {
    q: "What do I need installed?",
    a: "Git, npm and Node 22.12 or newer. npm install also downloads Chrome through Puppeteer. If your npm setup blocks install scripts and Chrome is missing, run npx puppeteer browsers install chrome.",
  },
  {
    q: "Do I need to know Olum?",
    a: "Not to start. A page is an HTML file, and Tailwind classes work in it. When pages repeat themselves, Olum gives you components, loops and data; the sample book uses all three.",
  },
  {
    q: "I already have a web app. Can I use its pages?",
    a: "Yes. Move the pages you want into src/ and export as usual. If you would rather leave the app where it is, build it and point the script at its output from inside page-to-book: node scripts/epub.mjs --input ../my-app/dist. epub.config.json is not read in that case, so pass --title and --author too. The README covers client-rendered apps.",
  },
  {
    q: "Why did my Google Fonts disappear?",
    a: "An EPUB can't load remote stylesheets, so a remote <link> or @import is dropped with a warning. Put the font file in public/fonts and add an @font-face for it in src/main.css instead. The sample's public/index.html links Google Fonts, so you will see this warning until you remove that link.",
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

export const supporterContent = {
  title: "Supported by Scrolla",
  desc: "Scrolla is a free online EPUB reader built around continuous scrolling. Open the book you just exported in your browser, with nothing to install.",
  cta: "Read your EPUB on Scrolla",
};

export const ctaContent = {
  title: "Start your first chapter tonight.",
  subtitle: "The project, a sample book and the full instructions are all in the app branch.",
  cta: "Open the app branch",
};

export const footerContent = {
  tagline: "A public starter repo for writing an ebook as a web app.",
  navLabel: "Footer",
  links: [
    ...navLinks,
    { href: APP_URL, label: "App branch", external: true },
    { href: README_URL, label: "Instructions", external: true },
    { href: `${REPO_URL}/issues`, label: "Report a problem", external: true },
    { href: SCROLLA_URL, label: "Scrolla EPUB reader", external: true },
  ],
  copyright: `© ${new Date().getFullYear()} Page to Book`,
};

