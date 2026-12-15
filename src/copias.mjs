import {dayISO,dayOf} from './motor.mjs'
import {maxBackupBytes,parseBackup} from './respaldo.mjs'

export function downloadText(raw,name,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([raw],{type}))
 a.href=url;a.download=name
 try{document.body.appendChild(a);a.click()}
 finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)}
}
function snapshot(data,db,kind,day){
 const users=db.users.map(u=>({...u,state:{...u.state,lastBackup:day,backupKind:kind}}))
 const raw=JSON.stringify({...db,revision:db.revision+1,users})
 parseBackup(data,raw)
 return raw
}
export function backupLabel(p,prettyDay){
 if(!p.lastBackup)return 'Sin copia registrada'
 const action={requested:'Descarga solicitada',verified:'Archivo verificado'}[p.backupKind]||'Copia registrada'
 return action+(p.lastBackup===dayOf()?' hoy':' el '+prettyDay(p.lastBackup))
}
const orderChanged='Ha cambiado el progreso. Revisa los datos antes de guardar el archivo.'
const externalChange='El archivo ha cambiado fuera de esta pestaña. Se ha desvinculado. Elige un archivo nuevo.'
class Conflict extends Error{}
async function readFile(file){
 if(file.size>maxBackupBytes)throw new Conflict('Archivo demasiado grande. Selecciona un JSON de Faro.')
 return file.text()
}
// Se comprueba el contenido y se pide escritura exclusiva si el navegador la implementa.
// Los cambios se hacen visibles al cerrar el flujo. Una carpeta sincronizada aún puede tener carreras.
export async function writeVerified(handle,raw,expected,isCurrent){
 const matches=async()=>{
  const text=await readFile(await handle.getFile())
  if(text!==expected)throw new Conflict(externalChange)
  if(!isCurrent())throw new Conflict(orderChanged)
 }
 await matches()
 const stream=await handle.createWritable({mode:'exclusive'})
 try{
  await matches()
  await stream.write(raw)
  await matches()
  await stream.close()
 }catch(err){
  try{await stream.abort()}catch{}
  throw err
 }
 if(await readFile(await handle.getFile())!==raw)throw new Conflict('No se pudo verificar lo escrito. Conserva una copia nueva en otro archivo.')
}
export function copias(ctx){
 const {D,actions,addUp,btn,cfg,dialog,esc,get,go,hooks,render,save,startMeasure,stopMeasure,toast,warning}=ctx
 let writing=false,linkedText='',pending=null,selection=0
 function detach(){
  ctx.backupHandle=null;linkedText='';pending=null
 }
 function refresh(){if(ctx.page==='hoy'||ctx.page==='ajustes')render()}
 function mark(kind,day){
  for(const u of ctx.db.users){u.state.lastBackup=day;u.state.backupKind=kind}
  save()
 }
 const busy=()=>{if(writing){toast('Espera a que termine el guardado del archivo.');return true}}
 actions.backup=()=>{
  if(busy())return
  stopMeasure()
  try{
   const day=dayOf()
   const raw=snapshot(D,ctx.db,'requested',day)
   downloadText(raw,'Faro-progreso-'+dayISO(day)+'-'+Date.now()+'.json','application/json')
   if(ctx.isCurrent())mark('requested',day)
   refresh()
   toast('Descarga solicitada. Comprueba en tu navegador que el archivo se ha guardado.')
  }finally{startMeasure()}
 }
 async function write(mode){
  if(busy())return
  if(typeof window.showSaveFilePicker!=='function')return toast('Usa «Descargar copia» en este navegador.')
  if(!ctx.isCurrent())return dialog('Actualiza los datos antes de vincular un archivo',warning())
  const db=ctx.db,revision=db.revision,active=db.active
  const current=()=>ctx.db===db&&ctx.db.revision===revision&&ctx.db.active===active&&ctx.isCurrent()
  writing=true;stopMeasure()
  try{
   let handle=ctx.backupHandle,expected=linkedText
   if(mode==='choose'){
    pending=null
    handle=await window.showSaveFilePicker({
     suggestedName:'Faro-'+cfg.id+'-'+dayISO(dayOf())+'-'+Date.now()+'.json',
     types:[{description:'Copia JSON de Faro',accept:{'application/json':['.json']}}]
    })
    if(!handle.name.toLowerCase().endsWith('.json'))throw new Conflict('Elige un archivo con la extensión .json.')
    expected=await readFile(await handle.getFile())
    if(!current())throw new Conflict(orderChanged)
    if(expected){
     let prior
     try{prior=parseBackup(D,expected)}catch{throw new Conflict('El archivo contiene otros datos. Elige uno nuevo para conservarlos.')}
     pending={handle,expected,current}
     return dialog('¿Sustituir la copia existente?',`<p>«${esc(handle.name)}» contiene ${prior.users.length} perfiles. Reemplazarás su contenido por los ${db.users.length} perfiles locales. Si quieres conservar ambos historiales, elige otro archivo.</p><div class="row mt">${btn('Cancelar','close')}${btn('Reemplazar copia','overwriteBackup','','danger')}</div>`)
    }
   }else if(mode==='replace'){
    if(!pending?.current())throw new Conflict(orderChanged)
    ;({handle,expected}=pending);pending=null;ctx.close()
   }
   const day=dayOf(),raw=snapshot(D,db,'verified',day)
   await writeVerified(handle,raw,expected,current)
   if(!current())throw new Conflict('Se guardó la versión anterior al último cambio. Comprueba el progreso y crea otra copia.')
   ctx.backupHandle=handle;linkedText=raw
   mark('verified',day)
   refresh();toast('Copia escrita y verificada en «'+handle.name+'».')
  }catch(err){
   if(mode==='choose'&&err?.name==='AbortError')return
   if(mode==='sync'){detach();refresh()}
   dialog('No se ha confirmado la copia',`<p>${esc(err instanceof Conflict?err.message:'No se pudo guardar y verificar el archivo. Prueba con un archivo nuevo o descarga la copia.')}</p><div class="row mt">${btn('Cerrar','close')}${btn('Descargar copia','backup','','main','Download')}</div>`)
  }finally{writing=false;startMeasure()}
 }
 actions.linkBackup=()=>write('choose')
 actions.overwriteBackup=()=>write('replace')
 actions.syncBackup=()=>write(ctx.backupHandle?'sync':'choose')
 actions.unlinkBackup=()=>{if(!busy()){detach();refresh();toast('Archivo desvinculado. La copia permanece en el disco.')}}
 function choose(mode){
  if(busy())return
  selection++;ctx.recoverSource=null
  const pick=get('pick')
  pick.value='';pick.dataset.mode=mode;pick.click()
 }
 actions.loadBackup=()=>choose('backup')
 actions.loadAudit=()=>choose('audit')
 get('pick').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return
  const mode=e.target.dataset.mode,id=selection,owner=ctx.p
  try{
   const s=await readFile(file)
   if(id!==selection||ctx.p!==owner||writing)return
   if(mode==='audit')return hooks.readAudit?.(s)
   if(ctx.p.exam)throw Error('Finaliza el examen antes de restaurar una copia.')
   const next=parseBackup(D,s)
   ctx.recoverSource=next
   const learner=next.users.find(u=>u.id===next.active)
   dialog('Restaurar copia',`<p>«${esc(file.name)}» contiene ${next.users.length} perfiles y ${addUp(next.users,u=>u.state.history.length)} pruebas terminadas. El perfil activo será «${esc(learner.name)}».</p>
   <div class="note sand mt12">Sustituirá los ${ctx.db.users.length} perfiles locales y se desvinculará el archivo de respaldo. Antes de continuar, guarda el progreso que quieras conservar.</div>
   <div class="row mt">${btn('Descargar los actuales','backup','','','Download')}${btn('Sustituir y restaurar','restore','','danger')}</div>`)
  }catch(err){dialog('No se ha importado el archivo',`<p>${esc(err.message)}</p>`)}
 })
 actions.restore=()=>{
  if(busy()||!ctx.recoverSource||ctx.p.exam)return
  if(!ctx.isCurrent())return dialog('Guardado bloqueado',warning())
  const next=ctx.recoverSource
  ctx.recoverSource=null
  next.revision=ctx.db.revision
  if(!ctx.replaceDB(next))return dialog('No se pudo guardar',`<p>Se conservan los perfiles locales. La copia no se ha aplicado.</p>${warning()}`)
  detach();ctx.runDraft=ctx.lastRun=null
  go('hoy');hooks.clock?.();toast('Copia restaurada.')
 }
}
