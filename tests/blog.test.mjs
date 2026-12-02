import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { parseArticle, loadArticles, tehranToday } from "../scripts/render-blog.mjs";

const root = new URL("../", import.meta.url);

test("an article without its meta block is refused", () => {
  assert.throws(() => parseArticle("x", "<section>body</section>"), /meta/);
  assert.throws(() => parseArticle("x", '<!--meta {"title": "t"} -->body'), /description/);
});

test("every published article is built with its own canonical, description, one h1 and BlogPosting schema", async () => {
  const today = tehranToday();
  const all = await loadArticles();
  const slugs = all.filter((a) => a.date <= today).map((a) => a.slug);
  // before the first Saturday the blog is empty: the index names the start date and the home page has no blog section
  if (!slugs.length) {
    const index = await readFile(new URL("public/blog/index.html", root), "utf8");
    assert.match(index, all.length ? /نخستین مطلب وبلاگ/ : /به‌زودی منتشر می‌شود/);
    assert.ok(!(await readFile(new URL("public/index.html", root), "utf8")).includes('id="blog"'));
  }
  // articles whose day has not come are not built (they appear with the weekly rebuild)
  const built = new Set((await readdir(new URL("public/blog/", root))).map((f) => f.replace(/.html$/, "")));
  for (const a of all.filter((x) => x.date > today)) assert.ok(!built.has(a.slug), `${a.slug} is published before ${a.date}`);
  for (const slug of slugs) {
    const html = await readFile(new URL(`public/blog/${slug}.html`, root), "utf8");
    assert.match(html, new RegExp(`<link rel="canonical" href="https://afarineshshiraz.ir/blog/${slug}">`));
    assert.match(html, /<meta name="description" content="[^"]{80,}">/);
    assert.equal(html.match(/<h1/g).length, 1);
    assert.match(html, /"@type":"BlogPosting"/);
    assert.ok(!html.includes("<!-- shared:"), `${slug}: shared blocks were not filled`);
  }
});

test("an article shorter than 700 words is refused", () => {
  const meta = JSON.stringify({ title: "t", description: "d", date: "2027-01-01", lede: "l", category: "study", image: "yard", imageAlt: "a" });
  assert.throws(() => parseArticle("x", `<!--meta ${meta}-->${"<p>واژه</p>".repeat(50)}`), /700/);
});

test("the withdrawn articles redirect to the blog index", async () => {
  const ht = await readFile(new URL("public/.htaccess", root), "utf8");
  assert.match(ht, /RewriteRule \^blog\/\(weekly-study-plan\|choosing-school-shiraz\)\/\?\$ \/blog\/ \[R=301,L\]/);
});
