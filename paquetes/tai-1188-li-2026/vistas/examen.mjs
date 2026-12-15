import {applyExam,atExam,examSet,remaining} from '../examen.mjs'
import {examTime} from '../balance.mjs'
import {dayOf} from '../../../src/motor.mjs'

export function examen(ctx){
 const {
  D,act,actions,btn,cfg,chip,choices,close,concat,confirmBox,continueExam,desk,dialog,empty,esc,
  external,field,forms,get,go,heading,ic,letters,link,num,readerActive,render,roman,save,sectionHead,
  select,submit,tag,tick,timeText,toast,
  views
 }=ctx
 ctx.selectedExam=null
 ctx.localBook=null
 const historical=id=>Object.hasOwn(D.papers,id)?D.papers[id]:null
 const caseList=()=>Object.values(D.cases)
 function paperSources(h){
  return `<div class="row small">${external('Cuestionario',h.q.url,'link')}${external('Plantilla definitiva',h.k.url,'link')}${external('Criterios',h.c.url,'link')}${external('Mínimos',h.p.url,'link')}</div>`
 }
 const seenPaper=h=>ctx.p.history.some(x=>x.paper&&D.papers[x.paper]?.base===h.base)
 views.simulacros=()=>{
  const route=ctx.filters.route||ctx.p.settings.route
  return heading('Simulacros','Practica la decisión de supuesto y el tiempo que comparten las dos partes.',link('Reglas y puntuación','go','convocatoria','CircleHelp'))+continueExam()+`
  <article class="card">
  <div class="between wrap mb12">${tag('Formato 2026 · Creación didáctica','tint','Target')}${tag('120 min','sand','Clock')}</div>
  <h2>Ejercicio completo</h2><p class="hint mt8">80 preguntas de teoría y 5 reservas. Elige un supuesto de 20 preguntas más 5 reservas entre II + III y II + IV. Tienes un solo reloj y la corrección se muestra al entregar.</p>
  <div class="row mt">${btn('Configurar simulacro','examIntro','full','main','Play')}${link('Ver historial','go','progreso','History')}</div>
  </article>
  <section class="mt32">${sectionHead('Supuestos de entrenamiento',tag('Material didáctico'))}
  <div class="row mb12">${chip('Ambas rutas','caseFilter','0',route==='0')}${concat(Object.entries(cfg.routes),([k,v])=>chip(v,'caseFilter',k,route===k))}</div>
  <div class="split">${concat(caseList().filter(c=>route==='0'||c.route===route),(c)=>{
     const seen=D.bank.filter(q=>q.cs===c.id&&(ctx.p.seen[q.id]||ctx.p.exposed?.[q.id])).length
     return `<article class="card action-card"><div class="between wrap w100">${tag(cfg.routes[c.route],c.route==='3'?'sky':'sand')}${seen?tag('Practicado'):c.hold?tag('Reservado','tint','Lock'):tag('Nuevo')}</div><h3>${esc(c.name)}</h3><p class="hint">${esc(c.intro)}</p>${link(c.hold&&!seen?'Usar caso reservado':'Resolver supuesto','examIntro',c.id,'ArrowRight')}</article>`
  })}</div>
  <p class="dim mt12">35 minutos es una propuesta para entrenar cada caso por separado. El tiempo oficial de 120 minutos corresponde al ejercicio completo. Se guarda un caso por ruta para el primer simulacro.</p></section>
  <section class="mt32">${sectionHead('Archivo del INAP',link('Análisis histórico','go','historia'))}
  <p class="hint mb">Siete cuadernillos y cinco juegos de preguntas. Puedes cargar el PDF local para verlo junto a las respuestas en un ordenador, abrirlo aparte o utilizar papel. Faro reproduce la hoja de práctica y corrige con la plantilla definitiva. La estructura y la normativa histórica pueden diferir de las actuales.</p>
  <div class="card">${concat(Object.entries(D.papers),([id,h])=>`<div class="reviewrow" style="border-top:0;border-bottom:1px solid var(--line)"><div class="between wrap">
  <div><h3>${esc(h.title)}</h3><p class="dim mt8">${esc(h.caption.join(' · '))}</p>${D.notes[h.base]?'<p class="small good mt8">Con explicaciones de Faro tras la entrega</p>':''}</div><div class="row">${seenPaper(h)?tag('Visto o equivalente','sand'):tag('Sin intentos','tint')}${btn('Practicar','examIntro',id,'small','ClipboardCheck')}</div></div>
  <details class="mt8"><summary class="small">Documentos oficiales y baremo</summary>${paperSources(h)}<p class="dim mt8">${esc(h.years)} Mínimos generales publicados · ${h.cut.map(x=>num(x)).join(' y ')}. ${external('Sede del proceso',h.site)}</p></details></div>`)}</div>
  <p class="dim mt12">Para un formato anterior con dos ejercicios separados, consulta la ${external('OEP 2018',D.sources.old)}. ${external('Primer ejercicio',D.sources.oldq)} · ${external('Soluciones',D.sources.oldk)} · ${external('Segundo ejercicio',D.sources.oldq2)} · ${external('Soluciones',D.sources.oldk2)}.</p></section>`
 }
 actions.caseFilter=r=>{ctx.filters.route=r;render()}
 function clearLocalBook(){if(ctx.localBook){URL.revokeObjectURL(ctx.localBook.url);ctx.localBook=null;ctx.embedded=true}}
 function importPaper(id){
  const h=historical(id),yr=h.title.match(/20\d{2}/)[0]
  const expected=yr+' - '+(id==='25E'?'Extraordinario':h.buddy?'Modelo '+id.slice(-1):'Unico')+' - Cuestionario.pdf'
  return `<label class="field mt12">Abrir cuestionario local en Faro<span class="dim">${esc(expected)}</span><input type="file" accept=".pdf,application/pdf" id="book" data-id="${esc(id)}"></label><p class="dim mt8" role="status" id="bookStatus">${ctx.localBook?.id===id?'PDF verificado para esta pestaña.':'Opcional. Busca el cuestionario en «Originales INAP» junto a Faro. Comprobamos su huella SHA-256 aquí y solo se conserva en esta pestaña. En una pantalla ancha se muestra al lado de las respuestas.'}</p>`
 }
 document.addEventListener('change',async ev=>{
  if(ev.target.id!=='book')return
  const id=ev.target.dataset.id,file=ev.target.files[0]
  if(!file)return
  try{
   if(file.size>15e6||!window.crypto?.subtle)throw Error('No se puede verificar este archivo en el navegador. Usa el enlace al original.')
   const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
   const hex=[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')
   if(D.papers[id].q.sha!==hex)throw Error('El archivo no coincide con esta versión del cuadernillo. Comprueba convocatoria, modelo y posibles sustituciones en el INAP.')
   if(!ev.target.isConnected)return
   clearLocalBook();ctx.localBook={id,url:URL.createObjectURL(new Blob([file],{type:'application/pdf'}))}
   get('bookStatus').innerHTML='PDF verificado. '+external('Abrir el cuadernillo local',ctx.localBook.url,'link')
   if(ctx.page==='exam'||ctx.page==='reintento'||ctx.page==='result')render()
  }catch(err){if(get('bookStatus'))get('bookStatus').textContent=err.message}
 })
 actions.examIntro=id=>{
  if(ctx.p.exam)return dialog('Ya tienes una prueba abierta',continueExam())
  const paper=historical(id),c=D.cases[id],minutes=c?35:cfg.minutes
  ctx.selectedExam=id
  if(ctx.localBook?.id!==id)clearLocalBook()
  const seen=c&&ctx.bank.some(q=>q.cs===id&&(ctx.p.seen[q.id]||ctx.p.exposed?.[q.id]))
  dialog(c?c.name:paper?paper.title:'Simulacro completo',`<form id="beginExam" class="stack g16">
  ${paper?`<div class="note"><b>Antes de arrancar el reloj</b><p class="mt8">Selecciona el cuestionario local, abre el PDF enlazado o imprímelo. Registra las letras sin consultar la plantilla. La corrección usa las reglas históricas.</p><div class="mt12">${external('Abrir PDF del INAP',paper.q.url,'btn main')}</div>${importPaper(id)}</div>
  ${paper.buddy?empty('Los modelos A y B del mismo año reordenan las mismas preguntas. '+(seenPaper(paper)?'Ya has trabajado esta prueba o su equivalente.':'Reserva uno de los dos para una medición independiente de otros años.')):''}`:
  c?`<p>${esc(c.intro)}</p><p class="dim">${esc(cfg.routes[c.route])} · 20 preguntas y 5 reservas · material didáctico.</p>${c.hold&&!seen?empty('Se reservó para un simulacro nuevo. Si lo abres ahora, el contenido ya te resultará conocido.'):''}`:`<p>Se priorizan preguntas inéditas de los cuatro bloques y se ofrecen dos casos para elegir uno. Practica también las reservas.</p><p class="hint">El reparto por bloques es orientativo. Cada error resta un tercio y los blancos no penalizan. Los mínimos de la CPS de 2026 no están fijados aquí.</p>`}
  ${select('timing','Reloj',{'normal':minutes+' minutos'+(c?' · propuesta':' · tiempo del ejercicio'),'free':'Sin límite · entrenamiento','custom':'Tiempo personalizado · entrenamiento'},'normal')}
  <div id="customTime" hidden>${field('minutes','Minutos personalizados',minutes,'type="number" min="1" max="480"')}</div>
  <p class="hint">Al iniciar una prueba con límite, el tiempo sigue corriendo aunque cierres la pestaña. Al agotarse se entrega lo marcado. Las soluciones se muestran al final.</p><div class="row">${submit('Empezar prueba','Timer')}${btn('Cancelar','close')}</div></form>`)
 }
 document.addEventListener('change',e=>{if(e.target.name==='timing')get('customTime').hidden=e.target.value!=='custom'})
 forms.beginExam=f=>{
  if(ctx.p.exam)return
  const paper=historical(ctx.selectedExam),c=D.cases[ctx.selectedExam]
  ctx.p.exam=examSet(D,ctx.p,{paper:paper?ctx.selectedExam:'',full:!c,route:c?.route||'',cs:c?.id||'',timed:f.timing!=='free',minutes:f.timing==='custom'?Math.max(1,Math.min(480,Number(f.minutes)||1)):c?35:cfg.minutes})
  ctx.p.exam.custom=f.timing!=='normal'
  save();go('exam');clockExam()
 }
 const paperOffset=k=>k==='T'?0:k==='3'?85:110
 const sideName=k=>k==='T'?'Teoría':k==='3'?'Supuesto I':'Supuesto II'
 const answerCount=(e,k)=>e.answers[k].filter(x=>x>=0).length
 const flaggedCount=(e,k)=>Object.values(e.flags[k]).filter(Boolean).length
 function contextText(e,k){
  if(e.paper)return `<p>${esc(D.papers[e.paper].caption[k==='3'?0:1])}</p>`
  const c=D.cases[e.cs[k]]
  return `<h3 class="mb8">${esc(c.name)}</h3><div class="context">${esc(c.context)}</div>`
 }
 function routePanel(e){
  return `<div class="stack"><p class="hint">Solo se corregirá el supuesto elegido. Si cambias de opción se borrarán las marcas del supuesto anterior. La teoría se conserva.</p>${concat(['3','4'],k=>`<div class="note"><div class="between wrap mb12"><b>${sideName(k)} · ${e.paper?'Bloque '+roman[+k-1]:cfg.routes[k]}</b>${e.route===k?tag('Elegido','tint','Check'):''}</div>${contextText(e,k)}<div class="mt12">${btn(e.route===k?'Volver al supuesto':'Elegir '+sideName(k).toLowerCase(),'route',k,'main','Check')}</div></div>`)}</div>`
 }
 actions.compare=()=>dialog('Elige un único supuesto',routePanel(ctx.p.exam),true)
 actions.route=k=>{
  const e=ctx.p.exam
  if(e.route&&e.route!==k&&(answerCount(e,e.route)||flaggedCount(e,e.route)||e.parts[e.route].some(it=>it.strikes?.length)))return confirmBox('¿Cambiar de supuesto?','Se perderán las respuestas y señales del supuesto anterior. La teoría se mantiene.','Cambiar','setRoute',k,'',true)
  actions.setRoute(k)
 }
 actions.setRoute=k=>{
  const e=ctx.p.exam
  examTime(e)
  if(e.route&&e.route!==k){e.answers[e.route].fill(-1);e.flags[e.route]={};for(const it of e.parts[e.route]){delete it.strikes;delete it.previous}}
  e.route=k;e.side=k;e.pos=0;ctx.filters.sheet='all';close();save();render(true)
 }
 actions.sheetFilter=v=>{ctx.filters.sheet=v;render()}
 function examMap(e){
  const k=e.side,n=e.parts[k].length,ans=answerCount(e,k),blanks=n-ans,flags=flaggedCount(e,k)
  const mode=ctx.filters.sheet||'all'
  const shown=e.parts[k].flatMap((_,i)=>{
   const v=e.answers[k][i],flag=!!e.flags[k][i]
   if(mode==='blank'&&v>=0)return []
   if(mode==='flag'&&!flag)return []
   return [{i,v,flag}]
  })
  return `<div class="between mb8"><h3>Hoja de respuestas</h3>${tag(ans+' / '+n)}</div>
  <div class="progress mb12" role="img" aria-label="${Math.round(ans*100/n)} % respondidas"><span style="width:${(ans*100/n).toFixed(1)}%"></span></div>
  <div class="row mb12 g6">${chip('Todas','sheetFilter','all',mode==='all')}${chip('Blancos · '+blanks,'sheetFilter','blank',mode==='blank')}${chip('Dudas · '+flags,'sheetFilter','flag',mode==='flag')}</div>
  ${shown.length?`<div class="choicesheet">${concat(shown,({i,v,flag})=>{
  const num=atExam(cfg,k,i)
  return `<button ${act('jump',i)} aria-label="Pregunta ${num}, ${v>=0?letters[v]:'sin respuesta'}${flag?', señalada':''}" class="sq ${e.pos===i?'here':''} ${v>=0?'done':''} ${flag?'flag':''}">${num}</button>`
  })}</div>`:`<p class="dim">No hay preguntas en «${mode==='blank'?'Blancos':'Dudas'}» en esta parte.</p>`}
  <p class="dim mt12">Casilla rellena · respondida<br>Punto naranja · revisar<br>R · reserva</p>
  ${e.end?'<p class="small mt8" id="paceInfo"></p>':''}
  <div class="row mt12">${btn('Siguiente blanco','examSkip','blank','small')}${btn('Siguiente duda','examSkip','flag','small')}</div>`
 }
 function examBlock(e){
  const k=e.side,i=e.pos,chosen=e.answers[k][i],it=e.parts[k][i],q=ctx.qBy[it.id],h=historical(e.paper),flag=e.flags[k][i],n=e.parts[k].length
  if(q){ctx.p.exposed??={};ctx.p.exposed[q.id]=true}
  const isR=i>=(k==='T'?cfg.countT:cfg.countP)
  const pg=h?h.pg[i+paperOffset(k)]:0
  const url=h&&(ctx.localBook?.id===e.paper?ctx.localBook.url:h.q.url),reading=readerActive(e)
  return `<section class="card">
  <div class="between wrap mb12"><h2>${isR?'Reserva ':'Pregunta '}${atExam(cfg,k,i)} <span class="dim">· ${sideName(k)}</span></h2>
  ${btn(flag?'Señalada':'Revisar después','flagExam','',flag?'small soft':'small','Flag')}</div>
  ${it.previous?`<div class="note sand mb12">Esta pregunta se ha revisado. Se conserva la letra ${letters[chosen]} de la edición anterior para la nota. Marca de nuevo la opción que corresponda al texto actual para incluirla en el repaso.</div>`:''}
  ${k!=='T'&&!h?`<details class="note mb" ${e.collapse?'':'open'} id="caseContext"><summary>Enunciado del caso</summary>${contextText(e,k)}</details>`:''}
  ${h?`<div class="note ${reading?'in-reader':''}"><p><b>Cuadernillo INAP · pág. ${pg}</b></p>${reading?'<p class="small">Si has movido el PDF, vuelve con el botón de pregunta del visor.</p>':`<p class="small mt8">Responde la pregunta ${atExam(cfg,k,i)} de ${sideName(k).toLowerCase()} en el documento original. Puedes trabajar con ambas ventanas en paralelo.</p>
  <div class="row mt12">${external(ctx.localBook?.id===e.paper?'Ver PDF local':'Ver PDF del INAP',url+'#page='+pg,'btn')}${ctx.localBook?.id===e.paper?(desk.matches?link('Mostrar visor','embed','on','BookOpen'):''):link('Usar copia local','addBook','','Paperclip')}</div>`}</div>
  <div class="row mt mb">${concat([...letters.slice(0,4)],(x,j)=>`<button class="option ans ${chosen===j?'active':''}" ${act('examPick',j)} aria-pressed="${chosen===j}">${x}</button>`)}</div>
  ${tick('autoNext','Avanzar tras marcar una letra',e.autoNext)}`:
  `<h3 class="stem mb">${esc(q.q)}</h3>${choices(q,it.order,it.previous?-1:chosen,false,'examPick',it.strikes)}`}
  <div class="row mt12">${link('Dejar en blanco','emptyExam','','Eraser')}<span class="dim">${it.previous?'Anterior · '+letters[chosen]:chosen<0?'Sin marcar':'Marcada la '+letters[chosen]}</span></div>
  <div class="between mt wrap">${btn('Anterior','examStep','-1','','ChevronLeft','',i===0)}${i<n-1?btn('Siguiente','examStep','1','main','ArrowRight'):k==='T'?btn(e.route?'Ir al supuesto':'Elegir supuesto',e.route?'examSide':'compare',e.route,'main','ArrowRight'):btn('Revisar entrega','sendExam','','main','ListChecks')}</div>
  </section>`
 }
 views.exam=()=>{
  const e=ctx.p.exam,k=e.side
  const timer=remaining(e)
  return `<div class="stickyhead between wrap">
  <div class="grow"><div class="eyebrow">${e.paper?'Original del INAP':'Simulación didáctica'}</div><h1 style="font-size:1.13rem">${esc(e.name)}</h1></div>
  <div class="inline-flex clock" id="clock">${ic('Timer')}${timer===null?'Sin límite':timeText(timer)}</div>
  ${btn('Entregar','sendExam','','main small')}</div>
  <div class="between wrap mb12">${e.mode==='case'?tag(cfg.routes[k],'tint'):`<div class="row">${chip('Teoría · '+answerCount(e,'T')+'/85','examSide','T',k==='T')}
  ${e.route?chip(sideName(e.route)+' · '+answerCount(e,e.route)+'/25','examSide',e.route,k===e.route):btn('Elegir supuesto','compare','','small soft','ListChecks')}
  ${e.route?link('Cambiar','compare','','Repeat2'):''}</div>`}
  ${link('Salir y guardar','leaveExam','','Save')}</div>
  <div class="grid-exam" data-scroll-pane><div>${examBlock(e)}<p class="dim mt12 desktop">A–D o 1–4 marcar · ←/→ navegar · M señalar · S siguiente blanco · 0 borrar · ? atajos</p></div><aside class="card side">${examMap(e)}</aside></div>`
 }
 actions.addBook=()=>dialog('PDF original',importPaper(ctx.p.exam.paper))
 actions.leaveExam=()=>confirmBox('¿Salir de la pantalla de examen?',ctx.p.exam.end?'Las respuestas se guardan y el reloj sigue corriendo. Se entregará lo marcado al vencer el plazo.':'La prueba quedará abierta para continuar.','Guardar y salir','go','hoy')
 actions.examSide=k=>{const e=ctx.p.exam;examTime(e);e.last??={};e.last[e.side]=e.pos;e.side=k;e.pos=e.last[k]||0;ctx.filters.sheet='all';save();render(true)}
 actions.jump=i=>{const e=ctx.p.exam;e.pos=+i;save();render(true)}
 actions.examStep=delta=>{const e=ctx.p.exam;actions.jump(Math.max(0,Math.min(e.pos+Number(delta),e.parts[e.side].length-1)))}
 actions.emptyExam=()=>{const e=ctx.p.exam;delete e.parts[e.side][e.pos].previous;e.answers[e.side][e.pos]=-1;save();render()}
 ctx.hooks.strikeChoice=(id,idx)=>{
  const e=ctx.p.exam
  if(ctx.page!=='exam'||!e||e.paper)return
  const entry=e.parts[e.side][e.pos]
  if(entry.id===id)return {entry,clear:()=>{
   if(e.answers[e.side][e.pos]===idx){e.answers[e.side][e.pos]=-1;delete entry.previous}
  }}
 }
 actions.examPick=i=>{
  const idx=+i
  if(!Number.isInteger(idx)||idx<0||idx>=4)return
  const e=ctx.p.exam,a=e.answers[e.side]
  const it=e.parts[e.side][e.pos]
  ctx.restoreChoice(it,idx)
  a[e.pos]=a[e.pos]===idx&&!it.previous?-1:idx
  delete it.previous
  if(e.autoNext&&a[e.pos]>=0&&e.pos<a.length-1)return actions.examStep(1)
  save();render()
 }
 actions.flagExam=()=>{const e=ctx.p.exam,f=e.flags[e.side];f[e.pos]=!f[e.pos];save();render()}
 actions.examSkip=kind=>{
  const e=ctx.p.exam,a=e.answers[e.side]
  for(let j=1;j<=a.length;j++){
   const i=(e.pos+j)%a.length
   if(kind==='blank'?a[i]===-1:e.flags[e.side][i])return actions.jump(i)
  }
  toast(kind==='blank'?'No quedan blancos en esta parte.':'No hay preguntas señaladas en esta parte.')
 }
 document.addEventListener('change',e=>{if(e.target.name==='autoNext'&&ctx.p.exam){ctx.p.exam.autoNext=e.target.checked;save()}})
 document.addEventListener('toggle',e=>{if(e.target.id==='caseContext'&&e.target.isConnected&&ctx.p.exam)ctx.p.exam.collapse=!e.target.open},true)
 actions.sendExam=()=>{
  const e=ctx.p.exam
  const rows=['T',e.route].filter(k=>k&&e.parts[k])
  dialog('Revisión de la entrega',`<div class="stack g16">${concat(rows,k=>{
   const n=k==='T'?80:20,a=e.answers[k],prior=e.parts[k].flatMap((it,i)=>it.previous?[atExam(cfg,k,i)]:[])
   return `<div class="note"><b>${sideName(k)}</b><p>${a.slice(0,n).filter(x=>x>=0).length} de ${n} principales · ${a.slice(n).filter(x=>x>=0).length} de 5 reservas · ${flaggedCount(e,k)} señaladas</p>${prior.length?`<p>Se conservan letras previas a la revisión en ${prior.join(', ')}. Puntuarán sin asociarse a las nuevas opciones.</p>`:''}</div>`
  })}${e.route?'':'<p class="note rose">No has marcado un supuesto. En el examen real la segunda parte quedaría sin corregir. Elige una de las dos opciones antes de entregar.</p>'}
  <div class="row">${btn('Volver','close')}${e.route?btn('Entregar y corregir','finishExam','','main','CheckCheck'):btn('Elegir supuesto','compare','','main','Check')}</div></div>`)
 }
 actions.finishExam=reason=>{
  const e=ctx.p.exam
  if(!e)return
  const now=Date.now(),spent=Math.max(0,Math.min(e.end||now,now)-e.start)
  if(reason==='time'||remaining(e,now)===0)e.timedOut=true
  examTime(e,now)
  applyExam(D,ctx.p,e,dayOf(Math.min(now,e.end||now)),spent)
  save();go('result','0')
 }
 function clockExam(){
  const e=ctx.p.exam
  if(!e||!e.end)return
  const time=remaining(e)
  if(!time){actions.finishExam('time');return}
  if(ctx.page==='exam'&&get('clock')){
   get('clock').classList.toggle('bad',time<=300)
   get('clock').innerHTML=ic('Timer')+timeText(time)
   const pace=get('paceInfo')
   if(pace){
    const pendingT=e.parts.T?e.answers.T.slice(0,cfg.countT).filter(x=>x<0).length:0
    const pendingP=e.route&&e.parts[e.route]?e.answers[e.route].slice(0,cfg.countP).filter(x=>x<0).length:(e.parts.T?cfg.countP:0)
    const left=pendingT+pendingP
    pace.textContent=left?`Ritmo orientativo: ≈ ${Math.floor(time/left)} s por principal sin marcar (${left}).`:'Todas las preguntas principales tienen respuesta marcada.'
   }
  }
 }
 Object.assign(ctx,{
  clearLocalBook,clockExam,contextText,historical,importPaper,paperOffset,paperSources,
  sideName
 })
}
