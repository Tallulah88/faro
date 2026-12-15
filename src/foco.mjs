// Repaso transitorio. Ninguna autoevaluación de esta vista modifica la agenda.
export function foco(ctx){
 const {D,actions,bar,btn,citation,concat,dialog,esc,get,ic,modal,topicLabel}=ctx
 let deck,large=false
 actions.focusGuide=t=>{
  const theme=D.topics[t]
  if(!theme)return
  open('Modo foco',theme.notes.map(([title,text])=>({topic:topicLabel(t),title,text})),!!ctx.filters.recite,t)
 }
 actions.focusRetry=()=>{
  const r=ctx.lastRun
  if(!r)return
  const cards=r.answers.flatMap((v,i)=>{
   if(v.previous||v.win&&v.conf>0)return []
   const q=ctx.qBy[v.id]
   const context=D.cases?.[q.cs]?.context
   const options=q.k==='f'?'':`<details class="mt12"><summary>Consultar opciones</summary><ol type="A" class="mt8">${concat(r.orders[i],k=>`<li>${esc(q.a[k])}</li>`)}</ol></details>`
   return [{topic:topicLabel(q.t),title:q.q,context,options,text:q.a[0],why:q.k==='f'?'':q.why,ref:citation(q)}]
  })
  open('Segunda vuelta',cards,true)
 }
 function open(name,cards,blind,topic){
  if(!cards.length)return
  const track=!blind&&topic&&ctx.p.bookmark===topic
  const i=track?cards.findIndex(c=>c.title===ctx.p.bookmarkPart):0
  deck={name,cards,blind,track,index:Math.max(0,i),retry:[]}
  show(!blind)
 }
 function show(reveal){
  const {name,cards,index,retry}=deck,n=cards.length,c=cards[index]
  if(deck.track&&ctx.p.bookmarkPart!==c.title&&c.title.length<=300){
   ctx.p.bookmarkPart=c.title
   ctx.save()
  }
  const label=index+1===n?'Terminar':'Siguiente'
  const controls=!reveal?btn('Ver explicación','focusReveal','','main','Eye'):
   (deck.blind?btn('Repetir al final','focusStep','again','','Repeat2'):'')+
   btn(deck.blind?'Lo recordé':label,'focusStep','next','main',deck.blind?'Check':'ArrowRight')
  dialog(name,`<div class="focus-deck${large?' enlarged':''}">
   <div class="between mb12 wrap"><b class="small">${index+1} de ${n}</b>${ctx.chip('Letra grande','focusSize','',large)}</div>
   ${bar(index+1,n)}
   ${deck.track?'<p class="dim mt8">El marcapáginas sigue tu lectura.</p>':''}
   <div class="eyebrow mt">${esc(c.topic)}</div>
   ${c.context?`<details class="mt12"><summary>Enunciado del caso</summary><p class="pre mt8">${esc(c.context)}</p></details>`:''}
   <h3 class="mt12 pre" tabindex="-1" id="focusStem">${esc(c.title)}</h3>
   ${!reveal?`${c.options||''}<p class="hint mt">Intenta explicarlo en voz alta antes de mirar.</p>`:
    `<div class="focus-text mt12" tabindex="-1" id="focusAnswer"><p class="pre">${esc(c.text)}</p>${c.why?`<p class="mt12 pre">${esc(c.why)}</p>`:''}${c.ref||''}</div>`}
   <div class="row mt between">${!deck.blind?btn('Anterior','focusStep','back','','ArrowLeft','',!index):''}<div class="row">${controls}</div></div>
   ${retry.length?`<div class="small mt8">Para repetir · ${retry.length}</div>`:''}
  </div>`,true)
  get(reveal&&deck.blind?'focusAnswer':'focusStem').focus({preventScroll:true})
 }
 actions.focusSize=(_,__,el)=>{
  large=!large
  el.setAttribute('aria-pressed',String(large));el.classList.toggle('active',large)
  modal.querySelector('.focus-deck').classList.toggle('enlarged',large)
 }
 actions.focusReveal=()=>show(true)
 actions.focusStep=mode=>{
  const {name,cards,retry,index,blind}=deck
  if(mode==='again')retry.push(cards[index])
  deck.index=Math.max(0,index+(mode==='back'?-1:1))
  if(deck.index<cards.length)return show(!blind)
  if(deck.track){delete ctx.p.bookmarkPart;ctx.save()}
  dialog(name,`<div class="note tint"><h3 id="focusFinish" tabindex="-1" class="inline-flex">${ic('CircleCheck')} ${blind?'¡Vuelta completada!':'Lectura terminada'}</h3>
   <p class="mt8">${retry.length?'Puedes volver solo a lo que te costó.':blind?'Deja pasar un tiempo antes de comprobar qué recuerdas.':'Prueba ahora a explicar cada apartado sin mirar.'}</p></div>
   <div class="row mt">${retry.length||!blind?btn(retry.length?'Repetir · '+retry.length:'Recordar sin mirar','focusAgain','','main','Repeat2'):''}${btn('Volver','close','','','ArrowLeft')}</div>
   <p class="hint mt12">Este repaso no modifica tus resultados ni las fechas de revisión.</p>`)
  get('focusFinish').focus()
 }
 actions.focusAgain=()=>open(deck.name,deck.retry.length?deck.retry:deck.cards,true)
 modal.addEventListener('close',()=>{deck=null})
}
