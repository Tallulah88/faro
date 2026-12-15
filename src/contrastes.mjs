import {duelKeyFor,stepBrief} from './refuerzo.mjs'
import {dayOf,dayStat,isoDay,shuffled} from './motor.mjs'

export function contrastes(ctx){
 const {
  D,accurate,act,actionCard,actions,bar,btn,citation,concat,continueExam,dialog,empty,esc,go,
  heading,ic,identity,immersive,item,itime,link,pages,pct,quantity,render,save,sectionHead,tag,
  tick,topicLabel,
  views
 }=ctx
 pages.duel='practica'
 immersive.duel='narrow'
 let duel=null
 let timedChoice=false
 const list=()=>Array.isArray(D.contrasts)?D.contrasts:[]
 const byId=id=>list().find(c=>c.id===id)
 function buildDuel(id,timed,selection){
  const source=id==='mixed'?list():[byId(id)].filter(Boolean)
  const pool=[],day=dayOf()
  for(const c of source){
   // La disposición cambia entre rondas, pero se conserva al contrastar casos de la misma familia.
   const order=shuffled(c.options.map((_,i)=>i))
   const options=order.map(i=>c.options[i])
   c.items.forEach((it,idx)=>{
    const key=duelKeyFor(c.id,idx)
    if(selection&&!selection.includes(key))return
    const m=ctx.p.duelItems?.[key]
    pool.push({duelId:c.id,title:c.title,t:c.t,src:c.src||'',options,prompt:it.prompt,answer:order.indexOf(it.answer),why:it.why,key,
     priority:!m?1:m.due<=day?(m.open?3:2):0})
   })
  }
  const rounds=shuffled(pool).sort((a,b)=>b.priority-a.priority).slice(0,8)
  if(!rounds.length)return null
  return {
   id,
   owner:ctx.p,agenda:!!selection,
   name:selection?'Agenda · Contrastes':id==='mixed'?'Mezcla de confundibles':source[0].title,
   timed:!!timed,
   rounds,
   i:0,
   answers:[],
   streak:0,
   bestStreak:0,
   itemAt:Date.now(),
   totalMs:0,
   newRecord:false
  }
 }
 actions.duels=(topic='')=>{
  const all=list()
  if(!all.length)return
  const filtered=topic?all.filter(c=>c.t===topic):all
  const stats=ctx.p.duels||{}
  const renderList=(items,q='')=>{
   const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
   const key=norm(q).trim()
   const visible=key?items.filter(c=>norm([c.title,topicLabel(c.t),...c.options].join(' ')).includes(key)):items
   if(!visible.length)return empty('No hay duelos que coincidan con «'+q.trim()+'».')
   return `${!topic&&!key&&all.length>1?item('Shuffle','Mezcla de confundibles',stats.mixed?accurate(stats.mixed.w,stats.mixed.n)+' aciertos'+(stats.mixed.perfectMs?' · mejor '+itime(stats.mixed.perfectMs):''):'Hasta 8 preguntas de distintos temas','startDuel','mixed','sand'):''}
   ${concat(visible,c=>{
    const s=stats[c.id]
    const sub=s?accurate(s.w,s.n)+' aciertos'+(s.perfectMs?' · mejor '+itime(s.perfectMs):''):c.options.join(' vs ')+' · '+quantity(c.items.length,'caso','casos')
    return item('ArrowLeftRight',c.title,sub,'startDuel',c.id,'sky')
   })}`
  }
  ctx._renderDuels=q=>{const box=document.getElementById('duelList');if(box)box.innerHTML=renderList(filtered,q)}
  dialog(topic?'Confundibles · '+topicLabel(topic):'Duelos de contraste',`
   <p class="hint mb12">Compara casos y elige qué regla se aplica. Recibirás una explicación tras cada decisión. Las confusiones se vuelven a comprobar en otro día.</p>
   <div class="mb">${tick('duelTimed','Medir la rapidez · solo hay marca personal con pleno en un duelo concreto',timedChoice)}</div>
   ${!topic&&filtered.length>8?`<div class="search mb12"><label class="sr" for="duelFilter">Filtrar duelos de contraste</label>${ic('Search')}<input type="search" id="duelFilter" placeholder="Filtrar por tema o concepto (${filtered.length} duelos)…" autocomplete="off"></div>`:''}
   <div class="list" id="duelList">${renderList(filtered)}</div>`,!topic&&filtered.length>8)
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='duelFilter')ctx._renderDuels?.(e.target.value)
 })
 document.addEventListener('change',e=>{
  if(e.target.name==='duelTimed')timedChoice=e.target.checked
 })
 actions.startDuel=(id='mixed',forceTimed='',selection)=>{
  if(ctx.p.exam)return dialog('Examen abierto',continueExam())
  const timed=forceTimed==='1'?true:forceTimed==='0'?false:timedChoice
  duel=buildDuel(id,timed,Array.isArray(selection)?selection:null)
  if(!duel)return
  go('duel')
 }
 actions.duelPick=pos=>{
  if(!duel||duel.owner!==ctx.p||duel.i>=duel.rounds.length||duel.answers[duel.i])return
  const idx=+pos,cur=duel.rounds[duel.i]
  if(!Number.isInteger(idx)||idx<0||idx>=cur.options.length)return
  const ms=Math.max(100,Math.min(300000,Date.now()-duel.itemAt))
  const ok=idx===cur.answer
  duel.totalMs+=ms
  duel.streak=ok?duel.streak+1:0
  if(duel.streak>duel.bestStreak)duel.bestStreak=duel.streak
  duel.answers.push({choice:idx,ok,ms})
  const day=dayOf(),d=dayStat(ctx.p,day)
  d.duels=(d.duels||0)+1
  ctx.p.daily[day]=d
  ctx.p.duelItems??={}
  ctx.p.duelItems[cur.key]=stepBrief(ctx.p.duelItems[cur.key],ok,false,day,ctx.p.settings.date?isoDay(ctx.p.settings.date):undefined)
  ctx.p.duels??={}
  const s=ctx.p.duels[duel.id]??={n:0,w:0,rounds:0,goodRounds:0}
  s.n++;s.w+=+ok
  if(!duel.agenda&&duel.answers.length===duel.rounds.length){
   const wins=duel.answers.filter(a=>a.ok).length
   const passed=wins/duel.rounds.length>=0.75
   s.rounds=(s.rounds||0)+1
   if(passed)s.goodRounds=(s.goodRounds||0)+1
   if(duel.timed&&duel.id!=='mixed'&&wins===duel.rounds.length&&(!s.perfectMs||duel.totalMs<s.perfectMs)){
    s.perfectMs=duel.totalMs
    duel.newRecord=true
   }
  }
  save();render()
  document.getElementById('duelFeedback')?.focus({preventScroll:true})
 }
 actions.duelNext=()=>{
  if(!duel||duel.owner!==ctx.p||!duel.answers[duel.i])return
  duel.i++
  duel.itemAt=Date.now()
  render(true)
 }
 views.duel=()=>{
  if(!duel||duel.owner!==ctx.p)return heading('Duelos de contraste')+empty('No hay una ronda activa.',btn('Elegir duelo','duels','','main'))
  const n=duel.rounds.length,i=duel.i,cur=duel.rounds[i],a=duel.answers[i]
  const wins=duel.answers.filter(x=>x.ok).length
  if(!cur){
   const missed=duel.rounds.map((r,j)=>({r,a:duel.answers[j]})).filter(x=>!x.a.ok)
   const avgMs=Math.round(duel.totalMs/Math.max(1,n))
   return `<div class="studyhead">${identity()}${btn('Volver a Práctica','go','practica','','ArrowLeft')}</div>
   <div class="card studycard">
    <div class="row mb8">${tag(duel.name,'tint','ArrowLeftRight')}${duel.timed?tag('Modo reflejos','sky','Timer'):''}${duel.newRecord?tag('Nueva mejor marca','sand','Trophy'):''}</div>
    <h1>${wins===n?'¡Pleno en el contraste!':wins/n>=0.75?'Buena discriminación':'Conviene afinar el criterio'}</h1>
    <div class="statbox mb">
     <div class="stat"><div class="ico">${ic('Check',22)}</div><div><div class="metric">${wins}<small> / ${n}</small></div><div class="dim">Aciertos</div></div></div>
     <div class="stat"><div class="ico sky">${ic('Clock',22)}</div><div><div class="metric">${itime(duel.totalMs)}</div><div class="dim">${itime(avgMs)} / ítem</div></div></div>
     <div class="stat"><div class="ico sand">${ic('Flame',22)}</div><div><div class="metric">${duel.bestStreak}</div><div class="dim">Mejor racha</div></div></div>
    </div>
    <p class="hint">${duel.agenda?'Has terminado el contraste previsto en tu agenda.':duel.timed&&duel.id!=='mixed'?'Para comparar tiempos se exige acertar todos los casos del mismo duelo.':'Antes de repetir, intenta explicar qué cambia la respuesta entre dos casos.'}</p>
    ${missed.length?`<h2 class="mt mb12">Criterios a revisar</h2>${concat(missed,({r,a:ans})=>`<details class="reviewrow" open><summary>${esc(r.prompt)}</summary><p class="bad">Elegiste · ${esc(r.options[ans.choice])}</p><p class="good"><b>Corresponde a · ${esc(r.options[r.answer])}</b></p><p>${esc(r.why)}</p>${citation({src:r.src,t:r.t,id:r.duelId})}${link('Ver guía del tema','tema',r.t,'BookOpen')}</details>`)}`:''}
    <div class="row mt">${duel.agenda?btn('Volver a Hoy','go','hoy','main','House'):btn('Otra ronda','startDuel',duel.id,'main','RotateCcw',duel.timed?'1':'0')}${btn('Elegir otro duelo','duels','','','ArrowLeftRight')}</div>
   </div>`
  }
  return `<div class="studyhead">${identity()}<span class="small grow">${esc(duel.name)}</span>${btn('Salir','go','practica','small','X')}</div>
  <div class="between small mb8"><b>Caso ${i+1} de ${n}</b><span class="dim">${wins} de ${duel.answers.length} aciertos${duel.streak>=2?' · racha '+duel.streak:''}</span></div>${bar(duel.answers.length,n)}
  <article class="card studycard">
   <div class="between wrap mb12"><div class="row">${tag(cur.title,'tint','ArrowLeftRight')}${tag(topicLabel(cur.t))}</div>${duel.timed?tag('Reflejos','sky','Timer'):''}</div>
   <h1 class="stem mt12 mb">${esc(cur.prompt)}</h1>
   <div class="duel-grid" role="group" aria-label="Categorías del contraste">${concat(cur.options,(opt,pos)=>{
    const picked=a&&a.choice===pos,right=a&&pos===cur.answer,wrong=picked&&!a.ok
    return `<button ${act('duelPick',pos)} class="duel-opt ${right?'ok':wrong?'fail':''}" ${a?'disabled':''}><span class="letter">${pos+1}</span><span class="grow">${esc(opt)}</span>${right?ic('CircleCheck',20):wrong?ic('CircleX',20):''}</button>`
   })}</div>
   ${a?`<div class="feedback mt" id="duelFeedback" tabindex="-1">
    <h3 class="flex ${a.ok?'good':'bad'}">${ic(a.ok?'CircleCheck':'CircleAlert',22)}${a.ok?'Distinción correcta':'Corresponde a «'+esc(cur.options[cur.answer])+'»'}</h3>
    <p class="mt8 pre">${esc(cur.why)}</p>
    ${citation({src:cur.src,t:cur.t,id:cur.duelId})}
   </div>
   <div class="between mt wrap">${link('Abrir guía','tema',cur.t,'BookOpen')}${btn(i===n-1?'Ver resumen':'Siguiente','duelNext','','main large','ArrowRight')}</div>`:''}
  </article>
  <p class="dim desktop mt12">Pulsa 1–${cur.options.length} para distinguir · Intro para avanzar</p>`
 }
 function duelKey(k,n){
  if(ctx.page!=='duel'||!duel)return false
  const cur=duel.rounds[duel.i]
  if(!cur)return false
  if(duel.answers[duel.i]){
   if(k==='enter'){actions.duelNext();return true}
   return false
  }
  if(n>=0&&n<cur.options.length){actions.duelPick(n);return true}
  return false
 }
 const duelCard=()=>list().length?actionCard('Duelos de contraste','Compara situaciones parecidas y detecta qué detalle cambia la respuesta.','ArrowLeftRight','duels','','sky','Elegir duelo'):''
 const duelHomeItem=()=>list().length?item('ArrowLeftRight','Duelo de confundibles','Distingue qué regla se aplica a cada caso','duels','','sky'):''
 const topicDuelLink=t=>list().some(c=>c.t===t)?btn('Entrenar confundibles','duels',t,'soft','ArrowLeftRight'):''
 function duelProgress(){
  const entries=Object.entries(ctx.p.duels||{}).filter(([,s])=>s.n>0)
  if(!entries.length)return ''
  const stats=Object.values(ctx.p.duelItems||{})
  const pending=stats.filter(m=>m.open||m.due<=dayOf()).length
  const n=entries.reduce((a,[,s])=>a+s.n,0),w=entries.reduce((a,[,s])=>a+s.w,0)
  return `<section class="card mt">${sectionHead('Duelos de contraste',link('Practicar','duels','','ArrowLeftRight'))}
  <div class="between wrap mb8"><strong>${quantity(pending,'distinción por repasar','distinciones por repasar')}</strong>${tag(accurate(w,n)+' · '+pct(w,n))}</div>
  <details><summary>Resultados por ronda</summary>${concat(entries,([id,s])=>{
   const name=id==='mixed'?'Mezclas y agenda':byId(id)?.title||id
   return `<div class="between wrap mt8"><strong>${esc(name)}</strong><div class="row">${tag(accurate(s.w,s.n)+' · '+pct(s.w,s.n))}${s.perfectMs?tag('Pleno en '+itime(s.perfectMs),'sky','Timer'):s.bestMs?tag('Marca anterior '+itime(s.bestMs)):''}</div></div>`
  })}</details></section>`
 }
 Object.assign(ctx,{
  duelCard,duelHomeItem,duelKey,duelProgress,topicDuelLink
 })
}
