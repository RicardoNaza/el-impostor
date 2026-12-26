/* Guarda el juego completo en el celular la primera vez, para que después abra sin internet.
   Cada versión lleva su propia clave: al cambiar, se baja la nueva y se borra la anterior. */
const VERSION='impostor-61f66bc418';
const ARCHIVOS=["./", "index.html", "manifest.webmanifest", "sonidos.mp3", "three.min.js", "modelos.json", "letras/lilita-one.woff2", "letras/nunito-600.woff2", "letras/nunito-800.woff2", "iconos/icono-192.png", "iconos/icono-48.png"];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ARCHIVOS.map(u=>new Request(u,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('impostor-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 /* Solo de su propia clave: los demás proyectos de la misma cuenta comparten el guardado, y otro podría dejar ahí una página falsa. */
 e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
