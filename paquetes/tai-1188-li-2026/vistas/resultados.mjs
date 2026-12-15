import {paperComment} from '../vigencia.mjs'
import {riskProfile,trainingFocus} from '../balance.mjs'
import {atExam,gradeExam,paperItem} from '../examen.mjs'
import {dayOf} from '../../../src/motor.mjs'

export function resultados(ctx){
 const {
  D,actions,bar,btn,causeView,cfg,chip,citation,concat,contextText,empty,esc,external,get,heading,
  historical,importPaper,itime,letters,link,markTools,noteAt,num,paperSources,prettyDay,quantity,
  questionSource,render,sectionHead,sideName,tag,tid,timeText,topicLabel,
  views
 }=ctx
 function readFloor(e,parts){
  const t=parts.T,s=parts[e.route]
  if(e.paper||!s||!t)return ''
  const floorT=t.n*cfg.floor,floorP=s.n*cfg.floor
  const first=t.raw<floorT,second=s.raw<floorP
  const txt=first?`La teoría ha quedado por debajo de ${num(floorT)} netas. Con estas reglas la segunda parte no se corregiría. Su resultado se muestra para orientar el trabajo.`:
    second?`El práctico ha quedado por debajo de ${num(floorP)} netas. Las dos partes son eliminatorias.`:
    `Las dos directas alcanzan los límites inferiores de las bases. La CPS puede fijar mínimos mayores. Aún no se puede deducir una calificación de aprobado.`
  return `<p class="note ${first||second?'sand':'tint'} mb12">${esc(txt)}</p>`
 }
 function feedbackMap(e,parts,list){
  const {costs,found}=trainingFocus(D,ctx.p,e,parts)
  const lost=found[0],timed=e.time
  return `<section class="card mt" id="map-errors">
  ${sectionHead('Qué trabajar ahora',tag(lost?'Análisis por tema':'Balance por parte','tint'))}
  ${lost?`<div class="split g16">${concat(found,v=>`<div><div class="eyebrow mb8">${sideName(v.k)}</div>
  <h3>${esc(topicLabel(v.t))}</h3>
  <p class="hint mt8">${quantity(v.wrong,'fallo','fallos')} y ${quantity(v.blank,'blanco','blancos')} en ${quantity(v.n,'pregunta puntuada','preguntas puntuadas')}. Diferencia frente al pleno del tema, ${num(v.lost)} netas.</p>
  <div class="row mt12 no-print">${btn('Practicar tema','start','topic','small main','Play',v.t)}${btn('Repasar la guía','tema',v.t,'small soft','BookOpen')}${link('Ver en la hoja','locateMiss',v.t,'ListChecks',v.k)}</div></div>`)}</div>`:
  '<p class="hint">No se registraron errores o blancos con equivalente directo en el temario actual. Comprueba también las dudas señaladas y las reservas.</p>'}
  <details class="mt"><summary>Desglose de aciertos, blancos, tiempo y coste de los fallos</summary>
  <p class="dim mt12">Cada fallo resta un tercio y deja de aportar el acierto. Frente a acertar la pregunta supone una diferencia de 1,33 netas. Un blanco supone una. Las cifras se calculan antes de redondear y por separado en cada parte. Sirven para detectar dónde se perdieron puntos en este ejercicio.</p>
  ${concat(list,k=>`<h3 class="mt">${sideName(k)} ${timed?' · '+timeText(Math.floor(timed[k]/1000))+' min:s':''}</h3><div class="scroll mt8" role="region" aria-label="Resultados por tema de ${sideName(k)}" tabindex="0"><table><thead><tr><th>Tema</th><th>Aciertos</th><th>Fallos</th><th>Blancos</th><th>Netas</th><th>Hasta el pleno</th></tr></thead><tbody>
  ${concat(costs[k],v=>`<tr><td>${esc(topicLabel(v.t))}</td><td>${v.right}</td><td>${v.wrong}</td><td>${v.blank}</td><td>${num(v.net)}</td><td>${num(v.lost)}</td></tr>`)}
  </tbody></table></div>`)}
  ${timed?`<p class="dim mt12">Tiempo según la parte seleccionada, incluidas las pausas. ${e.route&&timed[e.route==='3'?'4':'3']?'También dedicaste '+itime(timed[e.route==='3'?'4':'3'])+' al supuesto que descartaste.':''}</p>`:''}
  </details></section>`
 }
 actions.locateMiss=(t,k)=>{ctx.filters.score='errors';ctx.filters.only={topic:t,side:k};render();get('exam-review')?.scrollIntoView()}
 function rawCard(k,part,h){
  const goal=k==='T'?ctx.p.settings.goalT:ctx.p.settings.goalP
  const okW=part.n?part.right*100/part.n:0,badW=part.n?part.wrong*100/part.n:0,blankW=part.n?part.blank*100/part.n:0
  return `<article class="card">
    <div class="between wrap mb12"><h2>${sideName(k)}</h2>${tag('Directa','tint')}</div>
    <div class="metric">${num(part.raw)} <small>/ ${part.n} netas</small></div>
    <div class="mt12 segbar" role="img" aria-label="${esc(part.right+' aciertos, '+part.wrong+' fallos, '+part.blank+' blancos de '+part.n)}">${okW?`<span class="seg-ok" style="width:${okW}%"></span>`:''}${badW?`<span class="seg-bad" style="width:${badW}%"></span>`:''}${blankW?`<span class="seg-blank" style="width:${blankW}%"></span>`:''}</div>
    <div class="row mt12 small"><b class="good">${quantity(part.right,'acierto','aciertos')}</b><span class="bad">${quantity(part.wrong,'fallo','fallos')}</span><span class="muted">${quantity(part.blank,'blanco','blancos')}</span></div>
    <p class="dim mt8">${h?part.used+(part.used===1?' reserva aplicada':' reservas aplicadas'):'Meta personal de '+num(goal)+' netas · '+(part.raw>=goal?'alcanzada':'faltan '+num(goal-part.raw))}</p>
  </article>`
 }
 function reviewExamRow(e,side,row,i,part){
  const h=historical(e.paper),ix=part.offset+i
  const retriable=h&&row.scored&&row.state!=='right'?paperItem(h,ix):null
  const it=e.parts[side][i],q=h?null:ctx.qBy[it.id]
  const t=h?h.topics[ix]:q.t
  const flag=e.flags[side][i],status={right:'Acierto',wrong:'Fallo',blank:'En blanco',spare:'Reserva sin puntuar',void:'Anulada'}
  const prompt=atExam(cfg,side,i),chosen=row.chosen,key=row.key
  const result=chosen<0?'En blanco':letters[chosen]
  const lesson=t!=='X0'?link('Estudiar '+tid(t),'tema',t,'BookOpen'):''
  const src=h?`<div class="row">${external('Original · pág. '+h.pg[ix],questionSource(h,e.paper,ix),'link')}${external('Plantilla definitiva',h.k.url,'link')}</div>`:''
  return `<article class="reviewrow">
  <div class="row mb8"><b>${sideName(side)} · ${prompt}</b>${tag(status[row.state],row.state==='wrong'?'rose':row.state==='right'?'tint':'sand')}${flag?tag('Señalada','sand','Flag'):''}${tag(topicLabel(t))}</div>
  ${it.previous?'<p class="dim mb8">Resultado de una edición anterior. Se conserva la letra original. El enunciado y la explicación siguientes pertenecen a la revisión actual.</p>':''}
  ${q?`<p class="pre"><b>${esc(q.q)}</b></p>`:''}
  <p>Tu respuesta · ${result}${q&&!it.previous&&chosen>=0?' · '+esc(q.a[it.order[chosen]]):''}</p>
  ${row.state==='void'?'<p class="hint">No puntúa. La corrección recurre a la siguiente reserva válida si procede.</p>':`<p class="good"><b>Clave ${letters[key]}${it.previous?' · Solución actual · '+esc(q.a[0]):q?' · '+esc(q.a[0]):' · INAP'}</b></p>`}
  ${q?`<p class="pre">${esc(q.why)}</p>${citation(q)}`:src}
  ${h?ctx.paperNote(h,ix):''}
  ${retriable&&ctx.p.archive[retriable]&&!ctx.p.archive[retriable].parked?`<div class="row mt12">${btn('Volver a resolver','retryOfficial',retriable,'small soft','Repeat2',ctx.arg)}${tag(ctx.paperProgress(ctx.p.archive[retriable]))}</div>`:''}
  <div class="between wrap mt8">${lesson}${q?markTools(q):row.scored&&t!=='X0'?link('Anotar el motivo','note','t'+t,'PencilLine'):''}</div>
  ${q&&!it.previous&&row.scored&&row.state!=='right'?causeView(q.id):''}${q?noteAt(q.id):''}
  </article>`
 }
 function scoreExplanation(e,parts,h){
  const t=parts.T,b=parts[e.route]
  if(!b)return '<div class="note rose">No se eligió supuesto. La segunda parte queda sin corregir. En el examen real es eliminatoria.</div>'
  if(h){
   const weighted=h.cut.length===1
   const txt=weighted?'Resultado histórico ponderado de '+num(t.raw+4*b.raw)+' sobre 160. El mínimo general publicado en esa ocasión fue de '+num(h.cut[0])+'.':'Mínimos del sistema general publicados entonces, '+num(h.cut[0])+' y '+num(h.cut[1])+'.'
   return `<div class="note"><b>Comparación histórica</b><p class="mt8">${txt} ${esc(h.years)} Las respuestas se corrigen con la clave de su convocatoria. Comprueba los contenidos sujetos a cambios.</p>${paperSources(h)}</div>`
  }
  return `<div class="note"><b>Cómo leer el resultado</b><p>En cada parte restamos un tercio por error. ${t?'La CPS fija cada mínimo directo. Con 80 y 20 preguntas los mínimos no pueden quedar por debajo de 24 y 6. Cada uno se convierte en 25 de 50 puntos.':'Aquí solo se ha practicado el supuesto. En el ejercicio oficial también tendrás que superar la primera parte.'} Las metas del plan son personales. No calculamos una nota oficial ni una probabilidad de plaza.</p>${link('Consultar las reglas','go','convocatoria')}</div>`
 }
 function riskCard(e,parts,list){
  const risk=riskProfile(D,e,parts)
  if(!risk.answered&&!risk.flagged.total)return ''
  const f=risk.flagged,fAns=f.right+f.wrong
  const accPct=risk.accuracy!==null?Math.round(risk.accuracy*100):0
  const flagHint=!f.total?'':!fAns?'Dejaste todas las señaladas en blanco. Revisa qué alternativas podías descartar con fundamento.':f.net>0?'Responder las dudas señaladas aportó +'+num(f.net)+' netas en esta prueba.':f.net<0?'Responder las dudas señaladas restó '+num(Math.abs(f.net))+' netas. Explica por qué descartaste cada opción antes de cambiar de estrategia.':'Las dudas señaladas quedaron en equilibrio exacto (0,00 netas).'
  return `<section class="card mt" id="risk-analysis">
  ${sectionHead('Estrategia de respuesta y penalización',tag(risk.answered?accPct+' % sobre contestadas':'Solo blancos',risk.accuracy!==null&&risk.accuracy<0.5?'sand':'tint'))}
  <div class="split g16">
   <div>
    <p class="small"><b>Contestadas</b> ${risk.answered} (${quantity(risk.right,'acierto','aciertos')} · ${quantity(risk.wrong,'fallo','fallos')}) · <b>Blancos</b> ${risk.blank}</p>
    <p class="dim mt8">La penalización por fallos ha restado <b>${num(risk.penaltyCost)} netas</b>. Con descuento de −1/${D.cfg.penalty}, el equilibrio se produce al acertar el ${Math.round(risk.breakEven*100)} % de las contestadas. Por encima, el saldo es positivo. Cada parte tiene su propio mínimo y una sola prueba no basta para decidir qué riesgos asumir.</p>
    ${list.length>1?`<div class="row mt8 small">${concat(list,k=>{const p=risk.byPart[k];return tag(sideName(k)+': '+(p.answered?Math.round(p.accuracy*100)+'% acierto':'sin contestar'))})}</div>`:''}
   </div>
   <div>
    ${f.total?`<p class="small"><b>Preguntas señaladas con duda (${f.total})</b> ${quantity(f.right,'acierto','aciertos')}, ${quantity(f.wrong,'fallo','fallos')}, ${quantity(f.blank,'blanco','blancos')} · saldo <b>${f.net>0?'+':''}${num(f.net)} netas</b>.</p><p class="dim mt8">${esc(flagHint)}</p>`:
    `<p class="small"><b>Dudas señaladas</b> ninguna en esta prueba.</p><p class="dim mt8">Usa la bandera (o la tecla M) en el próximo simulacro para medir si arriesgar en tus dudas suma o resta puntos netos.</p>`}
   </div>
  </div></section>`
 }
 views.result=()=>{
  const e=ctx.p.log[+ctx.arg]
  if(!e)return heading('Revisión')+empty('El detalle de la prueba ya no está disponible.',link('Ir al historial','go','progreso'))
  const h=historical(e.paper),parts=gradeExam(D,e)
  const list=Object.keys(parts).sort((a,b)=>a==='T'?-1:b==='T'?1:0)
  const filter=ctx.filters.score||'errors',rows=[]
  let flagged=0
  for(const k of list){
   const part=parts[k]
   part.rows.forEach((v,i)=>{
    const notice=h&&paperComment(D,h,part.offset+i)?.notice
    if(notice)flagged++
    if(ctx.filters.only){
      const key=h?h.topics[part.offset+i]:ctx.qBy[e.parts[k][i].id].t
      if(ctx.filters.only.topic!==key||ctx.filters.only.side!==k)return
    }
    if(filter==='all'||filter==='notices'&&notice||filter==='errors'&&v.scored&&v.state!=='right'||filter==='flags'&&e.flags[k][i]||filter==='res'&&(v.reserve||v.state==='void')||filter===k)rows.push(reviewExamRow(e,k,v,i,part))
   })
  }
  return heading('Resultados',e.name+' · '+itime(e.spent)+' · '+prettyDay(dayOf(e.start))+(e.custom?' · entrenamiento con tiempo adaptado':''),`<div class="row no-print">${btn('Imprimir informe','printPage','','','Printer')}${btn('Otra prueba','go','simulacros','','RotateCcw')}</div>`)+`
  ${e.timedOut?'<p class="note sand mb">Se agotó el tiempo. Se ha corregido lo que estaba marcado.</p>':''}
  <div class="row mb12">${tag(h?'Plantilla definitiva del INAP':'Simulación didáctica',h?'sky':'tint','FileCheck2')}${tag(e.first?'Sin intentos previos registrados':'Contiene material ya practicado','sand')}</div>
  <div class="${list.length>1?'split':'grid'} mb">${concat(list,k=>rawCard(k,parts[k],h))}</div>
  ${h&&ctx.localBook?.id!==e.paper?`<details class="card mb"><summary>Volver a vincular el PDF local para revisar las preguntas</summary>${importPaper(e.paper)}</details>`:''}
  ${readFloor(e,parts)}${scoreExplanation(e,parts,h)}${riskCard(e,parts,list)}${feedbackMap(e,parts,list)}
  <div class="row mt">${h&&Object.values(ctx.p.stats).some(n=>n>0)?btn('Reforzar temas con fallos','start','recent','main','Repeat2'):btn('Ver cuaderno','go','cuaderno','main','NotebookPen')}${link('Historial de pruebas','go','progreso','History')}</div>
  <section class="card mt" id="exam-review"><div class="between wrap mb12"><h2>Revisión</h2>${tag(quantity(rows.length,'pregunta','preguntas'))}</div>
  ${!h&&e.route?`<details class="note mb12"><summary>Volver a leer el caso</summary>${contextText(e,e.route)}</details>`:''}
  <div class="row mb12">${concat([['errors','Fallos y blancos'],['flags','Señaladas'],['res','Reservas y anuladas'],...(flagged?[['notices','Cambios y matices · '+flagged]]:[]),...list.map(k=>[k,sideName(k)]),['all','Todas']],([k,t])=>chip(t,'scoreFilter',k,filter===k))}</div>
  ${filter==='notices'?'<p class="hint mb">Lee también los matices de los aciertos y de las reservas. Se mantiene la plantilla definitiva de la convocatoria. Los avisos son una valoración editorial de Faro.</p>':''}
  ${ctx.filters.only?`<p class="note mb">Solo ${esc(topicLabel(ctx.filters.only.topic))} · ${sideName(ctx.filters.only.side)} ${link('Quitar filtro','scoreFilter','errors','X')}</p>`:''}
  ${rows.join('')||empty('Esta selección no tiene preguntas. Prueba otro filtro.')}
  </section>`
 }
 actions.scoreFilter=k=>{ctx.filters.only=null;ctx.filters.score=k;render();get('exam-review')?.scrollIntoView()}
}
