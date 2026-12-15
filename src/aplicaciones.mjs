import {dayOf,shuffled} from './motor.mjs'

// Una vuelta contiene una vez cada caso disponible, alternando bloques.
export function applicationCycle(data){
 const rows=new Map(),cycle=[]
 for(const c of Object.values(data.applications||{}).sort((a,b)=>data.topics[a.t].order-data.topics[b.t].order)){
  const group=data.topics[c.t].block
  if(!rows.has(group))rows.set(group,[])
  rows.get(group).push(c)
 }
 for(let i=0;rows.size;i++)for(const [group,list] of rows){
  cycle.push(list[i])
  if(i+1===list.length)rows.delete(group)
 }
 return cycle
}
export function aplicaciones(ctx){
 const {D,act,actions,citation,concat,dialog,esc,get,hooks,ic,item,letters,link,render,save,topicLabel}=ctx
 const cycle=applicationCycle(D)
 if(!cycle.length)return
 const taskFor=d=>cycle[d%cycle.length]
 const last=(c,d)=>ctx.p.dailyCase?.day===d&&ctx.p.dailyCase.t===c.t?ctx.p.dailyCase.pick:null
 const hint=c=>`<details class="mt12 no-print"><summary>Una pista</summary><p class="mt8">${esc(c.hint)}</p></details>`
 hooks.application=t=>{
  const c=D.applications[t]
  if(!c)return ''
  return `<section class="card twist"><div class="eyebrow mb8 inline-flex">${ic('Shuffle',17)} Cambia una condición</div>
  <h3>${esc(c.prompt)}</h3>${hint(c)}
  <details class="mt12"><summary>Comprobar mi razonamiento</summary>
  <p class="mt8">${esc(c.answer)}</p>${citation(c)}</details></section>`
 }
 ctx.caseOfDay=d=>{
  const c=taskFor(d),done=last(c,d)!==null
  return item(done?'CircleCheck':'Shuffle',done?'Revisar el caso de hoy':'Caso del día',done?'Completado · '+topicLabel(c.t):'Una decisión con pista opcional · '+topicLabel(c.t),'dailyCase','','sky')
 }
 let order,activeDay
 actions.dailyCase=()=>{
  if(ctx.p.exam)return
  activeDay=dayOf()
  const c=taskFor(activeDay)
  order=shuffled(c.options.map((_,i)=>i))
  show(c)
 }
 actions.casePick=(value,t)=>{
  if(ctx.p.exam||!order||!ctx.modal.open)return
  if(activeDay!==dayOf())return actions.dailyCase()
  const c=taskFor(activeDay),pick=Number(value)
  if(t!==c.t||last(c,activeDay)!==null||!order.includes(pick))return
  ctx.p.dailyCase={day:activeDay,t,pick}
  save()
  const top=window.scrollY
  render()
  window.scrollTo(0,top)
  show(c)
 }
 function show(c){
  const pick=last(c,activeDay),done=pick!==null
  dialog('Caso del día',`<div class="eyebrow mb8">${esc(topicLabel(c.t))}</div>
   <h3 class="pre">${esc(c.prompt)}</h3>
   ${done?'':hint(c)}
   <div class="stack tight mt">${concat(order,(n,i)=>{
    const correct=done&&n===0,chosen=pick===n
    return `<button class="choice ${correct?'ok':chosen?'fail':''}" ${act('casePick',n,c.t)} ${done?'disabled':''}><span class="letter">${letters[i]}</span><span class="grow">${esc(c.options[n])}${chosen?'<b class="small"> · Tu elección</b>':''}</span>${correct?ic('CircleCheck'):chosen?ic('CircleX'):''}</button>`
   })}</div>
   ${done?`<div class="note mt12 ${pick===0?'tint':'sand'}" id="caseResult" tabindex="-1"><b>${pick===0?'¡Bien visto!':'La clave era elegir «'+esc(c.options[0])+'»'}</b><p class="mt8">${esc(c.answer)}</p>${citation(c)}</div>
   <div class="row between mt12">${link('Abrir la guía','tema',c.t,'BookOpen')}${ctx.btn('Hecho','close','','main','Check')}</div>`:''}
   <p class="dim mt12">Caso didáctico opcional. Cambia cada día y no afecta a tu nota ni a la agenda.</p>`)
  if(done)get('caseResult').focus()
 }
}
