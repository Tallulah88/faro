import {remainingBrief} from './refuerzo.mjs'
import {dayISO,dayOf,dayStat,diagnostic,getDue,isoDay,priorityTopics,statusOf,topicMastery,topicStat,weekPlan} from './motor.mjs'

import {backupLabel} from './copias.mjs'

export function principal(ctx){
 const {
  D,accurate,act,actions,bar,btn,cfg,chip,concat,deco,empty,esc,external,get,go,heading,ic,item,link,
  pct,pending,prettyDay,quantity,render,roman,save,scene,sectionHead,slot,sourceList,tag,tid,titleOf,
  topicIds,topicLabel,
  views
 }=ctx
 const blockIcon=cfg.blockIcons||[],blockClass=cfg.blockColors||[]
 const blocks=()=>Object.fromEntries(cfg.blocks.map((n,i)=>[String(i+1),roman[i]+' · '+n]))
 const topicsOptions=()=>Object.fromEntries(topicIds.map(t=>[t,topicLabel(t)]))
 const allData=()=>({...D,bank:ctx.bank})
 const addUp=(arr,f)=>arr.reduce((v,x)=>v+f(x),0)
 function weekView(day,target){
  const dow=(new Date(day*86400000).getUTCDay()+6)%7
  const days=Array.from({length:7},(_,i)=>day-dow+i)
  const active=d=>{const s=dayStat(ctx.p,d);return !!(s.n+s.official+s.labs+(s.retried||0)+(s.duels||0)+(s.drills||0))}
  const n=days.filter(active).length
  const todayStat=dayStat(ctx.p,day)
  const todayAns=todayStat.n+todayStat.official+todayStat.labs+(todayStat.retried||0)+(todayStat.duels||0)+(todayStat.drills||0)
  const goalAns=todayStat.planned||target||Math.max(3,Math.round(ctx.p.settings.minutes*.5))
  const todayPct=Math.min(100,Math.floor(todayAns*100/goalAns))
  const todayDone=todayPct>=100
  return `<div class="card">
    ${sectionHead('Esta semana',link('Ver agenda','go','semana','CalendarDays'))}
    <div class="week mb">${concat(days,(d,i)=>`<div class="${day===d?'today':''} ${active(d)?'done':''}"><span>${['L','M','X','J','V','S','D'][i]}</span><b role="img" title="${prettyDay(d)}" aria-label="${prettyDay(d)}${active(d)?', estudiado':''}">${active(d)?ic('Check',17):+dayISO(d).slice(-2)}</b></div>`)}</div>
    <div class="between small mb8"><b>Meta de hoy</b>${todayDone?tag('Cumplida','tint','CircleCheck'):`<span class="muted">${todayAns} de ${goalAns} respuestas · ${todayPct} %</span>`}</div>${bar(todayPct,100)}
    <p class="dim mt8">${todayStat.planned?'Referencia de la agenda':target?'Sesión propuesta':'Referencia flexible'} · ${goalAns} respuestas. ${todayDone?'Puedes parar aquí.':'Las sesiones breves también cuentan.'}</p>
    <div class="between small mb8 mt12"><b>${n} de ${ctx.p.settings.days} días</b><span class="muted">Meta semanal</span></div>${bar(n,ctx.p.settings.days)}
    <p class="hint mt12">${esc(ctx.p.settings.cue||(n>=ctx.p.settings.days?'Objetivo semanal cumplido. Elige un repaso corto o descansa.':n?'Suma días a tu ritmo. Un descanso conserva todo lo que has estudiado.':'Elige un momento fijo para empezar. Una sesión breve también cuenta.'))}</p>
  </div>`
 }
 const bookmark=()=>ctx.p.bookmark?`<div class="bookmark between wrap"><div class="flex g6">${ic('BookOpen',18)}<span class="small">${esc(topicLabel(ctx.p.bookmark))}${ctx.p.bookmarkPart&&D.topics[ctx.p.bookmark].notes.some(([k])=>k===ctx.p.bookmarkPart)?`<b class="saved-part">${esc(ctx.p.bookmarkPart)}</b>`:''}</span></div>${link('Seguir leyendo','tema',ctx.p.bookmark,'ArrowRight','bookmark')}</div>`:''
 actions.bookmark=t=>{
  if(!Object.hasOwn(D.topics,t))return
  const on=ctx.p.bookmark!==t
  delete ctx.p.bookmarkPart
  if(on)ctx.p.bookmark=t
  else delete ctx.p.bookmark
  save();render()
  ctx.toast(on?'Guía fijada en Hoy y Temario.':'Marcapáginas quitado.')
 }
 const plusStat=(icon,cls,value,sub,label)=>`<div class="stat">${deco(icon,cls)}<div><div class="metric">${esc(value)}<small>${esc(sub)}</small></div><div class="dim">${esc(label)}</div></div></div>`
 function continueExam(){
  if(!ctx.p.exam)return ''
  return `<div class="note sand between wrap mb"><div><b>Examen abierto · ${esc(ctx.p.exam.name)}</b><p class="small">${ctx.p.exam.end?'El reloj sigue en marcha.':'Sin límite de tiempo.'}</p></div>${btn('Volver a la prueba','go','exam','main','Timer')}</div>`
 }
 function activeRun(){
  return ctx.p.run?`<div class="note between wrap mb"><div><b>${esc(ctx.p.run.name)}</b><p class="dim">${ctx.p.run.answers.length} de ${ctx.p.run.ids.length} respondidas · sesión guardada</p></div>${btn('Continuar','go','study','main','Play')}</div>`:''
 }
 function blockStatus(i){
  const list=topicIds.filter(t=>Number(D.topics[t].block)===i+1)
  const sampled=list.filter(t=>{const s=topicStat(ctx.p,t);return s.n+s.official>0}).length
  return {list,sampled,n:list.length}
 }
 views.hoy=()=>{
  const day=dayOf(),d=dayStat(ctx.p,day),due=getDue(ctx.bank,ctx.p,day)
  const tested=topicIds.filter(t=>{const s=topicStat(ctx.p,t);return s.n+s.official>0}).length
  const first=!Object.keys(ctx.p.seen).length&&!ctx.p.history.length
  const todo=first?'diagnostic':'daily'
  const run=ctx.p.run
  const top=priorityTopics(D,ctx.p,()=>0)[0]
  const date=ctx.p.settings.date?isoDay(ctx.p.settings.date)-day:null
  const waiting=!run&&!ctx.p.exam&&remainingBrief(ctx.p,ctx.p.brief,day)
  const plan=waiting?{brief:waiting,ids:[],kind:'brief',status:'study'}:!run?weekPlan(allData(),ctx.p,day).rows[0]:null
  const briefOnly=plan?.kind==='brief'
  const ready=!!plan?.ids.length||briefOnly
  const full=plan?.kind==='full'
  const initial=first&&(!plan?.kind||plan.kind==='diagnostic')&&plan?.status!=='end'
  const starter=initial&&(ready?plan.ids.length:diagnostic(allData(),ctx.p,day).length)
  const headline=run?'Continúa tu sesión':briefOnly?'Termina tu refuerzo':initial?'Descubre tu punto de partida':full?'Practica el ejercicio completo':plan?.cs?'Aplica lo aprendido':due.length?'Recupera lo aprendido':'Avanza con material nuevo'
  const heroText=run?run.name+' · '+run.answers.length+' de '+run.ids.length+' respuestas guardadas.':initial?'Responde '+starter+' preguntas del programa. Con tus aciertos y dudas prepararemos la siguiente sesión.':full?slot('fullDescription'):ready?(briefOnly?ctx.briefName(plan.brief)+' · ':plan.cs?D.cases[plan.cs].name+' · ':plan.topic?'Hoy reforzamos '+topicLabel(plan.topic)+'. ':'')+ctx.describePlan(plan)[1]+'.':plan?.kind==='light'||plan?.status==='end'?'Puedes revisar una nota, practicar algo breve o descansar. Tu agenda guarda los repasos pendientes.':'Si quieres estudiar hoy, tu sesión de '+ctx.p.settings.minutes+' minutos da prioridad a los repasos y a los temas menos practicados.'
  const learnt=Object.values(ctx.p.seen).filter(m=>statusOf(m,day)==='firm').length
  const days=Object.values(ctx.p.daily),dueTest=addUp(days,x=>x.due),dueHits=addUp(days,x=>x.remembered)
  const needsBackup=(Object.keys(ctx.p.seen).length>=25||ctx.p.history.length>=2)&&(!ctx.p.lastBackup||day-ctx.p.lastBackup>=7)
  const backupBanner=needsBackup?`<div class="note sky between wrap mt"><div><b>Protege tu avance local</b><p class="small">${esc(backupLabel(ctx.p,prettyDay))}. Descarga un respaldo para no perder tu historial.</p></div>${ctx.backupHandle?btn('Actualizar archivo','syncBackup','','small main','FolderCheck'):btn('Descargar copia','backup','','small main','Download')}</div>`:''
  return heading('Tu estudio de hoy','',btn(ctx.p.settings.minutes+' min · Mi plan','go','ajustes','desktop','SlidersHorizontal'),prettyDay(day,true))+continueExam()+slot('auditAlert')+`
  <section class="hero"><div class="art">${scene.replace('<svg ','<svg preserveAspectRatio="xMaxYMax meet" ')}</div><div class="copy">
  <div class="eyebrow mb12">${run?'Sesión guardada':first?'Diagnóstico inicial':'Sesión recomendada'}</div>
  <h2>${esc(headline)}</h2>
  <p class="mt12">${esc(heroText)}</p>
  <div class="row mt">${run?btn('Continuar','go','study','sun large','Play'):full?slot('fullCTA','sun large'):initial?btn('Empezar diagnóstico','start','diagnostic','sun large','Play'):ready?btn(briefOnly?'Hacer el refuerzo':'Empezar sesión',waiting?'startBrief':'weekStart',day,'sun large','Play'):plan?.kind==='light'||plan?.status==='end'?btn('Revisar cuaderno','go','cuaderno','sun large','BookOpen'):btn('Empezar sesión','start',todo,'sun large','Play')}
  ${initial?`<span class="inline-flex small">${ic('Clock',17)} ${ready?'≈ '+Math.ceil(plan.ms/60000)+' min':quantity(starter,'actividad','actividades')}</span>`:link('Reto de 5','start','short','Trophy')}</div></div></section>
  <div class="statbox">
  ${plusStat('BookOpen','',tested,' / '+topicIds.length,'Temas practicados')}
  ${plusStat('Repeat2','sand',due.length,'','Repasos pendientes')}
  ${plusStat('Brain','sky',dueTest?pct(dueHits,dueTest):'—','',dueTest?'Recuerdo diferido · '+dueTest:'Recuerdo diferido')}
  </div>
  <div class="workgrid mt">
  <div class="card">${sectionHead('Siguiente paso',link('Ver práctica','go','practica'))}<div class="list">
  ${due.length?item('Repeat2','Repasar lo pendiente',quantity(due.length,'actividad','actividades')+' para volver a intentar','start','due','sand'):item('BookOpen',first?'Explorar el temario':topicLabel(top.id),first?topicIds.length+' temas con ejemplos, fuentes y tarjetas':top.exposure?'Refuerza este tema con una explicación y un test.':'Abre un tema nuevo y prueba a recordarlo.',first?'go':'tema',first?'temario':top.id)}
  ${slot('homeErrors',day)}
  ${pending()?item('NotebookPen','Corregir los fallos abiertos',quantity(pending(),'actividad pendiente','actividades pendientes')+' de recuperar','go','cuaderno','sand'):slot('homeAlternative')}
  ${!ctx.p.exam&&!run&&ctx.caseOfDay?ctx.caseOfDay(day):!due.length&&!pending()&&!slot('homeErrors',day)?slot('homeMore'):''}
  </div></div>
  ${weekView(day,run?run.ids.length+(run.brief?.keys.length||0):starter||(plan?.ids.length||0)+(plan?.brief?.keys.length||0))}</div>
  ${bookmark()}
  ${backupBanner}
  ${slot('deadline',day)}
  <div class="mt between wrap"><div class="dim">${quantity(d.n+d.official+d.labs+(d.retried||0)+(d.duels||0)+(d.drills||0),'respuesta','respuestas')} hoy · ${quantity(learnt,'actividad afianzada','actividades afianzadas')}${date!==null&&date>=0?' · '+date+' días hasta tu objetivo personal':''}</div>${link('Cómo funciona el repaso','go','metodo','CircleHelp')}</div>`
 }
 const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 ctx.guideMatch=(t,query)=>{
  const queryText=normal(query||'').trim()
  const topic=D.topics[t]
  if(!queryText)return ''
  const i=topic.notes.findIndex(row=>normal(row.join(' ')).includes(queryText))
  if(i>=0)return 'section-'+i
  if(normal(D.applications?.[t]?.prompt||'').includes(queryText))return 'application'
  return normal(topicLabel(t)+' '+topic.scope).includes(queryText)?'heading':null
 }
 function topicGrid(){
  const match=normal(ctx.filters.query||'')
  const out=cfg.blocks.map((b,i)=>{
    const {list,n,sampled}=blockStatus(i)
    const visible=list.filter(t=>ctx.guideMatch(t,match)!==null)
    if(ctx.filters.block&&ctx.filters.block!==String(i+1)||!visible.length)return ''
    return `<section class="card block"><div class="flex">${deco(blockIcon[i]||'BookOpen',blockClass[i])}<div class="grow"><div class="eyebrow">Bloque ${roman[i]}</div><h2 style="font-size:1.13rem">${esc(b)}</h2></div>${tag(sampled+' / '+n)}</div>${bar(sampled,n)}
     <div class="list">${concat(visible,t=>{
       const s=topicStat(ctx.p,t),due=getDue(ctx.bank.filter(q=>q.t===t),ctx.p).length
       return `<button class="item" ${act('tema',t,ctx.guideMatch(t,match))}><span class="topic-num">${tid(t)}</span><span class="grow"><b>${esc(titleOf(t))}</b><span class="dim">${ctx.p.read[t]?'Leído · ':''}${s.n+s.official?accurate(s.correct+s.officialHits-(s.excludedHits||0),s.n+s.official-(s.excluded||0))+' aciertos':'Sin practicar'}${due?' · '+due+' por repasar':''}</span></span>${ic('ChevronRight',18)}</button>`
     })}</div>
     <div class="between">${link('Practicar bloque','start','block','Play',String(i+1))}${tag(n+' temas')}</div></section>`
  }).join('')
  return out||empty('No hay temas con esos términos. Prueba otra búsqueda.')
 }
 views.temario=()=>heading('Temario','Cada tema tiene una guía breve, ejercicios y fuentes para profundizar.',cfg.programURL?external('Programa oficial',cfg.programURL,'btn'):'')+`
  ${bookmark()}<div class="stack tight mb"><div class="search">${ic('Search')}<input type="search" id="searchTopics" aria-label="Buscar en el temario" placeholder="${esc(cfg.searchHint||'Busca un tema o concepto…')}" value="${esc(ctx.filters.query)}"></div>
  <div class="row">${chip('Todos','filterBlock','',!ctx.filters.block)}${concat(roman,(x,i)=>chip('Bloque '+x,'filterBlock',String(i+1),ctx.filters.block===String(i+1)))}</div></div>
  <div class="split top" id="topics-grid">${topicGrid()}</div><p class="hint mt">Las guías son síntesis didácticas propias. ${esc(cfg.guide||'')} Practicar un tema indica contacto con su contenido y no acredita dominio completo.</p>`
 actions.filterBlock=v=>{ctx.filters.block=v;render()}
 actions.backToTopics=()=>{
  const back=ctx.filters.fromTopics
  go('temario')
  if(back&&(back.query||back.block)){ctx.filters=back;render();get('searchTopics').focus({preventScroll:true})}
 }
 actions.tema=(t,section)=>{
  const back=ctx.page==='temario'?{query:ctx.filters.query||'',block:ctx.filters.block||''}:ctx.page==='tema'?ctx.filters.fromTopics:null
  go('tema',t)
  ctx.filters.fromTopics=back
  if(section==='bookmark'&&t===ctx.p.bookmark)section='section-'+D.topics[t].notes.findIndex(([title])=>title===ctx.p.bookmarkPart)
  const target=section==='application'?ctx.$('.twist'):section?.startsWith('section-')?get(section):null
  if(!target)return
  target.classList.add('found-section')
  target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'})
 }
 const noteAt=k=>ctx.p.notes[k]?`<div class="note mt12 pre">${esc(ctx.p.notes[k])}</div>`:''
 views.tema=()=>{
  const t=ctx.arg,theme=D.topics[t],s=topicStat(ctx.p,t),idx=topicIds.indexOf(t),prev=topicIds[idx-1],next=topicIds[idx+1]
  const due=getDue(ctx.bank.filter(q=>q.t===t),ctx.p).length
  const m=topicMastery(allData(),ctx.p)[t]
  const mBadge={solid:['Recuerdo estable','tint'],progress:['En práctica','sky'],risk:['Conviene repasar','sand'],untouched:['Sin explorar','']}[m.state]
  const alert=ctx.changedRefs(theme.refs.concat([...D.bank,...Object.values(D.applications||{}),...(D.drills||[]),...(D.contrasts||[])].filter(q=>q.t===t&&q.src).flatMap(q=>q.src.split(' ')[0].split(','))))
  const recite=!!ctx.filters.recite
  const drills=ctx.topicDrills?.(t)||[]
  return `<div class="mb12 between wrap g6 no-print"><div class="row">${link('Temario','backToTopics','','ChevronLeft')}${prev?link('Anterior · '+tid(prev),'tema',prev,'ArrowLeft'):''}</div><div class="row">${btn(ctx.p.bookmark===t?'Quitar marcapáginas':'Poner marcapáginas','bookmark',t,ctx.p.bookmark===t?'small soft':'small','BookOpenCheck')}${btn('Imprimir guía','printPage','','small','Printer')}${next?link('Siguiente · '+tid(next),'tema',next,'ArrowRight'):''}</div></div>`+
  heading(theme.title,theme.scope,tag(mBadge[0],mBadge[1]),tid(t)+' · '+cfg.blocks[+theme.block-1])+`
  ${alert}
  <div class="workgrid">
  <div class="stack">
   <article class="card lesson"><div class="between wrap mb"><div class="row">${btn('Modo foco','focusGuide',t,'small soft no-print','BookOpen')}${btn(recite?'Mostrar síntesis':'Lectura activa','toggleRecite','',recite?'small main':'small',recite?'Eye':'EyeOff')}</div>${cfg.programURL?external(cfg.programLabel||'Programa oficial',cfg.programURL,'link'):''}</div>
   ${recite?'<div class="note tint mb no-print small"><b>Método 3R (leer · recitar · revisar):</b> lee el título de cada apartado, explica la regla con tus palabras y despliega después para comprobar qué omitiste.</div>':''}
   ${concat(theme.notes,([k,v],i)=>recite?`<details class="recite-sec"><summary class="recite-sum"><span class="recite-title">${esc(k)}</span><span class="recite-hint no-print">Comprobar ${ic('ChevronDown',16)}</span></summary><p class="pre mt8">${esc(v)}</p></details>`:`<section id="section-${i}"><h3>${esc(k)}</h3><p class="pre">${esc(v)}</p></section>`)}
   <div class="row mt no-print">${btn(ctx.p.read[t]?'Leído':'Marcar como leído','read',t,ctx.p.read[t]?'soft':'',ctx.p.read[t]?'CircleCheck':'Check')}${btn('Hacer test','start','topic','main','Play',t)}</div></article>
   ${slot('application',t)}
   ${drills.length?`<details class="card keyfacts"><summary class="keyfacts-sum"><span><strong>Datos clave del tema</strong> <span class="dim">· ${quantity(drills.length,'dato exacto','datos exactos')}</span></span><span class="row no-print">${tag('Ver tabla','tint','TableProperties')}${ic('ChevronDown',18)}</span></summary><table class="mt12"><thead><tr><th>Dato preguntable</th><th>Respuesta exacta</th><th class="no-print">Estado</th></tr></thead><tbody>${concat(drills,d=>{
    const st=ctx.drillState?.(d.id)||'new'
    const badge={mastered:['Afianzado','tint'],due:['Repasar','sand'],seen:['En práctica','sky'],new:['Sin probar','']}[st]
    return `<tr><td>${esc(d.prompt)}</td><td><b>${esc(d.answers[0])}</b></td><td class="no-print">${tag(badge[0],badge[1])}</td></tr>`
   })}</tbody></table><div class="between wrap mt12 no-print"><span class="dim">Intenta recuperarlos sin pistas antes de consultar esta tabla.</span>${btn('Entrenar memoria exacta','startDrill','topic:'+t,'small main','Sparkles')}</div></details>`:''}
   <div class="card">${sectionHead('Tus apuntes',link('Editar','note','t'+t,'Pencil'))}${noteAt('t'+t)||'<p class="hint">Resume la regla que olvidaste o anota un contraejemplo.</p>'}${btn('Crear tarjeta personal','newCard',t,'small mt12 no-print','Plus')}</div>
   <section class="card">${sectionHead('Lecturas de referencia')}${sourceList(theme.refs)}<p class="dim mt">Selección de apoyo. Comprueba la vigencia de las normas y la versión de cada tecnología.</p></section>
  </div>
  <aside class="side card no-print">${sectionHead('Practica el tema')}
  <div class="stack tight">
  ${btn('Test del tema','start','topic','main','ListChecks',t)}
  ${btn('Recuerdo libre','start','flash','','Layers',t)}
  ${ctx.topicDuelLink?.(t)||''}
  ${ctx.topicDrillLink?.(t)||''}
  ${due?btn('Repasar '+due+' pendientes','start','dueTopic','soft','Repeat2',t):''}
  </div><hr>
  <div class="between"><b>Afianzadas</b>${tag(m.firm+' / '+m.total,m.firm?'tint':'')}</div>${bar(m.firm,m.total)}
  <div class="between mt12"><b>Primer intento</b>${tag(pct(s.fc,s.first))}</div><p class="dim">${accurate(s.fc,s.first)}</p><div class="between mt12"><b>Recuerdo diferido</b>${tag(pct(s.hits,s.delayed),'tint')}</div><p class="dim">${accurate(s.hits,s.delayed)}</p>
  <hr><p class="hint">Lee una sección. Activa «Lectura activa» y recita cada apartado antes de abrirlo. Después resuelve las preguntas.</p>${slot('historyTopic',t)}</aside>
  </div>`
 }
 actions.toggleRecite=()=>{ctx.filters.recite=!ctx.filters.recite;render()}
 actions.read=t=>{ctx.p.read[t]=!ctx.p.read[t];save();render()}
 document.addEventListener('input',e=>{
  if(e.target.id==='searchTopics'){ctx.filters.query=e.target.value;get('topics-grid').innerHTML=topicGrid()}
 })
 Object.assign(ctx,{
  activeRun,addUp,allData,blockStatus,blocks,continueExam,noteAt,plusStat,
  topicsOptions
 })
}
