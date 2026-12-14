import {labKinds,labProblem} from '../generador.mjs'
import {dayOf,dayStat,shuffled} from '../../../src/motor.mjs'

export function laboratorio(ctx){
 const {
  accurate,actions,bar,btn,citation,concat,continueExam,dialog,esc,forms,go,heading,item,link,render,
  save,submit,tag,toast,
  views
 }=ctx
 let lab=null
 actions.lab=()=>{
  const kinds=Object.entries(labKinds)
  dialog('Laboratorio de cálculo',`<p class="hint mb">Cinco problemas por ronda, sin opciones ni penalización. Cambian los datos, se mantiene el razonamiento. Escribe valores enteros sin separador de miles.</p><div class="list">${concat(kinds,([id,k])=>item(id==='mixed'?'Zap':'Calculator',k,ctx.p.lab[id]?accurate(ctx.p.lab[id].w,ctx.p.lab[id].n)+' aciertos':'5 ejercicios','startLab',id,id==='mixed'?'sand':''))}</div>`)
 }
 actions.startLab=kind=>{
  if(ctx.p.exam)return dialog('Examen abierto',continueExam())
  const mix=shuffled(Object.keys(labKinds).filter(x=>x!=='mixed'))
  lab={kind,i:0,round:shuffled([0,1,2,3,4]).map((v,i)=>labProblem(kind==='mixed'?mix[i]:kind,v)),answers:[]}
  go('lab')
 }
 actions.labNext=()=>{lab.i++;render(true)}
 views.lab=()=>{
  const i=lab.i,n=lab.round.length,w=lab.answers.filter(x=>x.ok).length,cur=lab.round[i],v=lab.answers[i]
  return heading(labKinds[lab.kind],'Ronda de cinco · actividad didáctica',link('Salir','go','practica','X'))+
  `<div class="card" style="max-width:820px">
  <div class="between mb12">${tag(i<n?'Reto '+(i+1)+' / 5':'Ronda completa','tint','Zap')}<b>${w} de ${lab.answers.length} aciertos</b></div>${bar(lab.answers.length,n)}
  ${cur?`<h2 class="stem mt mb">${esc(cur.q)}</h2>
  ${v?`<div class="feedback"><h3 class="${v.ok?'good':'bad'}">${v.ok?'Correcto':'Tu respuesta fue '+v.given} · Solución ${cur.answer}</h3>
  <p class="mt8">${esc(cur.why)}</p>${citation(cur)}</div><div class="row mt">${btn(i===4?'Terminar ronda':'Siguiente reto','labNext','','main','ArrowRight')}</div>`:`<form id="solve" class="stack"><label class="field">Respuesta entera, sin unidades<input type="text" name="value" aria-label="Respuesta numérica" inputmode="text" autocomplete="off" required maxlength="15" pattern="(-|[+]|−)?[0-9]+" placeholder="Ej. 256"></label><div>${submit('Comprobar')}</div></form>`}`:
  `<h2 class="mt">${w===n?'¡Cinco de cinco!':'Has resuelto '+w+' de cinco'}</h2><p class="hint mt8">${w===n?'Prueba con otros datos para comprobar si el método se mantiene.':'Repasa el paso que cambió el resultado y prueba con datos nuevos.'}</p>
  ${concat(lab.round,(problem,j)=>`<details class="mt12"><summary>${lab.answers[j].ok?'Acierto':'Revisar'} · ${esc(labKinds[problem.kind])} · ${problem.answer}</summary><p class="pre">${esc(problem.q)}</p><p class="mt8">${esc(problem.why)}</p>${link('Estudiar el tema','tema',problem.t)}</details>`)}
  <div class="row mt">${btn('Otra ronda','startLab',lab.kind,'main','RotateCcw')}${btn('Cambiar reto','lab','','','Zap')}</div>`}</div>`
 }
 forms.solve=f=>{
  const problem=lab.round[lab.i]
  if(!problem||lab.answers[lab.i])return
  if(!/^[-+−]?[0-9]+$/.test(f.value))return toast('Escribe un número entero sin unidades ni separadores.')
  const given=Number(f.value.replace('−','-')),ok=given===problem.answer
  lab.answers.push({given,ok})
  const s=ctx.p.lab[lab.kind]??={n:0,w:0};s.n++;s.w+=+ok
  const d=dayStat(ctx.p,dayOf());d.labs++;ctx.p.daily[dayOf()]=d
  if(!ok){const k='weak'+problem.t;ctx.p.stats[k]=Math.min(4,(ctx.p.stats[k]||0)+1)}
  save();render()
 }
}
