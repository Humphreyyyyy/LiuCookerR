// 只接管当前项目的页面、主题图标和本站菜图，私人数据仍在 IndexedDB。
const root=new URL(self.registration.scope)
const prefix='liu-cooker-r:'+root.pathname+':'
const version=prefix+'0.7.1'
const index=new URL('index.html',root).href
const core=[index,...['01','02','03','04','A','B'].map(id=>new URL('icons/'+id+'.png',root).href),...["a", "b", "c", "e", "f", "g", "garlic", "greens", "shreds", "soup"].map(id=>new URL('dishes/'+id+'.webp',root).href)]
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(core.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys()
  await Promise.all(names.filter(name=>name.startsWith(prefix)&&name!==version).map(name=>caches.delete(name)))
  await self.clients.claim()
 })())
})
async function refresh(url,html){
 const res=await fetch(url,{cache:'no-cache'})
 const type=res.headers.get('Content-Type')||''
 if(!res.ok||res.redirected)return
 if(html){
  if(!type.includes('text/html')||!(await res.clone().text()).includes('liudachuR.kitchen'))return
 }else if(!type.startsWith('image/'))return
 try{
  const cache=await caches.open(version)
  await cache.put(url,res.clone())
  if(!core.includes(url)){
   const extra=(await cache.keys()).filter(r=>!core.includes(r.url))
   for(const old of extra.slice(0,Math.max(0,extra.length-60)))await cache.delete(old)
  }
 }catch{}
 return res
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||req.headers.has('range'))return
 const path=url.pathname.slice(root.pathname.length)
 const html=req.mode==='navigate'&&(path===''||path==='index.html')
 if(!html&&(url.search||(!core.includes(url.href)&&!/^dishes\/[^/]+\.(webp|png|jpe?g|avif)$/i.test(path))))return
 const key=html?index:url.href
 const cached=caches.open(version).then(c=>c.match(key)).catch(()=>null)
 const reload=req.cache==='reload'||req.cache==='no-cache'
 const fresh=(async()=>{
  if(html||reload||!core.includes(key)||!await cached)return refresh(key,html)
 })().catch(()=>null)
 event.waitUntil(fresh.then(()=>{}))
 event.respondWith((async()=>{
  if(reload)return await fresh||await cached||fetch(req)
  return await cached||await fresh||fetch(req)
 })())
})
