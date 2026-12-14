import {dayISO,dayOf,dayStat,shuffled} from './motor.mjs'

export function normalizeDrill(s){
 return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/(\d)\.(\d{3})(?!\d)/g,'$1$2')
  .replace(/[−–—]/g,'-')
  .replace(/\s+/g,' ')
  .trim()
}
export function matchesDrill(given,answers){
 const g=normalizeDrill(given)
 if(!g)return false
 return answers.some(a=>{
  const target=normalizeDrill(a)
  return g===target||g.replace(/,/g,'.')===target.replace(/,/g,'.')
 })
}
function seededRng(seed){
 let s=(seed*1664525+1013904223)>>>0
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32}
}
export function dailyDrillSet(drills,day,size=8){
 if(!Array.isArray(drills)||!drills.length)return []
 const rng=seededRng(day*2654435761)
 const byCat={}
 for(const d of drills)(byCat[d.cat]??=[]).push(d)
 const cats=Object.keys(byCat).sort()
 const pools=cats.map(c=>shuffled(byCat[c],rng))
 const picked=[]
 while(picked.length<Math.min(size,drills.length)){
  let added=false
  for(const pool of pools){
   if(picked.length>=size)break
   if(pool.length){picked.push(pool.pop());added=true}
  }
  if(!added)break
 }
 return shuffled(picked,rng)
}

export function rapido(ctx){
 const {
  D,accurate,actionCard,actions,bar,btn,citation,concat,continueExam,dialog,empty,esc,forms,go,
  heading,ic,identity,immersive,item,itime,link,pages,pct,quantity,render,save,sectionHead,submit,
  tag,toast,topicLabel,
  views
 }=ctx
 pages.drill='practica'
 immersive.drill='narrow'
 let run=null
 const list=()=>Array.isArray(D.drills)?D.drills:[]
 const categories=()=>[...new Set(list().map(d=>d.cat))]
 const topicDrills=t=>list().filter(d=>d.t===t)
 const dailyDone=(day=dayOf())=>!!ctx.p.drills?.daily?.[day]

 actions.drills=()=>{
  const all=list()
  if(!all.length)return
  const day=dayOf(),done=dailyDone(day),st=ctx.p.drills
  const cats=categories()
  dialog('Memoria exacta · Reto del día',`
   <p class="hint mb12">Escribe de memoria el dato exacto (plazo, puerto, comando, umbral o sigla) sin opciones de ayuda. Generar la respuesta consolida mejor el recuerdo que solo reconocerla.</p>
   <div class="list">
    ${item(done?'CircleCheck':'Sparkles','Reto del día · '+dayISO(day),done?'Completado hoy ('+st.daily[day]+' / 8 aciertos) · puedes repetirlo':'8 datos clave seleccionados para hoy de todas las categorías','startDrill','daily',done?'':'sand')}
    ${item('Shuffle','Práctica mezclada (10 datos)',st?.n?accurate(st.w,st.n)+' aciertos acumulados':'10 datos aleatorios de todo el programa','startDrill','all','sky')}
    ${concat(cats,c=>{
     const n=all.filter(x=>x.cat===c).length
     return item('Zap',c,quantity(n,'dato clave','datos clave')+' · ronda de '+Math.min(10,n),'startDrill','cat:'+c)
    })}
   </div>`,true)
 }
 actions.startDrill=(mode='daily')=>{
  if(ctx.p.exam)return dialog('Examen abierto',continueExam())
  const all=list()
  if(!all.length)return
  const day=dayOf()
  let items,name,isDaily=false
  if(mode==='daily'){
   items=dailyDrillSet(all,day,8);name='Reto del día · '+dayISO(day);isDaily=true
  }else if(mode.startsWith('cat:')){
   const cat=mode.slice(4)
   items=shuffled(all.filter(x=>x.cat===cat)).slice(0,10);name=cat
  }else if(mode.startsWith('topic:')){
   const t=mode.slice(6)
   items=shuffled(topicDrills(t));name='Memoria exacta · '+topicLabel(t)
  }else if(mode.startsWith('one:')){
   const found=all.find(x=>x.id===mode.slice(4))
   items=found?[found]:[];name=found?.cat||'Memoria exacta'
  }else{
   items=shuffled(all).slice(0,10);name='Memoria exacta · mezcla'
  }
  if(!items.length)return
  run={mode,name,isDaily,day,items,i:0,answers:[],hinted:false,itemAt:Date.now(),totalMs:0}
  go('drill')
 }
 actions.drillHint=()=>{if(run&&!run.answers[run.i]){run.hinted=true;render()}}
 actions.drillSkip=()=>{
  if(!run||run.answers[run.i])return
  recordDrill('',false)
 }
 actions.drillNext=()=>{
  if(!run||!run.answers[run.i])return
  run.i++;run.hinted=false;run.itemAt=Date.now()
  render(true)
 }
 function recordDrill(given,ok){
  const cur=run.items[run.i]
  const ms=Math.max(100,Math.min(300000,Date.now()-run.itemAt))
  run.totalMs+=ms
  run.answers.push({given,ok,hinted:run.hinted,ms})
  const day=dayOf(),d=dayStat(ctx.p,day)
  d.drills=(d.drills||0)+1
  ctx.p.daily[day]=d
  ctx.p.drills??={n:0,w:0,daily:{}}
  ctx.p.drills.n++;ctx.p.drills.w+=+ok
  if(run.isDaily&&run.answers.length===run.items.length){
   const wins=run.answers.filter(a=>a.ok).length
   ctx.p.drills.daily??={}
   ctx.p.drills.daily[run.day]=Math.max(ctx.p.drills.daily[run.day]||0,wins)
  }
  save();render()
  document.getElementById('drillFeedback')?.focus({preventScroll:true})
 }
 forms.solveDrill=f=>{
  if(!run||run.answers[run.i])return
  const cur=run.items[run.i],given=String(f.value||'').trim()
  if(!given)return toast('Escribe una respuesta o pulsa «No lo recuerdo».')
  recordDrill(given,matchesDrill(given,cur.answers))
 }
 views.drill=()=>{
  if(!run)return heading('Memoria exacta')+empty('No hay una ronda activa.',btn('Elegir reto','drills','','main'))
  const n=run.items.length,i=run.i,cur=run.items[i],a=run.answers[i]
  const wins=run.answers.filter(x=>x.ok).length
  if(!cur){
   const missed=run.items.map((it,j)=>({it,a:run.answers[j]})).filter(x=>!x.a.ok)
   return `<div class="studyhead">${identity()}${btn('Volver a Práctica','go','practica','','ArrowLeft')}</div>
   <div class="card studycard">
    <div class="row mb8">${tag(run.name,run.isDaily?'sand':'tint',run.isDaily?'Sparkles':'Zap')}${run.isDaily?tag('Reto del día completado','tint','CircleCheck'):''}</div>
    <h1>${wins===n?'¡Memoria exacta al 100 %!':wins/n>=0.75?'Buena recuperación sin pistas':'Conviene fijar estos datos clave'}</h1>
    <div class="statbox mb">
     <div class="stat"><div class="ico">${ic('Check',22)}</div><div><div class="metric">${wins}<small> / ${n}</small></div><div class="dim">Aciertos exactos</div></div></div>
     <div class="stat"><div class="ico sky">${ic('Clock',22)}</div><div><div class="metric">${itime(run.totalMs)}</div><div class="dim">Tiempo total</div></div></div>
     <div class="stat"><div class="ico sand">${ic('Sparkles',22)}</div><div><div class="metric">${Object.keys(ctx.p.drills?.daily||{}).length}</div><div class="dim">Retos diarios</div></div></div>
    </div>
    <p class="hint">Recuperar un dato exacto sin alternativas fortalece la huella de memoria mucho más que reconocerlo en una lista.</p>
    ${missed.length?`<h2 class="mt mb12">Datos para fijar</h2>${concat(missed,({it,a:ans})=>`<details class="reviewrow" open><summary>${esc(it.prompt)}</summary>${ans.given?`<p class="bad">Escribiste · ${esc(ans.given)}</p>`:'<p class="muted">Sin responder</p>'}<p class="good"><b>Dato exacto · ${esc(it.answers[0])}</b></p><p>${esc(it.why)}</p>${citation(it)}${link('Abrir guía del tema','tema',it.t,'BookOpen')}</details>`)}`:''}
    <div class="row mt">${btn('Otra ronda','startDrill',run.mode,'main','RotateCcw')}${btn('Elegir categoría','drills','','','Zap')}</div>
   </div>`
  }
  const pips=`<div class="pips" role="progressbar" aria-valuenow="${run.answers.length}" aria-valuemin="0" aria-valuemax="${n}" aria-label="Progreso del reto">${concat(run.items,(_,idx)=>{
   const ans=run.answers[idx]
   return `<span class="pip ${ans?(ans.ok?'pip-ok':'pip-bad'):idx===i?'pip-now':''}"></span>`
  })}</div>`
  return `<div class="studyhead">${identity()}<span class="small grow">${esc(run.name)}</span>${btn('Salir','go','practica','small','X')}</div>
  <div class="between small mb8"><b>Dato ${i+1} de ${n}</b><span class="dim">${wins} de ${run.answers.length} aciertos</span></div>${pips}
  <article class="card studycard">
   <div class="between wrap mb12"><div class="row">${tag(cur.cat,'tint','Zap')}${tag(topicLabel(cur.t))}</div></div>
   <h1 class="stem mt12 mb">${esc(cur.prompt)}</h1>
   ${a?`<div class="feedback mt" id="drillFeedback" tabindex="-1">
    <h3 class="flex ${a.ok?'good':'bad'}">${ic(a.ok?'CircleCheck':'CircleAlert',22)}${a.ok?(a.hinted?'Correcto (con pista)':'¡Exacto!'):'Dato correcto: '+esc(cur.answers[0])}</h3>
    ${!a.ok&&a.given?`<p class="small bad mt8">Tu respuesta: ${esc(a.given)}</p>`:''}
    <p class="mt8 pre">${esc(cur.why)}</p>
    ${citation(cur)}
   </div>
   <div class="between mt wrap">${link('Abrir guía','tema',cur.t,'BookOpen')}${btn(i===n-1?'Ver resumen':'Siguiente','drillNext','','main large','ArrowRight')}</div>`:
   `${run.hinted?`<div class="note sky mb12"><b>Pista:</b> ${esc(cur.hint)}</div>`:''}
   <form id="solveDrill" class="stack g16">
    <label class="field">Tu respuesta exacta<input type="text" name="value" id="drillInput" autocomplete="off" autofocus required maxlength="120" placeholder="Escribe el dato exacto…"></label>
    <div class="between wrap">
     <div class="row">${!run.hinted?btn('Ver pista','drillHint','','small','Lightbulb'):''}${link('No lo recuerdo','drillSkip','','ChevronRight')}</div>
     ${submit('Comprobar','Check')}
    </div>
   </form>`}
  </article>`
 }
 const drillCard=()=>list().length?actionCard('Memoria exacta · Reto del día',dailyDone()?'Reto de hoy superado. Repite o entrena por categoría sin pistas.':'Escribe de memoria plazos, puertos, comandos y umbrales clave sin opciones.','Sparkles','drills','','sand',dailyDone()?'Ver categorías':'Reto de hoy'):''
 const drillHomeItem=()=>list().length?item(dailyDone()?'CircleCheck':'Sparkles','Reto del día · Memoria exacta',dailyDone()?'Completado hoy · '+ctx.p.drills.daily[dayOf()]+'/8 aciertos':'8 datos exactos sin opciones para fijar plazos, puertos y comandos','startDrill','daily',dailyDone()?'':'sand'):''
 const topicDrillLink=t=>{
  const n=topicDrills(t).length
  return n?btn('Memoria exacta ('+n+')','startDrill','topic:'+t,'soft','Sparkles'):''
 }
 function drillProgress(){
  const s=ctx.p.drills
  if(!s?.n)return ''
  const days=Object.keys(s.daily||{}).length
  return `<section class="card mt">${sectionHead('Memoria exacta',link('Practicar','drills','','Sparkles'))}
  <div class="between wrap mt8"><strong>Respuestas exactas sin pistas</strong><div class="row">${tag(accurate(s.w,s.n)+' · '+pct(s.w,s.n),'tint')}${days?tag(quantity(days,'reto diario','retos diarios'),'sand','Sparkles'):''}</div></div></section>`
 }
 function drillKey(k){
  if(ctx.page!=='drill'||!run)return false
  if(k==='enter'&&run.answers[run.i]){actions.drillNext();return true}
  return false
 }
 Object.assign(ctx,{
  drillCard,drillHomeItem,drillKey,drillProgress,topicDrillLink,topicDrills
 })
}
