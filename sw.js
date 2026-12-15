// Solo se conservan recursos de esta distribución y de esta ruta.
const root=self.registration.scope
const prefix='faro:'+root+':',key=prefix+'361fd119488168f41749'
const files=["index.html","manifest.webmanifest","icon-192.png","icon-512.png"].map(name=>new URL(name,root).href)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(key).then(cache=>cache.addAll(files.map(url=>new Request(url,{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==key)await caches.delete(name)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 url.search='';url.hash=''
 const asset=url.href===root?files[0]:url.href
 if(!files.includes(asset))return
 event.respondWith(caches.open(key).then(async cache=>(await cache.match(asset))||fetch(req)))
})
