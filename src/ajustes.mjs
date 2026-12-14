function changedRefs(keys){
 const changed=p.audit?.items.filter(x=>keys.includes(x.id)&&x.result==='cambio')||[]
 return changed.length?`<div class="note sand mb">Se ha detectado un cambio en ${esc(changed.map(v=>D.refs[v.id]?.label).join(', '))}. Comprueba la vigencia antes de memorizar los detalles. ${link('Ver revisión','go','fuentes')}</div>`:''
}
actions.mark=(id,k)=>{
 const m=p.marks[id]||{}
 m[k]=!m[k];p.marks[id]=m
 save();render()
 if(k==='star')toast(m.star?'Guardada en el cuaderno.':'Retirada de guardadas.')
}
actions.pauseAsk=id=>{
 if(p.marks[id]?.paused)return actions.mark(id,'paused')
 confirmBox('¿Apartar esta pregunta?','Se excluye de las próximas sesiones y, si pertenece a un supuesto, se suspende ese caso completo. Conserva su historial y puedes reactivarla en el cuaderno.','Apartar','pauseItem',id)
}
actions.pauseItem=id=>{close();actions.mark(id,'paused');toast('Pregunta apartada para revisión.')}
actions.note=id=>{
 const q=qBy[id]
 dialog('Nota personal',`<form id="writeNote" class="stack"><input type="hidden" name="id" value="${esc(id)}"><p class="hint">${esc(q?.q||topicLabel(id.slice(1)))}</p>${area('note','La próxima vez me fijaré en…',p.notes[id]||'','maxlength="4000" rows="5"')}<div class="row">${submit('Guardar nota','Save')}${q?btn('Guardar y crear tarjeta','newCard',q.t,'','Plus'):''}</div></form>`)
}
forms.writeNote=f=>{if(f.note.trim())p.notes[f.id]=f.note.trim();else delete p.notes[f.id];close();save();render();toast('Apuntes actualizados.')}
actions.newCard=t=>{
 const note=$('#writeNote textarea')?.value
 const noteId=$('#writeNote input[name=id]')?.value
 if(noteId&&note?.trim()){p.notes[noteId]=note.trim();save()}
 dialog('Tarjeta personal',`<form id="createCard" class="stack g16">${select('t','Tema',topicsOptions(),t||'11')}${area('q','Pregunta','','required maxlength="650"')}${area('answer','Respuesta o regla',note?.slice(0,2400)||'','required maxlength="2400"')}<p class="dim">Solo para este perfil. Se identifica como material personal y participa en el repaso.</p>${submit('Guardar tarjeta','Plus')}</form>`)
}
forms.createCard=f=>{
 if(!f.q.trim()||!f.answer.trim())return
 p.own.push({id:'mine'+Date.now(),t:f.t,q:f.q.trim(),a:[f.answer.trim()],k:'f'})
 setUser();close();save();render();toast('Tarjeta añadida al cuaderno.')
}
actions.profiles=()=>dialog('Perfiles de estudio',`<p class="hint">Cada perfil tiene su propia planificación y progreso. Cualquiera con acceso a este navegador puede verlos.</p><div class="list mt">
 ${concat(db.users,u=>item(u.id===db.active?'CircleCheck':'UserRound',u.name,u.id===db.active?'Perfil activo':'Cambiar de perfil','switchUser',u.id))}</div>
 ${db.users.length<20?`<hr><form id="createUser" class="stack tight">${field('name','Nuevo perfil','','required maxlength="40" placeholder="Nombre o alias"')}${submit('Crear y cambiar','Plus')}</form>`:''}<div class="mt12">${link('Plan, nombre y copias','go','ajustes','SlidersHorizontal')}</div>`)
actions.switchUser=id=>{
 if(p.exam&&id!==db.active)return dialog('Examen en curso',continueExam())
 stopMeasure();db.active=id;setUser();save();go('hoy')
}
forms.createUser=f=>{
 if(!f.name.trim())return
 if(p.exam)return dialog('Examen en curso',continueExam())
 const id='u'+Date.now()
 db.users.push({id,name:f.name.trim(),state:profile()});actions.switchUser(id)
}
function downloadJSON(obj,name){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}))
 a.href=url;a.download=name+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
actions.backup=()=>{
 stopMeasure();downloadJSON(db,'Faro-progreso-'+dayISO(dayOf())+'-'+Date.now());startMeasure()
 toast('Se ha solicitado la descarga de la copia de todos los perfiles.')
}
actions.loadBackup=()=>{get('pick').value='';get('pick').dataset.mode='backup';get('pick').click()}
actions.loadAudit=()=>{get('pick').value='';get('pick').dataset.mode='audit';get('pick').click()}
get('pick').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>7000000)throw Error('Archivo demasiado grande. Selecciona un JSON de Faro.')
  const s=await file.text()
  if(e.target.dataset.mode==='audit')return readAudit(s)
  recoverSource=parseBackup(D,s)
  if(p.exam)throw Error('Finaliza el examen antes de restaurar una copia.')
  dialog('Restaurar copia',`<p>La copia contiene ${recoverSource.users.length} perfiles y ${addUp(recoverSource.users,u=>u.state.history.length)} pruebas terminadas. Sustituirá los perfiles locales. No se combinan los historiales.</p><div class="note sand mt12">Conserva una copia de los datos actuales si quieres volver a ellos.</div><div class="row mt">${btn('Descargar los actuales','backup','','','Download')}${btn('Sustituir y restaurar','restore','','danger')}</div>`)
 }catch(err){dialog('No se ha importado el archivo',`<p>${esc(err.message)}</p>`)}
})
actions.restore=()=>{
 if(!recoverSource||p.exam)return
 if(stale)return dialog('Guardado bloqueado',warning())
 const old=db
 db=recoverSource;db.revision=old.revision;recoverSource=null
 if(!save()){db=old;setUser();return dialog('No se pudo guardar',warning())}
 setUser();go('hoy');toast('Copia restaurada.')
}
views.ajustes=()=>{
 const s=p.settings
 return heading('Mi plan','Ajusta el trabajo a tu disponibilidad y guarda copias de tu progreso.',btn('Perfiles','profiles','','','Users'))+`
 <div class="workgrid"><form class="card stack" id="settings">
 <div>${sectionHead('Preferencias de estudio')}${field('name','Nombre o alias',who.name,'required maxlength="40" autocomplete="off"')}</div>
 <div class="split g16">${field('minutes','Minutos por sesión',s.minutes,'required type="number" min="5" max="180"')}${field('days','Días por semana',s.days,'required type="number" min="1" max="7"')}</div>
 ${field('cue','Mi señal para empezar',s.cue,'maxlength="230" placeholder="Después del desayuno haré cinco preguntas."')}
 ${select('route','Opción a reforzar en el plan',{'0':'Explorar las dos',...cfg.routes},s.route)}
 ${field('date','Fecha objetivo personal, opcional',s.date,'type="date" min="2026-01-01" max="2100-12-31"')}
 <p class="dim">Cerca de esta fecha se acortan algunos intervalos para facilitar un último repaso. La fecha es tuya. No hay un día oficial de examen configurado.</p>
 <div class="split g16">${field('goalT','Meta neta de teoría / 80',s.goalT,'required type="number" min="0" max="80" step="0.01"')}${field('goalP','Meta neta de práctico / 20',s.goalP,'required type="number" min="0" max="20" step="0.01"')}</div>
 <p class="dim">Metas de entrenamiento editables. Las decide cada aspirante y no representan cortes ni pronósticos.</p>
 ${tick('hide','Pensar antes de mostrar las opciones en práctica',s.hide)}${tick('shownDeadline','Ver el aviso del plazo de inscripción mientras esté abierto',s.shownDeadline)}
 <hr class="no"><h3>Lectura</h3>
 ${select('scale','Tamaño de texto',{95:'Compacto',100:'Normal',110:'Grande',120:'Muy grande'},s.scale)}
 ${tick('dim','Usar tema oscuro',s.dim)}${submit('Guardar plan','Save')}</form>
 <div class="stack"><section class="card stack g16">${deco('CalendarDays')}<h2>Los próximos siete días</h2><p class="hint">Consulta las sesiones previstas y elige qué días de la semana prefieres estudiar. Guarda primero los cambios del formulario.</p>${btn('Ver agenda','go','semana','soft','CalendarDays')}</section><section class="card stack g16">${deco('Archive','sky')}<h2>Datos y copias</h2>
 <p class="hint">El progreso se guarda en este navegador para esta ruta de archivo. Cambiar de carpeta o dispositivo, usar modo privado o borrar los datos del navegador puede dejarte sin el historial.</p>
 ${btn('Descargar copia','backup','','main','Download')}${btn('Importar copia','loadBackup','','','Upload')}
 <p class="dim">La copia JSON incluye los perfiles, respuestas y notas sin cifrar. Guárdala en un lugar privado. Antes de mover o actualizar el HTML, descarga una copia.</p></section>
 <section class="card stack g16"><h3>Usar otro dispositivo</h3><p class="hint">Copia el HTML y tu respaldo. En Android abre el archivo completo en un navegador que permita JavaScript y almacenamiento local, e importa el JSON. Las vistas previas de archivos pueden bloquear la ejecución o el guardado.</p><p class="hint">Al volver, exporta la versión más reciente e impórtala en el equipo de destino. La transferencia es manual.</p></section>
 <section class="card"><h3>Faro · TAI 2026</h3><p class="dim mt8">Versión 1.0 · Edición de 14/12/2026. Aplicación independiente, sin afiliación con INAP. No necesita cuenta ni envía tus respuestas.</p>${link('Créditos y licencias','licenses','','ExternalLink')}</section>
 </div></div>`
}
forms.settings=f=>{
 if(!f.name.trim())return toast('Escribe un nombre o alias.')
 who.name=f.name.trim()
 if(p.settings.days!==+f.days)delete p.settings.weekdays
 Object.assign(p.settings,{minutes:+f.minutes,days:+f.days,date:f.date,goalT:+f.goalT,goalP:+f.goalP,cue:f.cue.trim(),route:f.route,scale:+f.scale,dim:!!f.dim,hide:!!f.hide,shownDeadline:!!f.shownDeadline})
 setUser();save();go('hoy');if(!saveError)toast('Plan guardado.')
}
actions.licenses=()=>dialog('Créditos y licencias',`<p>Faro utiliza iconos Lucide y las familias Manrope y Source Sans 3. La ilustración del faro es propia.</p><p class="mt12 mb">Cuestionarios y plantillas oficiales enlazados desde el ${external('INAP',D.sources.aviso)}. Emplea los originales para uso privado. Las preguntas didácticas y la clasificación temática son independientes.</p>${get('licencias').innerHTML}`,true)
