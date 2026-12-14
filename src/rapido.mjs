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
 const drillItem=id=>ctx.p.drills?.items?.[id]||null
 function drillState(id,day=dayOf()){
  const m=drillItem(id)
  if(!m)return 'new'
  if(m.open||m.due<=day)return 'due'
  return m.gap>=3?'mastered':'seen'
 }
 const dueDrills=(day=dayOf())=>list().filter(d=>drillState(d.id,day)==='due')
 const masteredCount=(items=list(),day=dayOf())=>items.filter(d=>drillState(d.id,day)==='mastered').length
 function prioritizeDrills(items,day=dayOf()){
  const score=d=>{const s=drillState(d.id,day);return s==='due'?0:s==='new'?1:s==='seen'?2:3}
  return shuffled(items).sort((a,b)=>score(a)-score(b))
 }

 actions.drills=()=>{
  const all=list()
  if(!all.length)return
  const day=dayOf(),done=dailyDone(day),st=ctx.p.drills,due=dueDrills(day)
  const cats=categories(),mastered=masteredCount(all,day)
  dialog('Memoria exacta · Reto del día',`
   <p class="hint mb12">Escribe de memoria el dato exacto (plazo, puerto, comando, umbral o sigla) sin opciones de ayuda. Generar la respuesta consolida mejor el recuerdo que solo reconocerla.</p>
   <div class="list">
    ${due.length?item('Repeat2','Repasar datos pendientes ('+due.length+')','Datos fallados o con repaso vencido para consolidar sin pistas','startDrill','due','rose'):''}
    ${item(done?'CircleCheck':'Sparkles','Reto del día · '+dayISO(day),done?'Completado hoy ('+st.daily[day]+' / 8 aciertos) · puedes repetirlo':'8 datos clave seleccionados para hoy de todas las categorías','startDrill','daily',done?'':'sand')}
    ${item('Shuffle','Práctica mezclada (10 datos)',st?.n?mastered+' / '+all.length+' dominados · '+accurate(st.w,st.n)+' aciertos':'10 datos priorizando pendientes y nuevos','startDrill','all','sky')}
    ${concat(cats,c=>{
     const sub=all.filter(x=>x.cat===c),m=masteredCount(sub,day)
     return item('Zap',c,quantity(sub.length,'dato clave','datos clave')+(m?' · '+m+' dominados':'')+' · ronda de '+Math.min(10,sub.length),'startDrill','cat:'+c)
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
  }else if(mode==='due'){
   items=shuffled(dueDrills(day)).slice(0,12);name='Memoria exacta · repaso pendiente'
  }else if(mode.startsWith('cat:')){
   const cat=mode.slice(4)
   items=prioritizeDrills(all.filter(x=>x.cat===cat),day).slice(0,10);name=cat
  }else if(mode.startsWith('topic:')){
   const t=mode.slice(6)
   items=prioritizeDrills(topicDrills(t),day);name='Memoria exacta · '+topicLabel(t)
  }else if(mode.startsWith('one:')){
   const found=all.find(x=>x.id===mode.slice(4))
   items=found?[found]:[];name=found?.cat||'Memoria exacta'
  }else{
   items=prioritizeDrills(all,day).slice(0,10);name='Memoria exacta · mezcla'
  }
  if(!items.length)return toast('No quedan datos pendientes en esta selección.')
  run={mode,name,isDaily,day,items,i:0,answers:[],hinted:false,itemAt:Date.now(),totalMs:0}
  go('drill')
  document.getElementById('drillInput')?.focus({preventScroll:true})
 }
 actions.drillHint=()=>{if(run&&!run.answers[run.i]){run.hinted=true;render();document.getElementById('drillInput')?.focus({preventScroll:true})}}
 actions.drillSkip=()=>{
  if(!run||run.answers[run.i])return
  recordDrill('',false)
 }
 actions.drillNext=()=>{
  if(!run||!run.answers[run.i])return
  run.i++;run.hinted=false;run.itemAt=Date.now()
  render(true)
  document.getElementById('drillInput')?.focus({preventScroll:true})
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
  ctx.p.drills.items??={}
  const prev=ctx.p.drills.items[cur.id]||{n:0,w:0,due:day,gap:0,last:0,open:false}
  const next={...prev,n:prev.n+1,w:prev.w+ +ok}
  const steps=[1,3,7,17,42]
  if(!ok){
   next.open=true;next.gap=1;next.due=day+1
  }else if(run.hinted){
   next.gap=Math.min(next.gap||1,1);next.due=day+1
  }else{
   const freshDay=!prev.n||day>prev.last
   const idx=steps.findIndex(x=>x>prev.gap)
   next.open=false
   next.gap=freshDay?(idx<0?42:steps[idx]):Math.max(1,prev.gap)
   next.due=day+next.gap
  }
  next.last=day
  ctx.p.drills.items[cur.id]=next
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
  </article>
  <p class="dim desktop mt12">Escribe tu respuesta e Intro para comprobar · Intro de nuevo para avanzar · ? atajos</p>`
 }
 const drillCard=()=>{
  if(!list().length)return ''
  const due=dueDrills().length
  return actionCard('Memoria exacta · Reto del día',due?quantity(due,'dato pendiente','datos pendientes')+' de consolidar sin pistas o reto diario de 8 datos.':dailyDone()?'Reto de hoy superado. Repite o entrena por categoría sin pistas.':'Escribe de memoria plazos, puertos, comandos y umbrales clave sin opciones.','Sparkles','drills','','sand',due?'Repasar ('+due+')':dailyDone()?'Ver categorías':'Reto de hoy')
 }
 const drillHomeItem=()=>list().length?item(dailyDone()?'CircleCheck':'Sparkles','Reto del día · Memoria exacta',dailyDone()?'Completado hoy · '+ctx.p.drills.daily[dayOf()]+'/8 aciertos':'8 datos exactos sin opciones para fijar plazos, puertos y comandos','startDrill','daily',dailyDone()?'':'sand'):''
 const topicDrillLink=t=>{
  const n=topicDrills(t).length
  return n?btn('Memoria exacta ('+n+')','startDrill','topic:'+t,'soft','Sparkles'):''
 }
 function drillProgress(){
  const s=ctx.p.drills,all=list()
  if(!s?.n)return ''
  const day=dayOf(),days=Object.keys(s.daily||{}).length,mastered=masteredCount(all,day),due=dueDrills(day).length
  return `<section class="card mt">${sectionHead('Memoria exacta',due?btn('Repasar '+due+' pendientes','startDrill','due','small soft','Repeat2'):link('Practicar','drills','','Sparkles'))}
  <div class="between wrap mt8"><strong>Respuestas exactas sin pistas</strong><div class="row">${tag(accurate(s.w,s.n)+' · '+pct(s.w,s.n),'tint')}${all.length?tag(mastered+' / '+all.length+' dominados','sky'):''}${days?tag(quantity(days,'reto diario','retos diarios'),'sand','Sparkles'):''}</div></div></section>`
 }
 function drillKey(k){
  if(ctx.page!=='drill'||!run)return false
  if(k==='enter'&&run.answers[run.i]){actions.drillNext();return true}
  return false
 }
 Object.assign(ctx,{
  drillCard,drillHomeItem,drillKey,drillProgress,drillState,topicDrillLink,topicDrills
 })
}
