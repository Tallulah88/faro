function paperProgress(m,day=dayOf()){
 const state=archiveStatus(m,day)
 return state==='firm'?'Afianzada':state==='parked'?'Apartada':state==='due'?'Pendiente para hoy':(m.open?'Reintentar el ':'Verificar el ')+prettyDay(m.due)
}
function paperProblem(entry){
 const {side,pos}=historicalPosition(cfg,entry.ix)
 return sideName(side)+' · '+atExam(cfg,side,pos)
}
function paperNote(h,ix){
 const expl=D.notes[h.base]?.[h.map?.[ix]??ix]
 return expl?`<div class="note mt12 faro-why"><b>Explicación didáctica de Faro</b><p class="mt8">${esc(expl.why)}</p>${citation(expl)}</div>`:''
}
function retryBook(){
 const keys=archiveQueue(p),day=dayOf()
 if(!keys.length)return ''
 const count=k=>keys.filter(id=>archiveStatus(p.archive[id],day)===k).length
 const need=count('due'),firm=count('firm'),hidden=count('parked')
 const valid=keys.filter(id=>!p.archive[id].parked)
 const pending=valid.filter(id=>p.archive[id].open).length
 const total=valid.reduce((s,id)=>s+p.archive[id].tries,0),hits=valid.reduce((s,id)=>s+p.archive[id].letters,0),reasons=valid.reduce((s,id)=>s+p.archive[id].reasons,0)
 const opts=Object.entries(D.papers).filter(([id])=>keys.some(k=>p.archive[k].paper===id))
 const take=filters.official||'',condition=filters.missState||'all'
 const matches=keys.filter(id=>{
   const m=p.archive[id]
   if(take&&m.paper!==take)return false
   if(condition==='tried')return !!m.tries&&!m.parked
   if(condition==='open')return m.open&&!m.parked
   return condition==='all'||condition===archiveStatus(m,day)
 })
 const show=matches.filter(id=>!filters.missTopic||D.papers[p.archive[id].paper].topics[p.archive[id].ix]===filters.missTopic)
 const topicKeys=topicIds.filter(k=>matches.some(id=>D.papers[p.archive[id].paper].topics[p.archive[id].ix]===k))
 const lim=filters.retryLimit||8
 return `<section class="card mb">${sectionHead('Volver a resolver · INAP',tag(need+' para hoy',need?'sand':'tint','Repeat2'))}
 <p class="hint">${quantity(pending,'fallo o blanco abierto','fallos y blancos abiertos')} · ${firm} afianzadas · ${hidden} apartadas. Recupera la respuesta y su motivo con el cuadernillo, sin consultar la plantilla. Los reintentos se miden aparte de la nota.</p>
 ${total?`<p class="dim mt8">En ${quantity(total,'reintento','reintentos')} de preguntas activas, ${hits} letras correctas y ${reasons} aciertos que has podido justificar.</p>`:''}
 <div class="row mt12">${need?btn('Empezar repasos','retryOfficial',valid[0],'main','Play'):''}${link('Elegir pregunta','openMisses','','ListChecks')}</div>
 <details id="misslist" class="mt12" ${filters.misses?'open':''}><summary>Por examen y posición</summary>
 ${opts.length>1?`<div class="row mt12">${chip('Todos','filterPaper','',!take)}${concat(opts,([id,h])=>chip(h.title,'filterPaper',id,take===id))}</div>`:''}
 <div class="row mt12">${concat(Object.entries({all:'Todas',open:'Abiertas',due:'Vencidas',tried:'Con reintentos',firm:'Afianzadas',parked:'Apartadas'}),([key,text])=>chip(text,'filterMiss',key,condition===key))}</div>
 ${topicKeys.length>1?select('missTopic','Tema',{'':'Todos los temas',...Object.fromEntries(topicKeys.map(k=>[k,topicLabel(k)]))},filters.missTopic||''):''}
 ${show.length?'':empty('No hay preguntas con estos filtros.')}
 ${concat(show.slice(0,lim),id=>{
    const v=p.archive[id],h=historical(v.paper)
    return `<div class="reviewrow"><div class="between wrap"><b>${esc(h.title)} · ${paperProblem(v)}</b>${tag(paperProgress(v))}</div>
    <p class="dim mt8">${esc(topicLabel(h.topics[v.ix]))} · ${quantity(v.tries,'reintento','reintentos')}</p>
    <div class="row mt8">${v.parked?'':btn('Resolver otra vez','retryOfficial',id,'small soft','BookOpen')}${link(v.parked?'Reactivar':'Apartar','parkOfficial',id,v.parked?'Play':'Flag')}</div></div>`
 })}
 ${show.length>lim?btn('Ver más preguntas','moreMisses','','small','ChevronDown'):''}
 </details></section>`
}
actions.openMisses=()=>{const el=get('misslist');if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary').focus({preventScroll:true})}}
actions.filterPaper=id=>{filters.misses=true;filters.official=id;filters.missTopic='';filters.retryLimit=8;render();get('misslist')?.scrollIntoView()}
actions.filterMiss=k=>{filters.missState=k;actions.filterPaper(filters.official||'')}
document.addEventListener('change',ev=>{
 if(ev.target.name!=='missTopic')return
 filters.missTopic=ev.target.value;filters.misses=true;filters.retryLimit=8;render()
})
actions.moreMisses=()=>{filters.misses=true;filters.retryLimit=(filters.retryLimit||8)+16;render()}
actions.parkOfficial=id=>{
 const m=p.archive[id];if(!m)return
 m.parked=!m.parked
 save();filters.misses=true;render();toast(m.parked?'Pregunta apartada del repaso.':'Pregunta reactivada.')
}
actions.retryOfficial=(id,from)=>{
 if(p.exam)return dialog('Termina primero el examen',continueExam())
 const m=p.archive[id]
 if(!m||m.parked)return
 const prev=from!==''&&page==='result'?{ix:from,score:filters.score,only:filters.only}:null
 if(m.paper!==localBook?.id)clearLocalBook()
 go('reintento',id)
 if(prev){filters.prev=prev;render()}
}
actions.backRetry=()=>{
 const prev=filters.prev
 if(prev){
    go('result',prev.ix)
    filters.score=prev.score;filters.only=prev.only;render()
    get('exam-review')?.scrollIntoView()
 }else go('cuaderno')
}
actions.pickRetry=n=>{filters.choice=+n;render()}
actions.reasonRetry=()=>{filters.reason=!filters.reason;render()}
actions.markRetry=()=>{
 if(page!=='reintento'||filters.resolved||filters.choice===undefined)return
 const m=p.archive[arg],k='weak'+D.papers[m.paper].topics[m.ix]
 filters.before={m,day:dayOf(),weak:p.stats[k],k}
 filters.resolved=archiveReview(D,p,arg,filters.choice,filters.reason,filters.before.day)
 save();render()
 get('archiveReply')?.focus()
}
actions.correctReason=()=>{
 if(!filters.resolved?.reasoned||!filters.before)return
 const {m,day,k,weak}=filters.before
 if(weak!==undefined)p.stats[k]=weak
 p.archive[arg]=m;p.daily[day].retried--
 filters.reason=false
 filters.resolved=archiveReview(D,p,arg,filters.choice,false,day)
 save();render();get('archiveReply')?.focus()
}
views.reintento=()=>{
 const m=p.archive[arg]
 if(!m||m.parked)return empty('Pregunta no disponible en este perfil.',link('Ir al cuaderno','go','cuaderno'))
 const h=historical(m.paper),r=filters.resolved,topic=h.topics[m.ix]
 const e=bookContext(),verified=localBook?.id===m.paper,day=dayOf()
 const next=archiveQueue(p,day).filter(id=>id!==arg&&archiveStatus(p.archive[id],day)==='due')
 const caption=r?(r.repaired?'Recuperada en otro día':r.hit?(r.reasoned?'Letra correcta · justificación propia':'Letra correcta · falta justificar'):'Conviene repasar la regla'):'Primero responde y justifica'
 return `<div class="studyhead">${identity()}${btn(filters.prev?'Volver a resultados':'Cuaderno','backRetry','','small','ArrowLeft')}</div>
 <section class="card"><div class="row mb12">${tag('Repaso de originales','tint','FileCheck2')}${tag(paperProgress(m))}</div>
 <p class="hint">${esc(h.title)} · pág. ${h.pg[m.ix]}</p><h1 class="mt8">${paperProblem(m)}</h1>
 <div class="row mt12">${external(verified?'Ver PDF local':'Abrir PDF del INAP',questionSource(h,m.paper,m.ix),'link')}
 ${verified&&desk.matches&&!readerActive(e)?btn('Mostrar al lado','embed','on','small','BookOpen'):''}</div>
 ${verified?'':`<details class="mt8"><summary>Cargar el original sin conexión</summary>${importPaper(m.paper)}</details>`}
 ${!r&&m.due>day?'<p class="note sand mt12">Es un intento anticipado. Si aciertas, se conserva la fecha de comprobación diferida.</p>':''}
 <h2 class="mt">${esc(caption)}</h2>
 ${!r?`<p class="hint mt8">Lee el enunciado original. Enuncia de memoria la regla o haz el cálculo antes de elegir una letra.</p>
 <div class="row mt" role="group" aria-label="Tu respuesta">${concat(['A','B','C','D','En blanco'],(a,i)=>chip(a,'pickRetry',i===4?-1:i,filters.choice===(i===4?-1:i)))}</div>
 <div class="mt">${chip('Puedo justificar mi elección','reasonRetry','',!!filters.reason,'',filters.reason?'Check':'Circle')}</div>
 <div class="row mt">${btn('Comprobar','markRetry','','main','Check','',filters.choice===undefined)}</div>`:
 `<div class="mt" id="archiveReply" tabindex="-1"><p>Tu respuesta · ${letters[m.lastAnswer]||'En blanco'}</p><p class="good"><b>Clave ${letters[r.key]} · INAP</b></p>
 ${external('Plantilla definitiva',h.k.url,'link')}
 ${paperNote(h,m.ix)}
 ${r.reasoned?`<div class="mt12">${link('Acerté por otro motivo · volver a programar','correctReason','','Undo2')}</div>`:''}
 <p class="hint mt12">${r.reasoned?'Contrasta tu razonamiento con la fuente.':'Mañana podrás comprobar si recuerdas la regla.'} ${esc(paperProgress(m))}.</p>
 <div class="row mt12">${topic!=='X0'?link('Guía de '+tid(topic),'tema',topic,'BookOpen')+link('Crear tarjeta propia','newCard',topic,'Plus'):''}</div>
 <div class="row mt">${next.length?btn('Siguiente · '+next.length+' pendientes','retryOfficial',next[0],'main','ArrowRight'):tag('Repasos del día terminados','tint','CheckCheck')}${link('Cuaderno','go','cuaderno')}</div></div>`}
 </section><p class="dim mt12">El acierto de letra queda separado de tu valoración del razonamiento. Para cerrar un fallo, vuelve al vencer el repaso y acierta pudiendo justificarlo. Tras tres aciertos así, en fechas de repaso distintas, la pregunta sale de esta cola. Comprueba los contenidos históricos que puedan haber cambiado.</p>`
}
