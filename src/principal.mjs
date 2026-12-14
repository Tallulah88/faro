const blockIcon=['BookText','Binary','CodeXml','Server'],blockClass=['','sky','sand','']
const blocks=()=>Object.fromEntries(cfg.blocks.map((n,i)=>[String(i+1),roman[i]+' · '+n]))
const topicsOptions=()=>Object.fromEntries(topicIds.map(t=>[t,topicLabel(t)]))
const allData=()=>({...D,bank})
const addUp=(arr,f)=>arr.reduce((v,x)=>v+f(x),0)
function weekView(day){
 const dow=(new Date(day*86400000).getUTCDay()+6)%7
 const days=Array.from({length:7},(_,i)=>day-dow+i)
 const active=d=>{const s=dayStat(p,d);return !!(s.n+s.official+s.labs+(s.retried||0))}
 const n=days.filter(active).length
 return `<div class="card">
   ${sectionHead('Esta semana',link('Ver agenda','go','semana','CalendarDays'))}
   <div class="week mb">${concat(days,(d,i)=>`<div class="${day===d?'today':''} ${active(d)?'done':''}"><span>${['L','M','X','J','V','S','D'][i]}</span><b role="img" title="${prettyDay(d)}" aria-label="${prettyDay(d)}${active(d)?', estudiado':''}">${active(d)?ic('Check',17):+dayISO(d).slice(-2)}</b></div>`)}</div>
   <div class="between small mb8"><b>${n} de ${p.settings.days} días</b><span class="muted">Meta flexible</span></div>${bar(n,p.settings.days)}
   <p class="hint mt12">${esc(p.settings.cue||(n>=p.settings.days?'Objetivo semanal cumplido. Elige un repaso corto o descansa.':n?'Suma días a tu ritmo. Un descanso conserva todo lo que has estudiado.':'Elige un momento fijo para empezar. Una sesión breve también cuenta.'))}</p>
 </div>`
}
function auditAlert(){
 const sources=p.audit?.items.filter(x=>x.result!=='igual')||[]
 if(!sources.length)return ''
 const main=sources.some(x=>['sede','boe','anexo','guide','cupo','codigo'].includes(x.id))
 return `<div class="note sand between mb wrap"><div><b>${main?'Comprueba la convocatoria y sus novedades':'Fuentes con novedades o sin verificar'}</b><p class="small">La última revisión tiene ${sources.length} ${sources.length===1?'fuente pendiente':'fuentes pendientes'}. Verifica los datos antes de estudiar.</p></div>${link('Ver revisión','go','fuentes')}</div>`
}
function deadline(day){
 const days=isoDay(cfg.deadline)-day
 if(!p.settings.shownDeadline||p.check.ips||days<0)return ''
 return `<div class="note sand between wrap mt">
  <div class="start grow">${ic('CalendarDays',21)}<div><b>Inscripción hasta el 29 de diciembre de 2026</b><p class="small">${days>0?(days===1?'Queda un día.':'Quedan '+days+' días.'):'El plazo termina hoy.'} Comprueba el justificante en IPS. La fecha del examen es independiente.</p></div></div>
  ${btn('Ver trámite','go','convocatoria','small','FileCheck2')} ${glyph('X','Ocultar este aviso','hideDeadline','','blank')}
 </div>`
}
actions.hideDeadline=()=>{p.settings.shownDeadline=false;save();render()}
const plusStat=(icon,cls,value,sub,label)=>`<div class="stat">${deco(icon,cls)}<div><div class="metric">${esc(value)}<small>${esc(sub)}</small></div><div class="dim">${esc(label)}</div></div></div>`
function continueExam(){
 if(!p.exam)return ''
 return `<div class="note sand between wrap mb"><div><b>Examen abierto · ${esc(p.exam.name)}</b><p class="small">${p.exam.end?'El reloj sigue en marcha.':'Sin límite de tiempo.'}</p></div>${btn('Volver a la prueba','go','exam','main','Timer')}</div>`
}
function activeRun(){
 return p.run?`<div class="note between wrap mb"><div><b>${esc(p.run.name)}</b><p class="dim">${p.run.answers.length} de ${p.run.ids.length} respondidas · sesión guardada</p></div>${btn('Continuar','go','study','main','Play')}</div>`:''
}
function blockStatus(i){
 const list=topicIds.filter(t=>+t[0]===i+1)
 const sampled=list.filter(t=>{const s=topicStat(p,t);return s.n+s.official>0}).length
 return {list,sampled,n:list.length}
}
views.hoy=()=>{
 const day=dayOf(),d=dayStat(p,day),due=getDue(bank,p,day)
 const tested=topicIds.filter(t=>{const s=topicStat(p,t);return s.n+s.official>0}).length
 const first=!Object.keys(p.seen).length&&!p.history.length
 const todo=first?'diagnostic':'daily'
 const run=p.run
 const top=priorityTopics(D,p,()=>0)[0]
 const date=p.settings.date?isoDay(p.settings.date)-day:null
 const plan=!run?weekPlan(allData(),p,day).rows[0]:null
 const ready=!!plan?.ids.length
 const full=plan?.kind==='full'
 const initial=first&&(!plan?.kind||plan.kind==='diagnostic')
 const starter=initial&&(ready?plan.ids.length:12)
 const headline=run?'Continúa tu sesión':initial?'Descubre tu punto de partida':full?'Practica el ejercicio completo':plan?.cs?'Aplica lo aprendido':due.length?'Recupera lo aprendido':'Avanza con material nuevo'
 const heroText=run?run.name+' · '+run.answers.length+' de '+run.ids.length+' respuestas guardadas.':initial?'Responde '+starter+' preguntas de los cuatro bloques. Con tus aciertos y dudas prepararemos la siguiente sesión.':full?'Tu agenda propone un simulacro de dos horas. Elige un supuesto y gestiona el tiempo de las dos partes antes de corregir.':ready?(plan.cs?'Caso de '+(plan.cs[0]==='3'?'desarrollo':'sistemas')+' · ':plan.topic?'Hoy reforzamos '+topicLabel(plan.topic)+'. ':'')+describePlan(plan)[1]+'.':plan?.kind==='light'||plan?.status==='end'?'Puedes revisar una nota, practicar algo breve o descansar. Tu agenda guarda los repasos pendientes.':'Si quieres estudiar hoy, tu sesión de '+p.settings.minutes+' minutos da prioridad a los repasos y a los temas menos practicados.'
 const paperDue=archiveQueue(p,day).filter(id=>archiveStatus(p.archive[id],day)==='due')
 const learnt=Object.values(p.seen).filter(m=>statusOf(m,day)==='firm').length
 const days=Object.values(p.daily),dueTest=addUp(days,x=>x.due),dueHits=addUp(days,x=>x.remembered)
 return heading('Tu estudio de hoy','',btn(p.settings.minutes+' min · Mi plan','go','ajustes','desktop','SlidersHorizontal'),prettyDay(day,true))+continueExam()+auditAlert()+`
 <section class="hero"><div class="art">${scene.replace('<svg ','<svg preserveAspectRatio="xMaxYMax meet" ')}</div><div class="copy">
 <div class="eyebrow mb12">${run?'Sesión guardada':first?'Diagnóstico inicial':'Sesión recomendada'}</div>
 <h2>${esc(headline)}</h2>
 <p class="mt12">${esc(heroText)}</p>
 <div class="row mt">${run?btn('Continuar','go','study','sun large','Play'):full?btn('Configurar simulacro','examIntro','full','sun large','Play'):initial?btn('Empezar diagnóstico','start','diagnostic','sun large','Play'):ready?btn('Empezar sesión','weekStart',day,'sun large','Play'):plan?.kind==='light'||plan?.status==='end'?btn('Revisar cuaderno','go','cuaderno','sun large','BookOpen'):btn('Empezar sesión','start',todo,'sun large','Play')}
 ${initial?`<span class="inline-flex small">${ic('Clock',17)} ${starter===12?'10–15 min':'≈ '+Math.ceil(plan.ms/60000)+' min'}</span>`:link('Solo 5 preguntas','start','short','ArrowRight')}</div></div></section>
 <div class="statbox">
 ${plusStat('BookOpen','',tested,' / '+topicIds.length,'Temas practicados')}
 ${plusStat('Repeat2','sand',due.length,'','Repasos pendientes')}
 ${plusStat('Brain','sky',dueTest?pct(dueHits,dueTest):'—','',dueTest?'Recuerdo diferido · '+dueTest:'Recuerdo diferido')}
 </div>
 <div class="workgrid mt">
 <div class="card">${sectionHead('Siguiente paso',link('Ver práctica','go','practica'))}<div class="list">
 ${due.length?item('Repeat2','Repasar lo pendiente',quantity(due.length,'actividad','actividades')+' para volver a intentar','start','due','sand'):item('BookOpen',first?'Explorar los cuatro bloques':topicLabel(top.id),first?'34 temas con ejemplos, fuentes y tarjetas':top.exposure?'Refuerza este tema con una explicación y un test.':'Abre un tema nuevo y prueba a recordarlo.',first?'go':'tema',first?'temario':top.id)}
 ${paperDue.length?item('FileCheck2','Recuperar fallos del INAP',quantity(paperDue.length,'pregunta pendiente','preguntas pendientes')+' · usa el cuadernillo original','retryOfficial',paperDue[0],'sky'):''}
 ${pending()?item('NotebookPen','Corregir los fallos abiertos',quantity(pending(),'actividad pendiente','actividades pendientes')+' de recuperar','go','cuaderno','sand'):item('Target','Resolver un supuesto','Elige desarrollo o sistemas y aplica el bloque II','go','simulacros','sand')}
 ${item('Zap','Reto de cálculo','Cinco problemas nuevos, con solución paso a paso','lab','','sky')}
 </div></div>
 ${weekView(day)}</div>
 ${deadline(day)}
 <div class="mt between wrap"><div class="dim">${quantity(d.n+d.official+d.labs+(d.retried||0),'respuesta','respuestas')} hoy · ${quantity(learnt,'actividad afianzada','actividades afianzadas')}${date!==null&&date>=0?' · '+date+' días hasta tu objetivo personal':''}</div>${link('Cómo funciona el repaso','go','metodo','CircleHelp')}</div>`
}
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function topicGrid(){
 const match=normal(filters.query||'')
 const out=cfg.blocks.map((b,i)=>{
   const {list,n,sampled}=blockStatus(i)
   const visible=list.filter(t=>normal([topicLabel(t),D.topics[t].scope,...D.topics[t].notes.flat()].join(' ')).includes(match))
   if(filters.block&&filters.block!==String(i+1)||!visible.length)return ''
   return `<section class="card block"><div class="flex">${deco(blockIcon[i],blockClass[i])}<div class="grow"><div class="eyebrow">Bloque ${roman[i]}</div><h2 style="font-size:1.13rem">${esc(b)}</h2></div>${tag(sampled+' / '+n)}</div>${bar(sampled,n)}
    <div class="list">${concat(visible,t=>{
      const s=topicStat(p,t),due=getDue(bank.filter(q=>q.t===t),p).length
      return `<button class="item" ${act('tema',t)}><span class="topic-num">${tid(t)}</span><span class="grow"><b>${esc(titleOf(t))}</b><span class="dim">${p.read[t]?'Leído · ':''}${s.n+s.official?accurate(s.correct+s.officialHits,s.n+s.official)+' aciertos':'Sin practicar'}${due?' · '+due+' por repasar':''}</span></span>${ic('ChevronRight',18)}</button>`
    })}</div>
    <div class="between">${link('Practicar bloque','start','block','Play',String(i+1))}${tag(n+' temas')}</div></section>`
 }).join('')
 return out||empty('No hay temas con esos términos. Prueba otra búsqueda.')
}
views.temario=()=>heading('Temario','Cada tema tiene una guía breve, ejercicios y fuentes para profundizar.',external('Programa oficial',D.sources.anexo,'btn'))+`
 <div class="stack tight mb"><div class="search">${ic('Search')}<input type="search" id="searchTopics" aria-label="Buscar en el temario" placeholder="Busca un tema o concepto, como OLAP, Senado o DNS…" value="${esc(filters.query)}"></div>
 <div class="row">${chip('Todos','filterBlock','',!filters.block)}${concat(roman,(x,i)=>chip('Bloque '+x,'filterBlock',String(i+1),filters.block===String(i+1)))}</div></div>
 <div class="split top" id="topics-grid">${topicGrid()}</div><p class="hint mt">Las guías son síntesis didácticas propias. El detalle exigible figura en el anexo V. Practicar un tema indica contacto con su contenido y no acredita dominio completo.</p>`
actions.filterBlock=v=>{filters.block=v;render()}
actions.tema=t=>go('tema',t)
const noteAt=k=>p.notes[k]?`<div class="note mt12 pre">${esc(p.notes[k])}</div>`:''
views.tema=()=>{
 const t=arg,theme=D.topics[t],s=topicStat(p,t),idx=topicIds.indexOf(t),next=topicIds[idx+1]
 const due=getDue(bank.filter(q=>q.t===t),p).length
 const alert=changedRefs(theme.refs.concat(D.bank.filter(q=>q.t===t&&q.src).flatMap(q=>q.src.split(' ')[0].split(','))))
 return `<div class="mb12 between">${link('Temario','go','temario','ChevronLeft')}${next?link('Siguiente tema','tema',next,'ChevronRight'):''}</div>`+
 heading(theme.title,theme.scope,'',tid(t)+' · '+cfg.blocks[+t[0]-1])+`
 ${alert}
 <div class="workgrid">
 <div class="stack">
  <article class="card lesson"><div class="between wrap mb">${tag('Síntesis didáctica','tint','BookOpen')}${external('Anexo V',D.sources.anexo,'link')}</div>
  ${concat(theme.notes,([k,v])=>`<section><h3>${esc(k)}</h3><p class="pre">${esc(v)}</p></section>`)}
  <div class="row mt">${btn(p.read[t]?'Leído':'Marcar como leído','read',t,p.read[t]?'soft':'',p.read[t]?'CircleCheck':'Check')}${btn('Hacer test','start','topic','main','Play',t)}</div></article>
  <div class="card">${sectionHead('Tus apuntes',link('Editar','note','t'+t,'Pencil'))}${noteAt('t'+t)||'<p class="hint">Resume la regla que olvidaste o anota un contraejemplo.</p>'}${btn('Crear tarjeta personal','newCard',t,'small mt12','Plus')}</div>
  <section class="card">${sectionHead('Lecturas de referencia')}${sourceList(theme.refs)}<p class="dim mt">Selección de apoyo. Comprueba la vigencia de las normas y la versión de cada tecnología.</p></section>
 </div>
 <aside class="side card">${sectionHead('Practica el tema')}
 <div class="stack tight">
 ${btn('Test del tema','start','topic','main','ListChecks',t)}
 ${btn('Recuerdo libre','start','flash','','Layers',t)}
 ${due?btn('Repasar '+due+' pendientes','start','dueTopic','soft','Repeat2',t):''}
 </div><hr>
 <div class="between"><b>Primer intento</b>${tag(pct(s.fc,s.first))}</div><p class="dim">${accurate(s.fc,s.first)}</p><div class="between mt12"><b>Recuerdo diferido</b>${tag(pct(s.hits,s.delayed),'tint')}</div><p class="dim">${accurate(s.hits,s.delayed)}</p>
 <hr><p class="hint">Lee una sección. Cierra los apuntes y explica la idea con un caso diferente. Después intenta resolver las preguntas.</p>${link('Ver práctica histórica','historyTopic',t,'History')}</aside>
 </div>`
}
actions.read=t=>{p.read[t]=!p.read[t];save();render()}
actions.historyTopic=t=>{
 const rows=Object.values(D.papers).filter(x=>!x.map).map(h=>{
 const positions=h.topics.flatMap((v,i)=>v===t&&h.key[i]!=='X'?[i]:[])
 return positions.length?`<div><strong>${esc(h.title)}</strong><p class="small mt8">${concat(positions,i=>external((i<85?'T ':i<110?'I ':'II ')+atExam(cfg,i<85?'T':'3',i<85?i:i<110?i-85:i-110),h.q.url+'#page='+h.pg[i])+' ')}</p></div>`:''
 }).join('')
 dialog('Preguntas sobre '+tid(t),`<p class="hint mb">Clasificación propia de preguntas vigentes en la corrección histórica. T indica teoría, I y II los supuestos y R una reserva. Al abrir el PDF verás enunciados de ese examen.</p><div class="stack">${rows||empty('Sin ejemplos directos en la muestra histórica.')}</div>`)
}
document.addEventListener('input',e=>{
 if(e.target.id==='searchTopics'){filters.query=e.target.value;get('topics-grid').innerHTML=topicGrid()}
})
