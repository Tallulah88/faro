
export function inicio(ctx){
 const {
  actions,btn,close,dialog,esc,forms,hooks,letters,loadLocal,modal,render,save,showWarning,
  startMeasure,stopMeasure,
  storeKey
 }=ctx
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
   if(hooks.beforeAction?.(id))return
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
  if(e.key==='?'){e.preventDefault();actions.shortcuts?.();return}
  const k=e.key.toLowerCase(),n=/^[1-9]$/.test(k)?Number(k)-1:letters.toLowerCase().indexOf(k)
  if(e.target.matches('button,a')&&(e.key==='Enter'||e.key===' '))return
  if(ctx.page==='study'&&ctx.p.run){
   if(k==='p'){e.preventDefault();actions.pauseStudy();return}
   const r=ctx.p.run,q=ctx.qBy[r.ids[r.i]]
   if(k==='enter'&&r.answers[r.i]){e.preventDefault();actions.next();return}
   if(r.answers[r.i])return
   if(q.k==='f'){
    if(!r.revealed&&k===' '){e.preventDefault();actions.flip()}
    else if(r.revealed&&n>=0&&n<3)actions.rate(n)
   }else if(ctx.p.settings.hide&&!r.expanded){if(k===' '||k==='enter'){e.preventDefault();actions.expand()}}
   else if(k==='arrowleft'){e.preventDefault();actions.conf(Math.max(0,r.conf-1))}
   else if(k==='arrowright'){e.preventDefault();actions.conf(Math.min(2,r.conf+1))}
   else if(n>=0&&n<q.a.length)actions.choose(n)
   else if(k==='enter'){e.preventDefault();actions.answer()}
  }else if(ctx.duelKey?.(k,n)||ctx.drillKey?.(k)){e.preventDefault()}
  else hooks.keyboard?.(k,n)
 })
 window.addEventListener('storage',e=>{
  if(e.key!==storeKey&&e.key!==null)return
  if(e.newValue===ctx.tagSaved)return
  if(ctx.liveSession)stopMeasure()
  ctx.stale=true;ctx.saveError='Se han modificado los datos en otra pestaña. Para evitar mezclas, recarga antes de continuar o conserva una copia de esta sesión.'
  showWarning()
 })
 function leave(){
  if(ctx.liveSession){stopMeasure();save()}
 }
 window.addEventListener('pagehide',leave)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else{startMeasure();hooks.clock?.()}})
 loadLocal()
 render()
 if(hooks.clock){
  hooks.clock()
  setInterval(hooks.clock,500)
 }
}
