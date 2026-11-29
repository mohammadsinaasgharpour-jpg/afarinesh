// Builds the English inner pages: content/pages-en/<name>.html becomes public/en/<name>.html, served at /en/<name>,
// with the header, footer and floating buttons of the English home page (public/en.html, so run after render-en.mjs).
// Each English page and its Persian twin name each other as hreflang alternates; the language links in the header and
// footer lead to the twin page instead of the home page. The English home page's footer gets links to these pages.
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const SITE = "https://afarineshshiraz.ir";
const FA = /[؀-ۿ]/;

function between(html, start, end, label) {
  const a = html.indexOf(start);
  const b = a < 0 ? -1 : html.indexOf(end, a);
  if (a < 0 || b < 0) throw new Error(`render-en-pages: ${label} not found in en.html`);
  return html.slice(a, b + end.length);
}

/** The English pages, in footer order, with their footer label. */
export const EN_PAGES = [
  ["language-school", "Gandom Language School"],
  ["careers", "Work with us"],
  ["privacy", "Privacy and terms of use"],
];

export const alternates = (name) => `<link rel="alternate" hreflang="fa" href="${SITE}/${name}">
<link rel="alternate" hreflang="en" href="${SITE}/en/${name}">
<link rel="alternate" hreflang="x-default" href="${SITE}/${name}">`;

const footerLinks = EN_PAGES.map(([name, label]) => `\n        <li><a href="/en/${name}">${label}</a></li>`).join("");

/** en.html with links to the English inner pages in its footer (once). */
export function withFooterLinks(en) {
  if (en.includes('href="/en/privacy"')) return en;
  const anchor = '<li><a href="/" hreflang="fa" lang="fa">فارسی</a></li>';
  const at = en.indexOf(anchor, en.indexOf('<footer class="site-footer">'));
  if (at < 0) throw new Error("render-en-pages: the Persian link was not found in the footer of en.html");
  return en.slice(0, at + anchor.length) + footerLinks + en.slice(at + anchor.length);
}

export function blocksFor(en, name) {
  // the language links lead to the same page in Persian
  const toTwin = (html) => html.split('href="/" hreflang="fa"').join(`href="/${name}" hreflang="fa"`);
  return {
    alternates: alternates(name),
    icons: between(en, '<link rel="icon"', '<link rel="preload" href="/assets/fonts/lalezar-latin.woff2" as="font" type="font/woff2" crossorigin>', "icons"),
    "theme-script": between(en, "<script>(function(){var t;", "</script>", "theme-script"),
    css: between(en, "<!-- css:start -->", "<!-- css:end -->", "css"),
    sprite: between(en, '<svg width="0" height="0" class="sprite"', "</svg>\n", "sprite").trimEnd(),
    // section links point back to the English home page
    header: toTwin(between(en, '<header class="site-header"', "</header>", "header")).replace(/(<a\b[^>]*?\shref=)"#([\w-]+)"/g, '$1"/en#$2"'),
    footer: toTwin(between(en, '<footer class="site-footer">', "</footer>", "footer")),
    floating: between(en, '<a class="insta-fab"', "data-toasts></div>", "floating"),
  };
}

export function renderEnPage(template, blocks) {
  const html = template.replace(/<!-- shared:([\w-]+) -->/g, (m, key) => {
    if (!(key in blocks)) throw new Error(`unknown shared block ${key}`);
    return blocks[key];
  });
  // the only Persian left on purpose is the link back to the Persian site
  const stray = html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "").replace(/>فارسی</g, "><").match(new RegExp(`[^<>]*${FA.source}[^<>]*`));
  if (stray) throw new Error(`render-en-pages: Persian text left in an English page: ${stray[0].trim().slice(0, 60)}`);
  return html;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const enFile = new URL("public/en.html", root);
  const en = withFooterLinks(await readFile(enFile, "utf8"));
  await writeFile(enFile, en);
  await mkdir(new URL("public/en/", root), { recursive: true });
  for (const file of (await readdir(new URL("content/pages-en/", root))).filter((f) => f.endsWith(".html"))) {
    const name = file.slice(0, -5);
    const html = renderEnPage(await readFile(new URL(`content/pages-en/${file}`, root), "utf8"), blocksFor(en, name));
    await writeFile(new URL(`public/en/${file}`, root), html);
    console.log(`rendered en/${file}`);
  }
}
