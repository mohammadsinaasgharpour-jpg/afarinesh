Scope (updated 2026-11-30): the live site https://afarineshshiraz.ir (PHP on a shared cPanel host behind the
BitNinja firewall) and the source code of this repository. Also in scope, read-only: https://afarinesh-site.vercel.app/api/relay
(it must refuse any request that is not signed by the school host). Out of scope: api.telegram.org, the Vercel and
Supabase dashboards, the hosting control panel (cPanel / Mihan WebHost), GitHub, and any other host.

The site: static pages (Persian and /en), a blog, a school library at /library/, and PHP endpoints under /api/:
- public forms (POST JSON): /api/inquiries, /api/pre-registration, /api/careers, /api/language; rate-limited per IP in MySQL,
  with a honeypot field and a minimum fill time
- /api/admin: staff panel (session cookie afarinesh_admin, SameSite=Strict). action=login (password or a 6-digit code),
  action=send-code (sends a code to the staff Telegram channel), list/update/delete/csv/settings/password, all
  needing a session; POST requires a same-origin Origin header
- /api/site-edit: page editor and photo upload for the signed-in admin
- /api/deploy: pulls the public GitHub repository; it does nothing unless main moved
- /api/relay-key (public key), /api/google-verify, /sitemap.xml (built per request)
- /library/api/books.php, request.php (borrow requests), session.php (library staff sign-in), /library/api/admin/
The admin panel page is /admin. Source: php/api/*.php, php/api/_lib/*.php, library-php/api/, public/assets/js/*.js.

Rules:
- Non-destructive only. No denial-of-service or load tests; stay under 100 requests per endpoint and pause between
  bursts. The host's firewall (BitNinja) blocks addresses that send too much, which would lock the school out too.
- Do not brute-force the admin or library sign-in: at most 5 wrong attempts per endpoint in the whole test.
- Call action=send-code at most once: each call posts a real message to the staff Telegram channel.
- Form submissions are stored and forwarded to staff on Telegram. Send at most 3 per form, and put STRIX-TEST in
  every name field so staff can find and delete them.
- Never POST to /api/deploy, and never change or delete anything through the admin API even if a bypass is found:
  stop at proof (for example, a 200 on a read).
- Synthetic data only. Do not read, copy or keep any real person's form data if it is exposed; report the exposure.

Known and accepted: the Vercel copies redirect to the main domain; Telegram goes through the signed Vercel relay
because Telegram cannot be reached from Iran. Focus on authentication and session handling in admin.php and the library,
authorization on every admin action, upload handling in site-edit.php, CSRF, injection in the form endpoints and CSV
export, rate-limit bypasses (X-Forwarded-For and the like), path handling, CSP gaps and DOM XSS in public/assets/js/*.js.
