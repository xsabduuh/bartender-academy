// sw.js — Service Worker: تخزين نسخة للعمل دون إنترنت
const CACHE = "bartender-academy-v1";
const CORE = ["index.html","manifest.json","css/style.css","css/components.css","css/responsive.css","js/storage.js","js/navigation.js","js/recipes.js","js/academy.js","js/quizzes.js","js/simulator.js","js/progress.js","js/creator.js","js/app.js","data/recipes.json","data/lessons.json","data/quizzes.json","data/glossary.json"];
self.addEventListener("install", e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())); });
self.addEventListener("activate", e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch", e=>{
  if(e.request.method!=="GET") return;
  e.respondWith(caches.match(e.request).then(hit=> hit || fetch(e.request).then(res=>{
    const copy=res.clone(); caches.open(CACHE).then(c=>c.put(e.request, copy)); return res;
  }).catch(()=>caches.match("index.html"))));
});
