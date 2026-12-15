import {validAudit} from '../../../src/respaldo.mjs'
import {topicMastery} from '../../../src/motor.mjs'
import {transformedScore} from '../balance.mjs'

export function fuentes(ctx){
 const {
  D,actionCard,actions,allData,bar,btn,cfg,chip,concat,esc,external,get,go,heading,link,num,paperSources,render,roman,save,select,
  sourceList,tag,tick,topicIds,topicLabel,topicsOptions,
  views
 }=ctx
 const portal={cupo:'Nota de la CPS · Incapacidad permanente y cupo de discapacidad',sede:'Sede del INAP · novedades',boe:'BOE de la convocatoria',anexo:'Anexo V del INAP',codigo:'Código TAI del BOE',pag:'Punto de Acceso General',ips:'Inscripción en IPS',guide:'Guía de inscripción del INAP',boe25:'Convocatoria de 2025',inap:'Procesos del INAP'}
 const special=k=>external(portal[k],D.sources[k])
 const busyLinks=()=>`<div class="stack tight">${concat(['sede','boe','anexo','pag','guide','cupo','codigo','boe25'],k=>`<div>${special(k)}</div>`)}</div>`
 const returnLink=()=>`<div class="mb12">${link('Fuentes y método','go','fuentes','ChevronLeft')}</div>`
 const trail=v=>Object.hasOwn(portal,v)?special(v):Object.hasOwn(D.refs,v)?external(D.refs[v].label,D.refs[v].url):''
 function auditView(){
  const audit=ctx.p.audit
  if(!audit)return '<p class="hint">Aún no has cargado una revisión posterior.</p>'
  const changed=audit.items.filter(x=>x.result==='cambio'),unknown=audit.items.filter(x=>x.result==='error')
  return `<div class="note ${changed.length||unknown.length?'sand':'tint'}">
  <b>Revisión de ${esc(audit.when.slice(0,10))}</b>
  <p>${changed.length} cambios posibles · ${unknown.length} sin comprobar · ${audit.items.length-changed.length-unknown.length} sin diferencias detectadas.</p>
  ${changed.length?`<h4 class="mt12">Conviene revisar</h4>${concat(changed,x=>`<div class="mt8">${trail(x.id)}</div>`)}` :''}
  ${unknown.length?`<details><summary>Comprobaciones incompletas</summary>${concat(unknown,x=>`<div>${trail(x.id)}</div>`)}</details>`:''}</div>`
 }
 function readAudit(s){
  let obj
  try{obj=JSON.parse(s.replace(/^\uFEFF/,''))}catch{throw Error('Se esperaba el informe JSON de la utilidad de fuentes.')}
  if(obj?.type!=='faro-audit-1'||obj.pack!==cfg.id||obj.reviewed!==cfg.reviewed||!validAudit(D,obj))throw Error('El archivo no corresponde a una revisión de fuentes de esta convocatoria.')
  if(ctx.p.audit&&Date.parse(ctx.p.audit.when)>Date.parse(obj.when))throw Error('Ya tienes un informe más reciente en este perfil.')
  ctx.p.audit={when:obj.when,items:obj.items.map(({id,result})=>({id,result}))}
  save();go('fuentes');get('monitor')?.scrollIntoView()
 }
 views.fuentes=()=>heading('Fuentes y método','Revisión editorial del 15 de diciembre de 2026 · TAI, ingreso libre.')+`
  <div class="split mb">
  ${actionCard('Convocatoria y trámites','Plazo de inscripción, plazas, reglas y novedades del anexo V.','FileCheck2','go','convocatoria','','Consultar')}
  ${actionCard('Exámenes anteriores','Qué cambió en la corrección y qué se pregunta en cada bloque.','History','go','historia','sky','Ver análisis')}
  ${actionCard('Biblioteca por tema','Normas consolidadas, estándares, manuales y documentación técnica.','Library','go','catalogo','sand','Abrir biblioteca')}
  ${actionCard('Cómo estudia Faro','Reglas del plan, límites del sistema y evidencia de aprendizaje.','Brain','go','metodo','','Ver evidencia')}
  </div>
  <div class="workgrid"><section id="monitor" class="card stack g16"><h2>Vigencia de las fuentes</h2>${auditView()}
  <p>Según la base 11.1 se aplica la legislación vigente el día del ejercicio. Consulta el INAP al menos una vez por semana y antes de cada simulacro importante.</p>
  <ol class="hint"><li>En Windows ejecuta <b>Comprobar fuentes.cmd</b> junto al archivo HTML. Necesita conexión y Node.js. Solo consulta direcciones públicas incluidas en la utilidad.</li>
  <li>Importa el archivo <b>Faro-revision.json</b> que genera. Se señalarán posibles cambios en las fuentes vigiladas y en las guías relacionadas.</li>
  <li>Abre cada fuente señalada, contrasta su fecha de aplicación y aparta con la bandera las preguntas afectadas hasta verificar la regla.</li></ol>
  <p class="dim">La utilidad compara ${D.watched.length} fuentes. Los textos consolidados del BOE se contrastan por fecha de actualización. Para el INAP, las bases y los recursos técnicos se comparan huellas de contenido. Se sobrescribe el informe anterior en la misma carpeta. Puede advertir cambios de presentación y pasar por alto otros. Un fallo de conexión queda sin comprobar. Nunca modifica por sí sola el contenido. Para la UE, revisa además la última consolidación en EUR-Lex y la tramitación de medidas nacionales.</p>
  <div class="row">${btn('Importar revisión','loadAudit','','main','Upload')}${external('Mi BOE','https://www.boe.es/mi_boe/','link')}</div></section>
  <aside class="card"><h2 class="mb">Accesos oficiales</h2>${busyLinks()}<hr><p class="hint">El BOE y las publicaciones de la CPS contienen las reglas. Las guías, ejercicios, asignación de temas y metas de Faro son material independiente. Los originales se consultan en el INAP.</p></aside></div>`
 const stepsIPS={req:'He comprobado requisitos, turno, provincia y adaptaciones.',ips:'He registrado la solicitud y conservado el justificante de IPS.',lists:'He verificado mi inclusión en las listas provisionales y la subsanación, si procede.',site:'He comprobado las listas definitivas, la fecha, la hora y mi sede.'}
 function renderSimValues(minT,rawT,minP,rawP){
  if(![minT,minP,rawT,rawP].every(Number.isFinite)||minT<24||minT>=80||minP<6||minP>=20||rawT< -80/3||rawT>80||rawP< -20/3||rawP>20)return '<p class="note sand mt12">Completa las cuatro cifras. Los mínimos deben estar entre el 30 % y menos del 100 % del máximo. Comprueba también las directas introducidas.</p>'
  const t=transformedScore(rawT,80,minT),p=transformedScore(rawP,20,minP)
  const ratio=p.perPoint/t.perPoint
  const total=t.pass&&p.pass?t.score+p.score:0
  return `<div class="split g12 mt12">
   <div class="note ${t.pass?'tint':'sand'}"><b>Teoría (/50)</b><div class="metric mt8">${t.pass?num(t.score):'No apto'}</div><p class="dim mt8">${t.pass?'Supera el mínimo hipotético ('+num(t.min)+'). +'+num(t.perPoint)+' pts/neta.':'Por debajo del mínimo hipotético ('+num(t.min)+'). Con estas bases no se corrige el práctico.'}</p></div>
   <div class="note ${t.pass&&p.pass?'tint':'sand'}"><b>Práctico (/50)</b><div class="metric mt8">${!t.pass?'Sin corregir':p.pass?num(p.score):'No apto'}</div><p class="dim mt8">${!t.pass?'Requiere superar primero la teoría.':p.pass?'Supera el mínimo hipotético ('+num(p.min)+'). +'+num(p.perPoint)+' pts/neta.':'Por debajo del mínimo hipotético ('+num(p.min)+').'}</p></div>
  </div>
  <div class="note mt12"><b>Total hipotético · ${t.pass&&p.pass?num(total)+' / 100 puntos':'No supera ambas partes'}</b><p class="dim mt8">En el tramo superior a ambos mínimos y con esta hipótesis, 1 neta adicional en el práctico equivale a <b>${num(ratio)} netas</b> en teoría. La CPS establece los mínimos y la transformación aplicables.</p></div>`
 }
 function scoreSimulator(){
  const defRawT=48,defRawP=12
  const defMinT=ctx.p===ctx.simOwner&&ctx.simState?ctx.simState.minT:40,defMinP=ctx.p===ctx.simOwner&&ctx.simState?ctx.simState.minP:10
  const rT=ctx.p===ctx.simOwner&&ctx.simState?ctx.simState.rawT:defRawT,rP=ctx.p===ctx.simOwner&&ctx.simState?ctx.simState.rawP:defRawP
  return `<section class="card" id="score-sim"><div class="between wrap mb8"><h2>Simulador de nota transformada (hipótesis)</h2>${tag('Estimación de Faro','sky')}</div>
  <p class="hint mb12">El anexo V fija los extremos. Cada mínimo equivale a 25 puntos y el máximo a 50. Para explorar escenarios, Faro supone una relación lineal entre esos dos puntos. La fórmula intermedia y las cifras iniciales son ejemplos didácticos. No predicen el corte ni la calificación oficial.</p>
  <div class="split g12">
   <label class="field">Mínimo hipotético teoría (24 a menos de 80)<input type="number" id="simMinT" min="24" max="80" step="any" value="${defMinT}"></label>
   <label class="field">Tu directa de teoría (máximo 80)<input type="number" id="simRawT" max="80" step="any" value="${rT}"></label>
   <label class="field">Mínimo hipotético práctico (6 a menos de 20)<input type="number" id="simMinP" min="6" max="20" step="any" value="${defMinP}"></label>
   <label class="field">Tu directa de práctico (máximo 20)<input type="number" id="simRawP" max="20" step="any" value="${rP}"></label>
  </div>
  <div id="simOutput" aria-live="polite">${renderSimValues(defMinT,rT,defMinP,rP)}</div></section>`
 }
 document.addEventListener('input',e=>{
  if(!['simMinT','simRawT','simMinP','simRawP'].includes(e.target.id))return
  const [minT,rawT,minP,rawP]=['simMinT','simRawT','simMinP','simRawP'].map(id=>get(id).valueAsNumber)
  if([minT,rawT,minP,rawP].every(Number.isFinite)){
   ctx.simOwner=ctx.p;ctx.simState={minT,rawT,minP,rawP}
  }
  const box=get('simOutput')
  if(box)box.innerHTML=renderSimValues(minT,rawT,minP,rawP)
 })
 views.convocatoria=()=>returnLink()+heading('TAI · Ingreso libre 2026',cfg.name,external('Abrir la sede del INAP',D.sources.sede,'btn main'),'C1 · código 1188')+`
  <div class="workgrid"><div class="stack">
  <section class="card"><div class="eyebrow mb8">Inscripción</div><h2>Del 27 de noviembre al 29 de diciembre de 2026</h2>
  <p class="mt12">Ambos incluidos. Es el plazo de solicitudes. En la ficha específica revisada el 15/12/2026 no figura aún un día de examen. Comprueba el cronograma orientativo y la resolución provisional de admitidos conforme a las bases 7.2 y 5.1.</p>
  <div class="row mt12">${external('Ir a IPS',D.sources.ips,'btn main')}${special('guide')}</div><hr>
  <div class="note sand mb"><b>Nota de la CPS del 14 de diciembre de 2026</b><p class="mt8">Para el cupo de discapacidad se exige el reconocimiento autonómico de un grado del 33 % o superior. La pensión por incapacidad permanente, por sí sola, no lo acredita a estos efectos. La nota aclara la exención de la tasa y cómo subsanar si se figura entre las personas excluidas por este motivo con los códigos F, F1 o F5.</p><div class="mt8">${special('cupo')}</div></div>
  <h3>1.103 plazas de ingreso libre</h3><div class="scroll mt12" tabindex="0" role="region" aria-label="Plazas por oferta y turno"><table><thead><tr><th>OEP</th><th>General</th><th>Discapacidad</th><th>Total</th></tr></thead><tbody>${concat([['2024',0,31,31],['2025',0,72,72],['2026',920,80,'1.000'],['Total',920,183,'1.103']],row=>`<tr>${concat(row,x=>`<td>${x}</td>`)}</tr>`)}</tbody></table></div>
  <p class="hint mt12">Cuerpo funcionario del subgrupo C1. En las bases se identifica por 1188. Convoca la Secretaría de Estado de Función Pública. La Comisión Permanente de Selección realiza el proceso con apoyo del INAP. La reserva corresponde a un grado de discapacidad de al menos el 33 %.</p>
  <details class="mt12"><summary>Requisitos y solicitud</summary><p>Comprueba en la base 3 la nacionalidad y sus supuestos, tener al menos 16 años sin superar la edad de jubilación forzosa, capacidad, habilitación y el título de Bachiller o Técnico, o equivalencia admitida. Deben cumplirse al cierre y mantenerse hasta la toma de posesión. Revisa las condiciones de títulos extranjeros y de las adaptaciones.</p>
  <p class="mt8">Inscripción electrónica en IPS según la base 4 y anexo XII. Tasa de libre de 15,57 €, reducida de 7,79 € para familia numerosa general. Comprueba exenciones y documentación. Completa el registro y guarda el justificante, también cuando haya pago. Revisa la publicación de admitidos y el plazo de subsanación.</p></details></section>
  <section class="card lesson"><h2 class="mb">Un ejercicio de 120 minutos</h2>
  <section><h3>Dos partes eliminatorias</h3><p>La teoría comprende hasta 80 preguntas de los 34 temas. En el práctico se elige exactamente uno de dos supuestos, II + III o II + IV, con 20 preguntas. Cada parte puede tener cinco reservas por orden. Hay una sola respuesta válida por pregunta. El ejercicio se realiza conjuntamente. Cuatro opciones por pregunta es el modelo de práctica basado en la experiencia reciente.</p></section>
  <section><h3>Evita perder el práctico</h3><p>Sin una única marca válida del supuesto no se corrige la segunda parte. Atiende al anexo XI y al reverso de la hoja real. Las marcas de respuesta no válidas se consideran no contestadas.</p></section>
  <section><h3>Directas y calificaciones</h3><p>Cuenta aciertos menos errores divididos entre tres por separado en cada parte. Los blancos valen cero. Ocupan el lugar de las anuladas las reservas válidas por orden. Para evaluar el práctico hay que alcanzar el mínimo directo de la primera parte.</p>
  <p class="mt8">La CPS fija cada mínimo directo, que no puede ser inferior al 30 % del máximo. Si hay 80 y 20, los límites inferiores son 24 y 6. El mínimo que se establezca para cada parte equivale a 25 puntos transformados y el máximo a 50. Hacen falta 25 en cada parte y la posición final depende de las plazas. No se conoce aquí el baremo futuro.</p></section>
  <section><h3>Orden de desempate</h3><p>Mayor directa práctica, más aciertos prácticos, más aciertos teóricos, menos errores prácticos y menos errores teóricos. Si persiste el empate rigen las bases 8.1 y 8.2.</p></section>
  <section><h3>Decisión bajo incertidumbre</h3><p>En el modelo de cuatro alternativas, el valor esperado de contestar es p − (1 − p) / 3. Con una probabilidad de acierto del 25 % vale cero. Si descartas una opción con fundamento y las tres restantes son equiprobables, vale 1/9. Esta cuenta orienta la puntuación esperada y no garantiza superar un corte. Protege el tiempo del práctico y revisa las reservas.</p></section></section>
  ${scoreSimulator()}
  </div><aside class="stack"><section class="card"><h2>Mi lista de control</h2>
  <p class="dim mt8 mb">Solo se guarda en tu perfil. Marcar una casilla no realiza el trámite.</p>
  <div class="stack g16">${concat(Object.entries(stepsIPS),([id,label])=>tick('ips-'+id,label,!!ctx.p.check[id]))}</div></section>
  <section class="card"><h3 class="mb">Fuentes de la convocatoria</h3>${busyLinks()}</section>
  <section class="card"><h3 class="mb8">Novedades frente a 2025</h3><p class="hint">El bloque II entra en ambos supuestos. Se explicitan IA y su marco europeo, BI y OLAP, videoconferencia, guías 800, integración continua y nube. Estudia las cuatro áreas para la primera parte.</p>${link('Ver temario','go','temario')}</section></aside></div>`
 document.addEventListener('change',e=>{if(e.target.name?.startsWith('ips-')){ctx.p.check[e.target.name.slice(4)]=e.target.checked;save()}})
 actions.histBlock=b=>{ctx.filters.histBlock=b;render()}
 views.historia=()=>{
  const games=Object.values(D.papers).filter(h=>!h.map)
  const counts=Object.fromEntries(topicIds.map(id=>[id,{id,t:0,p:0}]))
  for(const h of games){
   h.topics.forEach((t,i)=>{
    if(!counts[t]||h.key[i]==='X')return
    if(i<85)counts[t].t++;else counts[t].p++
   })
  }
  const mastery=topicMastery(allData(),ctx.p)
  const new26=new Set(['17','18','22','26','39','43'])
  const mText={solid:['Consolidado','tint'],progress:['En práctica','sky'],risk:['Con fallos','sand'],untouched:['Sin explorar','']}
  const hb=ctx.filters.histBlock||''
  const rows=Object.values(counts)
   .map(v=>({...v,tot:v.t+v.p}))
   .filter(v=>!hb||D.topics[v.id].block===hb)
   .sort((a,b)=>b.tot-a.tot||D.topics[a.id].order-D.topics[b.id].order)
  const peak=Math.max(1,...Object.values(counts).map(v=>v.t+v.p))
  return returnLink()+heading('Qué enseñan los exámenes','Análisis propio de los originales y plantillas definitivas disponibles en la sede del INAP.',btn('Ir al archivo','go','simulacros','main','History'))+`
  <section class="card">
  <h2>Distribución de las 80 principales</h2>
  <p class="hint mt8">Una etiqueta por posición. Incluye las anuladas originales y excluye las reservas. A y B son permutaciones en 2024 y 2025. El extraordinario es una prueba diferente de la misma convocatoria.</p>
  <div class="scroll mt" tabindex="0" role="region" aria-label="Distribución de preguntas"><table><thead><tr><th>Cuadernillo</th><th>I</th><th>II</th><th>III</th><th>IV</th><th>Otro</th></tr></thead>
  <tbody>${concat(games,h=>`<tr><td>${external(h.title,h.q.url)}</td>${concat(['1','2','3','4','X'],k=>`<td>${h.topics.slice(0,80).filter(t=>t.startsWith(k)).length}</td>`)}</tr>`)}</tbody></table></div>
  <p class="hint mt12">En total se etiquetaron 675 posiciones de cinco juegos incluyendo las dos opciones y reservas. Se asignó el concepto principal, aunque algunos ítems admiten varios. «Otro» recoge un plan histórico de Gobierno Abierto. No hay un reparto oficial por temas ni datos individuales de dificultad.</p>
  <hr><h2>Cómo convertirlo en práctica</h2>
  <div class="split mt"><div><h3>Bloques II y III</h3><p class="mt8">En el ordinario de 2025 hubo que relacionar restricciones y consultas con código de aplicación, plataformas, web y accesibilidad. Practica leer un esquema, seguir cambios en datos y detectar errores semánticos entre cuatro fragmentos parecidos.</p></div><div><h3>Bloques II y IV</h3><p class="mt8">En el mismo examen se combinaron prefijos, servicios en sistemas concretos, operaciones con contenedores, copias y administración de dominio. Practica la diferencia entre configurar, arrancar, comprobar y recuperar.</p></div></div>
  <p class="note sand mt">Aquellos supuestos correspondían a III o IV. Desde la convocatoria 2026 se incluye II en ambos itinerarios. Que un tema nuevo tenga pocos antecedentes no reduce su importancia.</p></section>
  <section class="card mt" id="hist-topics">
  <div class="between wrap mb8"><h2>Peso histórico por tema (2021–2025)</h2>${tag('663 posiciones válidas','tint')}</div>
  <p class="hint mb12">Frecuencia acumulada en los cinco procesos base (excluidas anuladas), cruzada con tu estado actual de dominio. Los temas señalados como <b>Novedad 2026</b> se han ampliado en el Anexo V vigente y pueden cobrar mucho más peso que en convocatorias previas.</p>
  <div class="row mb12">${chip('Todos','histBlock','',!hb)}${concat(roman,(x,i)=>chip('Bloque '+x,'histBlock',String(i+1),hb===String(i+1)))}</div>
  <div class="scroll" tabindex="0" role="region" aria-label="Frecuencia histórica por tema"><table><thead><tr><th>Tema</th><th>Teoría</th><th>Práctico</th><th>Total</th><th>Tu dominio</th></tr></thead><tbody>
  ${concat(rows,r=>{
   const st=mText[mastery[r.id]?.state||'untouched']
   return `<tr><td><div class="row g6">${link(topicLabel(r.id),'tema',r.id)}${new26.has(r.id)?tag('Novedad 2026','sky'):''}</div></td><td>${r.t}</td><td>${r.p}</td><td style="min-width:110px"><b>${r.tot}</b>${bar(r.tot,peak)}</td><td>${tag(st[0],st[1])}</td></tr>`
  })}</tbody></table></div></section>
  <section class="card mt"><h2 class="mb">Los cortes no son intercambiables</h2>
  ${concat(games.filter(h=>h!==D.papers['25E']),h=>`<div class="reviewrow"><h3>${esc(h.title)} · ${h.cut.map(x=>num(x)).join(' y ')} ${h.cut.length===1?'sobre 160':'por partes'}</h3><p class="hint">${esc(h.years)} ${h.cut.length===1?'El cálculo fue teoría más cuatro veces la directa del caso.':''}</p>${paperSources(h)}</div>`)}
  <p class="dim">Cifras de acceso general. Son referencias históricas. Las fuentes y etiquetas por pregunta también están disponibles en cada tema.</p></section>`
 }
 views.metodo=()=>returnLink()+heading('Cómo estudiar con Faro','La evidencia orienta el método. Los intervalos, el reparto de tiempo y las metas son decisiones de diseño que puedes contrastar con tus resultados.')+`
  <div class="workgrid"><div class="card lesson">
  <section><h2 class="mb8">Una sesión de 25 minutos</h2><p>Usa cinco minutos para intentar recordar lo pendiente sin apuntes. Dedica unos doce a problemas o conceptos nuevos y los últimos ocho a explicar errores y escribir una regla reutilizable. Es un punto de partida. En días difíciles elige cinco preguntas. La prueba completa necesita su propio bloque de 120 minutos.</p></section>
  <section><h3>Qué decide el plan</h3><p>El diagnóstico usa tres preguntas por bloque cuando hay suficientes. El plan da prioridad a vencidos, errores seguros, temas poco practicados y tu ruta, sin abandonar las demás. Reserva huecos a material nuevo. El ritmo por tema suaviza la estimación de duración. Los primeros intentos y los resultados de exámenes ayudan a elegir temas.</p></section>
  <section><h3>Lo que cuenta como recuerdo</h3><p>Un fallo o acierto al azar vuelve al día siguiente. Un acierto inicia una espera de un día. Después, a igualdad de condiciones, un recuerdo seguro programa 3, 7 y 17 días sucesivos de intervalo. Con dudas el crecimiento es más lento. El tope es 60 días y la fecha personal puede acortar la espera. Repetir antes de tiempo no eleva la secuencia.</p>
  <p class="mt8">Afianzada significa al menos tres éxitos programados, un intervalo de siete días o más y ningún error abierto ni repaso vencido. Es un indicador de práctica. Las tarjetas se autoevalúan. Los fallos preguntados de nuevo solo se cierran con un acierto posterior al vencer el repaso, sin marcar azar.</p></section>
  <section><h3>Planificar por semanas</h3><p>Distribuye teoría y casos desde la primera semana. Prueba las dos rutas, compara tiempos y errores en material nuevo y decide qué reforzar. Cada semana revisa los temas intactos y las fuentes. Guarda el ordinario más reciente para una medición independiente. En la recta final ensaya con hoja de respuestas y sin pausas.</p></section>
  </div><aside class="card"><h3>Reglas de lectura</h3><p class="hint mt12">Los metaanálisis agrupan poblaciones y tareas distintas. Ninguno mide la eficacia de Faro en TAI. Contrasta cada semana el recuerdo vencido, las netas en ejercicios nuevos y el patrón de errores. Si aciertas al repetir pero fallas en supuestos nuevos, añade práctica de aplicación.</p>${link('Ajustar el plan','go','ajustes')}</aside></div>
  <section class="card mt"><h2 class="mb12">Evidencia y límites</h2>${concat(D.evidence,([title,study,url,ex])=>`<details class="reviewrow"><summary>${esc(title)}</summary><p>${esc(ex)}</p>${external(study,url)}</details>`)}</section>`
 views.catalogo=()=>{
  const t=ctx.filters.topic||'',theme=D.topics[t]
  const keys=theme?[...new Set(theme.refs.concat(D.bank.filter(q=>q.t===t&&q.src).flatMap(q=>q.src.split(' ')[0].split(','))))]:Object.keys(D.refs)
  return returnLink()+heading('Biblioteca de referencia','Textos normativos, estándares y documentación de apoyo. La selección es didáctica y contiene lecturas en inglés.')+`<div class="card"><div id="sourceFilter">${select('library','Filtrar por tema',{'':'Todas las referencias',...topicsOptions()},t)}</div>
  <div class="mt mb12">${tag(keys.length+' referencias','tint')} ${t?link('Volver a la guía','tema',t):''}</div>${sourceList(keys)}</div>`
 }
 document.addEventListener('change',e=>{if(e.target.name==='library'){ctx.filters.topic=e.target.value;render()}})
 Object.assign(ctx,{
  readAudit
 })
}
