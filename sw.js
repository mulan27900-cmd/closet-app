/* 인터넷 없이도 열리게: 앱 파일을 휴대폰에 저장해 두고, 인터넷이 없으면 거기서 연다.
   인터넷이 되면 화면은 항상 최신 버전으로 연다.
   CACHE 이름은 build.py가 파일 내용으로 정한다. */
const CACHE="closet-5cf15844c800";
const APP=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png",
  "vendor/xlsx-0.18.5.full.min.js","vendor/jszip-3.10.1.min.js"];

self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP.map(u=>new Request(u,{cache:"no-cache"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("closet-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});

self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET")return;
  const url=new URL(req.url);
  /* 날씨는 항상 새로 (저장 안 함) */
  if(url.hostname==="api.open-meteo.com")return;
  /* 글꼴: 한 번 받으면 저장해 두고 씀 */
  if(url.hostname==="fonts.googleapis.com"||url.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;
      try{const r=await fetch(req);if(r.ok||r.type==="opaque")c.put(req,r.clone());return r}catch(err){return new Response("",{status:504})}}));
    return;
  }
  if(url.origin!==self.location.origin)return;
  /* 화면(index.html): 인터넷이 되면 항상 최신으로(3초 넘게 걸리면 저장본), 안 되면 저장본 */
  if(req.mode==="navigate"){
    e.respondWith(caches.open(CACHE).then(async c=>{
      const net=fetch(req,{cache:"no-cache"}).then(r=>{if(r.ok)c.put("index.html",r.clone());return r}).catch(()=>null);
      const timeout=new Promise(res=>setTimeout(()=>res(null),3000));
      const first=await Promise.race([net,timeout]);
      if(first)return first;
      const hit=await c.match("index.html");
      if(hit){e.waitUntil(net);return hit}
      return (await net)||new Response("인터넷에 연결한 뒤 한 번 열어 주세요.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
    }));
    return;
  }
  /* 나머지 앱 파일: 저장본을 바로 쓰고, 뒤에서 새 것을 받아 둠 */
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true});
    const net=fetch(req,{cache:"no-cache"}).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||new Response("",{status:504});
  }));
});
