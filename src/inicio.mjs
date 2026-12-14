let onceOnly=0
function uiError(error){
 console.error(error)
 dialog('No se pudo completar la acción',`<p>${esc(error.message||'Comprueba los datos e inténtalo de nuevo.')}</p><div class="mt">${btn('Entendido','close','','main')}</div>`)
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-do]')
 if(!target||target.disabled)return
 const {do:id,x,y}=target.dataset
 if(!Object.hasOwn(actions,id))return uiError(Error('Acción no disponible.'))
 try{
  if(page==='exam'&&p.exam?.end&&remaining(p.exam)===0&&id!=='finishExam')return actions.finishExam('time')
  actions[id](x,y,target)
  if(modal.open)stopMeasure()
 }catch(err){uiError(err)}
})
document.addEventListener('submit',e=>{
 const form=e.target,key=form.getAttribute('id')
 e.preventDefault()
 if(!Object.hasOwn(forms,key))return
 try{forms[key](Object.fromEntries(new FormData(form)),form)}
 catch(err){uiError(err)}
})
modal.addEventListener('close',()=>startMeasure())
modal.addEventListener('click',e=>{
 if(e.target!==modal)return
 const r=modal.getBoundingClientRect()
 if(e.x<r.left||e.x>r.right||e.y<r.top||e.y>r.bottom)close()
})
document.addEventListener('keydown',e=>{
 if(modal.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.matches('input,textarea,select'))return
 const k=e.key.toLowerCase(),n='1234'.indexOf(k)>=0?'1234'.indexOf(k):'abcd'.indexOf(k)
 if(e.target.matches('button,a')&&(e.key==='Enter'||e.key===' '))return
 if(page==='study'&&p.run){
  const r=p.run,q=qBy[r.ids[r.i]]
  if(k==='enter'&&r.answers[r.i]){e.preventDefault();actions.next();return}
  if(r.answers[r.i])return
  if(q.k==='f'){
   if(!r.revealed&&k===' '){e.preventDefault();actions.flip()}
   else if(r.revealed&&n>=0&&n<3)actions.rate(n)
  }else if(p.settings.hide&&!r.expanded){if(k===' '||k==='enter'){e.preventDefault();actions.expand()}}
  else if(n>=0)actions.choose(n)
  else if(k==='enter'){e.preventDefault();actions.answer()}
 }else if(page==='exam'&&p.exam){
  if(remaining(p.exam)===0)return actions.finishExam('time')
  if(n>=0)actions.examPick(n)
  else if(k==='arrowright')actions.examStep('1')
  else if(k==='arrowleft')actions.examStep('-1')
 }
})
window.addEventListener('storage',e=>{
 if(e.key!==storeKey&&e.key!==null)return
 if(e.newValue===tagSaved)return
 if(liveSession)stopMeasure()
 stale=true;saveError='Se han modificado los datos en otra pestaña. Para evitar mezclas, recarga antes de continuar o conserva una copia de esta sesión.'
 showWarning()
})
function leave(){
 if(liveSession){stopMeasure();save()}
}
window.addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else{startMeasure();if(typeof clockExam==='function')clockExam()}})
loadLocal()
render()
if(typeof clockExam==='function'){
 clockExam()
 setInterval(clockExam,500)
}
