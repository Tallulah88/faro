import {remainingBrief} from './refuerzo.mjs'
import {buildRun,dayOf,dayStat,getDue,makeQueue,priorityTopics,record,weekPlan} from './motor.mjs'

export function estudio(ctx){
 const {
  $,D,accurate,act,actions,activeRun,addUp,allData,bar,blocks,btn,cfg,chip,citation,concat,confirmBox,
  continueExam,deco,dialog,esc,forms,get,glyph,go,heading,ic,identity,itime,letters,link,modal,noteAt,
  pending,plusStat,prettyDay,render,roman,save,sectionHead,select,slot,submit,tag,toast,topicIds,
  topicLabel,
  views
 }=ctx
 ctx.runDraft=null
 ctx.lastRun=null
 const kinds={q:'Test',f:'Recuerdo libre',p:'Supuesto'}
 const confLabels=['Al azar','Con dudas','Lo sé']
 const causes=['Concepto','Leí mal','Confundí opciones','Cálculo','Falta de tiempo','Norma o versión']
 function startMeasure(){
  if(ctx.page!=='study'||!ctx.p.run||ctx.p.run.answers.length>ctx.p.run.i||document.hidden||modal.open)return
  const token=ctx.p.run.ids[ctx.p.run.i]+'-'+ctx.p.run.i
  if(ctx.liveSession!==token){ctx.liveSession=token;ctx.sessionAt=Date.now()}
 }
 function stopMeasure(){
  if(ctx.liveSession&&ctx.p.run&&ctx.p.run.answers.length===ctx.p.run.i)ctx.p.run.elapsed+=Math.max(0,Date.now()-ctx.sessionAt)
  ctx.liveSession=null
 }
 function challenge(r,done=false){
  if(!r.challenge)return ''
  const n=r.ids.length,goal=Math.ceil(n*.8),score=r.answers.filter(a=>a.win&&a.conf>0).length
  const complete=r.answers.length===n,won=complete&&score>=goal
  const title=done?(won?'¡Reto conseguido!':complete?'Reto completado':'Ronda parcial'):'Reto de '+n
  return `<section class="quest ${won?'won':''}"><div class="between wrap"><b class="inline-flex">${ic(won?'Trophy':'Target')} ${title}</b><span class="small">${score} / ${n} · Meta ${goal}</span></div>
  <div class="quest-track" aria-hidden="true">${concat(r.ids,(_,i)=>{
   const a=r.answers[i],hit=a?.win&&a.conf>0
   return `<span class="${hit?'hit':a?'miss':''}">${hit?ic('Check',18):a?ic('Repeat2',15):i+1}</span>`
  })}</div>
  <p class="small">${done?(won?'Meta alcanzada. Vuelve otro día para comprobar cuánto se mantiene.':'Conservas tus avances. Explica una de las preguntas que te hizo dudar.'):'Suma un punto por acierto sin marcar «Al azar». Las dudas también cuentan. Sin reloj.'}</p></section>`
 }
 actions.pauseStudy=()=>{
  if(ctx.page!=='study'||ctx.p.exam)return
  stopMeasure();save()
  dialog('Práctica en pausa',`<p>Tu tiempo de práctica está detenido. Vuelve cuando quieras.</p><div class="row mt">${btn('Reanudar','close','','main','Play')}${btn('Guardar y salir','quitRun','','','Save')}</div>`)
 }
 function startSet(opts,name,quick=false){
  if(ctx.p.exam)return dialog('Hay un examen en curso',continueExam())
  const list=makeQueue(allData(),ctx.p,opts)
  if(!list.length)return dialog('Sin actividades disponibles',`<p>${opts.type==='due'?'Ya has atendido los repasos de esta selección.':opts.type==='daily'?'No quedan preguntas nuevas ni vencidas. Puedes elegir otro tema o crear una sesión a medida.':'No se encontraron elementos activos. Revisa los filtros y las preguntas pausadas en el cuaderno.'}</p><div class="row mt">${btn('Ir a práctica','go','practica','main')}</div>`)
  ctx.runDraft=buildRun(list,name)
  if(quick)ctx.runDraft.challenge=true
  if(ctx.p.run)return confirmBox('¿Cambiar de sesión?','Los resultados ya corregidos se conservan. Se sustituirán las preguntas que quedaban de «'+ctx.p.run.name+'».','Cambiar sesión','launchRun')
  actions.launchRun()
 }
 actions.launchRun=()=>{
  if(!ctx.runDraft)return
  stopMeasure();ctx.p.run=ctx.runDraft;ctx.runDraft=null;save();go('study')
 }
 actions.start=(type,t)=>{
  if(type==='daily'&&!ctx.p.run&&!ctx.p.exam){
   const plan=weekPlan(allData(),ctx.p).rows[0]
   if(plan.ids.length||plan.brief)return actions.weekStart(dayOf())
  }
  if(type==='diagnostic'&&ctx.page==='hoy'&&!ctx.p.run&&weekPlan(allData(),ctx.p).rows[0].kind==='diagnostic')return actions.weekStart(dayOf())
  const config={
   diagnostic:[{type,count:cfg.diagnostic??12},'Diagnóstico inicial'],daily:[{type},'Sesión de hoy'],short:[{type:'daily',count:5},'Ronda breve'],
   due:[{type,count:25},'Repasos pendientes'],errors:[{type,count:15},'Recuperación de fallos'],stars:[{type,count:18},'Guardadas'],
   topic:[{type,topic:t,kind:'q',count:20},t?'Test · '+topicLabel(t):'Test'],flash:[{type:'topic',topic:t,kind:'f',count:10},t?'Tarjetas · '+topicLabel(t):'Recuerdo libre'],
   block:[{type:'custom',block:t,count:15,kind:'q'},'Test · Bloque '+roman[+t-1]],dueTopic:[{type:'due',topic:t,count:20},'Repaso del tema'],
   recent:[{type:'recent',count:12,kind:'q'},'Refuerzo tras exámenes'],
   urgent:[{type:'urgent',count:15},'Errores con alta confianza'],
   unseen:[{type:'unseen',count:15,kind:'q'},'Preguntas inéditas']
  }
  const [opts,name]=config[type];startSet(opts,name,type==='short')
 }
 const actionCard=(name,caption,icon,fn,x='',c='',label='Empezar')=>`<button class="card action-card" ${act(fn,x)}>${deco(icon,c)}<h3>${esc(name)}</h3><span class="hint">${esc(caption)}</span><span class="link">${esc(label)} ${ic('ArrowRight',17)}</span></button>`
 views.practica=()=>{
  const due=getDue(ctx.bank,ctx.p).length
  const urgentCount=ctx.bank.filter(q=>ctx.p.seen[q.id]?.urgent&&!ctx.p.marks[q.id]?.paused).length
  const unseenCount=ctx.bank.filter(q=>q.k==='q'&&!q.hold&&!ctx.p.seen[q.id]&&!ctx.p.exposed?.[q.id]&&!ctx.p.marks[q.id]?.paused).length
  return heading('Práctica','Elige la tarea según el tiempo y lo que quieras recuperar.',btn('Sesión de hoy','start','daily','main','Play'))+continueExam()+activeRun()+`
  <div class="thirds mb">
  ${actionCard('Repasos de hoy',due?due+' actividades pendientes. Hasta 25 por tanda.':'Sin repasos vencidos. Puedes adelantar con un test a medida.','Repeat2',due?'start':'filterCustom',due?'due':'','',due?'Repasar':'Elegir temas')}
  ${actionCard('Recuerdo libre','Explica una idea en voz alta. Compara con la tarjeta y valora qué faltó.','Brain','start','flash','sky')}
  ${ctx.duelCard?.()||''}
  ${ctx.drillCard?.()||''}
  ${slot('challenge')}
  ${actionCard('Mis errores',pending()?pending()+' actividades para volver a intentar.':'Aquí se reunirán los fallos para practicarlos de nuevo.','NotebookPen',pending()?'start':'go',pending()?'errors':'cuaderno','sand',pending()?'Corregir':'Ver cuaderno')}
  ${slot('examPractice')}
  ${actionCard('Reto de 5','Intenta acertar cuatro sin marcar al azar. Preguntas de tu plan, sin reloj.','Trophy','start','short','sand','Jugar una ronda')}
  ${urgentCount?actionCard('Errores con alta confianza',urgentCount+' '+(urgentCount===1?'error cometido':'errores cometidos')+' al marcar «Lo sé». Comprueba qué regla confundiste.','CircleAlert','start','urgent','rose','Corregir ahora'):actionCard('Explorar inéditas',unseenCount?unseenCount+' preguntas de test aún sin explorar del banco activo.':'Ya has explorado todas las preguntas de test activas.','Compass',unseenCount?'start':'filterCustom',unseenCount?'unseen':'','',unseenCount?'Probar nuevas':'Elegir filtro')}
  </div>
  <section class="card" id="custom">${sectionHead('Práctica a medida')}
  <form id="personalizar" class="stack g16"><div class="split g16">
  ${select('scope','Contenido',{'all':'Todo el temario',...Object.fromEntries(Object.entries(blocks()).map(([k,v])=>['b'+k,v])),...Object.fromEntries(topicIds.map(k=>['t'+k,topicLabel(k)]))},'all')}
  ${select('kind','Formato',{q:'Preguntas de test',f:'Tarjetas de recuerdo',both:'Combinar test y tarjetas'},'q')}
  ${select('filter','Selección',{custom:'Priorizar pendientes y nuevas',unseen:'Solo preguntas inéditas',due:'Solo vencidas',errors:'Solo fallos abiertos',urgent:'Fallos con alta confianza',stars:'Guardadas',...(D.rules.reinforce?{recent:'Temas a reforzar tras las pruebas'}:{})},'custom')}
  ${select('count','Máximo de preguntas',{5:'5 preguntas',10:'10 preguntas',15:'15 preguntas',20:'20 preguntas',30:'30 preguntas',50:'50 preguntas'},10)}</div>
  <div class="row">${submit('Crear sesión','Play')}<span class="hint grow">Si hay menos actividades disponibles se usará la selección completa. ${D.bank.some(q=>q.hold)?'Conservamos una parte inédita para simulacros.':''}</span></div></form></section>`
 }
 actions.filterCustom=()=>{$('#custom select').focus();$('#custom').scrollIntoView({block:'center'})}
 forms.personalizar=f=>startSet({type:f.filter,block:f.scope.startsWith('b')?f.scope.slice(1):'',topic:f.scope.startsWith('t')?f.scope.slice(1):'',kind:f.kind==='both'?'':f.kind,count:Number(f.count)},'Práctica a medida')
 function restoreChoice(entry,index){
  if(!entry?.strikes)return
  entry.strikes=entry.strikes.filter(x=>x!==index)
  if(!entry.strikes.length)delete entry.strikes
 }
 // Cada descarte pertenece a una posición de esta sesión y a su propio orden.
 actions.strike=(pos,qid)=>{
  const idx=+pos,r=ctx.p.run,question=ctx.qBy[qid]
  if(!question||!Number.isInteger(idx)||idx<0||idx>=question.a.length||question.k==='f')return
  const current=ctx.page==='study'?
   r&&!r.answers[r.i]&&r.ids[r.i]===qid&&{entry:r,clear:()=>{if(r.choice===idx)r.choice=null}}:
   ctx.hooks.strikeChoice?.(qid,idx)
  if(!current)return
  const {entry,clear}=current
  if(entry.strikes?.includes(idx))restoreChoice(entry,idx)
  else{
   clear()
   ;(entry.strikes??=[]).push(idx)
  }
  save();render()
 }
 function choices(q,order,choice,feedback,fn,strikes){
  return `<div class="stack tight" role="group" aria-label="Opciones de respuesta">${concat(order,(idx,pos)=>{
   const checked=choice===pos,correct=feedback&&idx===0,fail=feedback&&checked&&idx!==0,elim=!feedback&&!!strikes?.includes(pos)
   return `<div class="choice-row"><button ${act(fn,pos)} class="choice ${correct?'ok':fail?'fail':checked?'chosen':''} ${elim?'eliminated':''}" aria-pressed="${checked}" ${feedback?'disabled':''}><span class="letter">${letters[pos]}</span><span class="grow">${esc(q.a[idx])}</span>${correct?ic('CircleCheck',22):fail?ic('CircleX',22):''}</button>${!feedback?`<button class="strike-btn ${elim?'active':''}" ${act('strike',pos,q.id)} aria-pressed="${elim}" aria-label="${elim?'Restaurar':'Descartar'} opción ${letters[pos]}" title="${elim?'Restaurar':'Descartar'} opción ${letters[pos]}">${ic(elim?'Undo2':'EyeOff',17)}</button>`:''}</div>`
  })}</div>`
 }
 function markTools(q){
  const m=ctx.p.marks[q.id]||{}
  return `<div class="flex g6">${glyph('Star',m.star?'Quitar de guardadas':'Guardar pregunta','mark',q.id,m.star?'active':'','star')}${glyph('PencilLine','Añadir nota personal','note',q.id,ctx.p.notes[q.id]?'active':'')}${glyph(m.paused?'Play':'Flag',m.paused?'Reactivar pregunta':'Apartar pregunta dudosa','pauseAsk',q.id,m.paused?'active':'')}</div>`
 }
 function contextFor(q){
  if(!q.cs)return ''
  const c=D.cases[q.cs]
  return `<details open class="note mt12"><summary>${esc(c.name)} · Enunciado</summary><div class="context">${esc(c.context)}</div></details>`
 }
 function causeView(id){
  return `<div class="mt12"><b class="small">¿Qué te llevó al error?</b><div class="row mt8">${concat(causes,c=>chip(c,'cause',id,ctx.p.mistakes[id]===c,c))}</div></div>`
 }
 function correction(q,r,a){
  const m=ctx.p.seen[q.id],due=m.due-dayOf(),order=r.orders[r.i]
  return `<div class="feedback mt" id="feedback" tabindex="-1">
   <h3 class="flex ${a.win?'good':'bad'}">${ic(a.win?'CircleCheck':'CircleAlert',22)}${a.win?(a.repaired?'¡Recuperado!':a.conf===0?'Acierto al azar':'Respuesta correcta'):a.ans===-1?'En blanco':'Repasa esta idea'}${q.k!=='f'?' · '+letters[order.indexOf(0)]:''}</h3>
   <p class="mt8 pre">${esc(q.k==='f'?q.a[0]:q.why)}</p>
   ${citation(q)}
   <p class="dim mt12">${m.open&&a.win?'Queda por comprobar en otro día. ':''}Próxima revisión ${due===1?'mañana':'el '+prettyDay(m.due)}. ${a.eligible?'Intento diferido registrado.':''}</p>
   ${!a.win?causeView(q.id):''}${noteAt(q.id)}
   <div class="row mt12">${link('Explicar con mis palabras','note',q.id,'PencilLine')}${link('Abrir la guía','tema',q.t,'BookOpen')}</div>
  </div>`
 }
 views.study=()=>{
  const r=ctx.p.run,q=ctx.qBy[r.ids[r.i]],a=r.answers[r.i],flash=q.k==='f',n=r.ids.length
  const due=ctx.p.seen[q.id]?.due<=dayOf()
  const reveal=!a?.previous&&!flash&&(!ctx.p.settings.hide||r.expanded||a)
  const pips=`<div class="pips" role="progressbar" aria-valuenow="${r.answers.length}" aria-valuemin="0" aria-valuemax="${n}" aria-label="Progreso de la sesión">${concat(r.ids,(_,idx)=>{
   const ans=r.answers[idx]
   const cls=ans?(ans.win?'pip-ok':'pip-bad'):idx===r.i?'pip-now':''
   return `<span class="pip ${cls}"></span>`
  })}</div>`
  return `<div class="studyhead">${identity()}<span class="small grow">${esc(r.name)}</span>${btn('Pausa','pauseStudy','','small','Pause')}${btn('Guardar y salir','quitRun','','small','Save')}</div>
  ${challenge(r)}<div class="between small mb8"><b>Pregunta ${r.i+1} de ${n}</b><span class="dim">${flash?'Recuerdo libre':'Material didáctico'} · ${a?'Corregida':due?'Repaso':'Práctica'}</span></div>${r.challenge?'':pips}
  <article class="card studycard"><div class="between wrap mb">${tag(topicLabel(q.t),'tint')}${markTools(q)}</div>
  ${r.updated||a?.previous||ctx.p.seen[q.id]?.revised?'<div class="note sand mb12">Actividad revisada. El texto y las opciones actuales pueden diferir de los que viste. El historial anterior se conserva.</div>':''}
  ${contextFor(q)}<h1 class="stem mt12 mb">${esc(q.q)}</h1>
  ${flash?(!a?(!r.revealed?`<p class="hint mb">Intenta explicarlo sin mirar. Después comprueba si has recordado todos los elementos importantes.</p>${btn('Ver respuesta','flip','','main','Eye')}`:`<div class="note tint pre">${esc(q.a[0])}</div><h3 class="mt mb12">¿Qué recordaste antes de mirar?</h3><div class="row">${btn('Me faltó la idea','rate','0','','Repeat2')}${btn('Lo esencial','rate','1','soft')}${btn('Todo con claridad','rate','2','main','Check')}</div>`):''):reveal?choices(q,r.orders[r.i],r.choice,a,'choose',r.strikes):`<div class="note mb">Piensa primero en la solución y después contrástala con las opciones.</div>${btn('Mostrar opciones','expand','','main','Eye')}`}
  ${a?.previous?`<div class="feedback mt" id="feedback"><b>Resultado anterior · ${a.win?'Acierto':a.ans===-1?'En blanco':'Fallo'}</b><p class="mt8">Solución de la edición actual · ${esc(q.a[0])}</p>${citation(q)}</div>`:a?correction(q,r,a):''}
  ${!a&&reveal?`<div class="mt"><div class="row"><b class="small">Confianza</b>${concat(confLabels,(c,i)=>chip(c,'conf',i,r.conf===i))}</div>
  <div class="between wrap mt">${link('Dejar en blanco','blank','','ChevronRight')}${btn('Comprobar','answer','','main large','Check','',r.choice===null)}</div></div>`:''}
  ${a?`<div class="between mt wrap"><span class="hint">${a.win?'¿Podrías justificarlo sin mirar?':'Identifica el dato que cambia la solución.'}</span>${btn(r.i===n-1?'Ver resumen':'Siguiente','next','','main large','ArrowRight')}</div>`:''}
  </article>
  <div class="between wrap mt"><span class="dim desktop">${flash?'Espacio mostrar · 1–3 valorar · ? atajos':'1–'+q.a.length+' o A–'+letters[q.a.length-1]+' elegir · ←/→ confianza · Intro continuar · ? atajos'}</span><div class="row">${link('Atajos','shortcuts','','Keyboard')}${link('Finalizar ahora','endRun','','CircleStop')}</div></div>`
 }
 function rerun(){save();render()}
 actions.choose=pos=>{const r=ctx.p.run;if(!r.answers[r.i]&&Number.isInteger(+pos)&&+pos>=0&&+pos<r.orders[r.i].length){restoreChoice(r,+pos);r.choice=r.choice===+pos?null:+pos;rerun()}}
 actions.conf=i=>{ctx.p.run.conf=+i;rerun()}
 actions.expand=()=>{ctx.p.run.expanded=true;rerun()}
 actions.flip=()=>{ctx.p.run.revealed=true;rerun()}
 actions.cause=(id,c)=>{if(ctx.p.mistakes[id]===c)delete ctx.p.mistakes[id];else ctx.p.mistakes[id]=c;rerun()}
 function answerRun(value,conf){
  const r=ctx.p.run
  if(!r||r.answers[r.i])return
  stopMeasure()
  const q=ctx.qBy[r.ids[r.i]]
  const v=record(ctx.p,q,value,conf,r.elapsed)
  D.rules.afterStudy?.(ctx.p,q,v)
  r.answers.push({...v,id:q.id,conf,ans:value,ms:r.elapsed})
  save();render()
  get('feedback')?.focus({preventScroll:true})
  if(get('feedback')?.getBoundingClientRect().bottom>innerHeight-100)get('feedback').scrollIntoView({block:'center'})
 }
 actions.answer=()=>{const r=ctx.p.run;if(r.choice!==null)answerRun(r.orders[r.i][r.choice],r.conf)}
 actions.blank=()=>{ctx.p.run.choice=null;answerRun(-1,0)}
 actions.rate=i=>answerRun(+i===0?1:0,+i)
 actions.next=()=>{
  const r=ctx.p.run
  if(!r?.answers[r.i])return
  delete r.strikes;delete r.updated
  if(r.i===r.ids.length-1)return finishRun()
  r.i++;r.conf=1;r.choice=null;r.expanded=false;r.revealed=false;r.elapsed=0
  save();render(true)
 }
 actions.quitRun=()=>{stopMeasure();save();go('hoy');if(!ctx.saveError)toast('Puedes continuar desde Hoy.')}
 actions.endRun=()=>confirmBox('¿Terminar aquí?','Se conservarán todos los intentos corregidos. Las preguntas que queden sin ver volverán a estar disponibles.','Terminar','finishRun')
 function finishRun(){
  stopMeasure();ctx.lastRun=ctx.p.run;ctx.p.run=null
  const r=ctx.lastRun
  if(r.brief&&r.answers.length===r.ids.length)ctx.p.brief=remainingBrief(ctx.p,r.brief,dayOf())
  save();go(ctx.lastRun.answers.length?'done':'hoy')
 }
 actions.finishRun=finishRun
 views.done=()=>{
  const r=ctx.lastRun,a=r.answers,n=a.length,w=a.filter(v=>v.win).length
  const repairs=a.filter(v=>v.repaired).length
  const missed=[...new Set(a.filter(v=>!v.win||v.conf===0).map(v=>ctx.qBy[v.id].t))]
  const next=missed[0]||priorityTopics(D,ctx.p,()=>0)[0].id
  const delayed=a.filter(v=>v.eligible)
  const sessionMs=addUp(a,x=>x.ms),dayMs=dayStat(ctx.p,dayOf()).ms||0
  const brief=remainingBrief(ctx.p,ctx.p.brief,dayOf())
  const breakNote=(sessionMs>=1200000||dayMs>=1500000)?`<div class="note sky mt12"><b>Microdescanso recomendado</b><p class="small mt8">Llevas ${itime(Math.max(sessionMs,dayMs))} de trabajo activo hoy. Si lo necesitas, haz una pausa breve antes de empezar otra tanda.</p></div>`:''
  return `<div class="studyhead">${identity()}${btn('Volver a Hoy','go','hoy','','House')}</div>
  <div class="card studycard"><div class="eyebrow mb8">${esc(r.name)}</div><h1>${w===n&&a.every(v=>v.conf>0)?'¡Pleno en esta sesión!':repairs?'Has recuperado '+repairs+' '+(repairs===1?'idea':'ideas'):'Sesión terminada'}</h1>
  <div class="statbox mb">${plusStat('Check','',''+w,' / '+n,'Aciertos')}${plusStat('Clock','sky',itime(sessionMs),'','Tiempo activo')}${plusStat('Repeat2','sand',repairs,'','Fallos recuperados')}</div>
  <p class="hint">${delayed.length?accurate(delayed.filter(v=>v.win&&v.conf>0).length,delayed.length)+' repasos vencidos recordados.':'La retención se comprobará al volver en otro día.'} Esta muestra orienta el siguiente paso. No estima una nota de examen.</p>
  ${challenge(r,true)}
  ${a.some(v=>!v.previous&&(!v.win||v.conf===0))?`<div class="row mt12">${btn('Segunda vuelta','focusRetry','','soft','Repeat2')}<span class="hint grow">Intenta explicar tus fallos y aciertos al azar sin ver las opciones. No cambia tu puntuación ni los repasos.</span></div>`:''}
  ${breakNote}
  ${brief?`<section class="note sky mt"><h2>${ctx.briefName(brief)}</h2><p class="mt8">Tu última tarea de agenda · ${ctx.briefDetails(brief)}. Ya está incluida en el tiempo previsto.</p><div class="row mt12">${btn('Hacer el refuerzo','startBrief','','main','Play')}${link('Dejar para luego','go','hoy')}</div></section>`:''}
  <div class="note tint mt"><b>${missed.length?'Refuerza primero':'Siguiente tema sugerido'}</b><h2 class="mt8">${esc(topicLabel(next))}</h2><p class="mt8">${esc(D.topics[next].scope)}</p>
  <div class="row mt12">${btn('Abrir guía','tema',next,brief?'':'main','BookOpen')}${brief?'':ctx.topicDuelLink?.(next)||ctx.topicDrillLink?.(next)||''}${btn('Ver progreso','go','progreso','','ChartColumn')}</div></div>
  ${a.some(v=>!v.win||v.conf===0)?`<h2 class="mt mb12">Para volver a pensar</h2>${concat(a.filter(v=>!v.win||v.conf===0),v=>`<details class="reviewrow"><summary>${v.previous?'Versión revisada · ':''}${esc(ctx.qBy[v.id].q)}</summary><b>${esc(ctx.qBy[v.id].a[0])}</b><p>${esc(ctx.qBy[v.id].why)}</p>${citation(ctx.qBy[v.id])}${link('Ver tema','tema',ctx.qBy[v.id].t,'ArrowRight')}</details>`)}` :''}
  </div>`
 }
 Object.assign(ctx,{
  actionCard,causeView,choices,confLabels,markTools,restoreChoice,startMeasure,
  stopMeasure
 })
}
