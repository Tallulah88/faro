import {dayOf,dayStat,shuffled} from './motor.mjs'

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
 function buildDuel(id,timed){
  const source=id==='mixed'?list():[byId(id)].filter(Boolean)
  if(!source.length)return null
  const pool=[]
  for(const c of source){
   c.items.forEach((it,idx)=>pool.push({duelId:c.id,title:c.title,t:c.t,src:c.src||'',options:c.options,prompt:it.prompt,answer:it.answer,why:it.why,idx}))
  }
  const rounds=shuffled(pool).slice(0,Math.min(8,pool.length))
  return {
   id,
   name:id==='mixed'?'Mezcla de confundibles':source[0].title,
   timed:!!timed,
   rounds,
   i:0,
   answers:[],
   streak:0,
   bestStreak:0,
   startedAt:Date.now(),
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
   return `${!topic&&!key&&all.length>1?item('Shuffle','Mezcla de confundibles',stats.mixed?accurate(stats.mixed.w,stats.mixed.n)+' aciertos'+(stats.mixed.bestMs?' · mejor '+itime(stats.mixed.bestMs):''):'Hasta 8 preguntas de distintos temas','startDuel','mixed','sand'):''}
   ${concat(visible,c=>{
    const s=stats[c.id]
    const sub=s?accurate(s.w,s.n)+' aciertos'+(s.bestMs?' · mejor '+itime(s.bestMs):''):c.options.join(' vs ')+' · '+quantity(c.items.length,'caso','casos')
    return item('ArrowLeftRight',c.title,sub,'startDuel',c.id,'sky')
   })}`
  }
  ctx._renderDuels=q=>{const box=document.getElementById('duelList');if(box)box.innerHTML=renderList(filtered,q)}
  dialog(topic?'Confundibles · '+topicLabel(topic):'Duelos de contraste',`
   <p class="hint mb12">Distingue rápido conceptos parecidos que suelen confundirse en el examen. Cada ronda consta de hasta 8 decisiones con explicación inmediata del criterio diferencial.</p>
   <div class="mb">${tick('duelTimed','Modo reflejos (medir tiempo y marca personal con ≥ 75 % de aciertos)',timedChoice)}</div>
   ${!topic&&filtered.length>8?`<div class="search mb12"><label class="sr" for="duelFilter">Filtrar duelos de contraste</label>${ic('Search')}<input type="search" id="duelFilter" placeholder="Filtrar por tema o concepto (${filtered.length} duelos)…" autocomplete="off"></div>`:''}
   <div class="list" id="duelList">${renderList(filtered)}</div>`,!topic&&filtered.length>8)
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='duelFilter')ctx._renderDuels?.(e.target.value)
 })
 document.addEventListener('change',e=>{
  if(e.target.name==='duelTimed')timedChoice=e.target.checked
 })
 actions.startDuel=(id='mixed',forceTimed='')=>{
  if(ctx.p.exam)return dialog('Examen abierto',continueExam())
  const timed=forceTimed==='1'?true:forceTimed==='0'?false:timedChoice
  duel=buildDuel(id,timed)
  if(!duel)return
  go('duel')
 }
 actions.duelPick=pos=>{
  if(!duel||duel.i>=duel.rounds.length||duel.answers[duel.i])return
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
  ctx.p.duels??={}
  const s=ctx.p.duels[duel.id]??={n:0,w:0,rounds:0,goodRounds:0}
  s.n++;s.w+=+ok
  if(duel.answers.length===duel.rounds.length){
   const wins=duel.answers.filter(a=>a.ok).length
   const passed=wins/duel.rounds.length>=0.75
   s.rounds=(s.rounds||0)+1
   if(passed)s.goodRounds=(s.goodRounds||0)+1
   if(duel.timed&&passed&&(!s.bestMs||duel.totalMs<s.bestMs)){
    s.bestMs=duel.totalMs
    duel.newRecord=true
   }
  }
  save();render()
  document.getElementById('duelFeedback')?.focus({preventScroll:true})
 }
 actions.duelNext=()=>{
  if(!duel||!duel.answers[duel.i])return
  duel.i++
  duel.itemAt=Date.now()
  render(true)
 }
 views.duel=()=>{
  if(!duel)return heading('Duelos de contraste')+empty('No hay una ronda activa.',btn('Elegir duelo','duels','','main'))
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
    <p class="hint">${duel.timed?(wins/n>=0.75?'La precisión supera el 75 %, así que el tiempo cuenta como referencia personal.':'Para registrar marca de velocidad hace falta al menos un 75 % de precisión: la rapidez sin acierto no suma puntos en el examen.'):'Alternar conceptos que se parecen entrena el ojo para los distractores del examen.'}</p>
    ${missed.length?`<h2 class="mt mb12">Criterios a revisar</h2>${concat(missed,({r,a:ans})=>`<details class="reviewrow" open><summary>${esc(r.prompt)}</summary><p class="bad">Elegiste · ${esc(r.options[ans.choice])}</p><p class="good"><b>Corresponde a · ${esc(r.options[r.answer])}</b></p><p>${esc(r.why)}</p>${citation({src:r.src,t:r.t,id:r.duelId})}${link('Ver guía del tema','tema',r.t,'BookOpen')}</details>`)}`:''}
    <div class="row mt">${btn('Otra ronda','startDuel',duel.id,'main','RotateCcw',duel.timed?'1':'0')}${btn('Elegir otro duelo','duels','','','ArrowLeftRight')}</div>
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
 const duelCard=()=>list().length?actionCard('Duelos de contraste','Distingue rápido conceptos parecidos que suelen provocar trampas en el examen.','ArrowLeftRight','duels','','sky','Elegir duelo'):''
 const duelHomeItem=()=>list().length?item('ArrowLeftRight','Duelo de confundibles','8 decisiones rápidas para entrenar el criterio diferencial','duels','','sky'):''
 const topicDuelLink=t=>list().some(c=>c.t===t)?btn('Entrenar confundibles','duels',t,'soft','ArrowLeftRight'):''
 function duelProgress(){
  const entries=Object.entries(ctx.p.duels||{}).filter(([,s])=>s.n>0)
  if(!entries.length)return ''
  return `<section class="card mt">${sectionHead('Duelos de contraste',link('Practicar','duels','','ArrowLeftRight'))}
  ${concat(entries,([id,s])=>{
   const name=id==='mixed'?'Mezcla de confundibles':byId(id)?.title||id
   return `<div class="between wrap mt8"><strong>${esc(name)}</strong><div class="row">${tag(accurate(s.w,s.n)+' · '+pct(s.w,s.n))}${s.bestMs?tag('Mejor '+itime(s.bestMs),'sky','Timer'):''}</div></div>`
  })}</section>`
 }
 Object.assign(ctx,{
  duelCard,duelHomeItem,duelKey,duelProgress,topicDuelLink
 })
}
