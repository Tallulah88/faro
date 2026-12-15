import {omitReview} from './vigencia.mjs'
import {dayOf,dayStat,topicStat,stepMemory,record,shuffled} from '../../src/motor.mjs'

export function atExam(cfg,side,index){
 const max=side==='T'?cfg.countT:cfg.countP
 return index<max?String(index+1):'R'+(index-max+1)
}
export function remaining(exam,now=Date.now()){
 return exam.end===null?null:Math.max(0,Math.ceil((exam.end-now)/1000))
}
export function gradePart(keys,answers,count,penalty=3){
 // Las anuladas, incluidas las reservas anuladas, no consumen una plaza corregible.
 let right=0,wrong=0,blank=0,n=0,used=0
 const rows=keys.map((key,i)=>{
   const chosen=answers[i]??-1,reserve=i>=count,voided=key===-1
   const scored=!voided&&n<count
   let state=voided?'void':!scored?'spare':chosen===-1?'blank':chosen===key?'right':'wrong'
   if(scored){n++;if(reserve)used++;if(state==='right')right++;else if(state==='wrong')wrong++;else blank++}
   return {state,chosen,reserve,key,scored}
 })
 return {right,wrong,blank,n,used,raw:(right*penalty-wrong)/penalty,rows}
}
export function gradeExam(data,e){
 const paper=data.papers[e.paper],cfg=data.cfg
 const parts={}
 for(const side of ['T',e.route].filter(Boolean)){
   if(!e.parts[side])continue
   const offset=side==='T'?0:cfg.countT+cfg.reserves+(side==='4'?cfg.countP+cfg.reserves:0)
   const keys=e.parts[side].map((it,i)=>{
    if(!paper)return it.order.indexOf(0)
    const v='abcd'.indexOf(paper.key[offset+i])
    return v
   })
   parts[side]={...gradePart(keys,e.answers[side],side==='T'?cfg.countT:cfg.countP,cfg.penalty),offset}
 }
 return parts
}
// Los errores del INAP se enlazan por posición del modelo base. Cambiar A por B no suma otra tarjeta.
export function paperItem(h,i){return h.base+'-'+(h.map?.[i]??i)}
export function historicalPosition(cfg,ix){
 const edge=cfg.countT+cfg.reserves,span=cfg.countP+cfg.reserves
 return ix<edge?{side:'T',pos:ix}:ix<edge+span?{side:'3',pos:ix-edge}:{side:'4',pos:ix-edge-span}
}
export function archivedMisses(data,p,e,parts,day){
 const h=data.papers[e.paper]
 if(!h)return
 const archive=p.archive??={}
 for(const part of Object.values(parts))part.rows.forEach((v,i)=>{
   if(!v.scored||v.state==='right')return
   const ix=part.offset+i,id=paperItem(h,ix),prior=archive[id]
   const {m}=stepMemory(prior,false,1,day,p.settings.date)
   archive[id]={tries:0,letters:0,reasons:0,...m,parked:omitReview(data,h,ix)||!!m.parked,paper:e.paper,ix,attempt:v.chosen}
 })
}
export function initArchive(data,p){
 if(p.archive){
  for(const m of Object.values(p.archive))if(omitReview(data,data.papers[m.paper],m.ix))m.parked=true
  return
 }
 p.archive={}
 for(const e of [...p.log].reverse())if(e.paper){
   const closed=p.history.find(x=>x.stamp===e.start&&x.paper===e.paper)
   archivedMisses(data,p,e,gradeExam(data,e),closed?.day??dayOf(e.start+e.spent))
 }
}
export function archiveReview(data,p,id,answer,reason,day=dayOf()){
 const prev=p.archive[id],h=data.papers[prev.paper],t=h.topics[prev.ix]
 const key='abcd'.indexOf(h.key[prev.ix])
 if(key<0||![-1,0,1,2,3].includes(answer)||prev.parked||omitReview(data,h,prev.ix))throw Error('Esta pregunta no se puede revisar.')
 const hit=answer===key,reasoned=!!reason&&hit
 const {m,eligible}=stepMemory(prev,hit,reasoned?2:0,day,p.settings.date)
 m.tries++;m.letters+=+hit;m.reasons+=+reasoned
 m.lastAnswer=answer
 p.archive[id]=m
 const d=dayStat(p,day);d.retried=(d.retried||0)+1;p.daily[day]=d
 if(eligible&&reasoned&&p.stats['weak'+t])p.stats['weak'+t]--
 return {key,hit,reasoned,eligible,repaired:prev.open&&!m.open}
}
export function archiveStatus(m,day){
 return m.parked?'parked':m.streak>=3&&!m.open?'firm':m.due<=day?'due':m.open?'later':'review'
}
export function archiveQueue(p,day=dayOf()){
 const rank={due:0,later:1,review:2,firm:3,parked:4}
 return Object.keys(p.archive||{}).sort((a,b)=>{
   const x=p.archive[a],y=p.archive[b]
   return rank[archiveStatus(x,day)]-rank[archiveStatus(y,day)]||x.due-y.due||Number(y.open)-Number(x.open)||x.tries-y.tries||y.err-x.err||x.paper.localeCompare(y.paper)||x.ix-y.ix
 })
}

export function applyExam(data,p,e,day,spent){
 const parts=gradeExam(data,e),paper=data.papers[e.paper]
 initArchive(data,p)
 archivedMisses(data,p,e,parts,day)
 const items=Object.fromEntries(data.bank.map(q=>[q.id,q]))
 const total=Object.values(parts).reduce((a,s)=>a+s.n,0)
 const d=dayStat(p,day);p.daily[day]=d
 for(const [side,part] of Object.entries(parts)){
   part.rows.forEach((row,i)=>{
     if(!row.scored)return
     if(paper){
       const t=paper.topics[part.offset+i]
       const s=topicStat(p,t)
       s.official++;s.officialHits+=+(row.state==='right')
       p.topics[t]=s
       d.official++
       if(omitReview(data,paper,part.offset+i)){
         s.excluded=(s.excluded||0)+1
         if(row.state==='right')s.excludedHits=(s.excludedHits||0)+1
       }else if(row.state!=='right'){
         const k='weak'+t;p.stats[k]=Math.min(4,(p.stats[k]||0)+1)
       }
     }else{
       const it=e.parts[side][i],q=items[it.id]
       const ms=e.time?.[side]===undefined?spent/Math.max(1,total):e.time[side]/Math.max(1,part.n)
       if(it.previous)return
       record(p,q,it.order[row.chosen]??-1,1,ms,day,'exam')
     }
   })
 }
 // Una hoja entregada muestra también las claves de las reservas, aunque no puntúen.
 if(!paper){
   p.exposed??={}
   for(const side of Object.keys(parts))for(const it of e.parts[side])p.exposed[it.id]=true
   e.first=Object.keys(parts).every(side=>e.unseen?.[side]??e.first)
 }
 const summary={day,spent,paper:e.paper,mode:e.mode,name:e.name,route:e.route,first:e.first,unseen:e.unseen,custom:!!e.custom,time:e.time||null,
  scores:Object.fromEntries(Object.entries(parts).map(([k,{right,wrong,blank,raw,n}])=>[k,{right,wrong,blank,raw,n}])),stamp:e.start}
 p.history.unshift(summary);p.history=p.history.slice(0,250)
 p.log.unshift({...e,spent});p.log=p.log.slice(0,20)
 p.exam=null
 return summary
}
export function examSet(data,p,{paper='',full=true,route='',cs='',now=Date.now(),timed=true,minutes,random=Math.random}={}){
 const {cfg}=data
 const h=data.papers[paper]
 const e={paper,mode:h?'official':full?'full':'case',route:route||'',start:now,end:timed?now+(minutes??(full?cfg.minutes:35))*60000:null,parts:{},answers:{},flags:{},cs:{},first:true,unseen:{},side:full?'T':route,pos:0}
 const fresh=q=>!p.seen[q.id]&&!p.exposed?.[q.id]&&!p.marks[q.id]?.paused
 const enabled=q=>!p.marks[q.id]?.paused
 const priority=q=>fresh(q)?q.hold?0:1:2
 const order=list=>shuffled(list,random).sort((a,b)=>priority(a)-priority(b))
 function fill(side,items){
  e.unseen[side]=h?e.first:items.every(fresh)
  if(!e.unseen[side])e.first=false
  e.parts[side]=items.map(q=>h?{}:{id:q.id,order:shuffled([0,1,2,3],random)})
  e.answers[side]=items.map(()=>-1);e.flags[side]={}
 }
 if(h){
   e.first=!p.history.some(x=>x.paper&&data.papers[x.paper]?.base===h.base)
   fill('T',Array(cfg.countT+cfg.reserves).fill(null))
   for(const k of Object.keys(cfg.routes))fill(k,Array(cfg.countP+cfg.reserves).fill(null))
   e.name=h.title
 }else{
   if(full){
     const pool=data.bank.filter(q=>q.k==='q'&&enabled(q))
     const main=cfg.weights.flatMap((n,i)=>order(pool.filter(q=>+q.t[0]===i+1)).slice(0,n))
     const rest=order(pool.filter(q=>!main.includes(q)))
     if(main.length+rest.length<cfg.countT+cfg.reserves)throw Error('Faltan preguntas disponibles para esta prueba. Revisa las pausadas.')
     while(main.length<cfg.countT)main.push(rest.shift())
     fill('T',[...shuffled(main,random),...rest.slice(0,cfg.reserves)])
   }
   for(const side of full?Object.keys(cfg.routes):[route]){
     const choices=shuffled(Object.values(data.cases).filter(c=>c.route===side&&(!cs||cs===c.id)),random)
       .map(c=>({c,items:data.bank.filter(q=>q.cs===c.id)})).filter(a=>a.items.length===cfg.countP+cfg.reserves&&a.items.every(enabled))
     choices.sort((a,b)=>a.items.filter(q=>!fresh(q)).length-b.items.filter(q=>!fresh(q)).length||Number(b.c.hold)-Number(a.c.hold))
     if(!choices.length)throw Error('Hay preguntas pausadas en este supuesto. Elige otro o reactívalas desde el cuaderno.')
     e.cs[side]=choices[0].c.id
     fill(side,choices[0].items)
   }
   e.name=full?'Simulacro 2026':data.cases[e.cs[route]].name
 }
 return e
}
