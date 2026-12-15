import {archiveQueue,archiveStatus,atExam,gradeExam,remaining} from '../examen.mjs'
import {dayISO,dayOf,isoDay} from '../../../src/motor.mjs'
import {labKinds} from '../generador.mjs'

export function adaptacion(ctx){
 const {
  D,accurate,actionCard,actions,addUp,btn,cfg,clockExam,concat,dialog,empty,esc,external,field,glyph,
  hooks,ic,immersive,item,itime,link,moreLinks,navItems,num,pages,prettyDay,quantity,readAudit,render,
  retryBook,save,sectionHead,select,sideName,syncReader,tag,tick,
  tid
 }=ctx
 // Aportaciones de TAI a las pantallas comunes. El examen se implementa en vistas independientes.
 navItems.splice(3,0,['simulacros','ClipboardCheck','Simulacros','Examen'])
 moreLinks.push(['convocatoria','FileText','Convocatoria'])
 Object.assign(pages,{lab:'practica',result:'simulacros',convocatoria:'fuentes',historia:'fuentes',catalogo:'fuentes'})
 Object.assign(immersive,{exam:'wide-exam',reintento:'narrow'})
 hooks.afterRender=()=>syncReader()
 hooks.clock=()=>clockExam()
 hooks.beforeAction=id=>{
  if(ctx.page==='exam'&&ctx.p.exam?.end&&remaining(ctx.p.exam)===0&&id!=='finishExam'){
   actions.finishExam('time')
   return true
  }
 }
 hooks.keyboard=(k,n)=>{
  if(ctx.page!=='exam'||!ctx.p.exam)return
  if(remaining(ctx.p.exam)===0)return actions.finishExam('time')
  if(n>=0&&n<4)actions.examPick(n)
  else if(k==='arrowright')actions.examStep('1')
  else if(k==='arrowleft')actions.examStep('-1')
  else if(k==='m')actions.flagExam()
  else if(k==='s')actions.examSkip('blank')
  else if(k==='0'||k==='backspace'||k==='delete')actions.emptyExam()
 }
 hooks.extraShortcuts=()=>`<div><div class="eyebrow mb8">Simulacro y examen</div><ul class="keylist">
  <li><kbd>1</kbd>–<kbd>4</kbd> / <kbd>A</kbd>–<kbd>D</kbd><span>Marcar o desmarcar la respuesta elegida</span></li>
  <li><kbd>←</kbd> / <kbd>→</kbd><span>Ir a la pregunta anterior o siguiente</span></li>
  <li><kbd>M</kbd><span>Señalar o quitar marca de revisión (bandera)</span></li>
  <li><kbd>S</kbd><span>Saltar a la siguiente pregunta en blanco</span></li>
  <li><kbd>0</kbd> / <kbd>Retroceso</kbd><span>Dejar la pregunta actual en blanco</span></li>
 </ul></div>`
 hooks.about=()=>`<div class="mt">${link('Ver convocatoria','go','convocatoria','FileCheck2')}</div>`
 hooks.readAudit=s=>readAudit(s)

 hooks.auditAlert=()=>{
  const sources=ctx.p.audit?.items.filter(x=>x.result!=='igual')||[]
  if(!sources.length)return ''
  const main=sources.some(x=>['sede','boe','anexo','guide','cupo','codigo'].includes(x.id))
  return `<div class="note sand between mb wrap"><div><b>${main?'Comprueba la convocatoria y sus novedades':'Fuentes con novedades o sin verificar'}</b><p class="small">La última revisión tiene ${sources.length} ${sources.length===1?'fuente pendiente':'fuentes pendientes'}. Verifica los datos antes de estudiar.</p></div>${link('Ver revisión','go','fuentes')}</div>`
 }
 hooks.deadline=day=>{
  const days=isoDay(cfg.deadline)-day
  if(!ctx.p.settings.shownDeadline||ctx.p.check.ips||days<0)return ''
  return `<div class="note sand between wrap mt">
   <div class="start grow">${ic('CalendarDays',21)}<div><b>Inscripción hasta el ${new Intl.DateTimeFormat("es-ES",{dateStyle:"long",timeZone:"UTC"}).format(new Date(cfg.deadline))}</b><p class="small">${days>0?(days===1?'Queda un día.':'Quedan '+days+' días.'):'El plazo termina hoy.'} Comprueba el justificante en IPS. La fecha del examen es independiente.</p></div></div>
   ${btn('Ver trámite','go','convocatoria','small','FileCheck2')} ${glyph('X','Ocultar este aviso','hideDeadline','','blank')}
  </div>`
 }
 actions.hideDeadline=()=>{ctx.p.settings.shownDeadline=false;save();render()}
 hooks.fullDescription=()=>'Tu agenda propone un simulacro de dos horas. Elige un supuesto y gestiona el tiempo de las dos partes antes de corregir.'
 hooks.fullCTA=style=>btn('Configurar simulacro','examIntro','full',style,'Play')
 hooks.homeErrors=day=>{
  const paperDue=archiveQueue(ctx.p,day).filter(id=>archiveStatus(ctx.p.archive[id],day)==='due')
  return `${paperDue.length?item('FileCheck2','Recuperar fallos del INAP',quantity(paperDue.length,'pregunta pendiente','preguntas pendientes')+' · usa el cuadernillo original','retryOfficial',paperDue[0],'sky'):''}`
 }
 hooks.homeAlternative=()=>item('Target','Resolver un supuesto','Elige desarrollo o sistemas y aplica el bloque II','go','simulacros','sand')
 hooks.homeMore=()=>item('Zap','Reto de cálculo','Cinco problemas nuevos, con solución paso a paso','lab','','sky')
 hooks.application=t=>{
  const task=D.applications[t]
  return `<section class="card twist"><div class="eyebrow mb8 inline-flex">${ic('Shuffle',17)} Cambia una condición</div>
  <h3>${esc(task.prompt)}</h3>
  <details class="mt12 no-print"><summary>Una pista</summary><p class="mt8">${esc(task.hint)}</p></details>
  <details class="mt12"><summary>Comprobar mi razonamiento</summary>
  <p class="mt8">${esc(task.answer)}</p>${ctx.citation(task)}</details></section>`
 }
 hooks.historyTopic=t=>link('Ver práctica histórica','historyTopic',t,'History')
 actions.historyTopic=t=>{
  const rows=Object.values(D.papers).filter(x=>!x.map).map(h=>{
  const positions=h.topics.flatMap((v,i)=>v===t&&h.key[i]!=='X'?[i]:[])
  return positions.length?`<div><strong>${esc(h.title)}</strong><p class="small mt8">${concat(positions,i=>external((i<85?'T ':i<110?'I ':'II ')+atExam(cfg,i<85?'T':'3',i<85?i:i<110?i-85:i-110),h.q.url+'#page='+h.pg[i])+' ')}</p></div>`:''
  }).join('')
  dialog('Preguntas sobre '+tid(t),`<p class="hint mb">Clasificación propia de preguntas vigentes en la corrección histórica. T indica teoría, I y II los supuestos y R una reserva. Al abrir el PDF verás enunciados de ese examen.</p><div class="stack">${rows||empty('Sin ejemplos directos en la muestra histórica.')}</div>`)
 }
 hooks.preferences=s=>` ${select('route','Opción a reforzar en el plan',{'0':'Explorar las dos',...cfg.routes},s.route)}
  <div class="split g16">${field('goalT','Meta neta de teoría / 80',s.goalT,'required type="number" min="0" max="80" step="0.01"')}${field('goalP','Meta neta de práctico / 20',s.goalP,'required type="number" min="0" max="20" step="0.01"')}</div>
  <p class="dim">Metas de entrenamiento editables. Las decide cada aspirante y no representan cortes ni pronósticos.</p>
 ${tick('shownDeadline','Ver el aviso del plazo de inscripción mientras esté abierto',s.shownDeadline)}`
 hooks.settings=f=>({goalT:+f.goalT,goalP:+f.goalP,route:f.route,shownDeadline:!!f.shownDeadline})
 hooks.legal=()=>`<p class="mt12 mb">Cuestionarios y plantillas oficiales enlazados desde el ${external('INAP',D.sources.aviso)}. Emplea los originales para uso privado. Las preguntas didácticas y la clasificación temática son independientes.</p>`
 hooks.pauseInfo=q=>q?.cs?' Al pertenecer a un supuesto se suspende el caso completo.':''
 hooks.challenge=()=>actionCard('Reto de cálculo','Cinco problemas con datos nuevos y solución razonada.','Zap','lab','','sand','Elegir reto')
 hooks.examPractice=()=>actionCard('Supuestos prácticos','Entrena una de las dos rutas con el enunciado completo.','Target','go','simulacros','','Elegir supuesto')
 hooks.planPractice=s=>{
  const recent=ctx.p.history.filter(h=>h.scores[h.route]).slice(0,5)
  return ` <section class="card">
  <h2>Aplicar lo aprendido</h2>
  <p class="hint mt12">${recent.length?'En tu último práctico obtuviste '+num(recent[0].scores[recent[0].route].raw)+' netas de 20. Vuelve a su revisión y ensaya otra situación.':'Empieza con preguntas de caso. Después prueba un supuesto completo y guarda una ocasión para completar las dos partes en 120 minutos.'}</p>
  <p class="dim mt8">${s.route!=='0'?'Se refuerza '+esc(cfg.routes[s.route])+'.':'Se alternan las dos rutas.'} El bloque II es común. La teoría recorre los cuatro bloques.</p>
  <div class="mt12">${link('Elegir una prueba','go','simulacros','Target')}</div></section>
 `
 }
 hooks.planDetails=()=>` <p class="hint mt12">Se mezclan recuperación, temas poco practicados, dificultades y fragmentos de casos sin tocar la reserva de simulacro. La última jornada antes de tu objetivo personal se limita a repasos breves. Cuando ya has practicado al menos el 70 % de los temas y un supuesto, la agenda puede sugerir un simulacro si dispones de dos horas y han pasado dos semanas desde el anterior.</p>`
 hooks.bookErrors=()=>{
  const official=ctx.p.log.filter(e=>e.paper&&Object.values(gradeExam(D,e)).some(x=>x.wrong+x.blank>0))
  return retryBook()+` ${official.length?`<section class="card mb">${sectionHead('Errores de exámenes oficiales',Object.values(ctx.p.stats).some(n=>n>0)?link('Reforzar temas','start','recent'):'')}<p class="hint">Se revisan junto al PDF original. El plan prioriza los temas fallados con ejercicios didácticos actuales.</p>
  ${concat(official.slice(0,4),e=>item('ClipboardCheck',e.name,prettyDay(dayOf(e.start))+' · ver corrección y blancos','go','result','sky','',ctx.p.log.indexOf(e)))}</section>`:''}
 `
 }
 function trendChart(title,series,maxVal,goal,colorVar){
  if(series.length<2)return ''
  const W=340,H=126,padL=32,padR=14,padT=14,padB=24,cw=W-padL-padR,ch=H-padT-padB
  const yOf=v=>padT+ch*(1-Math.max(0,Math.min(maxVal,v))/maxVal)
  const xOf=i=>padL+(series.length===1?cw/2:i*cw/(series.length-1))
  const pts=series.map((s,i)=>`${xOf(i).toFixed(1)},${yOf(s.v).toFixed(1)}`).join(' ')
  const goalY=yOf(goal)
  const latest=series.at(-1).v,best=Math.max(...series.map(s=>s.v))
  return `<div class="trendbox"><div class="between mb8 small"><b>${esc(title)}</b><span class="dim">Última ${num(latest)} · Mejor ${num(best)} / ${maxVal}</span></div>
  <svg viewBox="0 0 ${W} ${H}" class="trendsvg" role="img" aria-label="${esc(title+': '+series.length+' pruebas, última '+num(latest)+' de '+maxVal+', mejor '+num(best)+', meta personal '+num(goal))}">
   <line x1="${padL}" y1="${padT}" x2="${W-padR}" y2="${padT}" stroke="var(--line)" stroke-width="1"/>
   <line x1="${padL}" y1="${padT+ch/2}" x2="${W-padR}" y2="${padT+ch/2}" stroke="var(--line)" stroke-width="1"/>
   <line x1="${padL}" y1="${padT+ch}" x2="${W-padR}" y2="${padT+ch}" stroke="var(--line)" stroke-width="1"/>
   <text x="${padL-6}" y="${padT+4}" text-anchor="end" fill="var(--muted)" font-size="10">${maxVal}</text>
   <text x="${padL-6}" y="${padT+ch/2+4}" text-anchor="end" fill="var(--muted)" font-size="10">${maxVal/2}</text>
   <text x="${padL-6}" y="${padT+ch+4}" text-anchor="end" fill="var(--muted)" font-size="10">0</text>
   <line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${W-padR}" y2="${goalY.toFixed(1)}" stroke="var(--ochre)" stroke-width="1.2" stroke-dasharray="4 3"/>
   <text x="${W-padR}" y="${Math.max(10,goalY-4).toFixed(1)}" text-anchor="end" fill="var(--ochre)" font-size="9.5" font-weight="700">Meta ${num(goal)}</text>
   <polyline fill="none" stroke="${colorVar}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${pts}"/>
   ${concat(series,(s,i)=>`<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(s.v).toFixed(1)}" r="4" fill="${colorVar}" stroke="var(--card)" stroke-width="1.5"><title>${esc(s.label+': '+num(s.v)+' / '+maxVal)}</title></circle><text x="${xOf(i).toFixed(1)}" y="${H-6}" text-anchor="middle" fill="var(--muted)" font-size="9.5">${i+1}</text>`)}
  </svg></div>`
 }
 function historyList(){
  const chrono=[...ctx.p.history].slice(0,12).reverse()
  const tSeries=chrono.filter(h=>h.scores.T).map(h=>({v:h.scores.T.raw,label:dayISO(h.day)+' · '+h.name}))
  const pSeries=chrono.filter(h=>h.scores[h.route]).map(h=>({v:h.scores[h.route].raw,label:dayISO(h.day)+' · '+h.name}))
  const charts=[trendChart('Evolución Teoría (/80)',tSeries,80,ctx.p.settings.goalT,'var(--sea)'),trendChart('Evolución Práctico (/20)',pSeries,20,ctx.p.settings.goalP,'var(--blue)')].filter(Boolean)
  return `<section class="card mt">${sectionHead('Historial de pruebas',link('Simulacros','go','simulacros'))}
  ${charts.length?`<div class="${charts.length>1?'split':'grid'} g16 mb">${charts.join('')}</div>`:''}
  ${!ctx.p.history.length?empty('Cuando entregues una prueba verás por separado las netas de teoría y del supuesto.'):
  `<div class="scroll"><table><thead><tr><th>Ejercicio</th><th>Teoría</th><th>Práctico</th><th>Tiempo</th><th>Detalle</th></tr></thead><tbody>
  ${concat(ctx.p.history.slice(0,ctx.filters.history||12),h=>{
   const ix=ctx.p.log.findIndex(e=>e.start===h.stamp)
   return `<tr><td>${esc(h.name)}<div class="dim">${esc(dayISO(h.day))} · ${h.first?'Sin intento previo':'Con repeticiones'}${h.custom?' · tiempo adaptado':''}</div></td><td>${h.scores.T?num(h.scores.T.raw)+' / 80':'—'}</td>
   <td>${h.scores[h.route]?num(h.scores[h.route].raw)+' / 20':'—'}<div class="dim">${h.route?sideName(h.route):'Sin elegir'}</div></td>
   <td>${itime(h.spent)}</td><td>${ix!==-1?link('Revisar','go','result','ChevronRight',ix):'Resumen'}</td></tr>`
  })}</tbody></table></div><p class="dim mt12">Puntuaciones directas por parte. Conservamos 250 resúmenes y las 20 últimas hojas completas. No mezcles baremos históricos ni interpretes una prueba repetida como inédita.</p>
  ${ctx.p.history.length>(ctx.filters.history||12)?link('Ver más pruebas','moreHist','','ChevronDown'):''}`}</section>`
 }
 actions.moreHist=()=>{ctx.filters.history=(ctx.filters.history||12)+12;render()}
 hooks.compare=()=>{
  const practical=['3','4'].map(k=>ctx.p.history.filter(h=>h.scores[k]&&!h.paper&&(h.unseen?.[k]??h.first)).slice(0,5))
  return ` <section class="card">${sectionHead('Comparar rutas')}
  ${concat(practical,(a,i)=>`<div class="between mt12"><b>${cfg.routes[i+3]}</b><span class="small">${a.length?num(addUp(a,h=>h.scores[i+3].raw)/a.length)+' / 20':'—'}</span></div><p class="dim">${a.length} ${a.length===1?'prueba inédita registrada':'pruebas inéditas registradas'}</p>`)}
  <p class="dim mt12">Media de hasta cinco prácticos didácticos sin repeticiones previas por ruta. Contrasta varias tareas con tiempos semejantes antes de especializarte.</p>${link('Probar otra ruta','go','simulacros')}</section>`
 }
 hooks.afterProgress=()=>{
  const labs=Object.values(ctx.p.lab)
  return ` ${historyList()}
  <section class="card mt">${sectionHead('Retos de cálculo',link('Abrir el laboratorio','lab'))}
  ${labs.length?concat(Object.entries(ctx.p.lab),([k,s])=>`<div class="between wrap mt8"><strong>${esc(labKinds[k])}</strong><div class="row">${tag(accurate(s.w,s.n)+' aciertos')}${s.bestMs?tag('Mejor '+itime(s.bestMs),'sky','Timer'):''}</div></div>`):empty('Completa una ronda para comparar tu precisión en cálculo.')}</section>`
 }
 hooks.extraProgress=()=>'Los históricos del INAP y los retos de cálculo se miden aparte.'
 hooks.searchExtra=q=>{
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const cases=Object.values(D.cases).filter(c=>norm(c.name+' '+c.intro+' '+c.context).includes(q)).slice(0,4)
  const labs=Object.entries(labKinds).filter(([id,title])=>id!=='mixed'&&norm(title+' '+id).includes(q)).slice(0,4)
  const out=[]
  if(cases.length)out.push(`<div><div class="eyebrow mb8">Supuestos prácticos · ${cases.length}</div><div class="list">${concat(cases,c=>item('Target',c.name,cfg.routes[c.route]+' · '+c.intro,'examIntro',c.id,c.route==='3'?'sky':'sand'))}</div></div>`)
  if(labs.length)out.push(`<div><div class="eyebrow mb8">Laboratorio de cálculo · ${labs.length}</div><div class="list">${concat(labs,([id,title])=>item('Calculator',title,'Ronda de 5 cálculos paramétricos sin opciones','startLab',id,'tint'))}</div></div>`)
  return out.join('')
 }
}
