// Las decisiones de estudio de esta convocatoria son independientes del motor de memoria.
import {localWeekday} from '../../src/motor.mjs'
import {initArchive} from './examen.mjs'
import {validate} from './validar.mjs'

function defaults(){
 return {settings:{route:'0',goalT:55,goalP:14,shownDeadline:true},archive:{},lab:{}}
}
function boost(topic,p){
 return (topic.block==='2'?0.12:topic.block===p.settings.route?0.10:0)+(p.stats['weak'+topic.id]||0)*.07
}
function reinforce(q,p){return !!p.stats['weak'+q.t]}
function afterStudy(p,q,result){
 if(result.win&&reinforce(q,p))p.stats['weak'+q.t]--
}
function plan({data,p,s,day,avail,wait,days,work,sample,touched,topicKeys,cap}){
 const practical=p.history.filter(h=>h.scores[h.route])
 const count=k=>practical.filter(h=>h.route===k).length+avail.filter(q=>data.cases[q.cs]?.route===k&&wait(q)).length/(data.cfg.countP||20)
 const routes=Object.keys(data.cfg.routes).filter(k=>s.route==='0'||k===s.route).sort((a,b)=>count(a)-count(b))
 const lastPract=practical[0]?.day??-Infinity
 const lastFull=practical.find(h=>h.scores.T)?.day??-Infinity
 const canFull=s.minutes>=data.cfg.minutes&&day-lastFull>=14&&touched>=Math.ceil(.7*topicKeys.length)&&practical.length>=1&&
    avail.filter(q=>q.k==='q').length>=data.cfg.countT+data.cfg.reserves&&Object.keys(data.cfg.routes).every(k=>
     Object.keys(data.cases).some(id=>data.cases[id].route===k&&avail.filter(q=>q.cs===id).length===data.cfg.countP+data.cfg.reserves))
 const slot=d=>days.indexOf(localWeekday(d))
 // Las posiciones se fijan en la semana natural para que una ventana móvil no aplace siempre el supuesto.
 const fullIndex=canFull?work.findIndex(r=>slot(r.d)===days.length-1&&cap-r.d>2):-1
 const caseDays=new Map(),middle=Math.floor((days.length-1)/2)
 for(const [i,row] of work.entries()){
   if(sample&&i===0||i===fullIndex||cap-row.d<=1||row.d-lastPract<2)continue
   const j=slot(row.d)
   if(j===middle)caseDays.set(i,routes[0])
   if(j===days.length-1&&(!caseDays.size||days.length>=4&&routes.length>1)){
     const prior=caseDays.values().next().value
     caseDays.set(i,routes.find(k=>k!==prior)||routes[0])
   }
 }
 // El núcleo solo recibe criterios de selección y el presupuesto de cada tanda.
 for(const [i,route] of caseDays)caseDays.set(i,{accept:q=>data.cases[q.cs]?.route===route,limit:7,reviewShare:.45})
 return {fullIndex,caseDays}
}
function upgrade(p,changed){
 // El índice de la clave didáctica se mantiene. Solo la letra pertenece a la versión que se contestó.
 for(const e of [...p.log,p.exam]){
  if(!e||e.paper)continue
  for(const [side,list] of Object.entries(e.parts)){
   list.forEach((it,i)=>{
    if(changed.has(it.id)&&(e!==p.exam||e.answers[side][i]>=0))it.previous=true
   })
  }
 }
}
export const rules={defaults,upgrade,boost,reinforce,afterStudy,plan,grouped:q=>q.k==='p',validate,activate:initArchive}
