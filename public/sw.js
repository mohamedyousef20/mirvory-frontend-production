// Mirvory service worker: receives Web Push notifications (admin new-order alerts).
// The notification sound is chosen by the phone/OS; a website cannot set a custom push sound.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Pass-through fetch handler (required by some browsers for installability).
self.addEventListener("fetch", () => {});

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
      // Make the alert loud and sticky where the platform allows it:
      silent: false,            // never request a silent notification
      renotify: Boolean(data.tag), // alert again (sound/vibrate) even if the same tag is replaced
      requireInteraction: true, // stays on desktop until dismissed (ignored on most phones)
      vibrate: [250, 120, 250, 120, 250],
      timestamp: Date.now(),
      data: { url: data.url || "/admin" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/admin";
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
