import {dayISO,dayOf,profile,resetRecall} from './motor.mjs'
import {backupLabel,downloadText} from './copias.mjs'

import {exportTSV,importCards,newId,maxCards} from './tarjetas.mjs'

export function ajustes(ctx){
 const {
  $,D,actions,area,btn,cfg,close,concat,confirmBox,continueExam,deco,dialog,esc,field,forms,get,
  go,heading,hooks,item,link,prettyDay,render,save,sectionHead,select,slot,transact,
  stopMeasure,submit,tag,tick,toast,topicIds,topicLabel,topicsOptions,version,views,
  warning
 }=ctx
 actions.backupPanel=()=>{
  if(ctx.page==='ajustes')close()
  else go('ajustes')
  const box=get('backupPanel')
  box.focus({preventScroll:true});box.scrollIntoView({block:'start'})
 }
 actions.shareFaro=()=>{
  const {url,qr}=ctx.share
  dialog('Compartir Faro',`<p>Escanea el código con el móvil o envía el enlace. Cada persona empieza con su propio perfil.</p>
  <div class="tc mt12"><img alt="Código QR de la dirección pública de Faro" width="222" style="max-width:100%;height:auto" src="${esc(qr)}"></div>
  <div class="tc">${ctx.external(url,url,'link')}</div>
  <div class="row mt">${btn('Copiar enlace','copySite','','main','Copy')}${navigator.share?btn('Compartir…','sendSite','','','Send'):''}</div>
  <p id="shareStatus" role="status" class="small mt8"></p>
  <p class="hint mt12">En Chrome para Android, abre el menú ⋮ y elige «Instalar» o «Añadir a pantalla de inicio». Si recibes el enlace por un chat, ábrelo primero en Chrome.</p>`)
 }
 const notifyShare=msg=>{const el=get('shareStatus');if(el)el.textContent=msg}
 actions.copySite=async()=>{
  try{await navigator.clipboard.writeText(ctx.share.url);notifyShare('Enlace copiado.')}
  catch{notifyShare('Mantén pulsado el enlace o usa el botón derecho para copiarlo.')}
 }
 actions.sendSite=async()=>{
  try{await navigator.share({title:'Faro',url:ctx.share.url})}
  catch(e){if(e.name!=='AbortError')notifyShare('Usa «Copiar enlace» para compartir Faro.')}
 }
 function formError(form,message='No se ha podido guardar. Los datos se mantienen sin cambios. Comprueba el espacio disponible y si hay otra pestaña de Faro abierta.'){
  const box=get('formAlert')||document.createElement('p')
  box.id='formAlert';box.className='note rose';box.setAttribute('role','alert');box.textContent=message
  form.appendChild(box);box.scrollIntoView({block:'nearest'})
 }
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
 forms.createCard=(f,form)=>{
  if(!f.q.trim()||!f.answer.trim())return formError(form,'Escribe una pregunta y una respuesta.')
  if(ctx.p.own.length>=maxCards)return formError(form,'Se ha alcanzado el límite de tarjetas personales por perfil.')
  const card={id:newId('mine',ctx.p.own)(),t:f.t,q:f.q.trim(),a:[f.answer.trim()],k:'f'}
  if(!transact(p=>p.own.push(card)))return formError(form)
  close();render();toast('Tarjeta añadida al cuaderno.')
 }
 actions.editCard=id=>{
  if(ctx.p.run?.ids.includes(id))return toast('Finaliza o cambia la sesión guardada antes de editar esta tarjeta.')
  const card=ctx.p.own.find(c=>c.id===id)
  if(!card)return
  dialog('Editar tarjeta personal',`<form id="editCardForm" class="stack g16"><input type="hidden" name="id" value="${esc(card.id)}">${select('t','Tema',topicsOptions(),card.t)}${area('q','Pregunta',card.q,'required maxlength="650"')}${area('answer','Respuesta o regla',card.a[0],'required maxlength="2400"')}<div class="row">${submit('Guardar cambios','Save')}${btn('Cancelar','close')}</div></form>`)
 }
 forms.editCardForm=(f,form)=>{
  const card=ctx.p.own.find(c=>c.id===f.id)
  if(!card||ctx.p.run?.ids.includes(f.id))return
  const q=f.q.trim(),answer=f.answer.trim()
  if(!q||!answer)return formError(form,'Escribe una pregunta y una respuesta.')
  if(!transact(p=>{
   const saved=p.own.find(c=>c.id===f.id)
   if(p.seen[f.id]&&(card.t!==f.t||card.q!==q||card.a[0]!==answer))p.seen[f.id]=resetRecall(p.seen[f.id])
   Object.assign(saved,{t:f.t,q,a:[answer]})
  }))return formError(form)
  close();render();toast('Tarjeta actualizada.')
 }
 actions.deleteCardAsk=id=>{
  if(!ctx.p.own.some(c=>c.id===id))return
  if(ctx.p.run?.ids.includes(id))return toast('Finaliza o cambia la sesión guardada antes de eliminar esta tarjeta.')
  confirmBox('¿Eliminar esta tarjeta personal?','Se borrará la tarjeta y su historial de repaso en este perfil.','Eliminar','deleteCard',id,'',true)
 }
 actions.deleteCard=id=>{
  const ix=ctx.p.own.findIndex(c=>c.id===id)
  if(ix<0||ctx.p.run?.ids.includes(id))return
  if(!transact(p=>{
   p.own.splice(ix,1)
   delete p.seen[id];delete p.marks[id];delete p.notes[id];delete p.mistakes[id]
  }))return dialog('Se conserva la tarjeta',warning())
  close();render();toast('Tarjeta eliminada.')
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
   <li><kbd>P</kbd><span>Pausar una práctica sin salir de la pregunta</span></li>
   <li><kbd>Espacio</kbd><span>Mostrar opciones ocultas o girar tarjeta de recuerdo</span></li>
   <li><kbd>Intro</kbd><span>Comprobar respuesta (también en Memoria exacta) y avanzar</span></li>
  </ul></div>
  ${slot('extraShortcuts')}
 </div>`,true)
 actions.importCards=t=>dialog('Importar tarjetas en lote',`<form id="importCardsForm" class="stack g16">
  ${select('t','Tema de destino',topicsOptions(),t||topicIds[0])}
  ${area('bulk','Una tarjeta por línea, con barra vertical o tabulador','','required rows="8" placeholder="Pregunta | Respuesta"')}
  <p class="dim">Pega texto o el TSV completo de este programa. El TSV conserva su tema. Se omiten duplicados exactos y filas con más de 650 caracteres en la pregunta o 2.400 en la respuesta. Capacidad disponible de ${maxCards-ctx.p.own.length} tarjetas, sujeta al espacio del navegador.</p>
  <div class="row">${submit('Importar tarjetas','FileUp')}${btn('Cancelar','close')}</div>
 </form>`,true)
 forms.importCardsForm=(f,form)=>{
  const {cards,omitted}=importCards(f.bulk,ctx.p.own,f.t,topicsOptions())
  const {invalid,duplicate,limit}=omitted
  const info=[invalid&&invalid+' con formato, tema o longitud no admitidos',duplicate&&duplicate+' duplicadas',limit&&limit+' fuera del límite'].filter(Boolean).join(' · ')
  if(!cards.length)return formError(form,'Ninguna tarjeta nueva. '+info)
  if(!transact(p=>p.own.push(...cards)))return formError(form,'No se ha guardado el lote. Se conserva el texto. Comprueba si hay otra pestaña abierta o prueba con un lote menor.')
  close();render()
  const msg=cards.length+(cards.length===1?' tarjeta importada.':' tarjetas importadas.')
  if(info)dialog(msg,`<p>Filas omitidas · ${esc(info)}.</p><div class="row mt">${btn('Cerrar','close','','main')}</div>`)
  else toast(msg)
 }
 actions.exportCards=()=>{
  if(!ctx.p.own.length)return toast('Aún no tienes tarjetas personales para exportar.')
  downloadText(exportTSV(ctx.p.own,topicLabel),'Faro-tarjetas-'+dayISO(dayOf())+'.tsv','text/tab-separated-values;charset=utf-8')
  toast('TSV para Anki solicitado. Incluye pregunta, respuesta y tema.')
 }
 actions.profiles=()=>dialog('Perfiles de estudio',`<p class="hint">Cada perfil tiene su propia planificación y progreso. Cualquiera con acceso a este navegador puede verlos.</p><div class="list mt">
  ${concat(ctx.db.users,u=>item(u.id===ctx.db.active?'CircleCheck':'UserRound',u.name,u.id===ctx.db.active?'Perfil activo':'Cambiar de perfil','switchUser',u.id))}</div>
  ${ctx.db.users.length<20?`<hr><form id="createUser" class="stack tight">${field('name','Nuevo perfil','','required maxlength="40" placeholder="Nombre o alias"')}${submit('Crear y cambiar','Plus')}</form>`:''}<div class="mt12">${link('Plan, nombre y copias','go','ajustes','SlidersHorizontal')}</div>`)
 actions.switchUser=id=>{
  if(ctx.p.exam&&id!==ctx.db.active)return dialog('Examen en curso',continueExam())
  if(!ctx.db.users.some(u=>u.id===id))return
  stopMeasure()
  if(!transact((p,u,next)=>{next.active=id}))return dialog('No se pudo cambiar de perfil',warning())
  ctx.runDraft=ctx.lastRun=null
  go('hoy');hooks.clock?.()
 }
 forms.createUser=(f,form)=>{
  if(!f.name.trim())return formError(form,'Escribe un nombre o alias.')
  if(ctx.p.exam)return dialog('Examen en curso',continueExam())
  if(ctx.db.users.length>=20)return formError(form,'Se ha alcanzado el máximo de perfiles.')
  stopMeasure()
  const id=newId('u',ctx.db.users)()
  if(!transact((p,u,next)=>{
   next.users.push({id,name:f.name.trim(),state:profile(D)});next.active=id
  }))return formError(form)
  ctx.runDraft=ctx.lastRun=null
  go('hoy')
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
  <div class="stack"><section class="card stack g16">${deco('CalendarDays')}<h2>Los próximos siete días</h2><p class="hint">Consulta las sesiones previstas y elige qué días de la semana prefieres estudiar. Guarda primero los cambios del formulario.</p>${btn('Ver agenda','go','semana','soft','CalendarDays')}</section><section class="card stack g16" id="backupPanel" tabindex="-1"><div class="between wrap">${deco('Archive','sky')}${tag(backupLabel(ctx.p,prettyDay),ctx.p.backupKind==='verified'?'tint':'sand')}</div><h2>Datos y copias</h2>
  <p class="hint">${location.protocol==='file:'?'Tu progreso se guarda en este navegador para esta ruta de archivo.':'Tu progreso se guarda en este navegador para este sitio.'} Usa siempre el mismo navegador y evita el modo privado. Borrar los datos del sitio elimina el historial local.</p>
  ${ctx.db.users.length>1?btn('Descargar solo mi perfil','backup','single','main','UserRound')+btn('Descargar todos los perfiles','backup','','','Download'):btn('Descargar copia','backup','','main','Download')}${btn('Importar copia','loadBackup','','','Upload')}
  ${typeof window.showSaveFilePicker==='function'?(ctx.backupHandle?btn('Actualizar «'+ctx.backupHandle.name+'»','syncBackup','','soft','FolderCheck')+link('Desvincular archivo','unlinkBackup'):btn('Vincular archivo de respaldo','linkBackup','','','HardDrive')):''}
  <p class="dim">Las copias contienen notas y respuestas sin cifrar. Guárdalas en privado y verifica la descarga.${typeof window.showSaveFilePicker==='function'?' El archivo vinculado incluye todos los perfiles y el vínculo solo dura en esta pestaña.':''}</p></section>
  <section class="card stack g16"><div class="between wrap"><h3>Usar otro dispositivo</h3>${ctx.share?btn('Compartir Faro','shareFaro','','soft small','Send'):''}</div>
  ${ctx.share?`<p class="hint">Abre ${ctx.external('Faro en el navegador',ctx.share.url)} desde el móvil. En Chrome para Android puedes instalarlo desde el menú ⋮. La primera carga requiere conexión.</p>`:''}
  ${ctx.webStatus?`<p class="hint" id="offlineStatus" role="status">${esc(ctx.webStatus)}</p>`:''}
  <p class="hint">Para cambiar de dispositivo, descarga tu copia y elige «Importar copia» en el destino. «Añadir como perfil nuevo» conserva los historiales por separado. Los dispositivos no se sincronizan automáticamente.</p></section>
  <section class="card"><h3>Faro · ${esc(cfg.title)}</h3><p class="dim mt8">Versión ${esc(version)} · Edición de ${esc(cfg.reviewed.split("-").reverse().join("/"))}. Aplicación independiente. No necesita cuenta ni envía tus respuestas.</p><div class="row mt8">${link('Atajos de teclado','shortcuts','','Keyboard')}${link('Créditos y licencias','licenses','','ExternalLink')}</div></section>
  </div></div>`
 }
 forms.settings=(f,form)=>{
  if(!f.name.trim())return formError(form,'Escribe un nombre o alias.')
  if(!transact((p,u)=>{
   u.name=f.name.trim()
   if(p.settings.days!==+f.days)delete p.settings.weekdays
   Object.assign(p.settings,{minutes:+f.minutes,days:+f.days,date:f.date,cue:f.cue.trim(),scale:+f.scale,dim:!!f.dim,hide:!!f.hide,...hooks.settings?.(f)})
  }))return formError(form)
  go('hoy');toast('Plan guardado.')
 }
 actions.licenses=()=>dialog('Créditos y licencias',`<p>Faro utiliza iconos Lucide y las familias Manrope y Source Sans 3. La ilustración del faro es propia.</p>${slot('legal')}${get('licencias').innerHTML}`,true)
 Object.assign(ctx,{
  changedRefs
 })
}
