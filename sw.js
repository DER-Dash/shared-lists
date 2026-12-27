// Opens the app with no signal: newest copy when online, saved copy when not.
const C='lists-11';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','icon.png','manifest.json'].map(u=>new Request(u,{cache:'no-store'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lists-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\./.test(u.host))||u.pathname.endsWith('version.json'))return;
  e.respondWith((u.origin===location.origin?fetch(e.request.url,{cache:'no-store'}):fetch(e.request)).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}))))});
// A notification has arrived. Several for one list are shown together.
self.addEventListener('push',e=>e.waitUntil((async()=>{let m={};try{m=e.data.json()}catch{}
  if(m.due){await due(m);return}
  const apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent),open=(await clients.matchAll({type:'window'})).some(c=>c.visibilityState==='visible'&&c.focused);
  if(open&&!apple)return;
  const tag='list-'+(m.id||''),old=(await self.registration.getNotifications({tag}))[0]?.body||'';
  await self.registration.showNotification(m.title||'Shared lists',{body:[m.body||'A list has changed',...old.split('\n').filter(Boolean)].slice(0,5).join('\n'),tag,renotify:true,icon:'icon.png',data:{id:m.id||''}})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const id=e.notification.data?.id;e.waitUntil((async()=>{const w=(await clients.matchAll({type:'window'}))[0];
  if(w){await w.focus();w.postMessage({open:id})}else await clients.openWindow('./'+(id?'#open-'+id:''))})())});
// The daily reminder. Shared lists are looked up again, in case someone has done a job since.
const due=async m=>{const out=[];for(const l of m.lists||[]){let x=l.x||[];
    if(l.s)try{const j=await(await fetch(`${m.db}/lists/${l.id}.json`,{signal:AbortSignal.timeout(6000)})).json();if(j?.meta&&j.meta.kind!=='moved')x=Object.values(j.items||{}).filter(i=>i?.text&&!i.done&&i.due===m.due).map(i=>i.text)}catch{}
    if(x.length)out.push({id:l.id,line:`${l.n}: ${x.slice(0,8).join(', ')}${x.length>8?` and ${x.length-8} more`:''}`})}
  await self.registration.showNotification('Due today',{body:out.map(o=>o.line).join('\n')||'Everything due today is already done.',tag:'due',icon:'icon.png',data:{id:out[0]?.id||''}})};
