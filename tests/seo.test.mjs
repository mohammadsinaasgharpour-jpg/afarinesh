// SEO checks on every built page in public/ (run `npm run build` first): each indexable page has its own title and
// description, names itself as canonical, has one H1, valid JSON-LD, images with alt and size, internal links that
// resolve to a page, and hreflang pairs that point back at each other.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC = fileURLToPath(new URL("../public/", import.meta.url));
const SITE = "https://afarineshshiraz.ir";
const SKIP = new Set(["404.html", "admin.html"]);

function pages() {
  const out = [];
  const walk = (dir, rel = "") => {
    for (const e of readdirSync(join(PUBLIC, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!["assets", "admin", "api", "library"].includes(e.name)) walk(dir, r); }
      else if (r.endsWith(".html") && !SKIP.has(r) && !/^google[0-9a-f]{16}\.html$/.test(r)) out.push(r);
    }
  };
  walk(PUBLIC);
  return out;
}
const urlOf = (rel) => rel === "index.html" ? "/" : rel.endsWith("/index.html") ? `/${rel.slice(0, -10)}` : `/${rel.slice(0, -5)}`;
/** Does a site path lead to a page in public/? */
const resolves = (path) => {
  const p = path.replace(/[?#].*$/, "").replace(/^\//, "");
  if (p === "" || p === "en") return true;
  if (p.startsWith("library/") || p === "library" || p.startsWith("api/")) return true;
  return [p, `${p}.html`, `${p.replace(/\/$/, "")}/index.html`].some((f) => f && existsSync(join(PUBLIC, f)) && !f.endsWith("/"));
};

const all = pages().map((rel) => {
  const html = readFileSync(join(PUBLIC, rel), "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  return {
    rel, url: SITE + urlOf(rel), html, head,
    title: (head.match(/<title>([^<]*)<\/title>/) || [])[1],
    desc: (head.match(/<meta name="description" content="([^"]*)"/) || [])[1],
    canonical: (head.match(/<link rel="canonical" href="([^"]+)"/) || [])[1],
    noindex: /<meta name="robots" content="[^"]*noindex/.test(head),
  };
});
const indexable = all.filter((p) => !p.noindex);

test("there are pages to check", () => assert.ok(indexable.length >= 10, `only ${indexable.length} pages`));

test("every indexable page has a title of sensible length and names itself as canonical", () => {
  for (const p of indexable) {
    assert.ok(p.title && p.title.length >= 15 && p.title.length <= 80, `${p.rel}: title "${p.title}"`);
    assert.equal(p.canonical, p.url, `${p.rel}: canonical`);
  }
});

test("every indexable page has a meta description of 50 to 170 characters", () => {
  for (const p of indexable) assert.ok(p.desc && p.desc.length >= 50 && p.desc.length <= 170, `${p.rel}: description is ${p.desc?.length} characters`);
});

test("no two pages share a title or a description", () => {
  for (const key of ["title", "desc"]) {
    const seen = new Map();
    for (const p of indexable) {
      assert.ok(!seen.has(p[key]), `${p.rel} and ${seen.get(p[key])} share a ${key}`);
      seen.set(p[key], p.rel);
    }
  }
});

test("every page has exactly one H1 and its html lang", () => {
  for (const p of all) {
    assert.equal((p.html.match(/<h1[\s>]/g) || []).length, 1, `${p.rel}: H1 count`);
    assert.match(p.html, /<html lang="(fa|en)"/, `${p.rel}: lang`);
  }
});

test("Open Graph title, description, url and image on every indexable page", () => {
  for (const p of indexable) for (const k of ["og:title", "og:description", "og:url", "og:image"]) assert.match(p.head, new RegExp(`<meta property="${k}" content="[^"]+"`), `${p.rel}: ${k}`);
});

test("every JSON-LD block parses", () => {
  for (const p of all) for (const [, json] of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(json), `${p.rel}: JSON-LD`);
});

test("every image has alt text, width and height", () => {
  for (const p of all) for (const [tag] of p.html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(tag, /\salt="/, `${p.rel}: ${tag.slice(0, 80)}`);
    assert.match(tag, /\swidth="\d+"/, `${p.rel}: width ${tag.slice(0, 80)}`);
    assert.match(tag, /\sheight="\d+"/, `${p.rel}: height ${tag.slice(0, 80)}`);
  }
});

test("internal links lead to a page that exists", () => {
  for (const p of all) for (const [, href] of p.html.matchAll(/<a\b[^>]*\shref="(\/[^"]*)"/g)) assert.ok(resolves(href), `${p.rel}: broken link ${href}`);
});

test("hreflang alternates point back to each other", () => {
  const byUrl = new Map(all.map((p) => [p.url, p]));
  for (const p of indexable) {
    const alts = [...p.head.matchAll(/hreflang="(fa|en)" href="([^"]+)"/g)];
    if (!alts.length) continue;
    assert.ok(alts.some(([, , href]) => href === p.url), `${p.rel}: hreflang does not include the page itself`);
    for (const [, , href] of alts) {
      const twin = byUrl.get(href);
      assert.ok(twin, `${p.rel}: hreflang target ${href} is not a page`);
      assert.ok(twin.head.includes(`href="${p.url}"`), `${twin.rel} does not point back to ${p.url}`);
    }
  }
});
