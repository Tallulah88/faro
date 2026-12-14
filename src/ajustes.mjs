import {dayISO,dayOf,profile} from './motor.mjs'
import {parseBackup} from './respaldo.mjs'

export function ajustes(ctx){
 const {
  $,D,actions,addUp,area,btn,cfg,close,concat,confirmBox,continueExam,deco,dialog,esc,field,forms,get,
  go,heading,hooks,item,link,prettyDay,render,save,sectionHead,select,setUser,slot,startMeasure,
  stopMeasure,submit,tag,tick,toast,topicIds,topicLabel,topicsOptions,version,views,
  warning
 }=ctx
 function changedRefs(keys){
  const changed=ctx.p.audit?.items.filter(x=>keys.includes(x.id)&&x.result==='cambio')||[]
  return changed.length?`<div class="note sand mb">Se ha detectado un cambio en ${esc(changed.map(v=>D.refs[v.id]?.label).join(', '))}. Comprueba la vigencia antes de memorizar los detalles. ${link('Ver revisión','go','fuentes')}</div>`:''
 }
 actions.mark=(id,k)=>{
  const m=ctx.p.marks[id]||{}
  m[k]=!m[k];ctx.p.marks[id]=m
  save();render()
  if(k==='star')toast(m.star?'Guardada en el cuaderno.':'Retirada de guardadas.')
 }
 actions.pauseAsk=id=>{
  if(ctx.p.marks[id]?.paused)return actions.mark(id,'paused')
  confirmBox('¿Apartar esta pregunta?','Se excluye de las próximas sesiones. Conserva su historial y puedes reactivarla en el cuaderno.'+slot('pauseInfo',ctx.qBy[id]),'Apartar','pauseItem',id)
 }
 actions.pauseItem=id=>{close();actions.mark(id,'paused');toast('Pregunta apartada para revisión.')}
 actions.note=id=>{
  const q=ctx.qBy[id]
  dialog('Nota personal',`<form id="writeNote" class="stack"><input type="hidden" name="id" value="${esc(id)}"><p class="hint">${esc(q?.q||topicLabel(id.slice(1)))}</p>${area('note','La próxima vez me fijaré en…',ctx.p.notes[id]||'','maxlength="4000" rows="5"')}<div class="row">${submit('Guardar nota','Save')}${q?btn('Guardar y crear tarjeta','newCard',q.t,'','Plus'):''}</div></form>`)
 }
 forms.writeNote=f=>{if(f.note.trim())ctx.p.notes[f.id]=f.note.trim();else delete ctx.p.notes[f.id];close();save();render();toast('Apuntes actualizados.')}
 actions.newCard=t=>{
  const note=$('#writeNote textarea')?.value
  const noteId=$('#writeNote input[name=id]')?.value
  if(noteId&&note?.trim()){ctx.p.notes[noteId]=note.trim();save()}
  dialog('Tarjeta personal',`<form id="createCard" class="stack g16">${select('t','Tema',topicsOptions(),t||topicIds[0])}${area('q','Pregunta','','required maxlength="650"')}${area('answer','Respuesta o regla',note?.slice(0,2400)||'','required maxlength="2400"')}<p class="dim">Solo para este perfil. Se identifica como material personal y participa en el repaso.</p>${submit('Guardar tarjeta','Plus')}</form>`)
 }
 forms.createCard=f=>{
  if(!f.q.trim()||!f.answer.trim())return
  if(ctx.p.own.length>=4000)return toast('Se ha alcanzado el límite de tarjetas personales por perfil.')
  ctx.p.own.push({id:'mine'+Date.now(),t:f.t,q:f.q.trim(),a:[f.answer.trim()],k:'f'})
  setUser();close();save();render();toast('Tarjeta añadida al cuaderno.')
 }
 actions.editCard=id=>{
  const card=ctx.p.own.find(c=>c.id===id)
  if(!card)return
  dialog('Editar tarjeta personal',`<form id="editCardForm" class="stack g16"><input type="hidden" name="id" value="${esc(card.id)}">${select('t','Tema',topicsOptions(),card.t)}${area('q','Pregunta',card.q,'required maxlength="650"')}${area('answer','Respuesta o regla',card.a[0],'required maxlength="2400"')}<div class="row">${submit('Guardar cambios','Save')}${btn('Cancelar','close')}</div></form>`)
 }
 forms.editCardForm=f=>{
  const card=ctx.p.own.find(c=>c.id===f.id)
  if(!card||!f.q.trim()||!f.answer.trim())return
  card.t=f.t;card.q=f.q.trim();card.a=[f.answer.trim()]
  setUser();close();save();render();toast('Tarjeta actualizada.')
 }
 actions.deleteCardAsk=id=>{
  if(!ctx.p.own.some(c=>c.id===id))return
  if(ctx.p.run?.ids.includes(id))return toast('Finaliza o cambia la sesión guardada antes de eliminar esta tarjeta.')
  confirmBox('¿Eliminar esta tarjeta personal?','Se borrará la tarjeta y su historial de repaso en este perfil.','Eliminar','deleteCard',id,'',true)
 }
 actions.deleteCard=id=>{
  const ix=ctx.p.own.findIndex(c=>c.id===id)
  if(ix<0)return
  ctx.p.own.splice(ix,1)
  delete ctx.p.seen[id];delete ctx.p.marks[id];delete ctx.p.notes[id];delete ctx.p.mistakes[id]
  setUser();close();save();render();toast('Tarjeta eliminada.')
 }
 actions.shortcuts=()=>dialog('Atajos de teclado',`<div class="stack g16">
  <div><div class="eyebrow mb8">Navegación general</div><ul class="keylist">
   <li><kbd>Ctrl+K</kbd><span>Abrir buscador global (desactivado en examen)</span></li>
   <li><kbd>?</kbd><span>Mostrar esta ayuda de atajos</span></li>
   <li><kbd>Esc</kbd><span>Cerrar el diálogo abierto</span></li>
  </ul></div>
  <div><div class="eyebrow mb8">Sesión de práctica y duelos</div><ul class="keylist">
   <li><kbd>1</kbd>–<kbd>4</kbd> / <kbd>A</kbd>–<kbd>D</kbd><span>Elegir opción de respuesta o categoría de contraste</span></li>
   <li><kbd>←</kbd> / <kbd>→</kbd><span>Ajustar nivel de confianza (Al azar / Con dudas / Lo sé)</span></li>
   <li><kbd>Espacio</kbd><span>Mostrar opciones ocultas o girar tarjeta de recuerdo</span></li>
   <li><kbd>Intro</kbd><span>Comprobar respuesta (también en Memoria exacta) y avanzar</span></li>
  </ul></div>
  ${slot('extraShortcuts')}
 </div>`,true)
 actions.importCards=t=>dialog('Importar tarjetas en lote',`<form id="importCardsForm" class="stack g16">
  ${select('t','Tema de destino',topicsOptions(),t||topicIds[0])}
  ${area('bulk','Una tarjeta por línea: Pregunta | Respuesta (o separadas por tabulador)','','required rows="8" placeholder="¿Plazo de recurso de reposición? | Un mes para interponer y un mes para resolver."')}
  <p class="dim">Hasta 200 tarjetas por tanda. Las líneas vacías o duplicadas exactas se omiten. Máximo 650 caracteres por pregunta y 2.400 por respuesta.</p>
  <div class="row">${submit('Importar tarjetas','FileUp')}${btn('Cancelar','close')}</div>
 </form>`,true)
 forms.importCardsForm=f=>{
  const lines=String(f.bulk||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  const existing=new Set(ctx.p.own.map(c=>c.q.toLowerCase()))
  let added=0,skipped=0,baseId=Date.now()
  for(const line of lines.slice(0,200)){
   const sep=line.includes('\t')?'\t':'|'
   const at=line.indexOf(sep)
   if(at<=0){skipped++;continue}
   const q=line.slice(0,at).trim().slice(0,650),ans=line.slice(at+1).trim().slice(0,2400)
   if(!q||!ans||existing.has(q.toLowerCase())||ctx.p.own.length>=4000){skipped++;continue}
   existing.add(q.toLowerCase())
   ctx.p.own.push({id:'mine'+(baseId+added),t:f.t,q,a:[ans],k:'f'})
   added++
  }
  if(!added)return toast('No se encontraron líneas válidas con formato «Pregunta | Respuesta».')
  setUser();close();save();render()
  toast(added+' '+(added===1?'tarjeta importada':'tarjetas importadas')+(skipped?' · '+skipped+' omitidas.':'.'))
 }
 actions.exportCards=()=>{
  if(!ctx.p.own.length)return toast('Aún no tienes tarjetas personales para exportar.')
  const cell=s=>{
   const clean=String(s||'').replace(/\r?\n/g,' ').replace(/\t/g,' ').trim()
   return /^[=+\-@]/.test(clean)?"'"+clean:clean
  }
  const rows=ctx.p.own.map(c=>[cell(c.q),cell(c.a[0]),cell(topicLabel(c.t))].join('\t'))
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([rows.join('\n')+'\n'],{type:'text/tab-separated-values;charset=utf-8'}))
  a.href=url;a.download='Faro-tarjetas-'+dayISO(dayOf())+'.tsv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
  toast('Tarjetas exportadas en formato TSV (compatible con Anki).')
 }
 actions.profiles=()=>dialog('Perfiles de estudio',`<p class="hint">Cada perfil tiene su propia planificación y progreso. Cualquiera con acceso a este navegador puede verlos.</p><div class="list mt">
  ${concat(ctx.db.users,u=>item(u.id===ctx.db.active?'CircleCheck':'UserRound',u.name,u.id===ctx.db.active?'Perfil activo':'Cambiar de perfil','switchUser',u.id))}</div>
  ${ctx.db.users.length<20?`<hr><form id="createUser" class="stack tight">${field('name','Nuevo perfil','','required maxlength="40" placeholder="Nombre o alias"')}${submit('Crear y cambiar','Plus')}</form>`:''}<div class="mt12">${link('Plan, nombre y copias','go','ajustes','SlidersHorizontal')}</div>`)
 actions.switchUser=id=>{
  if(ctx.p.exam&&id!==ctx.db.active)return dialog('Examen en curso',continueExam())
  stopMeasure();ctx.db.active=id;setUser();save();go('hoy')
 }
 forms.createUser=f=>{
  if(!f.name.trim())return
  if(ctx.p.exam)return dialog('Examen en curso',continueExam())
  const id='u'+Date.now()
  ctx.db.users.push({id,name:f.name.trim(),state:profile(D)});actions.switchUser(id)
 }
 function downloadJSON(obj,name){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}))
  a.href=url;a.download=name+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
 }
 actions.backup=()=>{
  stopMeasure()
  if(!ctx.stale){ctx.p.lastBackup=dayOf();save()}
  downloadJSON(ctx.db,'Faro-progreso-'+dayISO(dayOf())+'-'+Date.now());startMeasure()
  if(ctx.page==='ajustes'||ctx.page==='hoy')render()
  toast('Se ha solicitado la descarga de la copia de todos los perfiles.')
 }
 actions.linkBackup=async()=>{
  if(typeof window.showSaveFilePicker!=='function')return toast('Tu navegador no admite guardado directo en archivo. Usa «Descargar copia».')
  try{
   stopMeasure()
   const handle=await window.showSaveFilePicker({
    suggestedName:'Faro-'+cfg.id+'-progreso.json',
    types:[{description:'Copia JSON de Faro',accept:{'application/json':['.json']}}]
   })
   if(!ctx.stale){ctx.p.lastBackup=dayOf();save()}
   const w=await handle.createWritable()
   await w.write(JSON.stringify(ctx.db))
   await w.close()
   ctx.backupHandle=handle
   render()
   toast('Copia guardada en «'+handle.name+'».')
  }catch(err){if(err?.name!=='AbortError')toast('No se pudo escribir el archivo elegido.')}
  finally{startMeasure()}
 }
 actions.syncBackup=async()=>{
  if(!ctx.backupHandle)return actions.linkBackup()
  try{
   stopMeasure()
   if(!ctx.stale){ctx.p.lastBackup=dayOf();save()}
   const w=await ctx.backupHandle.createWritable()
   await w.write(JSON.stringify(ctx.db))
   await w.close()
   if(ctx.page==='ajustes'||ctx.page==='hoy')render()
   toast('Archivo «'+ctx.backupHandle.name+'» actualizado.')
  }catch(err){
   ctx.backupHandle=null;render()
   toast('Se perdió el permiso del archivo. Vuelve a vincularlo o descarga una copia.')
  }finally{startMeasure()}
 }
 actions.loadBackup=()=>{get('pick').value='';get('pick').dataset.mode='backup';get('pick').click()}
 actions.loadAudit=()=>{get('pick').value='';get('pick').dataset.mode='audit';get('pick').click()}
 get('pick').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return
  try{
   if(file.size>7000000)throw Error('Archivo demasiado grande. Selecciona un JSON de Faro.')
   const s=await file.text()
   if(e.target.dataset.mode==='audit')return hooks.readAudit?.(s)
   ctx.recoverSource=parseBackup(D,s)
   if(ctx.p.exam)throw Error('Finaliza el examen antes de restaurar una copia.')
   dialog('Restaurar copia',`<p>La copia contiene ${ctx.recoverSource.users.length} perfiles y ${addUp(ctx.recoverSource.users,u=>u.state.history.length)} pruebas terminadas. Sustituirá los perfiles locales. No se combinan los historiales.</p><div class="note sand mt12">Conserva una copia de los datos actuales si quieres volver a ellos.</div><div class="row mt">${btn('Descargar los actuales','backup','','','Download')}${btn('Sustituir y restaurar','restore','','danger')}</div>`)
  }catch(err){dialog('No se ha importado el archivo',`<p>${esc(err.message)}</p>`)}
 })
 actions.restore=()=>{
  if(!ctx.recoverSource||ctx.p.exam)return
  if(ctx.stale)return dialog('Guardado bloqueado',warning())
  const old=ctx.db
  ctx.db=ctx.recoverSource;ctx.db.revision=old.revision;ctx.recoverSource=null
  if(!save()){ctx.db=old;setUser();return dialog('No se pudo guardar',warning())}
  setUser();go('hoy');toast('Copia restaurada.')
 }
 views.ajustes=()=>{
  const s=ctx.p.settings
  return heading('Mi plan','Ajusta el trabajo a tu disponibilidad y guarda copias de tu progreso.',btn('Perfiles','profiles','','','Users'))+`
  <div class="workgrid"><form class="card stack" id="settings">
  <div>${sectionHead('Preferencias de estudio')}${field('name','Nombre o alias',ctx.who.name,'required maxlength="40" autocomplete="off"')}</div>
  <div class="split g16">${field('minutes','Minutos por sesión',s.minutes,'required type="number" min="5" max="180"')}${field('days','Días por semana',s.days,'required type="number" min="1" max="7"')}</div>
  ${field('cue','Mi señal para empezar',s.cue,'maxlength="230" placeholder="Después del desayuno haré cinco preguntas."')}

  ${field('date','Fecha objetivo personal, opcional',s.date,'type="date" max="2100-12-31"')}
  <p class="dim">Cerca de esta fecha se acortan algunos intervalos para facilitar un último repaso. La fecha es tuya. No hay un día oficial de examen configurado.</p>
  ${slot('preferences',s)}
  ${tick('hide','Pensar antes de mostrar las opciones en práctica',s.hide)}
  <hr class="no"><h3>Lectura</h3>
  ${select('scale','Tamaño de texto',{95:'Compacto',100:'Normal',110:'Grande',120:'Muy grande'},s.scale)}
  ${tick('dim','Usar tema oscuro',s.dim)}${submit('Guardar plan','Save')}</form>
  <div class="stack"><section class="card stack g16">${deco('CalendarDays')}<h2>Los próximos siete días</h2><p class="hint">Consulta las sesiones previstas y elige qué días de la semana prefieres estudiar. Guarda primero los cambios del formulario.</p>${btn('Ver agenda','go','semana','soft','CalendarDays')}</section><section class="card stack g16"><div class="between wrap">${deco('Archive','sky')}${tag(ctx.p.lastBackup?(ctx.p.lastBackup===dayOf()?'Copia hoy':'Copia '+prettyDay(ctx.p.lastBackup)):'Sin copia aún',ctx.p.lastBackup?'tint':'sand')}</div><h2>Datos y copias</h2>
  <p class="hint">El progreso se guarda en este navegador para esta ruta de archivo. Cambiar de carpeta o dispositivo, usar modo privado o borrar los datos del navegador puede dejarte sin el historial.</p>
  ${btn('Descargar copia','backup','','main','Download')}${btn('Importar copia','loadBackup','','','Upload')}
  ${typeof window.showSaveFilePicker==='function'?(ctx.backupHandle?btn('Actualizar «'+ctx.backupHandle.name+'»','syncBackup','','soft','FolderCheck'):btn('Vincular archivo de respaldo','linkBackup','','','HardDrive')):''}
  <p class="dim">La copia JSON incluye los perfiles, respuestas y notas sin cifrar. Guárdala en un lugar privado. Antes de mover o actualizar el HTML, descarga una copia.</p></section>
  <section class="card stack g16"><h3>Usar otro dispositivo</h3><p class="hint">Puedes abrir el HTML directamente o usar «Abrir Faro en servidor local.cmd» en Windows para acceder con una dirección estable (y desde Android en tu misma Wi-Fi con la opción <code>--lan</code>). Si abres el HTML suelto en Android, usa un navegador que permita JavaScript y almacenamiento local, fuera de la vista previa.</p><p class="hint">Para trasladar tu progreso entre equipos, exporta el JSON más reciente e impórtalo en el dispositivo de destino (o guarda el archivo vinculado en una carpeta sincronizada).</p></section>
  <section class="card"><h3>Faro · ${esc(cfg.title)}</h3><p class="dim mt8">Versión ${esc(version)} · Edición de ${esc(cfg.reviewed.split("-").reverse().join("/"))}. Aplicación independiente. No necesita cuenta ni envía tus respuestas.</p><div class="row mt8">${link('Atajos de teclado','shortcuts','','Keyboard')}${link('Créditos y licencias','licenses','','ExternalLink')}</div></section>
  </div></div>`
 }
 forms.settings=f=>{
  if(!f.name.trim())return toast('Escribe un nombre o alias.')
  ctx.who.name=f.name.trim()
  if(ctx.p.settings.days!==+f.days)delete ctx.p.settings.weekdays
  Object.assign(ctx.p.settings,{minutes:+f.minutes,days:+f.days,date:f.date,cue:f.cue.trim(),scale:+f.scale,dim:!!f.dim,hide:!!f.hide,...hooks.settings?.(f)})
  setUser();save();go('hoy');if(!ctx.saveError)toast('Plan guardado.')
 }
 actions.licenses=()=>dialog('Créditos y licencias',`<p>Faro utiliza iconos Lucide y las familias Manrope y Source Sans 3. La ilustración del faro es propia.</p>${slot('legal')}${get('licencias').innerHTML}`,true)
 Object.assign(ctx,{
  changedRefs
 })
}
