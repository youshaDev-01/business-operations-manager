// Cache only the public app files. User records stay in browser storage.
const prefix='clover-'+self.registration.scope+'-'
const version=prefix+'CACHE_TAG'
const staticPaths=STATIC_FILES.map(name=>new URL(name,self.registration.scope).href)
const home=new URL('index.html',self.registration.scope).href
const homeIntegrity='HTML_INTEGRITY'
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 // A CDN can switch sw.js and index.html at different times. Never pin a
 // previous page under a new cache version during that window.
 await cache.addAll(staticPaths.map(path=>new Request(path,{
  cache:'reload',integrity:path===home?homeIntegrity:''
 })))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys()){
  if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 }
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||request.headers.has('authorization'))return
 const url=new URL(request.url)
 if(url.origin!==self.location.origin)return
 url.hash=''
 if(request.mode==='navigate')url.search=''
 const key=url.href===self.registration.scope?home:url.href
 if(!staticPaths.includes(key))return
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(key))||fetch(request)))
})
