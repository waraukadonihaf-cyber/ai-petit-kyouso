// 先生のスマホに届く通知を出す
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let text = {};
  try {
    text = event.data.json();
  } catch {
    // 中身が読めないときも、下の決まった文で出す
  }
  event.waitUntil(
    self.registration.showNotification(text.title || "お知らせがあります", {
      body: text.body || "",
      icon: "/icons/sensei-192.png",
      data: { url: text.url || "/s/news" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window" });
      const open = windows.find((w) => new URL(w.url).pathname.startsWith("/s"));
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      return open.navigate(url);
    })(),
  );
});
