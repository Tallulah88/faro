// La aritmética de agenda usa días civiles locales. El reloj del examen usa tiempo absoluto.
export function dayOf(at=Date.now()){
 const d=new Date(at)
 return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)
}
export function isoDay(s){return Math.floor(Date.parse(s+'T00:00:00Z')/86400000)}
export function dayISO(d){return new Date(d*86400000).toISOString().slice(0,10)}
export function shuffled(list,random=Math.random){
 const result=[...list]
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}
export function profile(){
 return {settings:{minutes:25,days:5,route:'0',date:'',cue:'',hide:false,scale:100,dim:false,goalT:55,goalP:14,shownDeadline:true},
  seen:{},exposed:{},daily:{},topics:{},marks:{},notes:{},mistakes:{},stats:{},history:[],run:null,exam:null,log:[],read:{},own:[],check:{},lab:{},audit:null}
}
export function initDB(p){
 return {version:1,pack:p,revision:0,active:'u1',users:[{id:'u1',name:'Mi perfil',state:profile()}]}
}
export function statusOf(m,day){
 if(!m)return 'new'
 if(m.due<=day)return 'due'
 if(m.streak>=3&&m.gap>=7&&!m.open)return 'firm'
 return 'learning'
}
export function stepMemory(prev,win,conf,day,target){
 const m={n:0,correct:0,err:0,streak:0,gap:0,due:day,last:-1,open:false,delayed:0,hits:0,repairs:0,...prev}
 const later=m.last>=0&&day>m.last
 const eligible=later&&day>=m.due
 const goal=target?isoDay(target)-day:0
 m.n++
 m.correct+=+win
 if(eligible){m.delayed++;m.hits+=+(win&&conf>0)}
 m.last=day
 m.conf=conf
 m.ok=win
 if(!win){
  m.err++
  m.open=true
  m.since=day
  m.urgent=conf===2||m.urgent||false
  m.gap=1
  m.streak=0
  m.due=day+1
 }else if(conf===0){
  // Un acierto al azar se vuelve a comprobar.
  m.gap=1
  m.streak=0
  m.due=day+1
 }else if(!prev||eligible){
  if(m.open&&later&&conf>0){m.open=false;m.repairs++;m.urgent=false}
  m.streak++
  const factor=conf===2?2.45:1.75
  let gap=m.streak===1?1:m.streak===2?(conf===2?3:2):Math.min(60,Math.round(m.gap*factor))
  if(goal>1&&goal<=gap+1)gap=goal-1
  m.due=day+gap
  m.gap=gap
 }
 return {m,eligible}
}
export function topicStat(p,t){
 return p.topics[t]??{n:0,correct:0,delayed:0,hits:0,blanks:0,high:0,ms:0,pn:0,pc:0,first:0,fc:0,official:0,officialHits:0}
}
export function dayStat(p,day){
 return p.daily[day]??{n:0,ok:0,ms:0,due:0,remembered:0,confidence:[0,0,0],right:[0,0,0],labs:0,official:0}
}
export function record(p,q,answer,conf,ms,day=dayOf(),mode='study'){
 const win=answer===0,old=p.seen[q.id],was=old?.open||false
 const {m,eligible}=stepMemory(old,win,conf,day,p.settings.date)
 const s=topicStat(p,q.t),d=dayStat(p,day)
 ms=Math.round(Math.max(0,Math.min(ms,600000)))
 m.ans=answer
 p.seen[q.id]=m
 s.n++;s.correct+=+win;s.blanks+=+(answer===-1);s.high+=+(!win&&conf===2);s.ms+=ms
 if(!old){s.first++;s.fc+=+win}
 if(q.k==='p'){s.pn++;s.pc+=+win}
 d.n++;d.ok+=+win;d.ms+=ms
 if(eligible){const remembered=+(win&&conf>0);s.delayed++;s.hits+=remembered;d.due++;d.remembered+=remembered}
 if(mode==='study'&&q.k!=='f'&&answer>=0){d.confidence[conf]++;d.right[conf]+=+win}
 p.daily[day]=d;p.topics[q.t]=s
 return {win,eligible,repaired:was&&!m.open}
}
export function recallScore(p,t){
 const s=topicStat(p,t)
 // Regularización para que una sola observación no domine. Mayor peso a recuperación diferida.
 return (s.correct+s.hits*2+s.officialHits+2)/(s.n+2*s.delayed+s.official+4)
}
export function priorityTopics(data,p,random=Math.random){
 return Object.values(data.topics).map(t=>{
   const s=topicStat(p,t.id),r=recallScore(p,t.id)
   const exposure=s.n+s.official
   const boost=t.id[0]==='2'?0.12:t.id[0]===p.settings.route?0.10:0
   const score=1-r+0.38/Math.sqrt(1+exposure)+boost+(p.stats['weak'+t.id]||0)*0.07+random()*.045
   return {id:t.id,score,exposure,r}
 }).sort((a,b)=>b.score-a.score)
}
export function getDue(bank,p,day=dayOf()){
 return bank.filter(q=>p.seen[q.id]?.due<=day&&!p.marks[q.id]?.paused)
}
export function expectedMs(p,q){
 const s=topicStat(p,q.t)
 const base=q.k==='f'?42000:q.k==='p'?95000:65000
 return Math.max(.60*base,Math.min(2*base,(s.ms+5*base)/(s.n+5)))
}
export function makeQueue(data,p,{type='daily',topic='',block='',kind='',count=0,minutes=p.settings.minutes,day=dayOf(),random=Math.random}={}){
 const limits=count||Math.min(50,Math.max(3,Math.round(minutes*60000/60000)))
 const topics=Object.fromEntries(priorityTopics(data,p,random).map(t=>[t.id,t.score]))
 const due=[],fresh=[],extras=[]
 const manual=['errors','stars','topic','custom','recent'].includes(type)
 for(const q of data.bank){
  const m=p.seen[q.id],mark=p.marks[q.id]
  if(mark?.paused||topic&&q.t!==topic||block&&q.t[0]!==block||kind&&q.k!==kind)continue
  if(q.hold&&!m&&!p.exposed?.[q.id])continue
  if(type==='errors'&&!m?.open||type==='stars'&&!mark?.star||type==='recent'&&!p.stats['weak'+q.t])continue
  if(type==='due'&&(!m||m.due>day))continue
  if(type==='diagnostic'&&(q.k!=='q'||m))continue
  if(q.k==='p'&&!m&&kind!=='p')continue
  if(!manual&&m&&m.due>day)continue
  const w=(topics[q.t]||.6)+random()*.18+(q.k==='f'?-.07:0)
  const x={q,w}
  if(m?.due<=day){
    x.w+=.8*!!m.urgent+.55*!!m.open+Math.min(1.6,(day-m.due)/Math.max(1,m.gap))+.16*(m.conf===0)
    due.push(x)
  }else if(!m)fresh.push(x)
  else{x.w-=.04*(m.due-day);extras.push(x)}
 }
 let ms=0
 const queue=[],used={},byBlock={},byKind={}
 function pick(pool){
  if(!pool.length)return false
  let at=0,best=-Infinity
  pool.forEach(({q,w},i)=>{
    const score=w-(used[q.t]||0)*.68-(byBlock[q.t[0]]||0)*(type==='diagnostic'?2:.16)
     -(queue.at(-1)?.t===q.t?1:0)
     -(q.k==='f'&&(byKind.f||0)>=Math.ceil(queue.length*.34) ? .6:0)
    if(score>best){at=i;best=score}
  })
  const {q}=pool.splice(at,1)[0]
  used[q.t]=(used[q.t]||0)+1;byBlock[q.t[0]]=(byBlock[q.t[0]]||0)+1;byKind[q.k]=(byKind[q.k]||0)+1
  queue.push(q);ms+=expectedMs(p,q)
  return true
 }
 const capped=count||type==='diagnostic'?limits:50
 const overdue=due.length>limits*1.5
 while(queue.length<capped){
  if(!count&&type!=='diagnostic'&&queue.length>=3&&ms>=minutes*60000)break
  // Reservar huecos para contenido nuevo incluso con una cola de repaso larga.
  const offer=type==='daily'&&queue.length%(overdue?5:3)===(overdue?4:2)
  if(offer&&pick(fresh))continue
  if(!pick(due)&&!pick(fresh)&&!pick(extras))break
 }
 return queue
}
export function diagnostic(data,p,day,random=Math.random){
 return makeQueue(data,p,{type:'diagnostic',count:12,day,random})
}
export function buildRun(queue,name='Sesión de práctica',random=Math.random){
 return {name,ids:queue.map(q=>q.id),orders:queue.map(q=>shuffled(q.a.map((_,i)=>i),random)),i:0,answers:[],choice:null,conf:1,revealed:false,expanded:false,elapsed:0}
}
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
export function applyExam(data,p,e,day,spent){
 const parts=gradeExam(data,e),paper=data.papers[e.paper]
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
       if(row.state!=='right'){
         const k='weak'+t;p.stats[k]=Math.min(4,(p.stats[k]||0)+1)
       }
     }else{
       const it=e.parts[side][i],q=items[it.id]
       const ms=e.time?.[side]===undefined?spent/Math.max(1,total):e.time[side]/Math.max(1,part.n)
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
