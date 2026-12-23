'use strict';
const PREFIX='qinterval-shell-';
const CACHE=`${PREFIX}v0.1.0`;
const BASE=new URL('./',self.registration.scope);
const INDEX=new URL('index.html',BASE).href;
const ASSETS=['index.html','styles.css','core.js','holidays.js','i18n.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
const URLS=ASSETS.map(path=>new URL(path,BASE).href);
const ALLOWED=new Map(URLS.map(url=>[new URL(url).pathname,url]));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(URLS.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==BASE.origin)return;
  const isDocument=event.request.mode==='navigate'&&(url.pathname===BASE.pathname||url.pathname===new URL(INDEX).pathname);
  const key=isDocument?INDEX:ALLOWED.get(url.pathname);
  if(!key)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try {
      const response=await fetch(event.request);
      if(response.ok){await cache.put(key,response.clone());return response;}
      return (await cache.match(key))||response;
    } catch(error) {
      const cached=await cache.match(key);
      return cached||Response.error();
    }
  })());
});
