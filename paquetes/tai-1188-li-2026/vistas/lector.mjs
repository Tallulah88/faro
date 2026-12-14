import {atExam,historicalPosition} from '../examen.mjs'

export function lector(ctx){
 const {
  actions,btn,cfg,external,get,glyph,render,
  tag
 }=ctx
 // Solamente se incorporan al visor objetos PDF cuyo SHA-256 coincide con el original del INAP.
 const visor=get('visor'),desk=window.matchMedia('(min-width: 1030px)')
 ctx.embedded=true
 ctx.lastSource=''
 ctx.lastReading=''
 const bookContext=()=>{
  if(ctx.page!=='reintento')return ctx.p.exam
  const entry=ctx.p.archive?.[ctx.arg]
  return entry?{paper:entry.paper,...historicalPosition(cfg,entry.ix)}:null
 }
 const readerActive=e=>!!((ctx.page==='exam'||ctx.page==='reintento')&&ctx.embedded&&desk.matches&&e?.paper&&e.paper===ctx.localBook?.id)
 function startOfCase(id,route){
  const h=ctx.historical(id)
  if(!h)return 1
  return id==='23A'&&route==='4'?11:h.pg[ctx.paperOffset(route)]
 }
 function readerPage(){
  const e=bookContext()
  return ctx.historical(e.paper).pg[e.pos+ctx.paperOffset(e.side)]
 }
 function showBookPage(n,force=false){
  const e=bookContext()
  if(!readerActive(e))return
  const dest=ctx.localBook.url+'#page='+n+'&toolbar=0&navpanes=0&view=FitH'
  if(dest!==ctx.lastSource||force){
    const old=get('paperFrame'),frame=old.cloneNode(false)
    frame.src=dest
    old.replaceWith(frame)
    ctx.lastSource=dest
  }
  get('pageSpot').textContent='Pág. '+n
 }
 function syncReader(){
  const e=bookContext(),on=readerActive(e)
  document.body.classList.toggle('reading',on)
  visor.hidden=!on
  if(!on){
   if(visor.firstChild){visor.textContent='';ctx.lastSource='';ctx.lastReading=''}
   return
  }
  const pg=readerPage()
  if(!get('paperFrame'))visor.innerHTML=`<div class="paper-tools between wrap"><div class="row"><b class="small">PDF del INAP</b>${tag('Verificado','tint','ShieldCheck')}<span id="pageSpot" class="small"></span></div><div id="paper-buttons" class="row"></div></div>
  <iframe title="Cuadernillo original del INAP" id="paperFrame"></iframe>`
  const reading=e.paper+e.side+e.pos
  if(ctx.lastReading!==reading){
    get('paper-buttons').innerHTML=`${e.side!=='T'?btn('Enunciado','seePdf','case','small','BookOpen'):''}${btn('Pregunta '+atExam(cfg,e.side,e.pos),'seePdf','pos','small','MapPin')}${external('Otra pestaña',ctx.localBook.url+'#page='+pg,'link')}${glyph('X','Ocultar visor','embed','off')}`
    ctx.lastReading=reading
    showBookPage(pg)
  }
 }
 actions.seePdf=where=>{if(readerActive(bookContext()))showBookPage(where==='case'?startOfCase(bookContext().paper,bookContext().side):readerPage(),true)}
 actions.embed=mode=>{ctx.embedded=mode==='on';render(true)}
 desk.addEventListener('change',()=>{if((ctx.page==='exam'||ctx.page==='reintento')&&ctx.localBook)render()})
 function questionSource(h,id,i){
  return ctx.localBook?.id===id?ctx.localBook.url+'#page='+h.pg[i]:h.q.url+'#page='+h.pg[i]
 }
 Object.assign(ctx,{
  bookContext,desk,questionSource,readerActive,
  syncReader
 })
}
