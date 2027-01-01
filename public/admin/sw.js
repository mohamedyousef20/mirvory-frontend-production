// Mirvory admin service worker — scoped to /admin/ only.
//
// It exists so the admin dashboard is installable on Android, and it keeps the
// admin's Web Push alerts working (admin pages are controlled by THIS worker,
// not by the storefront's /sw.js, so it has to handle push itself).
//
// Deliberately conservative: no API caching, no admin HTML caching (a stale
// order list would be worse than no list), only static assets.

const CACHE = "mirvory-admin-v1";
const PRECACHE = ["/admin/manifest.json", "/icons/admin-192.png", "/icons/admin-512.png"];

const OFFLINE_HTML = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>MIRVORY — إدارة</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px}
h1{font-size:18px;margin:0 0 8px}p{margin:0;color:#94a3b8;font-size:14px}button{margin-top:20px;padding:10px 18px;border:0;border-radius:12px;background:#dc2626;color:#fff;font-size:14px;font-weight:700}</style>
</head><body><div><h1>مفيش نت دلوقتي</h1><p>لوحة الإدارة محتاجة اتصال عشان تجيب الطلبات.</p>
<button onclick="location.reload()">حاول تاني</button></div></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache the API: the dashboard must always show live orders.
  if (url.pathname.startsWith("/api/")) return;

  // Navigations: network only, with a plain offline page. No admin HTML in cache.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () => new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })
      )
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(png|jpg|jpeg|svg|webp|woff2?|css|js)$/.test(url.pathname);
  if (!isStatic) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);
      return cached || network || Response.error();
    })
  );
});

// ── Web Push (same behaviour as the storefront worker) ────────────────────────
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Mirvory", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Mirvory", {
      body: data.body || "",
      icon: "/vo-logo.png",
      badge: "/vo-logo.png",
      tag: data.tag,
      lang: "ar",
      dir: "rtl",
      silent: false,
      renotify: Boolean(data.tag),
      requireInteraction: true,
      vibrate: [250, 120, 250, 120, 250],
      timestamp: Date.now(),
      data: { url: data.url || "/admin/dashboard" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/admin/dashboard";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if ("focus" in client) {
          await client.navigate(url).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })()
  );
});
