const scope=self.registration.scope,key='tik-pocket-1250',page=scope+'pocket.html'
self.oninstall=e=>e.waitUntil(self.skipWaiting())
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const req=e.request,u=new URL(req.url)
 if(req.method!=='GET'||!req.url.startsWith(scope))return
 const file=u.pathname.slice(new URL(scope).pathname.length)
 if(req.mode==='navigate'&&['','index.html','pocket.html'].includes(file)){
  e.respondWith((async()=>{
   const saved=await (await caches.open(key)).match(page)
   if(saved && self.navigator.onLine===false)return saved
   try{
    const fresh=await fetch(req,{cache:'no-store'})
    return fresh.status>=500&&saved?saved:fresh
   }catch{return saved||Response.error()}
  })())
 }else if(/^narration\/atlas\/pocket-[a-z]+-[01]\.mp3$/.test(file)){
  e.respondWith((async()=>{
   const r=await (await caches.open(key)).match(req.url)
   if(!r)return fetch(req)
   const range=req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
   if(!range)return r
   const b=await r.arrayBuffer(),i=+range[1],j=Math.min(range[2]?+range[2]:b.byteLength-1,b.byteLength-1)
   if(i>j)return new Response(null,{status:416})
   return new Response(b.slice(i,j+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':j-i+1,'Accept-Ranges':'bytes','Content-Range':'bytes '+i+'-'+j+'/'+b.byteLength}})
  })())
 }
}
