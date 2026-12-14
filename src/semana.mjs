const namesOfDays=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']
function describePlan(r){
 if(r.status==='rest')return ['Descanso flexible','Los repasos se guardan para tu siguiente sesión.']
 if(r.status==='end')return ['Objetivo personal','Ajusta tu fecha para ampliar la agenda.']
 if(r.kind==='full')return ['Simulacro completo','Practica las dos partes de una sentada. Puedes elegir otro momento si hoy no dispones de dos horas.']
 if(r.kind==='diagnostic')return ['Diagnóstico de los cuatro bloques','Empieza por una muestra de nivel. La siguiente propuesta se ajustará a tus respuestas.']
 if(r.kind==='light')return ['Repaso ligero','Puedes revisar el cuaderno y explicar una regla difícil con tus propias palabras.']
 const q=r.ids.map(id=>qBy[id])
 const recalled=q.filter(it=>p.seen[it.id])
 const flagged=recalled.filter(it=>p.seen[it.id].urgent)
 const n=q.length-recalled.length
 const why=[]
 if(r.due)why.push(quantity(r.due,'repaso','repasos')+(flagged.length?' con prioridad para '+quantity(flagged.length,'fallo con confianza','fallos con confianza'):''))
 if(r.cs){
   const count=q.filter(it=>!p.seen[it.id]&&it.cs===r.cs).length
   why.push(quantity(count,'pregunta de caso','preguntas de caso')+' con corrección inmediata')
   if(n>count)why.push(quantity(n-count,'actividad nueva','actividades nuevas')+' de teoría')
 }else if(n){
   const focused=q.filter(it=>!p.seen[it.id]&&it.t===r.topic).length
   why.push(quantity(n,'actividad nueva','actividades nuevas')+(focused>0&&focused<n?', '+focused+' de este tema y el resto de otros temas':''))
 }
 return [r.cs?'Supuesto · '+D.cases[r.cs].name:r.topic?topicLabel(r.topic):'Recuperación de memoria',why.join(' · ')]
}
function slotView(r,i){
 const [title,desc]=describePlan(r),today=i===0
 const isWork=r.status==='study'
 const more=isWork&&today&&!p.run&&!p.exam
 const cta=r.kind==='full'?btn('Preparar simulacro','examIntro','full','main','Timer'):r.ids.length?btn(r.answers?'Seguir hoy':'Hacer la sesión','weekStart',r.d,'main','Play'):link('Abrir cuaderno','go','cuaderno')
 const hints=[r.answers?quantity(r.answers,'respuesta hoy','respuestas hoy'):'',r.ms?'≈ '+Math.ceil(r.ms/60000)+' min':'',r.cs?cfg.routes[r.cs[0]]:'']
 return `<article class="plan-row ${today?'now':''} ${isWork?'':'off'}">
 <div class="plan-day"><b>${today?'Hoy':namesOfDays[localWeekday(r.d)]}</b><span class="dim">${prettyDay(r.d)}</span></div>
 <div class="grow">${hints.some(Boolean)?`<div class="row mb8">${concat(hints.filter(Boolean),v=>tag(v,r.cs?'sky':'tint'))}</div>`:''}
 <h3>${esc(title)}</h3><p class="hint mt8">${esc(desc)}</p>
 ${more||r.topic?`<div class="row mt12">${more?cta:''}${r.topic?link('Preparar el tema','tema',r.topic,'BookOpen'):''}</div>`:''}
 </div></article>`
}
actions.weekStart=d=>{
 const day=dayOf()
 if(day!==+d){render();return toast('Ha cambiado el día. Revisa la nueva sesión.')}
 if(p.exam)return go('exam')
 if(p.run)return go('study')
 const r=weekPlan(allData(),p,day).rows[0]
 if(!r.ids.length)return go('semana')
 runDraft=buildRun(r.ids.map(id=>qBy[id]),'Agenda · '+describePlan(r)[0])
 actions.launchRun()
}
function agendaWeekdays(){
 const active=studyWeekdays(p.settings)
 return `<div class="row" role="group" aria-label="Días preferidos de estudio">${concat(namesOfDays,(v,i)=>chip(v,'toggleDay',i,active.includes(i)))}</div>`
}
actions.toggleDay=key=>{
 const days=new Set(studyWeekdays(p.settings))
 if(days.has(+key)){
   if(days.size===1)return toast('Elige al menos un día para mantener el plan.')
   days.delete(+key)
 }else days.add(+key)
 p.settings.weekdays=[...days].sort((a,b)=>a-b)
 p.settings.days=days.size
 save();render()
}
views.semana=()=>{
 const day=dayOf(),s=p.settings
 const plan=weekPlan(allData(),p,day),work=plan.rows.filter(r=>r.status==='study')
 const through=plan.until,goal=through===null?'':through<day?'Tu objetivo personal ha pasado. Actualiza la fecha para organizar la próxima etapa.':through===day?'Hoy es tu fecha objetivo personal. Puedes descansar o revisar una nota breve.':quantity(through-day,'día','días')+' hasta tu objetivo personal del '+prettyDay(through,true)+'.'
 const prev=Array.from({length:7},(_,i)=>dayStat(p,day-i))
 const pastDue=addUp(prev,v=>v.due),pastHit=addUp(prev,v=>v.remembered)
 const open=pending()
 const recent=p.history.filter(h=>h.scores[h.route]).slice(0,5)
 const needed=topicIds.filter(k=>topicStat(p,k).delayed===0).length
 const tips=plan.unplanned?`<p class="note sand mb">Quedan fuera de estos huecos ${quantity(plan.unplanned,'repaso conocido','repasos conocidos')}. Se mantienen pendientes. Puedes repartirlos en otra sesión o revisar tu disponibilidad.</p>`:''
 return heading('Agenda de estudio','Propuesta flexible del '+prettyDay(day)+' al '+prettyDay(day+6)+'.',btn('Ajustar mi plan','go','ajustes','','SlidersHorizontal'))+continueExam()+activeRun()+auditAlert()+`
 <section class="card mb"><div class="between wrap mb12"><h2>Días de estudio</h2>${tag(quantity(s.days,'día','días')+' por semana · '+s.minutes+' min','tint','CalendarDays')}</div>
 ${agendaWeekdays()}
 <p class="dim mt12">Selecciona tus días habituales. Cada cambio se guarda y ajusta la meta semanal. ${s.cue?'Tu señal para empezar es «'+esc(s.cue)+'».':''}</p>
 ${goal?`<p class="hint mt12">${esc(goal)}</p>`:''}</section>
 <div class="workgrid">
 <section class="card"><div class="between wrap mb12"><h2>Próximos siete días</h2>${tag('≈ '+Math.ceil(plan.ms/60000)+' min previstos','sky','Clock')}</div>
 ${tips}
 ${concat(plan.rows.filter((r,i)=>r.status!=='end'||i===0||plan.rows[i-1].status!=='end'),slotView)}
 <p class="dim mt12">Previsión aproximada. El tiempo combina tu ritmo y un margen de 10 a 30 segundos por corrección. La lectura de guías va aparte. Al estudiar, se recalcula lo pendiente. En los días sin sesión también puedes practicar desde Hoy.</p>
 </section>
 <div class="stack">
 <section class="card"><h2>Tu siguiente hito</h2><p class="hint mt12">${needed===topicIds.length?'Comprueba lo que recuerdas al volver otro día, cuando haya vencido el primer repaso.':needed?'Recupera de memoria una pregunta en otro día, al vencer su repaso, en los temas que te quedan.':'Ya has vuelto a practicar todos los temas en otro día. Comprueba ahora si puedes aplicar las ideas a un caso nuevo.'}</p>
 <div class="between small mb8 mt"><b>Temas con repaso diferido</b><span>${topicIds.length-needed} / ${topicIds.length}</span></div>${bar(topicIds.length-needed,topicIds.length)}
 <p class="hint mt12">${plan.touched} de ${topicIds.length} temas practicados al menos una vez. ${pastDue?'En los últimos siete días has recuperado '+pastHit+' de '+pastDue+' actividades vencidas sin marcar «Al azar».':'Aún no has hecho repasos al vencer en los últimos siete días.'}</p>
 <div class="mt12">${open?link('Ver '+quantity(open,'fallo abierto','fallos abiertos'),'go','cuaderno','NotebookPen'):link('Ver mi progreso','go','progreso','TrendingUp')}</div></section>
 <section class="card">
 <h2>Aplicar lo aprendido</h2>
 <p class="hint mt12">${recent.length?'En tu último práctico obtuviste '+num(recent[0].scores[recent[0].route].raw)+' netas de 20. Vuelve a su revisión y ensaya otra situación.':'Empieza con preguntas de caso. Después prueba un supuesto completo y guarda una ocasión para completar las dos partes en 120 minutos.'}</p>
 <p class="dim mt8">${s.route!=='0'?'Se refuerza '+esc(cfg.routes[s.route])+'.':'Se alternan las dos rutas.'} El bloque II es común. La teoría recorre los cuatro bloques.</p>
 <div class="mt12">${link('Elegir una prueba','go','simulacros','Target')}</div></section>
 <details class="card"><summary>Cómo se reparte el trabajo</summary>
 <p class="hint mt12">${quantity(work.length,'día disponible','días disponibles')} en este tramo. Contamos los repasos vencidos y los que vencerán dentro del tramo (${plan.known} en total). No anticipamos lo que acertarás ni cuántas repeticiones nuevas necesitarás.</p>
 <p class="hint mt12">Se mezclan recuperación, temas poco practicados, dificultades y fragmentos de casos sin tocar la reserva de simulacro. La última jornada antes de tu objetivo personal se limita a repasos breves. Cuando ya has practicado al menos el 70 % de los temas y un supuesto, la agenda puede sugerir un simulacro si dispones de dos horas y han pasado dos semanas desde el anterior.</p>
 <p class="hint mt12">Estos umbrales son orientativos. Puedes cambiar los días o iniciar otra actividad sin perder progreso. La agenda no fija la fecha de examen ni predice una nota.</p></details>
 </div></div>`
}
