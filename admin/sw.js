// Petit service worker : il permet à Chrome de proposer « Installer l'application ».
// Il ne garde rien en cache, les commandes viennent toujours du récepteur.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
