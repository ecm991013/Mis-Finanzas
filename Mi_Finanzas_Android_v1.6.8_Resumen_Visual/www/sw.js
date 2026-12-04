const CACHE='mi-finanzas-v16-stable-1611-modal-hidden-fixed-20261204';
const FILES=[
  './','./index.html','./styles.css','./app.js','./native-files.js','./excel-template-data.js','./assets/Plantilla_Mi_Finanzas_Profesional.xlsx','./xlsx-zip.js','./manifest.json',
  './assets/app-icon-192.png','./assets/app-icon-512.png','./assets/apple-touch-icon.png',
  './assets/illustrations/wallet.webp','./assets/illustrations/calendar.webp',
  './assets/illustrations/piggy-bank.webp','./assets/illustrations/receipt.webp',
  './assets/illustrations/growth.webp','./assets/illustrations/shield.webp'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
    if(response.ok&&new URL(event.request.url).origin===self.location.origin){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});}
    return response;
  }).catch(()=>caches.match('./index.html'))));
});
