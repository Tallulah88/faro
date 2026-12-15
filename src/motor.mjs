import {briefLists,briefBatch,remainingBrief} from './refuerzo.mjs'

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
export function profile(data){
 const defaults=data.rules?.defaults?.()??{}
 const settings={minutes:25,days:5,date:'',cue:'',hide:false,scale:100,dim:false,...defaults.settings}
 return {...(data.editions?.length?{edition:data.editions.length}:{}),seen:{},exposed:{},daily:{},topics:{},marks:{},notes:{},mistakes:{},stats:{},duels:{},history:[],run:null,exam:null,log:[],read:{},own:[],check:{},audit:null,...defaults,settings}
}
export const storageKey=id=>'faro.'+id+'.v1'
export function initDB(data){
 return {version:1,pack:data.cfg.id,revision:0,active:'u1',users:[{id:'u1',name:'Mi perfil',state:profile(data)}]}
}
export function statusOf(m,day){
 if(!m)return 'new'
 if(m.due<=day)return 'due'
 if(m.streak>=3&&m.gap>=7&&!m.open)return 'firm'
 return 'learning'
}
export function resetRecall(m){
 // Los totales son históricos. Una pregunta editada necesita una primera recuperación nueva.
 return {...m,revised:true,due:m.last,streak:0,gap:1}
}
export function stepMemory(prev,win,conf,day,target){
 const m={n:0,correct:0,err:0,streak:0,gap:0,due:day,last:-1,open:false,delayed:0,hits:0,repairs:0,...prev}
 const revised=!!m.revised
 delete m.revised
 const later=!revised&&m.last>=0&&day>m.last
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
 }else if(!prev||eligible||revised){
  if(m.open&&later&&conf>0){m.open=false;m.repairs++;m.urgent=false}
  m.streak++
  // Las actividades con fallos previos crecen de forma más prudente para consolidarse mejor.
  const drag=Math.min(.45,m.err*.12)
  const factor=Math.max(1.35,(conf===2?2.45:1.75)-drag)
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
 return (s.correct+s.hits*2+s.officialHits-(s.excludedHits||0)+2)/(s.n+2*s.delayed+s.official-(s.excluded||0)+4)
}
export function priorityTopics(data,p,random=Math.random){
 return Object.values(data.topics).map(t=>{
   const s=topicStat(p,t.id),r=recallScore(p,t.id)
   const exposure=s.n+s.official-(s.excluded||0)
   const eligible=exposure
   const boost=data.rules?.boost?.(t,p)??0
   const score=1-r+0.38/Math.sqrt(1+eligible)+boost+(p.stats['weak'+t.id]||0)*0.07+random()*.045
   return {id:t.id,score,exposure,r}
 }).sort((a,b)=>b.score-a.score)
}
export function getDue(bank,p,day=dayOf()){
 return bank.filter(q=>p.seen[q.id]?.due<=day&&!p.marks[q.id]?.paused)
}
export function expectedMs(p,q,initial=false){
 const s=topicStat(p,q.t)
 const base=q.k==='f'?42000:q.k==='p'?95000:65000
 const feedback=initial?10000:q.k==='f'?18000:30000
 return Math.max(.60*base,Math.min(2*base,(s.ms+5*base)/(s.n+5)))+feedback
}
export function makeQueue(data,p,{type='daily',topic='',block='',kind='',count=0,minutes=p.settings.minutes,day=dayOf(),random=Math.random}={}){
 const limits=count||Math.min(50,Math.max(3,Math.round(minutes)))
 if(data.rules?.queue)return data.rules.queue(data,p,{type,topic,block,kind,count,minutes,day,random})
 const topics=Object.fromEntries(priorityTopics(data,p,random).map(t=>[t.id,t.score]))
 const due=[],fresh=[],extras=[]
 const manual=['errors','stars','topic','custom','recent','unseen','urgent'].includes(type)
 for(const q of data.bank){
  const m=p.seen[q.id],mark=p.marks[q.id]
  if(mark?.paused||topic&&q.t!==topic||block&&data.topics[q.t].block!==block||kind&&q.k!==kind)continue
  if(q.hold&&!m&&!p.exposed?.[q.id])continue
  if(type==='errors'&&!m?.open||type==='urgent'&&(!m?.open||!m?.urgent)||type==='unseen'&&(m||p.exposed?.[q.id]||q.hold)||type==='stars'&&!mark?.star||type==='recent'&&!p.stats['weak'+q.t])continue
  if(type==='due'&&(!m||m.due>day))continue
  if(type==='diagnostic'&&(m||p.exposed?.[q.id]||q.hold||!(data.rules?.diagnostic?.(q)??q.k==='q')))continue
  if(!m&&kind!==q.k&&data.rules?.grouped?.(q))continue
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
    const score=w-(used[q.t]||0)*.68-(byBlock[data.topics[q.t].block]||0)*(type==='diagnostic'?2:.16)
     -(queue.at(-1)?.t===q.t?1:0)
     -(q.k==='f'&&(byKind.f||0)>=Math.ceil(queue.length*.34) ? .6:0)
    if(score>best){at=i;best=score}
  })
  const {q}=pool.splice(at,1)[0]
  used[q.t]=(used[q.t]||0)+1;byBlock[data.topics[q.t].block]=(byBlock[data.topics[q.t].block]||0)+1;byKind[q.k]=(byKind[q.k]||0)+1
  queue.push(q);ms+=expectedMs(p,q,type==='diagnostic')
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
 return makeQueue(data,p,{type:'diagnostic',count:data.cfg.diagnostic??12,day,random})
}
// Plan de siete días. Solo se asignan vencimientos conocidos, sin asumir aciertos futuros.
export function studyWeekdays(s){
 const defaultDays=[[],[0],[0,3],[0,2,4],[0,1,3,5],[0,1,2,3,4],[0,1,2,3,4,5],[0,1,2,3,4,5,6]]
 return s.weekdays?.length===s.days?s.weekdays:defaultDays[s.days]
}
export function localWeekday(day){return ((day+3)%7+7)%7}
export function weekPlan(data,p,day=dayOf()){
 if(data.rules?.weekPlan)return data.rules.weekPlan(data,p,day)
 return standardWeek(data,p,day)
}
export function standardWeek(data,p,day){
 const s=p.settings,days=studyWeekdays(s)
 const until=s.date?isoDay(s.date):null
 const cap=until!==null&&until>=day?until:Infinity
 const rows=Array.from({length:7},(_,i)=>{
   const d=day+i,stat=dayStat(p,d)
   const status=d>=cap?'end':days.includes(localWeekday(d))?'study':'rest'
   return {d,status,answers:stat.n+stat.labs+stat.official+(stat.retried||0)+(stat.duels||0)+(stat.drills||0),ids:[],due:0,ms:0}
 })
 const work=rows.filter(v=>v.status==='study')
 const done=new Set(),focus=new Set(),blocks={}
 const briefBank=briefLists(data),scheduled=new Set()
 const avail=data.bank.filter(q=>!p.marks[q.id]?.paused)
 const allDue=avail.filter(q=>p.seen[q.id]?.due<=Math.min(day+6,cap-1))
 const wait=q=>p.seen[q.id]
 const rank=Object.fromEntries(priorityTopics(data,p,()=>0).map(x=>[x.id,x.score]))
 const topicKeys=Object.keys(data.topics)
 const touched=topicKeys.filter(t=>{const stat=topicStat(p,t);return stat.n+stat.official>0}).length
 const sample=!Object.keys(p.seen).length&&!p.history.length
 const {fullIndex=-1,caseDays=new Map()}=data.rules?.plan?.({data,p,s,day,avail,wait,days,work,sample,touched,topicKeys,cap})??{}
 const fresh=avail.filter(q=>!wait(q)&&!data.rules?.grouped?.(q)&&!q.hold)
 const urgency=(q,d)=>{
   const m=wait(q)
   return 2*!!m.urgent+1.25*!!m.open+Math.min(3,(d-m.due)/Math.max(1,m.gap))+.35*(m.conf===0)+rank[q.t]
 }
 for(const [i,row] of work.entries()){
   const d=row.d,deadline=cap-d
   const waiting=remainingBrief(p,p.brief,d)
   if(waiting&&waiting.ms<=s.minutes*60000){
    row.kind='brief';row.brief=waiting;row.ms=waiting.ms
    for(const k of waiting.keys)scheduled.add(k)
    continue
   }
   if(i===fullIndex){row.kind='full';row.ms=data.cfg.minutes*60000;continue}
   const ceiling=Math.min(s.minutes,deadline<=1?20:240)*60000
   const cost=q=>expectedMs(p,q,i===0&&sample)
   const canAdd=q=>!done.has(q.id)&&row.ids.length<50&&row.ms+cost(q)<=ceiling
   const add=q=>{
     done.add(q.id);row.ids.push(q.id);row.ms+=cost(q)
     if(wait(q))row.due++
   }
   if(i===0&&sample&&deadline>1){
     const diagnosticPool=diagnostic(data,p,d,()=>.5)
     for(const q of diagnosticPool){if(canAdd(q))add(q)}
     if(row.ids.length>=Math.min(4,diagnosticPool.length)&&row.ids.length){
      row.kind='diagnostic'
      continue
     }
   }
   const due=allDue.filter(q=>wait(q).due<=d&&!done.has(q.id)).sort((a,b)=>urgency(b,d)-urgency(a,d))
   const nextCase=caseDays.get(i)
   const share=deadline<=2?1:nextCase ? .45:.64
   for(const q of due){
     if(row.ms>=ceiling*share)break
     if(canAdd(q))add(q)
   }
   // Las actividades breves caben en la sesión. No desplazan simulacros, diagnóstico ni casos.
   if(!nextCase&&!p.daily[d]?.planned&&!data.rules?.skipBrief?.(p,d)){
    const topics=[...new Set(due.map(q=>q.t).concat(topicKeys.filter(t=>{
     const x=topicStat(p,t)
     return p.read[t]||x.n+x.official-(x.excluded||0)>0
    }).sort((a,b)=>rank[b]-rank[a])))].slice(0,4)
    const b=briefBatch(briefBank,p,d,{topics,used:scheduled,budget:Math.min(ceiling-row.ms,ceiling*.20),reviewOnly:deadline<=1})
    if(b){row.brief=b;row.ms+=b.ms}
   }
   if(nextCase){
     const eligible=avail.filter(q=>data.cases?.[q.cs]?.route===nextCase&&!q.hold&&!wait(q)&&canAdd(q))
     const id=eligible[0]?.cs
     if(id){
       row.cs=id
       for(const q of eligible.filter(q=>q.cs===id).slice(0,7))if(canAdd(q))add(q)
     }
   }
   if(!row.cs&&deadline>1){
     const order=t=>rank[t]-(blocks[data.topics[t].block]||0)*.24-(focus.has(t) ? .8:0)
     const ids=topicKeys.filter(t=>fresh.some(q=>q.t===t&&canAdd(q))).sort((a,b)=>order(b)-order(a))
     const chosen=ids[0]
     if(chosen){
       row.topic=chosen;focus.add(chosen);blocks[data.topics[chosen].block]=(blocks[data.topics[chosen].block]||0)+1
       for(const q of fresh.filter(q=>q.t===chosen&&canAdd(q)).slice(0,6))if(canAdd(q))add(q)
     }
   }
   for(const q of due)if(canAdd(q))add(q)
   if(deadline>1){
     const count={}
     while(row.ids.length<50){
       const mixes=fresh.filter(q=>canAdd(q))
       if(!mixes.length)break
       const score=q=>rank[q.t]-(count[q.t]||0)*.7-(q.t===row.topic ? .55:0)
       const q=mixes.reduce((a,b)=>score(a)>=score(b)?a:b)
       add(q);count[q.t]=(count[q.t]||0)+1
     }
   }
   row.kind=row.cs?'case':row.topic?'focus':row.due?'review':row.ids.length?'mix':row.brief?'brief':'light'
 }
 const outstanding=allDue.filter(q=>!done.has(q.id))
 return {rows,days,until,touched,known:allDue.length,unplanned:outstanding.length,ms:work.reduce((n,r)=>n+r.ms,0)}
}

export function buildRun(queue,name='Sesión de práctica',random=Math.random){
 return {name,ids:queue.map(q=>q.id),orders:queue.map(q=>shuffled(q.a.map((_,i)=>i),random)),i:0,answers:[],choice:null,conf:1,revealed:false,expanded:false,elapsed:0}
}
export function topicMastery(data,p,day=dayOf()){
 const byTopic={}
 for(const id of Object.keys(data.topics))byTopic[id]={id,total:0,firm:0,open:0,due:0}
 for(const q of data.bank){
  const slot=byTopic[q.t]
  if(!slot||p.marks[q.id]?.paused||q.hold&&!p.seen[q.id]&&!p.exposed?.[q.id])continue
  slot.total++
  const m=p.seen[q.id]
  if(!m)continue
  if(m.open)slot.open++
  const st=statusOf(m,day)
  if(st==='firm')slot.firm++
  if(st==='due')slot.due++
 }
 for(const [id,row] of Object.entries(byTopic)){
  const s=topicStat(p,id)
  row.exposure=s.n+s.official-(s.excluded||0)
  row.delayed=s.delayed
  row.hits=s.hits
  const evidence=row.total>0&&row.firm>=Math.min(row.total,Math.max(3,Math.ceil(row.total/2)))&&
   row.delayed>=Math.min(6,row.total*2)&&row.hits/row.delayed>=.8&&row.due===0
  row.state=row.exposure===0?'untouched':
   (row.open>0||(row.delayed>=5&&row.hits/row.delayed<.65))?'risk':evidence?'solid':'progress'
 }
 return byTopic
}
export function learningMilestones(data,p,day=dayOf()){
 const mastery=Object.values(topicMastery(data,p,day))
 const days=Object.values(p.daily)
 const activeDays=days.filter(d=>d.n+d.official+d.labs+(d.retried||0)+(d.duels||0)+(d.drills||0)>0).length
 const delayedHits=days.reduce((a,d)=>a+d.remembered,0)
 const seenCount=Object.keys(p.seen).length
 const repairs=Object.values(p.seen).reduce((a,m)=>a+(m.repairs||0),0)
 const solidTopics=mastery.filter(x=>x.state==='solid').length
 const probedTopics=mastery.filter(x=>x.exposure>0).length
 const totalTopics=mastery.length
 const ownWork=Object.values(p.notes).filter(x=>x.trim()).length+p.own.length
 const duelGood=Object.values(p.duels||{}).reduce((a,s)=>a+(s.goodRounds||0),0)
 const list=[
  {id:'start',title:'Punto de partida',desc:'Completa tus primeras 12 actividades distintas.',done:seenCount>=12,now:Math.min(seenCount,12),goal:12},
  {id:'habit',title:'Ritmo sostenible',desc:'Acumula 5 días distintos de estudio a tu ritmo.',done:activeDays>=5,now:Math.min(activeDays,5),goal:5},
  {id:'delayed',title:'Recuerdo que perdura',desc:'Logra 10 aciertos diferidos al vencer el repaso, sin marcar al azar.',done:delayedHits>=10,now:Math.min(delayedHits,10),goal:10},
  {id:'repair',title:'Errores superados',desc:'Recupera 3 fallos en días posteriores al error.',done:repairs>=3,now:Math.min(repairs,3),goal:3},
  {id:'notes',title:'Elaboración propia',desc:'Guarda 3 notas o tarjetas redactadas con tus palabras.',done:ownWork>=3,now:Math.min(ownWork,3),goal:3},
  {id:'solid',title:'Recuerdo estable en un tema',desc:'Alcanza la señal de recuerdo estable en el banco activo de un tema.',done:solidTopics>=1,now:Math.min(solidTopics,1),goal:1},
  {id:'coverage',title:'Programa recorrido',desc:'Practica al menos una actividad en cada tema del programa.',done:totalTopics>0&&probedTopics>=totalTopics,now:probedTopics,goal:totalTopics}
 ]
 if(data.contrasts?.length){
  list.push({id:'duels',title:'Ojo discriminativo',desc:'Supera 3 rondas de duelos de contraste con al menos 75 % de aciertos.',done:duelGood>=3,now:Math.min(duelGood,3),goal:3})
 }
 if(data.drills?.length){
  const dailyDone=Object.keys(p.drills?.daily||{}).length
  list.push({id:'drills',title:'Memoria exacta',desc:'Completa 3 retos diarios de recuperación exacta sin opciones.',done:dailyDone>=3,now:Math.min(dailyDone,3),goal:3})
 }
 return list
}
