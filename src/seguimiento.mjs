import {buildRun,dayISO,dayOf,dayStat,learningMilestones,priorityTopics,topicMastery,topicStat} from './motor.mjs'

export function seguimiento(ctx){
 const {
  D,accurate,actions,addUp,bar,blockStatus,btn,causeView,cfg,chip,citation,concat,confLabels,
  confirmBox,continueExam,dialog,empty,esc,get,glyph,heading,ic,item,itime,link,markTools,noteAt,pct,plusStat,
  prettyDay,quantity,render,roman,sectionHead,select,slot,tag,topicIds,topicLabel,topicsOptions,
  views
 }=ctx
 const normal=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 actions.bookFilter=k=>{ctx.filters.book=k;ctx.filters.limit=18;render()}
 actions.bookMore=()=>{ctx.filters.limit=(ctx.filters.limit||18)+18;render()}
 actions.drillOne=id=>{
  const q=ctx.qBy[id]
  if(!q||ctx.p.marks[id]?.paused)return
  if(ctx.p.exam)return dialog('Prueba abierta',continueExam())
  ctx.runDraft=buildRun([q],'Revisión individual')
  if(ctx.p.run)return confirmBox('¿Revisar ahora?','Se conserva lo ya corregido y se sustituye el resto de la sesión guardada.','Revisar','launchRun')
  actions.launchRun()
 }
 function notebookEntry(q,k){
  const m=ctx.p.seen[q.id],mark=ctx.p.marks[q.id],due=m?m.due-dayOf():0
  const open=m?.open
  const when=m?(due<0?'Vencida':due===0?'Para hoy':'Revisar el '+prettyDay(m.due)):'Sin practicar'
  return `<article class="card">
  <div class="between wrap mb8"><div class="row">${tag(topicLabel(q.t),'tint')}
  ${mark?.paused?tag('Pausada','sand'):m?.urgent?tag('Error con alta confianza','rose'):tag(when)}${ctx.p.mistakes[q.id]?tag(ctx.p.mistakes[q.id],'sky'):''}${q.id.startsWith('mine')?tag('Personal','sand'):''}</div>${markTools(q)}</div>
  <h3 class="pre">${esc(q.q)}</h3>
  ${q.cs?`<details class="mt8"><summary>Enunciado completo</summary>${esc(D.cases[q.cs].context)}</details>`:''}
  ${noteAt(q.id)}
  <div class="row mt12 no-print">
  ${mark?.paused?btn('Reactivar','mark',q.id,'small','Play','paused'):btn('Intentar de nuevo','drillOne',q.id,'small soft','Repeat2')}
  ${q.id.startsWith('mine')?btn('Editar','editCard',q.id,'small','Pencil')+btn('Eliminar','deleteCardAsk',q.id,'small','Trash2'):''}
  ${link('Estudiar el tema','tema',q.t,'BookOpen')}</div>
  <details class="mt8"><summary class="small">Solución e historial</summary>
  ${m?.revised?'<p class="note sand mb8">Contenido editado. El historial corresponde a una versión anterior. Vuelve a practicar para comprobar el recuerdo.</p>':m?.ans>0&&q.k!=='f'?`<p class="bad">Tu última elección · ${esc(q.a[m.ans])}</p>`:''}<p class="pre good"><b>${esc(q.a[0])}</b></p><p class="pre">${esc(q.why)}</p>
  ${citation(q)}${m?`<p class="dim mt12">${m.correct} de ${m.n} respuestas correctas · ${m.repairs} recuperaciones tras fallo · ${when}</p>`:''}
  ${open?causeView(q.id):''}</details></article>`
 }
 views.cuaderno=()=>{
  const tabs={errors:'Fallos abiertos',stars:'Guardadas',notes:'Notas',cards:'Mis tarjetas',paused:'Pausadas',fixed:'Recuperadas'}
  const k=ctx.filters.book||'errors',limit=ctx.filters.limit||18
  const bookTopic=ctx.filters.bookTopic||''
  const topicNotes=topicIds.filter(t=>ctx.p.notes['t'+t])
  const sets={errors:[],stars:[],notes:[],cards:[],paused:[],fixed:[]}
  for(const q of ctx.bank){
   const m=ctx.p.seen[q.id],mark=ctx.p.marks[q.id]
   if(mark?.paused)sets.paused.push(q)
   if(mark?.star)sets.stars.push(q)
   if(ctx.p.notes[q.id])sets.notes.push(q)
   if(q.id.startsWith('mine'))sets.cards.push(q)
   if(m?.open&&!mark?.paused)sets.errors.push(q)
   if(m?.repairs&&!m.open)sets.fixed.push(q)
  }
  const renderBookList=()=>{
   const bookQ=normal(ctx.filters.bookQ||'').trim()
   const matchQ=q=>(!bookTopic||q.t===bookTopic)&&(!bookQ||normal([q.q,q.a[0],q.why,ctx.p.notes[q.id],ctx.p.mistakes[q.id],topicLabel(q.t)].join(' ')).includes(bookQ))
   const topicHits=k==='notes'?topicNotes.filter(t=>(!bookTopic||t===bookTopic)&&(!bookQ||normal(topicLabel(t)+' '+ctx.p.notes['t'+t]).includes(bookQ))):[]
   const list=sets[k].filter(matchQ).sort((a,b)=>Number(!!ctx.p.seen[b.id]?.urgent)-Number(!!ctx.p.seen[a.id]?.urgent)||(ctx.p.seen[b.id]?.last||0)-(ctx.p.seen[a.id]?.last||0))
   return `${k==='notes'?concat(topicHits,t=>`<article class="card"><div class="between"><b>${esc(topicLabel(t))}</b>${glyph('PencilLine','Editar la nota','note','t'+t)}</div>${noteAt('t'+t)}${link('Ver tema','tema',t)}</article>`):''}
   ${list.length?concat(list.slice(0,limit),q=>notebookEntry(q,k)):k==='notes'&&topicHits.length?'':(bookQ||bookTopic)?empty('Ningún elemento coincide con el filtro actual en esta pestaña.'):empty(({errors:'No hay fallos abiertos en el material de estudio.',stars:'Usa la estrella durante la práctica para guardar preguntas.',notes:'Usa el lápiz en una pregunta o en un tema para guardar una explicación propia.',cards:'Convierte una regla difícil en una tarjeta con tus palabras.',paused:'Si dudas de una pregunta, usa la bandera en práctica para apartarla.',fixed:'Las recuperaciones se registran al corregir un fallo en otro día.'})[k],link('Ir a práctica','go','practica'))}
   ${list.length>limit?btn('Ver más','bookMore'):''}`
  }
  ctx._renderBook=()=>{const box=get('book-list');if(box)box.innerHTML=renderBookList()}
  const hasAny=sets[k].length>0||(k==='notes'&&topicNotes.length>0)
  return heading('Cuaderno','Los fallos siguen abiertos hasta que recuperes la respuesta en otro día, sin marcarla al azar.',`<div class="row no-print">${btn('Imprimir','printPage','','','Printer')}${btn('Crear tarjeta','newCard','','main','Plus')}</div>`)+
  `<div class="row mb no-print">${concat(Object.entries(tabs),([id,title])=>chip(title+' · '+(sets[id].length+(id==='notes'?topicNotes.length:0)),'bookFilter',id,id===k))}</div>
  ${k==='errors'?slot('bookErrors'):''}
  ${['errors','stars'].includes(k)&&sets[k].length?`<div class="row mb12 no-print">${btn(k==='errors'?'Practicar errores':'Practicar guardadas','start',k,'main','Play')}${k==='errors'&&sets.errors.some(q=>ctx.p.seen[q.id]?.urgent)?btn('Solo alta confianza ('+sets.errors.filter(q=>ctx.p.seen[q.id]?.urgent).length+')','start','urgent','soft','CircleAlert'):''}</div>`:''}
  ${k==='cards'?`<div class="row mb12 no-print">${btn('Importar en lote','importCards','','soft','FileUp')}${sets.cards.length?btn('Exportar TSV (Anki)','exportCards','','','Download'):''}</div>`:''}
  ${hasAny?`<div class="split g12 mb12 no-print"><div class="search"><label class="sr" for="bookSearch">Buscar en el cuaderno</label>${ic('Search')}<input type="search" id="bookSearch" placeholder="Filtrar por texto o nota…" value="${esc(ctx.filters.bookQ||'')}"></div><div><label class="sr" for="bookTopicSel">Filtrar por tema</label><select id="bookTopicSel" name="bookTopic"><option value="">Todos los temas</option>${concat(topicIds,t=>`<option value="${esc(t)}" ${bookTopic===t?'selected':''}>${esc(topicLabel(t))}</option>`)}</select></div></div>`:''}
  <div class="stack" id="book-list">${renderBookList()}</div>`
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='bookSearch'){ctx.filters.bookQ=e.target.value;ctx._renderBook?.()}
 })
 document.addEventListener('change',e=>{
  if(e.target.name==='bookTopic'){ctx.filters.bookTopic=e.target.value;render()}
 })
 function progressForecast(){
  const today=dayOf(),arr=Array.from({length:7},(_,i)=>({day:today+i,n:0}))
  for(const [id,m] of Object.entries(ctx.p.seen)){
    if(ctx.p.marks[id]?.paused)continue
    const j=Math.max(0,m.due-today)
    if(arr[j])arr[j].n++
  }
  const high=Math.max(1,...arr.map(a=>a.n))
  return `<div class="track">${concat(arr,(v,i)=>`<span class="${v.n?'lit':''}"><b>${v.n}</b><i style="height:${v.n/high*58}px"></i>${i===0?'Hoy':prettyDay(v.day)}</span>`)}</div>`
 }
 function activityHeatmap(today){
  const dow=(new Date(today*86400000).getUTCDay()+6)%7,start=today-dow-21
  const cells=Array.from({length:28},(_,i)=>{
   const d=start+i,future=d>today,s=future?null:dayStat(ctx.p,d)
   const n=s?(s.n+s.official+s.labs+(s.retried||0)+(s.duels||0)+(s.drills||0)):0
   const lvl=future?-1:n===0?0:n<10?1:n<25?2:n<50?3:4
   return {d,future,n,lvl,isToday:d===today}
  })
  const activeDays=cells.filter(c=>!c.future&&c.n>0).length
  const totalResp=addUp(cells,c=>c.n)
  return `<section class="card">${sectionHead('Actividad · últimas 4 semanas',tag(activeDays+' días · '+totalResp+' resp.',activeDays?'tint':''))}
  <div class="heathead" aria-hidden="true">${concat(['L','M','X','J','V','S','D'],x=>`<span>${x}</span>`)}</div>
  <div class="heatmap">${concat(cells,c=>`<span class="hcell ${c.future?'future':'l'+c.lvl} ${c.isToday?'today':''}" role="img" title="${esc(prettyDay(c.d)+(c.future?'':' · '+c.n+' respuestas'))}" aria-label="${esc(prettyDay(c.d)+(c.future?', día futuro':', '+c.n+' respuestas'))}">${+dayISO(c.d).slice(-2)}</span>`)}</div>
  <p class="dim mt12">Constancia real sin penalizar descansos. Más intensidad indica mayor volumen diario de práctica.</p></section>`
 }
 function mistakeSummary(){
  const counts={}
  for(const cause of Object.values(ctx.p.mistakes||{}))if(cause)counts[cause]=(counts[cause]||0)+1
  const rows=Object.entries(counts).sort((a,b)=>b[1]-a[1])
  const total=addUp(rows,r=>r[1])
  const advice={
   'Concepto':['Prioriza leer la síntesis de la guía y redactar una tarjeta con tus propias palabras.',link('Explorar temario','go','temario','BookOpen')],
   'Confundí opciones':['Alternar conceptos parecidos afila el criterio frente a distractores.',D.contrasts?.length?link('Entrenar duelos de contraste','duels','','ArrowLeftRight'):link('Ir a práctica','go','practica','Layers')],
   'Leí mal':['Activa «Pensar antes de mostrar las opciones» en Mi plan para frenar la lectura impulsiva.',link('Ajustar en Mi plan','go','ajustes','SlidersHorizontal')],
   'Cálculo':['Anota unidades y pasos intermedios antes de responder y practica con datos variables.',link('Ir a práctica','go','practica','Zap')],
   'Falta de tiempo':['Reserva tiempo para volver a las dudas largas. Decide cómo responder según las reglas de puntuación.',link('Ver agenda','go','semana','CalendarDays')],
   'Norma o versión':['Comprueba el artículo consolidado o la versión exacta antes de memorizar.',link('Revisar fuentes','go','fuentes','Library')]
  }
  const top=rows[0]?.[0],tip=advice[top]
  return `<section class="card">${sectionHead('Patrón de errores',tag(total?total+' etiquetados':'Sin etiquetas',total?'sand':''))}
  ${total?`<div class="stack tight">${concat(rows,([name,n])=>`<div><div class="between mb8 small"><b>${esc(name)}</b><span class="dim">${n} · ${pct(n,total)}</span></div>${bar(n,total,name===top?'warn':'')}</div>`)}</div>
  ${tip?`<div class="note mt12"><p class="small">${esc(tip[0])}</p><div class="mt8">${tip[1]}</div></div>`:''}`:
  '<p class="hint">Al etiquetar el motivo de tus fallos («Concepto», «Confundí opciones», «Leí mal»…), aquí aparecerá tu causa dominante con una recomendación práctica.</p>'}</section>`
 }
 views.progreso=()=>{
  const all=Object.values(ctx.p.daily),by=priorityTopics(D,ctx.p,()=>0)
  const seen=Object.values(ctx.p.seen),active=seen.length,t=Object.values(ctx.p.topics)
  const first=addUp(t,s=>s.first),fc=addUp(t,s=>s.fc),late=addUp(all,d=>d.due),good=addUp(all,d=>d.remembered),repairs=addUp(seen,s=>s.repairs)
  const probed=by.filter(s=>s.exposure>0).length

  const areas=by.filter(v=>v.exposure>0).slice(0,3)
  const day=dayOf(),mastery=topicMastery(ctx.allData(),ctx.p,day),milestones=learningMilestones(ctx.allData(),ctx.p,day)
  const doneMilestones=milestones.filter(m=>m.done).length
  const mState={solid:'Recuerdo estable',progress:'En práctica',risk:'Conviene repasar',untouched:'Sin explorar'}
  const mCss={solid:'solid',progress:'working',risk:'risk',untouched:'untouched'}
  const mMark={solid:'✓',progress:'•',risk:'!',untouched:'—'}
  const mCounts={solid:0,progress:0,risk:0,untouched:0}
  for(const row of Object.values(mastery))mCounts[row.state]++

  return heading('Progreso','Cuenta qué recuerdas cuando vuelves y cómo rindes al aplicar lo aprendido.',`<div class="row no-print">${btn('Imprimir informe','printPage','','','Printer')}${btn('Descargar copia','backup','','','Download')}</div>`)+
  `<div class="statbox mb">${plusStat('Target','',pct(fc,first),'','Primer intento · '+first)}${plusStat('Repeat2','sky',pct(good,late),'','Recuerdo diferido · '+late)}${plusStat('CheckCheck','sand',repairs,'','Recuperaciones')}</div>
  <section class="card mb">${sectionHead('Mapa de dominio',tag(mCounts.solid+' / '+by.length+' con recuerdo estable','tint'))}
  <p class="dim mb12">El mapa resume la práctica del banco activo. Cada casilla abre la guía del tema.</p>
  <div class="row mb12 small">
   <span class="mleg solid"><b>✓</b> Estable · ${mCounts.solid}</span>
   <span class="mleg working"><b>•</b> En práctica · ${mCounts.progress}</span>
   <span class="mleg risk"><b>!</b> Repasar · ${mCounts.risk}</span>
   <span class="mleg untouched"><b>—</b> Sin explorar · ${mCounts.untouched}</span>
  </div>
  <div class="stack g16">${concat(cfg.blocks,(n,i)=>{
   const b=blockStatus(i)
   return `<div><div class="eyebrow mb8">${roman[i]} · ${esc(n)}</div><div class="mastery-grid">${concat(b.list,t=>{
    const m=mastery[t]
    return `<button class="mcell ${mCss[m.state]}" ${ctx.act('tema',t)} title="${esc(topicLabel(t)+' · '+mState[m.state])}" aria-label="${esc(topicLabel(t)+', '+mState[m.state])}"><span class="mcode">${esc(ctx.tid(t))}</span><span class="mstate" aria-hidden="true">${mMark[m.state]}</span></button>`
   })}</div></div>`
  })}</div><details class="mt12"><summary>Cómo se interpreta el mapa</summary><p class="dim mt8">El recuerdo estable es una señal orientativa. Exige tener afianzada al menos la mitad de las actividades activas (mínimo tres o todas si hay menos), un 80 % de recuerdo en al menos seis repasos diferidos (dos por actividad si hay menos de tres), sin fallos abiertos ni vencimientos. No acredita conocer todo el temario. Un fallo abierto o menos del 65 % tras cinco repasos sugiere volver al tema.</p></details></section>
  <div class="note mb">Las cifras de estudio incluyen test, autoevaluación de tarjetas y simulaciones propias. Un intento diferido se registra al volver otro día con el repaso vencido. Para contar como recuerdo debe ser un acierto sin marcar al azar. ${slot('extraProgress')}</div>
  <div class="split">
  <section class="card">${sectionHead('Dónde insistir',link('Estudiar','start','daily'))}
  ${areas.length?`<p class="dim mb">La recomendación combina pocos datos, errores, repasos a largo plazo y las prioridades de estudio.</p><div class="list">${concat(areas,a=>{
   const s=topicStat(ctx.p,a.id)
   return item('',topicLabel(a.id),accurate(s.correct+s.officialHits-(s.excludedHits||0),a.exposure)+' aciertos · '+s.high+' fallos con alta confianza','tema',a.id)
  })}</div>`:empty('Haz el diagnóstico para empezar a detectar lagunas.',link('Empezar','start','diagnostic'))}</section>
  <section class="card">${sectionHead('Repasos previstos')}${progressForecast()}<p class="dim mt12">Hoy incluye atrasos. El resto de fechas puede cambiar en función de tus respuestas.</p>
  <div class="mt row">${link('Ajustar el plan','go','ajustes','SlidersHorizontal')}</div></section>
  <section class="card">${sectionHead('Confianza y precisión')}
  ${(()=>{
   const ns=confLabels.map((_,i)=>addUp(all,d=>d.confidence[i]))
   const hs=confLabels.map((_,i)=>addUp(all,d=>d.right[i]))
   const urgentCount=ctx.bank.filter(q=>ctx.p.seen[q.id]?.urgent&&!ctx.p.marks[q.id]?.paused).length
   let diag='<p class="dim mt12">Solo intentos de práctica con respuesta marcada. Las repeticiones también cuentan. Compara los niveles a medida que acumules ejemplos.</p>'
   if(urgentCount){
    diag+=`<div class="note sand mt12 small"><b>Errores al marcar «Lo sé»</b><p class="mt8">Explica la regla y vuelve a comprobarla otro día. Un acierto inmediato todavía no cierra un error.</p><div class="mt8">${link('Revisar '+quantity(urgentCount,'error','errores'),'start','urgent','ArrowRight')}</div></div>`
   }else if(ns[1]>=5){
    diag+=`<p class="dim mt8">Con dudas acertaste ${hs[1]} de ${ns[1]}. Revisa las alternativas que descartaste y explica por qué. ${ns[2]>=5&&hs[2]/ns[2]<=hs[1]/ns[1]?'En tu muestra «Lo sé» no supera a «Con dudas». Revisa en qué basas tu seguridad.':''}</p>`
   }
   return concat(confLabels,(name,i)=>`<div class="between mb8 mt12"><b>${name}</b><span class="dim">${accurate(hs[i],ns[i])} · ${pct(hs[i],ns[i])}</span></div>${bar(hs[i],ns[i],i===2&&hs[i]<ns[i]?'warn':'')}`)+diag
  })()}</section>
  ${activityHeatmap(day)}
  ${mistakeSummary()}
  ${slot('compare')}
  </div>
  <section class="card mt">${sectionHead('Hitos de aprendizaje',tag(doneMilestones+' / '+milestones.length,doneMilestones?'tint':''))}
  <p class="dim mb12">Las metas valoran el recuerdo diferido, la recuperación tras un fallo y la constancia. Puedes descansar sin perder lo conseguido.</p>
  <div class="milestones">${concat(milestones,m=>`<article class="milestone ${m.done?'done':''}">
   <div class="between wrap g6"><b>${esc(m.title)}</b>${tag(m.done?'Conseguido':m.now+' / '+m.goal,m.done?'tint':'')}</div>
   <p class="dim mt8">${esc(m.desc)}</p>
   ${bar(m.now,m.goal)}
  </article>`)}</div></section>
  ${ctx.duelProgress?.()||''}
  ${ctx.drillProgress?.()||''}
  <section class="card mt">${sectionHead('Cobertura del programa',tag(probed+' / '+by.length+' temas','tint'))}
  ${concat(cfg.blocks,(n,i)=>{
   const b=blockStatus(i)
   return `<details class="reviewrow"><summary>${roman[i]} · ${esc(n)} <span class="muted small"> · ${b.sampled} de ${b.n}</span></summary>${bar(b.sampled,b.n)}
   <div class="scroll mt12"><table><thead><tr><th>Tema</th><th>Estudio</th><th>Diferido</th><th>${esc(cfg.issuer||'Oficial')}</th><th>Ritmo medio</th></tr></thead><tbody>${concat(b.list,t=>{
    const s=topicStat(ctx.p,t)
    return `<tr><td>${link(topicLabel(t),'tema',t,'ChevronRight')}</td><td>${accurate(s.correct,s.n)}</td><td>${accurate(s.hits,s.delayed)}</td><td>${accurate(s.officialHits,s.official)}</td><td>${s.n?itime(s.ms/s.n):'—'}</td></tr>`
   })}</tbody></table></div></details>`
  })}<p class="dim mt8">${active} actividades distintas en el banco didáctico y personal. El tiempo es aproximado. En simulacros propios se estima a partir del tiempo de la parte y las preguntas puntuadas.</p></section>
  ${slot('afterProgress')}`
 }
}
