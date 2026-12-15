import {initDB,storageKey} from './motor.mjs'
import {parseBackup,validateSize} from './respaldo.mjs'

export function base(ctx){
 const {
  D,catalog,changePack,
  icons
 }=ctx
 const get=id=>document.getElementById(id)
 const app=get('app'),modal=get('modal'),cfg=D.cfg,storeKey=storageKey(cfg.id)
 const $=s=>document.querySelector(s)
 const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const concat=(xs,f)=>xs.map(f).join('')
 const num=(n,dec=2)=>Number(n).toLocaleString('es-ES',{maximumFractionDigits:dec})
 const pct=(x,y)=>y?num(100*x/y,0)+' %':'—'
 const accurate=(x,y)=>y?num(x)+' de '+num(y):'Sin intentos'
 const prettyDay=(d,full=false)=>new Intl.DateTimeFormat('es-ES',full?{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}:{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(d*86400000))
 const quantity=(n,one,many)=>n+' '+(n===1?one:many)
 const letters='ABCDEFGHI',roman=cfg.blockLabels
 const tid=t=>D.topics[t]?.label||'Otro'
 const titleOf=t=>D.topics[t]?.title||'Sin equivalente directo'
 const topicLabel=t=>tid(t)+' · '+titleOf(t)
 const timeText=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 const itime=ms=>ms<60000?Math.round(ms/1000)+' s':num(ms/60000,1)+' min'
 const ic=(k,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]||icons.Circle}</svg>`
 const deco=(k,cls='',size=22)=>`<span class="ico ${cls}">${ic(k,size)}</span>`
 const act=(doit,x='',y='')=>`type="button" data-do="${esc(doit)}" data-x="${esc(x)}" data-y="${esc(y)}"`
 const btn=(label,fn,x='',cls='',icon='',y='',disabled=false)=>`<button class="btn ${cls}" ${act(fn,x,y)} ${disabled?'disabled':''}>${icon?ic(icon,18):''}${esc(label)}</button>`
 const link=(label,fn,x='',icon='ArrowRight',y='')=>`<button class="link" ${act(fn,x,y)}>${esc(label)}${icon?ic(icon,17):''}</button>`
 const glyph=(icon,title,fn,x='',cls='',y='')=>`<button class="icon ${cls}" ${act(fn,x,y)} title="${esc(title)}" aria-label="${esc(title)}">${ic(icon,20)}</button>`
 const chip=(label,fn,x,on,y='',icon='')=>`<button ${act(fn,x,y)} aria-pressed="${!!on}" class="chip ${on?'active':''}">${icon?ic(icon,16):''}${esc(label)}</button>`
 const external=(label,url,cls='')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span class="inline-flex">${ic('ExternalLink',14)}</span></a>`
 const tag=(str,c='',i='')=>`<span class="tag ${c}">${i?ic(i,14):''}${esc(str)}</span>`
 const bar=(n,max,c='')=>`<div class="progress ${c}" role="img" aria-label="${esc(pct(n,max))}"><span style="width:${max?Math.min(100,Math.max(0,n*100/max)):0}%"></span></div>`
 const option=(value,label,current)=>`<option value="${esc(value)}" ${String(value)===String(current)?'selected':''}>${esc(label)}</option>`
 const inTopicOrder=(a,b)=>D.topics[a].order-D.topics[b].order
 const topicIds=Object.keys(D.topics).sort(inTopicOrder)
 const options=(xs,value)=>Object.entries(xs).sort(([a],[b])=>D.topics[a]&&D.topics[b]?inTopicOrder(a,b):0).map(([v,t])=>option(v,t,value)).join('')
 const select=(name,label,xs,value)=>`<label class="field">${esc(label)}<select name="${name}">${options(xs,value)}</select></label>`
 const field=(name,label,value,extra='')=>`<label class="field">${esc(label)}<input name="${name}" value="${esc(value)}" ${extra}></label>`
 const area=(name,label,value,extra='')=>`<label class="field">${esc(label)}<textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`
 const tick=(name,label,on)=>`<label class="inline"><input name="${name}" type="checkbox" ${on?'checked':''}>${esc(label)}</label>`
 const submit=(label,icon='Check')=>`<button type="submit" class="btn main">${ic(icon,18)}${esc(label)}</button>`
 const heading=(label,caption='',actions='',kicker='')=>`<header class="page-head"><div class="grow">${kicker?`<div class="eyebrow">${esc(kicker)}</div>`:''}<h1>${esc(label)}</h1>${caption?`<p class="hint">${esc(caption)}</p>`:''}</div>${actions}</header>`
 const sectionHead=(label,right='')=>`<div class="between cardtitle wrap"><h2>${esc(label)}</h2>${right}</div>`
 const item=(icon,title,desc,fn,x='',variant='',right='',y='')=>`<button class="item" ${act(fn,x,y)}>${icon?deco(icon,variant):''}<span class="grow"><b>${esc(title)}</b><span class="dim">${esc(desc)}</span></span><span class="arr">${right}${ic('ChevronRight')}</span></button>`
 const empty=(msg,action='')=>`<div class="note"><p>${esc(msg)}</p>${action?`<div class="mt8">${action}</div>`:''}</div>`
 const sourceList=keys=>`<div class="srclist">${concat(keys,k=>`<div>${external(D.refs[k].label,D.refs[k].url)}${D.refs[k].date?`<div class="dim">Última publicación del texto consultado · ${esc(D.refs[k].date)}</div>`:''}</div>`)}</div>`
 function citation(q){
  if(!q.src)return q.id.startsWith('mine')?'Tarjeta personal · sin verificación editorial':link('Fuentes del tema','tema',q.t,'BookOpen')
  const [ids,...extra]=q.src.split(' ')
  const list=ids.split(','),locator=extra.join(' '),m=list.length===1?locator.match(/^arts?\.\s*(\d+)/i):null
  return ctx.changedRefs(list)+concat(list,(k,i)=>{
    const ref=D.refs[k],anchor=m&&ref.anchors?.[m[1]]
    return `<div class="small mt8">${external(ref.label+(locator&&i===0?' · '+locator:''),ref.url+(anchor?'#'+anchor:''))}</div>`
  })
 }
 const identity=()=>`<button class="brand" ${act('go','hoy')} aria-label="Faro, inicio">
 <svg width="36" height="38" viewBox="0 0 40 42" aria-hidden="true"><rect width="40" height="42" rx="13" fill="#115650"/><path d="M5 31c7 0 8-4 15-2s8 4 15 0M6 35c7 0 9-4 15-2s8 4 13 0" fill="none" stroke="#9be1be" stroke-width="2"/><path d="m20 5-6 6h12zM17 17h6l2 11-10-2z" fill="#fcf1d8"/><path d="M10 15h20l-8-2h-4z" fill="#ffb982"/><path d="M18 12h4v4h-4z" fill="#ffc083"/></svg><span>Faro</span></button>`
 ctx.db=initDB(D)
 ctx.p=null
 ctx.bank=null
 ctx.qBy=null
 ctx.who=null
 ctx.saveError=''
 ctx.stale=false
 ctx.tagSaved=''
 ctx.toastId=null
 ctx.recoverSource=null
 ctx.backupHandle=null
 const actions={},forms={},hooks={}
 const slot=(key,...args)=>hooks[key]?.(...args)??''
 ctx.page='hoy'
 ctx.arg=''
 ctx.filters={}
 ctx.sessionAt=0
 ctx.sessionElapsed=0
 ctx.liveSession=null
 function setUser(){
  ctx.who=ctx.db.users.find(x=>x.id===ctx.db.active);ctx.p=ctx.who.state
  D.rules.activate?.(D,ctx.p)
  ctx.bank=D.bank.concat(ctx.p.own)
  ctx.qBy=Object.fromEntries(ctx.bank.map(q=>[q.id,q]))
  document.documentElement.style.fontSize=17*ctx.p.settings.scale/100+'px'
  document.documentElement.classList.toggle('dark',ctx.p.settings.dim)
 }
 function loadLocal(){
  try{
   const raw=localStorage.getItem(storeKey)
   ctx.tagSaved=raw||''
   if(raw)ctx.db=parseBackup(D,raw)
  }catch(e){ctx.saveError='No se ha podido abrir el almacenamiento. El progreso actual queda en memoria. Descarga una copia antes de cerrar. Los datos previos se conservan.';ctx.stale=true}
  setUser()
 }
 function isCurrent(){
  if(ctx.stale)return false
  try{
   if((localStorage.getItem(storeKey)||'')===ctx.tagSaved)return true
   ctx.saveError='Otra pestaña ha cambiado los datos. Esta sesión no sobrescribirá sus cambios. Descarga una copia o vuelve a cargar.'
   ctx.stale=true
  }catch{ctx.saveError='El navegador no permite comprobar los datos guardados. Descarga una copia antes de cerrar.'}
  showWarning();return false
 }
 function save(){
  if(!isCurrent())return false
  try{
   const revision=ctx.db.revision+1
   const raw=validateSize(JSON.stringify({...ctx.db,revision}))
   localStorage.setItem(storeKey,raw)
   ctx.db.revision=revision;ctx.tagSaved=raw
   if(ctx.saveError){ctx.saveError='';showWarning()}
   return true
  }catch{
   ctx.saveError='El navegador no ha podido guardar el progreso. Descarga una copia antes de cerrar.'
   showWarning();return false
  }
 }
 // Solo para cambios explícitos de las fichas, perfiles o datos completos.
 // La práctica continúa en memoria si la persistencia no está disponible.
 function replaceDB(next){
  const old=ctx.db
  ctx.db=next
  if(!save()){ctx.db=old;return false}
  setUser()
  return true
 }
 function transact(change){
  const next=structuredClone(ctx.db)
  const user=next.users.find(u=>u.id===next.active)
  change(user.state,user,next)
  return replaceDB(next)
 }
 function warning(){return ctx.saveError?`<div class="note rose mb" role="alert">${esc(ctx.saveError)} <div class="row mt8">${btn('Descargar copia','backup','','small','Download')}${btn('Recargar','reload','','small')}</div></div>`:''}
 function showWarning(){if(get('storage'))get('storage').innerHTML=warning()}
 function toast(message){clearTimeout(ctx.toastId);get('toast').textContent=message;ctx.toastId=setTimeout(()=>{get('toast').textContent=''},3700)}
 function dialog(title,body,wide=false){
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="dialog-top between"><h2 id="modal-title">${esc(title)}</h2>${glyph('X','Cerrar','close','','blank')}</div><div class="dialog-body">${body}</div>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
 }
 function close(){if(modal.open)modal.close()}
 function confirmBox(title,text,yes,fn,x='',y='',danger=false){
  dialog(title,`<p>${esc(text)}</p><div class="row mt end">${btn('Volver','close')}${btn(yes,fn,x,danger?'danger':'main','',y)}</div>`)
 }
 const navItems=[['hoy','House','Hoy'],['temario','BookOpen','Temario'],['practica','Layers','Práctica'],['cuaderno','NotebookPen','Cuaderno'],['progreso','ChartNoAxesCombined','Progreso'],['fuentes','Library','Fuentes'],['ajustes','SlidersHorizontal','Mi plan']]
 const pages={semana:'ajustes',tema:'temario',metodo:'fuentes'}
 const moreLinks=[['metodo','Brain','Cómo estudiar']]
 const immersive={study:'narrow',done:'narrow'}
 const activeNav=()=>pages[ctx.page]||ctx.page
 const navBtn=([id,icon,label,brief],short=false)=>`<button ${act('go',id)} class="navlink ${activeNav()===id?'active':''}" ${activeNav()===id?'aria-current="page"':''}>${ic(icon,short?22:20)}${short&&brief?brief:label}${!short&&id==='cuaderno'&&pending()?`<span class="count">${pending()}</span>`:''}</button>`
 const pending=()=>Object.entries(ctx.p.seen).filter(([id,m])=>m.open&&!ctx.p.marks[id]?.paused).length
 const avatar=()=>`<span class="avatar" aria-hidden="true">${esc(ctx.who.name.trim().slice(0,1))}</span>`
 function menu(){
  return `<nav class="nav desktop" aria-label="Menú principal">${identity()}<button class="choose" ${act('pack')} aria-haspopup="dialog"><span class="grow"><small>Mi oposición</small><b>${esc(cfg.title)}</b></span>${ic('ChevronDown',16)}</button><button class="quickfind" ${act('search')} title="Buscar en Faro (Ctrl+K)">${ic('Search',17)}<span class="grow">Buscar</span><kbd aria-hidden="true">Ctrl+K</kbd></button><div>${concat(navItems.slice(0,6),n=>navBtn(n))}</div>
  <div class="spacer"></div><div>${concat(navItems.slice(6),n=>navBtn(n))}</div><hr>
  <button class="profile flex" ${act('profiles')}>${avatar()}<span class="grow small"><b>${esc(ctx.who.name)}</b><span class="dim" style="display:block">${ctx.saveError?'Solo en memoria':'Perfil local'}</span></span>${ic('ChevronDown',16)}</button></nav>
  <div class="mobile mobhead between">${identity()}<div class="flex g6">${glyph('Search','Buscar en Faro','search')}${btn(cfg.title,'pack','','small')}<button ${act('profiles')} aria-label="Perfiles">${avatar()}</button></div></div>
  <nav class="nav mobile" aria-label="Navegación móvil">${concat(navItems.slice(0,4),n=>navBtn(n,true))}<button class="navlink ${navItems.slice(4).some(n=>n[0]===activeNav())?'active':''}" ${act('more')}>${ic('Menu',22)}Más</button></nav>`
 }
 const views={}
 function render(reset=false){
  const active=document.activeElement,keepButton=!reset&&active?.matches('button[data-do]')&&app.contains(active)?[active.dataset.do,active.dataset.x,active.dataset.y]:null
  const keepField=!reset&&active?.matches('select[name]')&&app.contains(active)?active.name:null
  const paneTop=!reset&&app.querySelector('[data-scroll-pane]')?.scrollTop
  const focus=!!immersive[ctx.page]
  const view=views[ctx.page]||views.hoy
  app.innerHTML=(focus?'':menu())+`<main tabindex="-1" id="main" class="${focus?'focus':''} ${immersive[ctx.page]||''}"><div class="content"><div id="storage">${warning()}</div>${view()}</div></main>`
  if(reset){window.scrollTo(0,0);get('main').focus({preventScroll:true})}
  else if(keepButton){
   const found=[...app.querySelectorAll('button[data-do]')].find(el=>!el.disabled&&el.offsetWidth&&el.dataset.do===keepButton[0]&&el.dataset.x===keepButton[1]&&el.dataset.y===keepButton[2])
   found?.focus({preventScroll:true})
  }else if(keepField)[...app.querySelectorAll('select')].find(el=>el.name===keepField)?.focus({preventScroll:true})
  if(paneTop)app.querySelector('[data-scroll-pane]')?.scrollTo(0,paneTop)
  hooks.afterRender?.()
  if(ctx.page==='study')ctx.startMeasure()
 }
 function go(next,id=''){
  if(next==='study'&&ctx.p.exam)return dialog('Hay un examen en curso',ctx.continueExam())
  if(ctx.liveSession){ctx.stopMeasure();save()}
  close();ctx.page=next;ctx.arg=id;ctx.filters={}
  render(true)
 }
 actions.go=go
 actions.close=close
 actions.reload=()=>location.reload()
 actions.printPage=()=>{
  const closed=[...document.querySelectorAll('main details:not([open])')]
  for(const d of closed)d.open=true
  window.print()
  for(const d of closed)d.open=false
 }
 actions.more=()=>dialog('Más opciones',concat([...navItems.slice(4),...moreLinks],n=>navBtn(n))+`<hr><div class="row">${btn('Datos y copias','backupPanel','','small','Archive')}${ctx.share?btn('Compartir Faro','shareFaro','','small','Send'):''}</div>`)
 actions.pack=()=>{
  const others=catalog.filter(c=>c.id!==cfg.id)
  dialog('Mis oposiciones',`<p class="hint mb">Cada oposición tiene sus propias guías, pruebas, perfiles y progreso.</p>
   <section class="pack-current"><div class="between wrap mb8">${tag('En preparación','tint','CircleCheck')}<span class="dim">${topicIds.length} temas</span></div>
   <h3>${esc(cfg.name)}</h3><p class="dim mt8">${esc([cfg.title,cfg.subtitle,cfg.code].filter(Boolean).join(' · '))}</p>
   <div class="row mt12">${btn('Ir a Hoy','go','hoy','main','House')}${link('Ver temario','go','temario','BookOpen')}</div>${slot('about')}</section>
   ${others.length?`<h3 class="mt">También disponibles</h3><div class="list">${concat(others,c=>item('BookOpen',c.title,c.name,'switchPack',c.id))}</div>`:'<p class="dim mt12">Esta edición de Faro incluye una oposición.</p>'}`)
 }
 actions.switchPack=id=>{
  if(!catalog.some(c=>c.id===id)||id===cfg.id)return
  if(ctx.p.exam)return dialog('Examen en curso',ctx.continueExam())
  ctx.stopMeasure()
  if(!save())return dialog('Descarga una copia antes de cambiar',warning())
  changePack(id)
 }
 Object.assign(ctx,{
  $,accurate,act,actions,area,bar,btn,cfg,chip,citation,close,concat,confirmBox,deco,dialog,empty,esc,
  external,field,forms,get,glyph,go,heading,hooks,ic,identity,immersive,item,itime,letters,link,
  isCurrent,loadLocal,modal,moreLinks,replaceDB,transact,navItems,num,pages,pct,pending,prettyDay,quantity,render,roman,save,
  sectionHead,select,setUser,showWarning,slot,sourceList,storeKey,submit,tag,tick,tid,timeText,titleOf,
  toast,topicIds,topicLabel,views,
  warning
 })
}
