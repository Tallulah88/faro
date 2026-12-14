actions.bookFilter=k=>{filters.book=k;filters.limit=18;render()}
actions.bookMore=()=>{filters.limit=(filters.limit||18)+18;render()}
actions.drillOne=id=>{
 const q=qBy[id]
 if(!q||p.marks[id]?.paused)return
 if(p.exam)return dialog('Prueba abierta',continueExam())
 runDraft=buildRun([q],'Revisión individual')
 if(p.run)return confirmBox('¿Revisar ahora?','Se conserva lo ya corregido y se sustituye el resto de la sesión guardada.','Revisar','launchRun')
 actions.launchRun()
}
function notebookEntry(q,k){
 const m=p.seen[q.id],mark=p.marks[q.id],due=m?m.due-dayOf():0
 const open=m?.open
 const when=m?(due<0?'Vencida':due===0?'Para hoy':'Revisar el '+prettyDay(m.due)):'Sin practicar'
 return `<article class="card">
 <div class="between wrap mb8"><div class="row">${tag(topicLabel(q.t),'tint')}
 ${mark?.paused?tag('Pausada','sand'):m?.urgent?tag('Error con alta confianza','rose'):tag(when)}${p.mistakes[q.id]?tag(p.mistakes[q.id],'sky'):''}${q.id.startsWith('mine')?tag('Personal','sand'):''}</div>${markTools(q)}</div>
 <h3 class="pre">${esc(q.q)}</h3>
 ${q.cs?`<details class="mt8"><summary>Enunciado completo</summary>${contextText({cs:{[q.cs[0]]:q.cs}},q.cs[0])}</details>`:''}
 ${noteAt(q.id)}
 <div class="row mt12">
 ${mark?.paused?btn('Reactivar','mark',q.id,'small','Play','paused'):btn('Intentar de nuevo','drillOne',q.id,'small soft','Repeat2')}
 ${link('Estudiar el tema','tema',q.t,'BookOpen')}</div>
 <details class="mt8"><summary class="small">Solución e historial</summary>
 ${m?.ans>0&&q.k!=='f'?`<p class="bad">Tu última elección · ${esc(q.a[m.ans])}</p>`:''}<p class="pre good"><b>${esc(q.a[0])}</b></p><p class="pre">${esc(q.why)}</p>
 ${citation(q)}${m?`<p class="dim mt12">${m.correct} de ${m.n} respuestas correctas · ${m.repairs} recuperaciones tras fallo · ${when}</p>`:''}
 ${open?causeView(q.id):''}</details></article>`
}
views.cuaderno=()=>{
 const tabs={errors:'Fallos abiertos',stars:'Guardadas',notes:'Notas',cards:'Mis tarjetas',paused:'Pausadas',fixed:'Recuperadas'}
 const k=filters.book||'errors',limit=filters.limit||18
 const topicNotes=topicIds.filter(t=>p.notes['t'+t])
 const sets={errors:[],stars:[],notes:[],cards:[],paused:[],fixed:[]}
 for(const q of bank){
  const m=p.seen[q.id],mark=p.marks[q.id]
  if(mark?.paused)sets.paused.push(q)
  if(mark?.star)sets.stars.push(q)
  if(p.notes[q.id])sets.notes.push(q)
  if(q.id.startsWith('mine'))sets.cards.push(q)
  if(m?.open&&!mark?.paused)sets.errors.push(q)
  if(m?.repairs&&!m.open)sets.fixed.push(q)
 }
 const list=sets[k].sort((a,b)=>Number(!!p.seen[b.id]?.urgent)-Number(!!p.seen[a.id]?.urgent)||(p.seen[b.id]?.last||0)-(p.seen[a.id]?.last||0))
 const official=p.log.filter(e=>e.paper&&Object.values(gradeExam(D,e)).some(x=>x.wrong+x.blank>0))
 return heading('Cuaderno','Los fallos siguen abiertos hasta que recuperes la respuesta en otro día, sin marcarla al azar.',btn('Crear tarjeta','newCard','','main','Plus'))+
 `<div class="row mb">${concat(Object.entries(tabs),([id,title])=>chip(title+' · '+(sets[id].length+(id==='notes'?topicNotes.length:0)),'bookFilter',id,id===k))}</div>
 ${k==='errors'?retryBook():''}
 ${k==='errors'&&official.length?`<section class="card mb">${sectionHead('Errores de exámenes oficiales',Object.values(p.stats).some(n=>n>0)?link('Reforzar temas','start','recent'):'')}<p class="hint">Se revisan junto al PDF original. El plan prioriza los temas fallados con ejercicios didácticos actuales.</p>
 ${concat(official.slice(0,4),e=>item('ClipboardCheck',e.name,prettyDay(dayOf(e.start))+' · ver corrección y blancos','go','result','sky','',p.log.indexOf(e)))}</section>`:''}
 ${['errors','stars'].includes(k)&&list.length?`<div class="row mb12">${btn(k==='errors'?'Practicar errores':'Practicar guardadas','start',k,'main','Play')}</div>`:''}
 <div class="stack">${k==='notes'?concat(topicNotes,t=>`<article class="card"><div class="between"><b>${esc(topicLabel(t))}</b>${glyph('PencilLine','Editar la nota','note','t'+t)}</div>${noteAt('t'+t)}${link('Ver tema','tema',t)}</article>`):''}
 ${list.length?concat(list.slice(0,limit),q=>notebookEntry(q,k)):k==='notes'&&topicNotes.length?'':empty(({errors:'No hay fallos abiertos en el material de estudio.',stars:'Usa la estrella durante la práctica para guardar preguntas.',notes:'Usa el lápiz en una pregunta o en un tema para guardar una explicación propia.',cards:'Convierte una regla difícil en una tarjeta con tus palabras.',paused:'Si dudas de una pregunta, usa la bandera en práctica para apartarla.',fixed:'Las recuperaciones se registran al corregir un fallo en otro día.'})[k],link('Ir a práctica','go','practica'))}
 ${list.length>limit?btn('Ver más','bookMore'):''}</div>`
}
function progressForecast(){
 const today=dayOf(),arr=Array.from({length:7},(_,i)=>({day:today+i,n:0}))
 for(const [id,m] of Object.entries(p.seen)){
   if(p.marks[id]?.paused)continue
   const j=Math.max(0,m.due-today)
   if(arr[j])arr[j].n++
 }
 const high=Math.max(1,...arr.map(a=>a.n))
 return `<div class="track">${concat(arr,(v,i)=>`<span class="${v.n?'lit':''}"><b>${v.n}</b><i style="height:${v.n/high*58}px"></i>${i===0?'Hoy':prettyDay(v.day)}</span>`)}</div>`
}
function historyList(){
 return `<section class="card mt">${sectionHead('Historial de pruebas',link('Simulacros','go','simulacros'))}
 ${!p.history.length?empty('Cuando entregues una prueba verás por separado las netas de teoría y del supuesto.'):
 `<div class="scroll"><table><thead><tr><th>Ejercicio</th><th>Teoría</th><th>Práctico</th><th>Tiempo</th><th>Detalle</th></tr></thead><tbody>
 ${concat(p.history.slice(0,filters.history||12),h=>{
  const ix=p.log.findIndex(e=>e.start===h.stamp)
  return `<tr><td>${esc(h.name)}<div class="dim">${esc(dayISO(h.day))} · ${h.first?'Sin intento previo':'Con repeticiones'}${h.custom?' · tiempo adaptado':''}</div></td><td>${h.scores.T?num(h.scores.T.raw)+' / 80':'—'}</td>
  <td>${h.scores[h.route]?num(h.scores[h.route].raw)+' / 20':'—'}<div class="dim">${h.route?sideName(h.route):'Sin elegir'}</div></td>
  <td>${itime(h.spent)}</td><td>${ix!==-1?link('Revisar','go','result','ChevronRight',ix):'Resumen'}</td></tr>`
 })}</tbody></table></div><p class="dim mt12">Puntuaciones directas por parte. Conservamos 250 resúmenes y las 20 últimas hojas completas. No mezcles baremos históricos ni interpretes una prueba repetida como inédita.</p>
 ${p.history.length>(filters.history||12)?link('Ver más pruebas','moreHist','','ChevronDown'):''}`}</section>`
}
actions.moreHist=()=>{filters.history=(filters.history||12)+12;render()}
views.progreso=()=>{
 const all=Object.values(p.daily),by=priorityTopics(D,p,()=>0)
 const seen=Object.values(p.seen),active=seen.length,t=Object.values(p.topics)
 const first=addUp(t,s=>s.first),fc=addUp(t,s=>s.fc),late=addUp(all,d=>d.due),good=addUp(all,d=>d.remembered),repairs=addUp(seen,s=>s.repairs)
 const probed=by.filter(s=>s.exposure>0).length
 const practical=['3','4'].map(k=>p.history.filter(h=>h.scores[k]&&!h.paper&&(h.unseen?.[k]??h.first)).slice(0,5))
 const areas=by.filter(v=>v.exposure>0).slice(0,3)
 const labs=Object.values(p.lab)
 return heading('Progreso','Cuenta qué recuerdas cuando vuelves y cómo rindes al aplicar lo aprendido.',btn('Descargar copia','backup','','','Download'))+
 `<div class="statbox mb">${plusStat('Target','',pct(fc,first),'','Primer intento · '+first)}${plusStat('Repeat2','sky',pct(good,late),'','Recuerdo diferido · '+late)}${plusStat('CheckCheck','sand',repairs,'','Recuperaciones')}</div>
 <div class="note mb">Las cifras de estudio incluyen test, autoevaluación de tarjetas y simulaciones propias. Un intento diferido se registra al volver otro día con el repaso vencido. Para contar como recuerdo debe ser un acierto sin marcar al azar. Los históricos del INAP y los retos de cálculo se miden aparte.</div>
 <div class="split">
 <section class="card">${sectionHead('Dónde insistir',link('Estudiar','start','daily'))}
 ${areas.length?`<p class="dim mb">La recomendación combina pocos datos, errores, repasos a largo plazo y tu opción práctica.</p><div class="list">${concat(areas,a=>{
  const s=topicStat(p,a.id)
  return item('',topicLabel(a.id),accurate(s.correct+s.officialHits,a.exposure)+' aciertos · '+s.high+' fallos con alta confianza','tema',a.id)
 })}</div>`:empty('Haz el diagnóstico para empezar a detectar lagunas.',link('Empezar','start','diagnostic'))}</section>
 <section class="card">${sectionHead('Repasos previstos')}${progressForecast()}<p class="dim mt12">Hoy incluye atrasos. El resto de fechas puede cambiar en función de tus respuestas.</p>
 <div class="mt row">${link('Ajustar el plan','go','ajustes','SlidersHorizontal')}</div></section>
 <section class="card">${sectionHead('Confianza y precisión')}
 ${concat(confLabels,(name,i)=>{
  const n=addUp(all,d=>d.confidence[i]),hits=addUp(all,d=>d.right[i])
  return `<div class="between mb8 mt12"><b>${name}</b><span class="dim">${accurate(hits,n)} · ${pct(hits,n)}</span></div>${bar(hits,n,i===2&&hits<n?'warn':'')}`
 })}<p class="dim mt12">Solo test de práctica con respuesta marcada. Si fallas al estar seguro, revisa la regla antes de repetir.</p></section>
 <section class="card">${sectionHead('Comparar rutas')}
 ${concat(practical,(a,i)=>`<div class="between mt12"><b>${cfg.routes[i+3]}</b><span class="small">${a.length?num(addUp(a,h=>h.scores[i+3].raw)/a.length)+' / 20':'—'}</span></div><p class="dim">${a.length} ${a.length===1?'prueba inédita registrada':'pruebas inéditas registradas'}</p>`)}
 <p class="dim mt12">Media de hasta cinco prácticos didácticos sin repeticiones previas por ruta. Contrasta varias tareas con tiempos semejantes antes de especializarte.</p>${link('Probar otra ruta','go','simulacros')}</section>
 </div>
 <section class="card mt">${sectionHead('Cobertura del programa',tag(probed+' / '+by.length+' temas','tint'))}
 ${concat(cfg.blocks,(n,i)=>{
  const b=blockStatus(i)
  return `<details class="reviewrow"><summary>${roman[i]} · ${esc(n)} <span class="muted small"> · ${b.sampled} de ${b.n}</span></summary>${bar(b.sampled,b.n)}
  <div class="scroll mt12"><table><thead><tr><th>Tema</th><th>Estudio</th><th>Diferido</th><th>INAP</th><th>Ritmo medio</th></tr></thead><tbody>${concat(b.list,t=>{
   const s=topicStat(p,t)
   return `<tr><td>${link(topicLabel(t),'tema',t,'ChevronRight')}</td><td>${accurate(s.correct,s.n)}</td><td>${accurate(s.hits,s.delayed)}</td><td>${accurate(s.officialHits,s.official)}</td><td>${s.n?itime(s.ms/s.n):'—'}</td></tr>`
  })}</tbody></table></div></details>`
 })}<p class="dim mt8">${active} actividades distintas en el banco didáctico y personal. El tiempo es aproximado. En simulacros propios se estima a partir del tiempo de la parte y las preguntas puntuadas.</p></section>
 ${historyList()}
 <section class="card mt">${sectionHead('Retos de cálculo',link('Abrir el laboratorio','lab'))}
 ${labs.length?concat(Object.entries(p.lab),([k,s])=>`<div class="between wrap mt8"><strong>${esc(labKinds[k])}</strong>${tag(accurate(s.w,s.n)+' aciertos')}</div>`):empty('Completa una ronda para comparar tu precisión en cálculo.')}</section>`
}
