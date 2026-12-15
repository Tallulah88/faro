import {briefState,completedDaily,scoreDaily,scoreDrill} from './refuerzo.mjs'
import {dayISO,dayOf,dayStat,shuffled,isoDay} from './motor.mjs'

export function normalizeDrill(s,mode){
 const x=String(s??'').trim().normalize('NFC').replace(/\s+/g,' ')
 if(mode==='literal')return x
 const folded=x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[−–—]/g,'-')
 // Solo equiparar separadores decimales en números y proporciones, nunca en comandos o siglas.
 return /^\d+[.,]\d{1,2}(?:\s*:\s*\d+)?$/.test(folded)?folded.replace(',','.').replaceAll(' ',''):folded
}
export function matchesDrill(given,answers,mode){
 const g=normalizeDrill(given,mode)
 if(!g)return false
 return answers.some(a=>{
  const target=normalizeDrill(a,mode)
  if(g===target)return true
  return mode!=='literal'&&/^[1-9]\d{0,2}(?:\.\d{3})+$/.test(target)&&g===target.replaceAll('.','')
 })
}
function seededRng(seed){
 let s=(Math.imul(seed,1664525)+1013904223)>>>0
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32}
}
export function dailyDrillSet(drills,day,size=8){
 if(!Array.isArray(drills)||!drills.length)return []
 const rng=seededRng(Math.imul(day,2654435761))
 const byCat=Object.create(null)
 for(const d of drills)(byCat[d.cat]??=[]).push(d)
 const cats=Object.keys(byCat).sort()
 const pools=shuffled(cats,rng).map(c=>shuffled(byCat[c],rng))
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
 const dailySize=()=>Math.min(list().length,8)
 const dailyDone=(day=dayOf())=>completedDaily(ctx.p.drills,day)
 const drillState=(id,day=dayOf())=>briefState(ctx.p.drills?.items?.[id],day)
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
   <p class="hint mb12">Escribe un dato sin ver alternativas. Puedes pedir una pista. Si la usas, volveremos a preguntar en otro día. Solo se guarda como marca diaria el primer resultado completo.</p>
   <div class="list">
    ${due.length?item('Repeat2','Repasar datos pendientes ('+due.length+')','Errores, pistas y repasos vencidos. Repetir hoy no cierra un fallo de hoy.','startDrill','due','rose'):''}
    ${item(done?'CircleCheck':'Sparkles','Reto del día · '+dayISO(day),done?'Completado hoy ('+st.daily[day]+' / '+dailySize()+') · puedes repetir sin cambiar la marca':quantity(dailySize(),'dato seleccionado','datos seleccionados')+' para hoy','startDrill','daily',done?'':'sand')}
    ${item('Shuffle','Práctica mezclada',st?.n?mastered+' / '+all.length+' afianzados · '+accurate(st.w,st.n)+' aciertos':'Hasta 10 datos, primero pendientes y nuevos','startDrill','all','sky')}
    ${concat(cats,c=>{
     const sub=all.filter(x=>x.cat===c),m=masteredCount(sub,day)
     return item('Zap',c,quantity(sub.length,'dato clave','datos clave')+(m?' · '+m+' afianzados':'')+' · ronda de '+Math.min(10,sub.length),'startDrill','cat:'+c)
    })}
   </div>`,true)
 }
 actions.startDrill=(mode='daily',selection)=>{
  if(ctx.p.exam)return dialog('Examen abierto',continueExam())
  const all=list()
  if(!all.length)return
  const day=dayOf()
  let items,name,isDaily=false
  if(mode==='agenda'&&Array.isArray(selection)){
   items=selection.map(id=>all.find(d=>d.id===id)).filter(Boolean);name='Agenda · Memoria exacta'
  }else if(mode==='daily'){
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
  run={owner:ctx.p,mode,name,isDaily,day,items,i:0,answers:[],hinted:false,itemAt:Date.now(),totalMs:0}
  go('drill')
  document.getElementById('drillInput')?.focus({preventScroll:true})
 }
 actions.drillHint=()=>{
  if(!run||run.owner!==ctx.p||!run.items[run.i]||run.answers[run.i])return
  const draft=document.getElementById('drillInput')?.value||''
  run.hinted=true;render()
  const field=document.getElementById('drillInput')
  if(field){field.value=draft;field.focus()}
 }
 actions.drillSkip=()=>{
  if(!run||run.owner!==ctx.p||!run.items[run.i]||run.answers[run.i])return
  recordDrill('',false)
 }
 actions.drillNext=()=>{
  if(!run||run.owner!==ctx.p||!run.answers[run.i])return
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
  scoreDrill(ctx.p,cur.id,ok,run.hinted,day,ctx.p.settings.date?isoDay(ctx.p.settings.date):undefined)
  if(run.isDaily&&run.answers.length===run.items.length)scoreDaily(ctx.p.drills,run.day,run.answers)
  save();render()
  document.getElementById('drillFeedback')?.focus({preventScroll:true})
 }
 forms.solveDrill=f=>{
  if(!run||run.owner!==ctx.p||!run.items[run.i]||run.answers[run.i])return
  const cur=run.items[run.i],given=String(f.value||'').trim()
  if(!given)return toast('Escribe una respuesta o pulsa «No lo recuerdo».')
  recordDrill(given,matchesDrill(given,cur.answers,cur.match))
 }
 views.drill=()=>{
  if(!run||run.owner!==ctx.p)return heading('Memoria exacta')+empty('No hay una ronda activa.',btn('Elegir reto','drills','','main'))
  const n=run.items.length,i=run.i,cur=run.items[i],a=run.answers[i]
  const wins=run.answers.filter(x=>x.ok&&!x.hinted).length,helped=run.answers.filter(x=>x.ok&&x.hinted).length
  if(!cur){
   const missed=run.items.map((it,j)=>({it,a:run.answers[j]})).filter(x=>!x.a.ok||x.a.hinted)
   return `<div class="studyhead">${identity()}${btn('Volver a Práctica','go','practica','','ArrowLeft')}</div>
   <div class="card studycard">
    <div class="row mb8">${tag(run.name,run.isDaily?'sand':'tint',run.isDaily?'Sparkles':'Zap')}${run.isDaily?tag('Reto del día completado','tint','CircleCheck'):''}</div>
    <h1>${wins===n?'Todo sin pistas':wins/n>=0.75?'Buen recuerdo sin pistas':'Conviene fijar estos datos clave'}</h1>
    <div class="statbox mb">
     <div class="stat"><div class="ico">${ic('Check',22)}</div><div><div class="metric">${wins}<small> / ${n}</small></div><div class="dim">Aciertos sin pista</div></div></div>
     <div class="stat"><div class="ico sky">${ic('Clock',22)}</div><div><div class="metric">${itime(run.totalMs)}</div><div class="dim">Tiempo total</div></div></div>
     <div class="stat"><div class="ico sand">${ic('Sparkles',22)}</div><div><div class="metric">${Object.keys(ctx.p.drills?.daily||{}).length}</div><div class="dim">Retos diarios</div></div></div>
    </div>
    <p class="hint">${helped?quantity(helped,'acierto con pista','aciertos con pista')+'. ':''}Los errores y los datos resueltos con ayuda vuelven a revisarse otro día.${run.isDaily?' Resultado diario guardado · '+ctx.p.drills.daily[run.day]+' / '+n+'.':''}</p>
    ${missed.length?`<h2 class="mt mb12">Datos para fijar</h2>${concat(missed,({it,a:ans})=>`<details class="reviewrow" open><summary>${esc(it.prompt)}</summary>${ans.ok?'<p class="muted">Acierto con pista</p>':ans.given?`<p class="bad">Escribiste · ${esc(ans.given)}</p>`:'<p class="muted">Sin responder</p>'}<p class="good"><b>Dato exacto · ${esc(it.answers[0])}</b></p><p>${esc(it.why)}</p>${citation(it)}${link('Abrir guía del tema','tema',it.t,'BookOpen')}</details>`)}`:''}
    <div class="row mt">${run.mode==='agenda'?btn('Volver a Hoy','go','hoy','main','House'):btn('Otra ronda','startDrill',run.mode,'main','RotateCcw')}${btn('Elegir categoría','drills','','','Zap')}</div>
   </div>`
  }
  const pips=`<div class="pips" role="progressbar" aria-valuenow="${run.answers.length}" aria-valuemin="0" aria-valuemax="${n}" aria-label="Progreso del reto">${concat(run.items,(_,idx)=>{
   const ans=run.answers[idx]
   return `<span class="pip ${ans?(ans.ok&&!ans.hinted?'pip-ok':ans.ok?'pip-help':'pip-bad'):idx===i?'pip-now':''}"></span>`
  })}</div>`
  return `<div class="studyhead">${identity()}<span class="small grow">${esc(run.name)}</span>${btn('Salir','go','practica','small','X')}</div>
  <div class="between small mb8"><b>Dato ${i+1} de ${n}</b><span class="dim">${wins} de ${run.answers.length} sin pista</span></div>${pips}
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
    <label class="field">${cur.match==='literal'?'Respuesta exacta · respeta mayúsculas y signos':'Tu respuesta exacta'}<input type="text" name="value" id="drillInput" spellcheck="false" autocapitalize="none" autocorrect="off" autocomplete="off" autofocus required maxlength="120" placeholder="Escribe el dato exacto…"></label>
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
  return actionCard('Memoria exacta · Reto del día',due?quantity(due,'dato pendiente','datos pendientes')+'. Repasa o prueba el reto de hoy.':dailyDone()?'Reto diario completado. También puedes elegir una categoría.':'Escribe un dato breve sin ver las opciones. Las pistas se cuentan aparte.','Sparkles','drills','','sand',due?'Repasar ('+due+')':dailyDone()?'Ver categorías':'Reto de hoy')
 }
 const drillHomeItem=()=>list().length?item(dailyDone()?'CircleCheck':'Sparkles','Reto del día · Memoria exacta',dailyDone()?'Completado hoy · '+ctx.p.drills.daily[dayOf()]+'/'+dailySize()+' aciertos':quantity(dailySize(),'dato sin opciones','datos sin opciones'),'startDrill','daily',dailyDone()?'':'sand'):''
 const topicDrillLink=t=>{
  const n=topicDrills(t).length
  return n?btn('Memoria exacta ('+n+')','startDrill','topic:'+t,'soft','Sparkles'):''
 }
 function drillProgress(){
  const s=ctx.p.drills,all=list()
  if(!s?.n)return ''
  const day=dayOf(),days=Object.keys(s.daily||{}).length,mastered=masteredCount(all,day),due=dueDrills(day).length
  const counts=s.measured,old=s.n-(counts?.n||0)
  return `<section class="card mt">${sectionHead('Memoria exacta',due?btn('Repasar '+due+' pendientes','startDrill','due','small soft','Repeat2'):link('Practicar','drills','','Sparkles'))}
  <div class="between wrap mt8"><strong>${counts?'Aciertos sin pista':'Aciertos registrados'}</strong><div class="row">${counts?tag(accurate(counts.solo,counts.n)+' · '+pct(counts.solo,counts.n),'tint'):tag(accurate(s.w,s.n))}${all.length?tag(mastered+' / '+all.length+' afianzados','sky'):''}${days?tag(quantity(days,'reto diario','retos diarios'),'sand','Sparkles'):''}</div></div>
  <p class="dim mt8">${counts?quantity(counts.helped,'acierto con pista','aciertos con pista')+' en los '+counts.n+' intentos con registro de ayuda. ':''}${old?'Hay '+old+' intentos anteriores sin distinción de pistas. ':''}Afianzar exige al menos tres aciertos sin pista cuando corresponde y un intervalo de siete días.</p></section>`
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
