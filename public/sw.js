/* Retirement worker for the obsolete /public/ app only. No data is deleted. */
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.registration.unregister();
  const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const oldScope = self.registration.scope;
  for (const client of windows) if (client.url.startsWith(oldScope)) {
    await client.navigate(new URL('../', oldScope).href);
  }
})()));
