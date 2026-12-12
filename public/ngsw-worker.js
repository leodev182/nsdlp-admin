// Service worker de baja: el admin ya no es PWA.
// Los navegadores que instalaron el anterior buscan actualizaciones en esta misma URL;
// al recibir este archivo borran sus cachés, se desinstalan y recargan la página.
// No borrar ni renombrar: sin él, esos navegadores seguirían con la versión vieja.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('ngsw:')).map((k) => caches.delete(k)));
      await self.registration.unregister();
      const tabs = await self.clients.matchAll({ type: 'window' });
      await Promise.all(tabs.map((tab) => tab.navigate(tab.url).catch(() => {})));
    })(),
  );
});
