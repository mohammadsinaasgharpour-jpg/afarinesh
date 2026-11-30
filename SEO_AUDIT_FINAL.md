# SEO audit: afarineshshiraz.ir (2026-11-30)

Evidence comes from crawling the live site twice with a script: `before.json` before the changes and `after.json` after the deploy. Both crawls started from the home page and the sitemap and followed every internal link. Each page's HTML was read: head tags, H1/H2, JSON-LD, `<img>`, `<a>` and `<button>`. Every link and image URL was requested, and the status code was recorded. Nothing below is estimated. Where data was not available (Search Console, search volumes), the report says so.

## 1. Summary

The site was already technically sound before this pass:
- every page is its own canonical;
- no broken links or images;
- every image had alt text and set dimensions;
- the JSON-LD was valid;
- the sitemap is built on each request from the pages on the host.

This pass fixed the remaining issues it found (section 13). It also added `tests/seo.test.mjs`, which re-checks every built page on every `npm test` run.

**One duplicate-content problem is still open:** the old library copy at `afarinash-library.vercel.app` (section 4). It needs your approval to change.

## 2. Inventory

| | Count |
|---|---|
| URLs crawled | 20 |
| HTML pages answering 200 | 16 (3 of them are `/privacy?from=…`, which name `/privacy` as canonical) |
| Indexable pages (self-canonical, no noindex) | 13, all in the sitemap and none missing from it |
| Internal and external links | 23 distinct targets, 0 broken |
| Image files | 52 distinct, all 200 |
| `<img>` tags across pages | 125: 125 with alt, 125 with width and height |
| Buttons | 321 (224 are book buttons in the library catalogue), 0 without an accessible name |
| Invalid JSON-LD blocks | 0 |
| Videos, PDFs, downloadable documents | none on the site |

### Domains and subdomains

| Host | What it is | Decision |
|---|---|---|
| `afarineshshiraz.ir` | The site (PHP on Mihan cPanel) | Canonical home of everything |
| `www.afarineshshiraz.ir` | — | Redirects 301 to the bare domain (one hop) |
| `http://…` | — | Redirects 301 to https |
| `library.afarineshshiraz.ir` | Old library address | Not in DNS (no answer); the library lives at `/library/` |
| `afarinesh-site.vercel.app` | Old copy of the site, still hosts the Telegram relay | Redirects 308 to the main domain since 2026-11-27; only `/api/relay` stays |
| `afarinash-library.vercel.app` | Old copy of the library | **Still live, indexable and self-canonical: a duplicate of `/library/`.** Not fixed (section 4) |

## 3. Indexable pages after the changes

| URL | Intent | Primary topic | Title len | Desc len | H1 | Schema | hreflang |
|---|---|---|---|---|---|---|---|
| `/` | Brand, local, admissions research | دبیرستان غیردولتی آفرینش شیراز | 54 | 142 | 1 | HighSchool+LocalBusiness, WebSite, FAQPage, Person ×29, ItemList | fa/en/x-default |
| `/en` | Brand (English) | Afarinesh High School Shiraz | 74 | 155 | 1 | HighSchool+LocalBusiness, WebPage, FAQPage, Person | fa/en/x-default |
| `/pre-registration` | Transactional: enrolment | پیش‌ثبت‌نام ۱۴۰۶-۱۴۰۷ | 54 | 145 | 1 | BreadcrumbList | none (no English page by decision) |
| `/careers` | Transactional: job application | دعوت به همکاری | 47 | 127 | 1 | BreadcrumbList | fa/en/x-default |
| `/en/careers` | Same, in English | Work with us | 44 | 157 | 1 | BreadcrumbList | fa/en/x-default |
| `/language-school` | Local, transactional | آموزشگاه زبان گندم شیراز | 76 | 137 | 1 | EducationalOrganization, Course ×5, BreadcrumbList | fa/en/x-default |
| `/en/language-school` | Same, in English | Gandom Language School | 76 | 162 | 1 | EducationalOrganization, BreadcrumbList | fa/en/x-default |
| `/privacy` | Trust / legal | حریم خصوصی | 59 | 126 | 1 | BreadcrumbList | fa/en/x-default |
| `/en/privacy` | Same, in English | Privacy | 56 | 127 | 1 | BreadcrumbList | fa/en/x-default |
| `/blog/` | Informational hub | وبلاگ آفرینش | 60 | 141 | 1 | Blog, BreadcrumbList | none |
| `/blog/weekly-study-plan` | Informational | برنامه‌ریزی درسی هفتگی | 67 | 136 | 1 | BlogPosting, FAQPage, BreadcrumbList | none |
| `/library/` | Navigational / tool | کتابخانه مدرسه آفرینش | 56 | 156 | 1 | WebSite+SearchAction, CollectionPage, Book list, Library | none |
| `/library/privacy/` | Trust / legal | حریم خصوصی کتابخانه | 49 | 91 | 1 | BreadcrumbList (new) | none |

No two pages share a title, description or H1. The home page covers the contact and location information (`/#contact`). There is no separate contact page, and none is needed.

## 4. Duplicate content and cannibalisation

- **`afarinash-library.vercel.app` (P0, not fixed).** It serves the whole library catalogue with `canonical` pointing to itself and `index, follow`. It competes with `/library/`, and borrow requests sent there go to an old store that the panel does not read. The fix is ready: a 308 redirect to `https://afarineshshiraz.ir/library/…`, keeping its `/admin` and `/api` working so stored requests stay readable. The permission check refused deploying it, because it changes a separate Vercel project from a folder outside this repository (`Desktop/library/afarinash-library`). Approval is needed.
- `/privacy?from=…` (3 variants): already canonicalised to `/privacy`. No action needed.
- Brand pages: only the home page targets the brand queries. The blog and other pages link to it and do not compete for the brand terms.
- The library page title uses «مدرسه آفرینش». That is a natural variant and supports the brand rather than competing with it.

## 5. Keyword and intent map

No search-volume data was available, so priority is qualitative.

| Topic / variant | Intent | Target URL | Priority | Coverage after |
|---|---|---|---|---|
| دبیرستان آفرینش، دبیرستان آفرینش شیراز، آفرینش شیراز | Navigational | `/` | High | Title, H1, schema `name`/`alternateName`, FAQ |
| مدرسه آفرینش، مدرسه آفرینش شیراز | Navigational | `/` | High | FAQ text, alternateName, photo alts |
| دبیرستان/مدرسه غیردولتی آفرینش | Navigational | `/` | High | Title, H1, schema |
| دبیرستان/مدرسه غیرانتفاعی آفرینش | Navigational | `/` | High | **New:** FAQ answer explains it is the older name of «غیردولتی»; two alternateNames |
| دبیرستان پژوهش‌محور آفرینش | Brand, informational | `/` | Medium | Approach section, schema |
| مدرسه پسرانه دوره اول متوسطه شیراز | Local, commercial | `/` | High | Title, description, FAQ |
| ثبت نام / پیش‌ثبت‌نام آفرینش، شرایط ثبت‌نام | Transactional | `/pre-registration` | High | Title, description, H1, steps |
| مدرسه غیردولتی / غیرانتفاعی در شیراز | Local, comparison | `/`, blog guides | Medium | FAQ; blog articles as they publish |
| آموزشگاه زبان گندم شیراز | Local, transactional | `/language-school` | Medium | Title, H1, schema |
| استخدام معلم / دعوت به همکاری آفرینش | Transactional | `/careers` | Low | Title, H1 |
| کتابخانه مدرسه آفرینش | Navigational | `/library/` | Low | Title, H1 |
| Afarinesh High School Shiraz | Navigational (English) | `/en` | Medium | Title, H1, schema |
| شهریه آفرینش | Commercial | — | — | **Not targeted:** the school publishes no tuition, and none was invented |
| مدرسه پرورش‌محور آفرینش | — | — | — | **Not used:** the site describes the school as «پژوهش‌محور» (research-based), not «پرورش‌محور». Needs the school's confirmation before it is used |
| مدرسه دخترانه آفرینش | — | — | — | Not applicable: the school is for boys |

## 6. Entity and local SEO

- Schema `HighSchool+LocalBusiness` (`@id …/#school`) has the name, 12 alternate names (2 new), address (Narvan Street, corner of Alley 14, Chenchene, Shiraz), coordinates, four phone contact points, opening hours, logo, photos and an Instagram `sameAs`. It is consistent with the visible footer and contact section.
- 29 teachers are `Person` entities with `worksFor` the school and only the credentials shown on their cards.
- The two phone numbers (+98 71 3229 3194, +98 71 3229 5122), the address and the email are the same on every page in both languages. No discrepancies were found.

## 7. Images, logo and icons

- **Alt text:** 39 of the home page's 48 alt texts ended with «… دبیرستان آفرینش شیراز». That was mainly the 29 teacher photos, whose card already names the school. Teacher alts are now «name، role» (English: "name, role"). Phrase repetitions in alts on the home page went from 39 to 10, and those 10 are school photos where the place is part of the description.
- All 125 images are first-party WebP or PNG with width and height set. They are cached for 30 days. The above-the-fold hero is preloaded with `fetchpriority="high"`, and the rest load lazily.
- The logo is `logo-mark-96.webp` with alt «نشان دبیرستان غیردولتی آفرینش». It links home, and the schema `logo` points to the same mark.
- Icons are one inline SVG sprite. Decorative uses are `aria-hidden`; icon-only buttons and links (menu, theme, Instagram, to-top) have aria-labels. The crawler found no unlabelled buttons and no empty links.
- No vague link or button labels («بیشتر», «کلیک کنید», «اینجا», "click here") on any page.

## 8. Technical

- `robots.txt` blocks only `/api/` and `/library/admin/`. CSS, JS and images are allowed, and it references `/sitemap.xml`.
- Sitemap: built per request (`php/sitemap.php`) from indexable files. It includes hreflang alternates and image entries. Unpublished scheduled articles are not on the host, so they cannot appear. Deleted articles are now removed from the host on deploy (fixed 2026-11-29; the 8 stale articles return 404 and left the sitemap).
- One-hop www→bare and http→https redirects. Trailing-slash URLs are consistent with each page's canonical.
- Before every deploy, CI now checks that all PHP files parse. It runs on push, on the 15-minute schedule and in the weekly blog job.

## 9. AEO / GEO / SXO

- The home page FAQ has 12 questions, mirrored in FAQPage schema by `scripts/seo-sync.mjs`. It answers what the school is, where it is, class sizes, admission steps, advisers and tests. One answer now also covers «غیرانتفاعی».
- `llms.txt` and the AI-crawler rules in `robots.txt` were already in place.
- CTAs are descriptive: «پیش‌ثبت‌نام آنلاین», «درخواست مشاوره», «تماس با مدرسه», "Open the enrolment form (Persian)".

## 10. Validation

| Check | Result |
|---|---|
| `npm test` | 93 pass, 0 fail, 2 skipped (PHP sitemap test runs in CI only) |
| New `tests/seo.test.mjs` | 10/10 pass. Shown to fail when a canonical is broken on purpose |
| CI after push | `test` and `deploy` succeeded for 36a7d12 |
| Live recrawl | 0 broken links, 0 broken images, 0 invalid JSON-LD, 0 redirecting internal links |

## 11. Changes in this pass (commits 572bbe1, 36a7d12)

| File | Change |
|---|---|
| `scripts/render-team.mjs` | Teacher photo alt: name and role only |
| `scripts/render-en.mjs` | Matching English alt; dictionary lookup tried first |
| `public/index.html` | FAQ answer names «دبیرستان غیرانتفاعی آفرینش» as the older name; 2 alternateNames |
| `content/en.json` | Key updated to the new Persian FAQ text |
| `content/pages/language-school.html` | Description 183 → 137 characters |
| `content/pages-en/language-school.html` | Description 194 → 162 characters |
| `scripts/render-blog.mjs` | Blog index title 74 → 60, description 177 → 141 characters |
| `library/privacy/index.html` (+ built copy) | Open Graph tags and BreadcrumbList added |
| `tests/seo.test.mjs` | New: title, description, canonical, H1, lang, OG, JSON-LD, alt and size, internal links, hreflang reciprocity |

Earlier in the same session:
- English `/en/privacy`, `/en/careers` and `/en/language-school` with hreflang pairs (0013fea).
- Blog Contact link, empty related box, and stale articles removed (e4371e1).

## 12. Remaining issues

1. **`afarinash-library.vercel.app` duplicate** (P0): approval is needed to deploy the redirect (section 4).
2. Three titles are 74–76 characters (`/en`, `/language-school`, `/en/language-school`), so Google may cut them. Left as is because the cut part is a secondary modifier.
3. `/pre-registration` and the blog have no English versions (by decision and because of size).
4. No separate teacher profile pages: verified biographies don't exist yet.

## 13. Needs the school's confirmation

- Whether the school wants to be described as «پرورش‌محور» (the site currently says «پژوهش‌محور»).
- Teacher biographies and qualifications beyond the role and degree on each card, for profile pages.
- Tuition: nothing is published, and nothing was added.

## 14. Not available

- Google Search Console, Bing Webmaster Tools and analytics: no access from this environment. Search Console belongs to the vice-principal, so no impressions, clicks, CTR or coverage data are reported.
- Search volumes: not available, so none are given.
