import {newId} from './tarjetas.mjs'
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
// Al trasladar un solo perfil se descartan campos raíz ajenos a la transferencia.
export function singleProfile(data,db,day){
 const {version,pack,revision,active}=db
 const users=db.users.filter(u=>u.id===active)
 return snapshot(data,{version,pack,revision,active,users},'requested',day)
}
export function addProfile(data,db,source,userId){
 const user=source.users.find(u=>u.id===userId)
 if(!user||db.users.length>=20)throw Error('No se puede añadir ese perfil.')
 const id=newId('u',db.users)()
 const taken=new Set(db.users.map(u=>u.name.trim().toLocaleLowerCase('es')))
 const base=user.name.trim()
 let name=base
 for(let n=2;taken.has(name.toLocaleLowerCase('es'));n++){
  const suffix=' ('+n+')'
  name=base.slice(0,40-suffix.length).replace(/[\uD800-\uDBFF]$/,'').trimEnd()+suffix
 }
 const next={...db,active:id,users:[...db.users,{id,name,state:user.state}]}
 return parseBackup(data,JSON.stringify(next))
}
export function copias(ctx){
 const {D,actions,btn,cfg,dialog,esc,get,go,hooks,render,save,startMeasure,stopMeasure,toast,warning}=ctx
 let writing=false,linkedText='',pending=null,selection=0
 function detach(){
  ctx.backupHandle=null;linkedText='';pending=null
 }
 function refresh(){if(ctx.page==='hoy'||ctx.page==='ajustes')render()}
 function mark(kind,day,single=false){
  for(const u of ctx.db.users){
   if(single&&u.id!==ctx.db.active)continue
   u.state.lastBackup=day;u.state.backupKind=kind
  }
  save()
 }
 const busy=()=>{if(writing){toast('Espera a que termine el guardado del archivo.');return true}}
 actions.backup=mode=>{
  if(busy())return
  stopMeasure()
  try{
   const day=dayOf()
   const single=mode==='single'
   const raw=single?singleProfile(D,ctx.db,day):snapshot(D,ctx.db,'requested',day)
   downloadText(raw,(single?'Faro-perfil-':'Faro-progreso-')+dayISO(day)+'-'+Date.now()+'.json','application/json')
   if(ctx.isCurrent())mark('requested',day,single)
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
 get('modal').addEventListener('close',()=>{if(!ctx.modal.open)ctx.recoverSource=null})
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
   const choices=Object.fromEntries(next.users.map((u,i)=>[u.id,(i+1)+'. '+u.name]))
   dialog('Importar progreso',`<p class="dim mb12">${esc(file.name)} · ${ctx.quantity(next.users.length,'perfil','perfiles')}</p>
    ${ctx.db.users.length<20?`<form id="importProfile" class="stack tight">
    ${next.users.length===1?'':ctx.select('profileId','Elige el perfil de la copia',choices,next.active)}
    <div id="importPreview" aria-live="polite" class="note tint">${preview(learner)}</div>
    <p class="hint">Se abrirá como un perfil independiente. Si su nombre ya existe, se añadirá un número. Tus perfiles y sus avances se conservan.</p>
    ${ctx.submit('Añadir como perfil nuevo','UserRound')}</form>`:'<p>Has alcanzado el límite de 20 perfiles. Puedes abrir esta copia en otro navegador.</p>'}
    <details class="mt restore-full"><summary>Restaurar todos y sustituir los actuales</summary>
     <div class="note sand mt12">Se reemplazarán los ${ctx.db.users.length} perfiles locales por los ${next.users.length} de la copia. El perfil activo será «${esc(learner.name)}». Guarda antes los datos que necesites.</div>
     <div class="row mt12">${btn('Descargar los actuales','backup','','','Download')}${btn('Sustituir y restaurar','restore','','danger')}</div>
    </details>
    ${ctx.backupHandle?'<p class="hint mt12">Al importar se desvincula el archivo de respaldo.</p>':''}
    <div class="row mt">${btn('Cancelar','close')}</div>`)
  }catch(err){dialog('No se ha importado el archivo',`<p>${esc(err.message)}</p>`)}
 })
 function preview(user){
  const p=user.state
  const days=Object.entries(p.daily).map(([d,s])=>[Number(d),s.n+s.official+s.labs+(s.duels||0)+(s.drills||0)+(s.retried||0)]).filter(([,n])=>n)
  const replies=days.reduce((sum,[,n])=>sum+n,0)
  const last=days.reduce((latest,[day])=>Math.max(latest,day),0)
  return `<b>${esc(user.name)}</b><p class="small mt8">${ctx.quantity(replies,'respuesta','respuestas')} · ${ctx.quantity(p.history.length,'prueba terminada','pruebas terminadas')} · ${ctx.quantity(p.own.length,'tarjeta propia','tarjetas propias')}${p.exam?' · examen abierto':p.run?' · sesión en curso':''}</p>
   ${last?`<p class="small">Última práctica registrada · ${esc(ctx.prettyDay(last,true))}</p>`:''}`
 }
 get('modal').addEventListener('change',e=>{
  if(!e.target.matches('#importProfile select[name=profileId]'))return
  const user=ctx.recoverSource?.users.find(u=>u.id===e.target.value)
  if(user)get('importPreview').innerHTML=preview(user)
 })
 ctx.forms.importProfile=f=>restore(f.profileId||ctx.recoverSource?.active)
 actions.restore=()=>restore(null)
 function restore(id){
  if(busy()||!ctx.recoverSource||ctx.p.exam)return
  if(!ctx.isCurrent())return dialog('Guardado bloqueado',warning())
  let next
  try{next=id===null?ctx.recoverSource:addProfile(D,ctx.db,ctx.recoverSource,id)}
  catch(e){return dialog('No se pudo añadir el perfil',`<p>${esc(e.message)} Se conservan los perfiles locales.</p>`)}
  ctx.recoverSource=null
  next.revision=ctx.db.revision
  if(!ctx.replaceDB(next))return dialog('No se pudo guardar',`<p>Se conservan los perfiles locales. La copia no se ha aplicado.</p>${warning()}`)
  detach();ctx.runDraft=ctx.lastRun=null
  go('hoy');hooks.clock?.();toast(id===null?'Copia restaurada.':'Perfil añadido · '+ctx.who.name)
 }
}
