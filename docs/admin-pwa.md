# Admin dashboard as a phone app (PWA)

The admin panel installs on Android from Chrome. Free: no app store, no paid
service, no build step. Same codebase, same branch.

## What was added

| File | Purpose |
| --- | --- |
| `public/admin/manifest.json` | App identity: name «MIRVORY — إدارة المتجر», `start_url` `/admin/dashboard`, `scope` `/admin/`, standalone, navy theme, 192/512 + maskable icons |
| `public/icons/admin-192.png`, `admin-512.png`, `admin-maskable-512.png` | Home-screen icons (VO logo on navy) |
| `public/admin/sw.js` | Service worker **scoped to `/admin/`**. Never caches `/api/*` or admin HTML; caches only static assets; serves a plain offline page; keeps Web Push working for admin pages |
| `app/admin/layout.tsx` | Admin-only metadata: manifest link, theme colour, apple-web-app tags, `robots: noindex` |
| `components/admin/AdminPwa.tsx` | Registers the worker and shows a one-tap install banner (dismissed for 14 days, hidden once installed) |

The storefront is untouched: `app/manifest.ts`, the root `/sw.js` and every SEO
tag stay exactly as they were. The admin manifest and worker live under
`/admin/`, and the worker's scope cannot reach the store.

## Install on his Android phone

1. Chrome on the phone → open the store's admin address: `https://<store-domain>/admin/dashboard` (must be the live HTTPS domain; installing does not work on a plain-http address).
2. Sign in with the admin account if Chrome asks.
3. A dark banner appears at the bottom: «ثبّت تطبيق الإدارة» with a red «تثبيت» button and «مش دلوقتي». Tap «تثبيت».
   If the banner does not appear (Chrome only offers it after a little engagement, and only once per dismissal), use Chrome's menu: ⋮ → «إضافة إلى الشاشة الرئيسية» / "Add to Home screen" → «تثبيت» / "Install".
4. Chrome shows an install sheet with the VO icon and the name «MIRVORY إدارة». Tap «تثبيت».
5. The icon appears on the home screen and in the app drawer. Opening it launches the dashboard full-screen, with no address bar.
6. First launch while online: the dashboard loads as usual. Offline, it shows «مفيش نت دلوقتي» with a retry button — it never shows a stale order list.

## Notes

- New-order push alerts keep working: admin pages are controlled by
  `/admin/sw.js`, which handles `push` and `notificationclick` itself.
- To remove it: long-press the icon → «إلغاء التثبيت».
- The manifest `scope` is `/admin/`, so the installed app opens admin pages only.
