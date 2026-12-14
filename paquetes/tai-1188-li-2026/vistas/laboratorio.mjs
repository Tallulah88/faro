import {labKinds,labProblem} from '../generador.mjs'
import {dayOf,dayStat,shuffled} from '../../../src/motor.mjs'

export function laboratorio(ctx){
 const {
  accurate,actions,bar,btn,citation,concat,continueExam,dialog,esc,forms,go,heading,item,itime,
  link,render,save,submit,tag,tick,toast,
  views
 }=ctx
 let lab=null
 let labTimed=false
 actions.lab=()=>{
  const kinds=Object.entries(labKinds)
  dialog('Laboratorio de cálculo',`<p class="hint mb12">Cinco problemas por ronda, sin opciones ni penalización. Cambian los datos, se mantiene el razonamiento. Escribe valores enteros sin separador de miles.</p>
  <div class="mb">${tick('labTimed','Modo contrarreloj (medir tiempo y marca personal con 5/5 o 4/5)',labTimed)}</div>
  <div class="list">${concat(kinds,([id,k])=>item(id==='mixed'?'Zap':'Calculator',k,ctx.p.lab[id]?accurate(ctx.p.lab[id].w,ctx.p.lab[id].n)+' aciertos'+(ctx.p.lab[id].bestMs?' · mejor '+itime(ctx.p.lab[id].bestMs):''):'5 ejercicios','startLab',id,id==='mixed'?'sand':''))}</div>`)
 }
 document.addEventListener('change',e=>{if(e.target.name==='labTimed')labTimed=e.target.checked})
 actions.startLab=(kind,forceTimed='')=>{
  if(ctx.p.exam)return dialog('Examen abierto',continueExam())
  const mix=shuffled(Object.keys(labKinds).filter(x=>x!=='mixed'))
  const timed=forceTimed==='1'?true:forceTimed==='0'?false:labTimed
  lab={kind,timed,i:0,round:shuffled([0,1,2,3,4]).map((v,i)=>labProblem(kind==='mixed'?mix[i]:kind,v)),answers:[],itemAt:Date.now(),totalMs:0,newRecord:false}
  go('lab')
 }
 actions.labNext=()=>{lab.i++;lab.itemAt=Date.now();render(true)}
 views.lab=()=>{
  const i=lab.i,n=lab.round.length,w=lab.answers.filter(x=>x.ok).length,cur=lab.round[i],v=lab.answers[i]
  return heading(labKinds[lab.kind],'Ronda de cinco · actividad didáctica'+(lab.timed?' · contrarreloj':''),link('Salir','go','practica','X'))+
  `<div class="card" style="max-width:820px">
  <div class="between wrap mb12"><div class="row">${tag(i<n?'Reto '+(i+1)+' / 5':'Ronda completa','tint','Zap')}${lab.timed?tag('Contrarreloj','sky','Timer'):''}${lab.newRecord?tag('Nueva mejor marca','sand','Trophy'):''}</div><b>${w} de ${lab.answers.length} aciertos</b></div>${bar(lab.answers.length,n)}
  ${cur?`<h2 class="stem mt mb">${esc(cur.q)}</h2>
  ${v?`<div class="feedback"><h3 class="${v.ok?'good':'bad'}">${v.ok?'Correcto':'Tu respuesta fue '+v.given} · Solución ${cur.answer}</h3>
  <p class="mt8">${esc(cur.why)}</p>${citation(cur)}</div><div class="row mt">${btn(i===4?'Terminar ronda':'Siguiente reto','labNext','','main','ArrowRight')}</div>`:`<form id="solve" class="stack"><label class="field">Respuesta entera, sin unidades<input type="text" name="value" aria-label="Respuesta numérica" inputmode="text" autocomplete="off" required maxlength="15" pattern="(-|[+]|−)?[0-9]+" placeholder="Ej. 256"></label><div>${submit('Comprobar')}</div></form>`}`:
  `<h2 class="mt">${w===n?'¡Cinco de cinco!':'Has resuelto '+w+' de cinco'}</h2><p class="hint mt8">${lab.timed?'Tiempo total: '+itime(lab.totalMs)+' ('+itime(Math.round(lab.totalMs/n))+' por cálculo). '+(w>=4?'Precisión válida para marca personal.':'Hace falta al menos 4/5 para registrar marca.'):w===n?'Prueba con otros datos para comprobar si el método se mantiene.':'Repasa el paso que cambió el resultado y prueba con datos nuevos.'}</p>
  ${concat(lab.round,(problem,j)=>`<details class="mt12"><summary>${lab.answers[j].ok?'Acierto':'Revisar'} · ${esc(labKinds[problem.kind])} · ${problem.answer}</summary><p class="pre">${esc(problem.q)}</p><p class="mt8">${esc(problem.why)}</p>${link('Estudiar el tema','tema',problem.t)}</details>`)}
  <div class="row mt">${btn('Otra ronda','startLab',lab.kind,'main','RotateCcw',lab.timed?'1':'0')}${btn('Cambiar reto','lab','','','Zap')}</div>`}</div>`
 }
 forms.solve=f=>{
  const problem=lab.round[lab.i]
  if(!problem||lab.answers[lab.i])return
  if(!/^[-+−]?[0-9]+$/.test(f.value))return toast('Escribe un número entero sin unidades ni separadores.')
  const given=Number(f.value.replace('−','-')),ok=given===problem.answer
  const ms=Math.max(100,Math.min(600000,Date.now()-lab.itemAt))
  lab.totalMs+=ms
  lab.answers.push({given,ok,ms})
  const s=ctx.p.lab[lab.kind]??={n:0,w:0};s.n++;s.w+=+ok
  if(lab.answers.length===lab.round.length&&lab.timed&&lab.answers.filter(x=>x.ok).length>=4&&(!s.bestMs||lab.totalMs<s.bestMs)){
   s.bestMs=lab.totalMs
   lab.newRecord=true
  }
  const d=dayStat(ctx.p,dayOf());d.labs++;ctx.p.daily[dayOf()]=d
  if(!ok){const k='weak'+problem.t;ctx.p.stats[k]=Math.min(4,(ctx.p.stats[k]||0)+1)}
  save();render()
 }
}
