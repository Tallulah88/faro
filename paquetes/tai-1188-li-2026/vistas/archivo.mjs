import {notices,omitReview,paperComment} from '../vigencia.mjs'
import {dayOf} from '../../../src/motor.mjs'
import {archiveQueue,archiveReview,archiveStatus,atExam,historicalPosition} from '../examen.mjs'

export function archivo(ctx){
 const {
  D,actions,bookContext,btn,cfg,chip,citation,clearLocalBook,concat,continueExam,desk,dialog,empty,esc,
  external,get,go,historical,identity,importPaper,letters,link,prettyDay,quantity,questionSource,
  readerActive,render,save,sectionHead,select,sideName,tag,tid,toast,topicIds,topicLabel,
  views
 }=ctx
 function paperProgress(m,day=dayOf()){
  const state=archiveStatus(m,day)
  return state==='firm'?'Afianzada':state==='parked'?'Apartada':state==='due'?'Pendiente para hoy':(m.open?'Reintentar el ':'Verificar el ')+prettyDay(m.due)
 }
 function paperProblem(entry){
  const {side,pos}=historicalPosition(cfg,entry.ix)
  return sideName(side)+' · '+atExam(cfg,side,pos)
 }
 function paperNote(h,ix){
  const expl=paperComment(D,h,ix)
  if(!expl)return ''
  const warn=omitReview(D,h,ix)
  const flag=expl.notice?tag(notices[expl.notice],'sand','CircleAlert'):''
  return `<div class="note mt12 faro-why ${warn?'sand':''}"><div class="row"><b>Explicación didáctica de Faro</b>${flag}</div><p class="mt8">${esc(expl.why)}</p>
  ${warn?'<p class="mt8"><strong>Solo para la corrección histórica.</strong> Esta clave queda fuera del repaso automático. Estudia la distinción con la fuente actual.</p>':''}${citation(expl)}</div>`
 }
 function retryBook(){
  const keys=archiveQueue(ctx.p),day=dayOf()
  if(!keys.length)return ''
  const count=k=>keys.filter(id=>archiveStatus(ctx.p.archive[id],day)===k).length
  const need=count('due'),firm=count('firm'),hidden=count('parked')
  const valid=keys.filter(id=>!ctx.p.archive[id].parked)
  const pending=valid.filter(id=>ctx.p.archive[id].open).length
  const total=valid.reduce((s,id)=>s+ctx.p.archive[id].tries,0),hits=valid.reduce((s,id)=>s+ctx.p.archive[id].letters,0),reasons=valid.reduce((s,id)=>s+ctx.p.archive[id].reasons,0)
  const opts=Object.entries(D.papers).filter(([id])=>keys.some(k=>ctx.p.archive[k].paper===id))
  const take=ctx.filters.official||'',condition=ctx.filters.missState||'all'
  const matches=keys.filter(id=>{
    const m=ctx.p.archive[id]
    if(take&&m.paper!==take)return false
    if(condition==='tried')return !!m.tries&&!m.parked
    if(condition==='open')return m.open&&!m.parked
    return condition==='all'||condition===archiveStatus(m,day)
  })
  const show=matches.filter(id=>!ctx.filters.missTopic||D.papers[ctx.p.archive[id].paper].topics[ctx.p.archive[id].ix]===ctx.filters.missTopic)
  const topicKeys=topicIds.filter(k=>matches.some(id=>D.papers[ctx.p.archive[id].paper].topics[ctx.p.archive[id].ix]===k))
  const lim=ctx.filters.retryLimit||8
  return `<section class="card mb">${sectionHead('Volver a resolver · INAP',tag(need+' para hoy',need?'sand':'tint','Repeat2'))}
  <p class="hint">${quantity(pending,'fallo o blanco abierto','fallos y blancos abiertos')} · ${firm} afianzadas · ${hidden} apartadas. Recupera la respuesta y su motivo con el cuadernillo, sin consultar la plantilla. Los reintentos se miden aparte de la nota.</p>
  ${total?`<p class="dim mt8">En ${quantity(total,'reintento','reintentos')} de preguntas activas, ${hits} letras correctas y ${reasons} aciertos que has podido justificar.</p>`:''}
  <div class="row mt12">${need?btn('Empezar repasos','retryOfficial',valid[0],'main','Play'):''}${link('Elegir pregunta','openMisses','','ListChecks')}</div>
  <details id="misslist" class="mt12" ${ctx.filters.misses?'open':''}><summary>Por examen y posición</summary>
  ${opts.length>1?`<div class="row mt12">${chip('Todos','filterPaper','',!take)}${concat(opts,([id,h])=>chip(h.title,'filterPaper',id,take===id))}</div>`:''}
  <div class="row mt12">${concat(Object.entries({all:'Todas',open:'Abiertas',due:'Vencidas',tried:'Con reintentos',firm:'Afianzadas',parked:'Apartadas'}),([key,text])=>chip(text,'filterMiss',key,condition===key))}</div>
  ${topicKeys.length>1?select('missTopic','Tema',{'':'Todos los temas',...Object.fromEntries(topicKeys.map(k=>[k,topicLabel(k)]))},ctx.filters.missTopic||''):''}
  ${show.length?'':empty('No hay preguntas con estos filtros.')}
  ${concat(show.slice(0,lim),id=>{
     const v=ctx.p.archive[id],h=historical(v.paper)
     if(omitReview(D,h,v.ix))return `<div class="reviewrow"><b>${esc(h.title)} · ${paperProblem(v)}</b>${paperNote(h,v.ix)}</div>`
     return `<div class="reviewrow"><div class="between wrap"><b>${esc(h.title)} · ${paperProblem(v)}</b>${tag(paperProgress(v))}</div>
     <p class="dim mt8">${esc(topicLabel(h.topics[v.ix]))} · ${quantity(v.tries,'reintento','reintentos')}</p>
     <div class="row mt8">${v.parked?'':btn('Resolver otra vez','retryOfficial',id,'small soft','BookOpen')}${link(v.parked?'Reactivar':'Apartar','parkOfficial',id,v.parked?'Play':'Flag')}</div></div>`
  })}
  ${show.length>lim?btn('Ver más preguntas','moreMisses','','small','ChevronDown'):''}
  </details></section>`
 }
 actions.openMisses=()=>{const el=get('misslist');if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary').focus({preventScroll:true})}}
 actions.filterPaper=id=>{ctx.filters.misses=true;ctx.filters.official=id;ctx.filters.missTopic='';ctx.filters.retryLimit=8;render();get('misslist')?.scrollIntoView()}
 actions.filterMiss=k=>{ctx.filters.missState=k;actions.filterPaper(ctx.filters.official||'')}
 document.addEventListener('change',ev=>{
  if(ev.target.name!=='missTopic')return
  ctx.filters.missTopic=ev.target.value;ctx.filters.misses=true;ctx.filters.retryLimit=8;render()
 })
 actions.moreMisses=()=>{ctx.filters.misses=true;ctx.filters.retryLimit=(ctx.filters.retryLimit||8)+16;render()}
 actions.parkOfficial=id=>{
  const m=ctx.p.archive[id];if(!m||omitReview(D,D.papers[m.paper],m.ix))return
  m.parked=!m.parked
  save();ctx.filters.misses=true;render();toast(m.parked?'Pregunta apartada del repaso.':'Pregunta reactivada.')
 }
 actions.retryOfficial=(id,from)=>{
  if(ctx.p.exam)return dialog('Termina primero el examen',continueExam())
  const m=ctx.p.archive[id]
  if(!m||m.parked)return
  const prev=from!==''&&ctx.page==='result'?{ix:from,score:ctx.filters.score,only:ctx.filters.only}:null
  if(m.paper!==ctx.localBook?.id)clearLocalBook()
  go('reintento',id)
  if(prev){ctx.filters.prev=prev;render()}
 }
 actions.backRetry=()=>{
  const prev=ctx.filters.prev
  if(prev){
     go('result',prev.ix)
     ctx.filters.score=prev.score;ctx.filters.only=prev.only;render()
     get('exam-review')?.scrollIntoView()
  }else go('cuaderno')
 }
 actions.pickRetry=n=>{ctx.filters.choice=+n;render()}
 actions.reasonRetry=()=>{ctx.filters.reason=!ctx.filters.reason;render()}
 actions.markRetry=()=>{
  if(ctx.page!=='reintento'||ctx.filters.resolved||ctx.filters.choice===undefined)return
  const m=ctx.p.archive[ctx.arg],k='weak'+D.papers[m.paper].topics[m.ix]
  ctx.filters.before={m,day:dayOf(),weak:ctx.p.stats[k],k}
  ctx.filters.resolved=archiveReview(D,ctx.p,ctx.arg,ctx.filters.choice,ctx.filters.reason,ctx.filters.before.day)
  save();render()
  get('archiveReply')?.focus()
 }
 actions.correctReason=()=>{
  if(!ctx.filters.resolved?.reasoned||!ctx.filters.before)return
  const {m,day,k,weak}=ctx.filters.before
  if(weak!==undefined)ctx.p.stats[k]=weak
  ctx.p.archive[ctx.arg]=m;ctx.p.daily[day].retried--
  ctx.filters.reason=false
  ctx.filters.resolved=archiveReview(D,ctx.p,ctx.arg,ctx.filters.choice,false,day)
  save();render();get('archiveReply')?.focus()
 }
 views.reintento=()=>{
  const m=ctx.p.archive[ctx.arg]
  if(!m||m.parked)return empty('Pregunta no disponible en este perfil.',link('Ir al cuaderno','go','cuaderno'))
  const h=historical(m.paper),r=ctx.filters.resolved,topic=h.topics[m.ix]
  const e=bookContext(),verified=ctx.localBook?.id===m.paper,day=dayOf()
  const next=archiveQueue(ctx.p,day).filter(id=>id!==ctx.arg&&archiveStatus(ctx.p.archive[id],day)==='due')
  const caption=r?(r.repaired?'Recuperada en otro día':r.hit?(r.reasoned?'Letra correcta · justificación propia':'Letra correcta · falta justificar'):'Conviene repasar la regla'):'Primero responde y justifica'
  return `<div class="studyhead">${identity()}${btn(ctx.filters.prev?'Volver a resultados':'Cuaderno','backRetry','','small','ArrowLeft')}</div>
  <section class="card"><div class="row mb12">${tag('Repaso de originales','tint','FileCheck2')}${tag(paperProgress(m))}</div>
  <p class="hint">${esc(h.title)} · pág. ${h.pg[m.ix]}</p><h1 class="mt8">${paperProblem(m)}</h1>
  <div class="row mt12">${external(verified?'Ver PDF local':'Abrir PDF del INAP',questionSource(h,m.paper,m.ix),'link')}
  ${verified&&desk.matches&&!readerActive(e)?btn('Mostrar al lado','embed','on','small','BookOpen'):''}</div>
  ${verified?'':`<details class="mt8"><summary>Cargar el original sin conexión</summary>${importPaper(m.paper)}</details>`}
  ${!r&&m.due>day?'<p class="note sand mt12">Es un intento anticipado. Si aciertas, se conserva la fecha de comprobación diferida.</p>':''}
  <h2 class="mt">${esc(caption)}</h2>
  ${!r?`<p class="hint mt8">Lee el enunciado original. Enuncia de memoria la regla o haz el cálculo antes de elegir una letra.</p>
  <div class="row mt" role="group" aria-label="Tu respuesta">${concat(['A','B','C','D','En blanco'],(a,i)=>chip(a,'pickRetry',i===4?-1:i,ctx.filters.choice===(i===4?-1:i)))}</div>
  <div class="mt">${chip('Puedo justificar mi elección','reasonRetry','',!!ctx.filters.reason,'',ctx.filters.reason?'Check':'Circle')}</div>
  <div class="row mt">${btn('Comprobar','markRetry','','main','Check','',ctx.filters.choice===undefined)}</div>`:
  `<div class="mt" id="archiveReply" tabindex="-1"><p>Tu respuesta · ${letters[m.lastAnswer]||'En blanco'}</p><p class="good"><b>Clave ${letters[r.key]} · INAP</b></p>
  ${external('Plantilla definitiva',h.k.url,'link')}
  ${paperNote(h,m.ix)}
  ${r.reasoned?`<div class="mt12">${link('Acerté por otro motivo · volver a programar','correctReason','','Undo2')}</div>`:''}
  <p class="hint mt12">${r.reasoned?'Contrasta tu razonamiento con la fuente.':'Mañana podrás comprobar si recuerdas la regla.'} ${esc(paperProgress(m))}.</p>
  <div class="row mt12">${topic!=='X0'?link('Guía de '+tid(topic),'tema',topic,'BookOpen')+link('Crear tarjeta propia','newCard',topic,'Plus'):''}</div>
  <div class="row mt">${next.length?btn('Siguiente · '+next.length+' pendientes','retryOfficial',next[0],'main','ArrowRight'):tag('Repasos del día terminados','tint','CheckCheck')}${link('Cuaderno','go','cuaderno')}</div></div>`}
  </section><p class="dim mt12">El acierto de letra queda separado de tu valoración del razonamiento. Para cerrar un fallo, vuelve al vencer el repaso y acierta pudiendo justificarlo. Tras tres aciertos así, en fechas de repaso distintas, la pregunta sale de esta cola. Comprueba los contenidos históricos que puedan haber cambiado.</p>`
 }
 Object.assign(ctx,{
  paperNote,paperProgress,
  retryBook
 })
}
