/* 인터넷 없이도 열리게: 앱 파일을 휴대폰에 저장해 두고 거기서 연다.
   새 버전을 올리면 다음에 열 때 뒤에서 받아 두었다가, 그다음 열 때 바뀐다.
   CACHE 이름은 build.py가 파일 내용으로 정한다. */
const CACHE="closet-302254be15e9";
const APP=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png",
  "vendor/xlsx-0.18.5.full.min.js","vendor/jszip-3.10.1.min.js"];

self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP)).then(()=>self.skipWaiting()))});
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
  /* 앱 파일: 저장해 둔 것을 바로 쓰고, 뒤에서 새 것을 받아 둠 */
  e.respondWith(caches.open(CACHE).then(async c=>{
    const key=req.mode==="navigate"?"index.html":req;
    const hit=await c.match(key,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r.ok)c.put(key,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||new Response("인터넷에 연결한 뒤 한 번 열어 주세요.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  }));
});
