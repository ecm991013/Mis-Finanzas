// Caché renovada para forzar la descarga del HTML, CSS y JavaScript actuales.
const CACHE='mi-finanzas-v16-1611-scroll-dialog-backup-bottom-20261204';
const FILES=[
  './','./index.html','./styles.css?v=1611-scroll-dialog-backup-bottom','./app.js?v=1611-scroll-dialog-backup-bottom',
  './native-files.js','./excel-template-data.js','./assets/Plantilla_Mi_Finanzas_Profesional.xlsx','./xlsx-zip.js','./manifest.json',
  './assets/app-icon-192.png','./assets/app-icon-512.png','./assets/apple-touch-icon.png',
  './assets/illustrations/wallet.webp','./assets/illustrations/calendar.webp',
  './assets/illustrations/piggy-bank.webp','./assets/illustrations/receipt.webp',
  './assets/illustrations/growth.webp','./assets/illustrations/shield.webp'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const pathname=url.pathname.toLowerCase();
  const appShell=event.request.mode==='navigate'||pathname.endsWith('.html')||pathname.endsWith('.js')||pathname.endsWith('.css');
  if(appShell){
    // Network-first: los archivos de aplicación nunca se quedan atascados en una caché antigua.
    event.respondWith(fetch(event.request).then(response=>{
      if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});}
      return response;
    }).catch(()=>caches.match(event.request).then(cached=>cached||caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});}
    return response;
  })));
});
