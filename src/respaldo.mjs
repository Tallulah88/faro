import {briefLists} from './refuerzo.mjs'

// Validación estricta de campos usados para seleccionar y puntuar. Ninguna URL se lee de una copia.
export function validAudit(data,report){
 const items=report?.items
 return Array.isArray(items)&&items.length===data.watched.length&&typeof report.when==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(report.when)&&Number.isFinite(Date.parse(report.when))&&
   items.every(x=>x&&data.watched.includes(x.id)&&['igual','cambio','error'].includes(x.result))&&new Set(items.map(x=>x.id)).size===items.length
}
export function validDB(data,db){
 const {cfg}=data
 const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
 const text=(s,n)=>typeof s==='string'&&s.length<=n
 const integer=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max
 const assert=(ok)=>{if(!ok)throw Error('Copia no válida o de otra versión de Faro. Se conservan tus datos actuales.')}
 const one=(a,list)=>list.includes(a)
 assert(object(db)&&db.version===1&&db.pack===cfg.id&&integer(db.revision))
 assert(Array.isArray(db.users)&&db.users.length>0&&db.users.length<=20&&db.users.some(x=>x.id===db.active))
 const names=new Set()
 const ids=new Map(data.bank.map(q=>[q.id,q]))
 const short=briefLists(data)
 const briefIds={drill:new Set(short.drill.map(x=>x.key)),duel:new Set(short.duel.map(x=>x.key))}
 const validBrief=(kind,value)=>object(value)&&Object.entries(value).every(([k,v])=>briefIds[kind].has(k)&&object(v)&&
   integer(v.n)&&integer(v.w,v.n)&&integer(v.due,100000)&&integer(v.gap,365)&&integer(v.last,100000)&&
   integer(v.streak??0,v.w)&&typeof v.open==='boolean')
 for(const u of db.users){
  assert(object(u)&&typeof u.id==='string'&&/^u[0-9]+$/.test(u.id)&&!names.has(u.id)&&text(u.name,45))
  names.add(u.id)
  const p=u.state
  assert(object(p))
  for(const k of ['settings','seen','daily','topics','marks','notes','mistakes','stats','read','check'])assert(object(p[k]))
  for(const k of ['history','log','own'])assert(Array.isArray(p[k]))
  assert(p.history.length<=250&&p.log.length<=20&&p.own.length<=4000)
  if(p.exposed)assert(object(p.exposed)&&Object.entries(p.exposed).every(([k,v])=>ids.has(k)&&typeof v==='boolean'))
  if(p.lastBackup!==undefined)assert(integer(p.lastBackup,100000))
  if(p.duels!==undefined){
   const cids=new Set(['mixed',...(data.contrasts||[]).map(c=>c.id)])
   assert(object(p.duels)&&Object.entries(p.duels).every(([k,v])=>cids.has(k)&&object(v)&&integer(v.n)&&integer(v.w,v.n)&&integer(v.rounds??0)&&integer(v.goodRounds??0,v.rounds??0)&&(v.bestMs==null||integer(v.bestMs,1e10))&&(v.perfectMs===undefined||integer(v.perfectMs,1e10))))
  }
  if(p.duelItems!==undefined)assert(validBrief('duel',p.duelItems))
  if(p.drills!==undefined){
   assert(object(p.drills)&&integer(p.drills.n)&&integer(p.drills.w,p.drills.n))
   if(p.drills.daily!==undefined)assert(object(p.drills.daily)&&Object.entries(p.drills.daily).every(([k,v])=>/^\d+$/.test(k)&&+k<100000&&integer(v,50)))
   if(p.drills.items!==undefined)assert(validBrief('drill',p.drills.items))
   if(p.drills.measured!==undefined){
    const c=p.drills.measured
    assert(object(c)&&integer(c.n,p.drills.n)&&integer(c.helped,c.n)&&integer(c.solo,c.n-c.helped)&&c.solo+c.helped<=p.drills.w)
    assert(p.drills.w-c.solo-c.helped<=p.drills.n-c.n)
   }
  }
  const s=p.settings
  if(s.weekdays!==undefined)assert(Array.isArray(s.weekdays)&&s.weekdays.length===s.days&&s.weekdays.every((n,i)=>integer(n,6)&&(!i||n>s.weekdays[i-1])))
  assert(integer(s.minutes,240)&&s.minutes>0&&integer(s.days,7)&&s.days>0&&text(s.cue,250)&&text(s.date,10)&&(!s.date||/^\d{4}-\d\d-\d\d$/.test(s.date))&&integer(s.scale,140)&&s.scale>=80)
  assert(!s.date||Number.isFinite(Date.parse(s.date))&&new Date(s.date+'T00:00:00Z').toISOString().slice(0,10)===s.date)
  for(const k of ['dim','hide'])assert(typeof s[k]==='boolean')
  for(const [k,v] of Object.entries(p.notes))assert(text(v,6000))
  const all=new Map(ids)
  for(const q of p.own){
   assert(object(q)&&Object.keys(q).every(k=>['id','t','q','a','k'].includes(k))&&typeof q.id==='string'&&typeof q.t==='string'&&/^mine\d+$/.test(q.id)&&!all.has(q.id)&&Object.hasOwn(data.topics,q.t)&&text(q.q,700)&&q.k==='f'&&Array.isArray(q.a)&&q.a.length===1&&text(q.a[0],2500))
   all.set(q.id,q)
  }
  // Una tarjeta permite la autoevaluación 0 (recordada) o 1 (incompleta).
  const answer=(i,q)=>!!q&&(i===-1||integer(i,q.k==='f'?1:q.a.length-1))
  for(const [id,m] of Object.entries(p.seen)){
    assert(all.has(id)&&object(m)&&['n','correct','streak','gap','due','last','err','delayed','hits','repairs'].every(k=>integer(m[k])))
    assert(m.due<=100000&&m.last<=100000&&m.n===m.correct+m.err&&m.hits<=m.delayed&&m.delayed<=m.n&&integer(m.conf,2)&&answer(m.ans,all.get(id))&&typeof m.open==='boolean')
  }
  for(const [k,d] of Object.entries(p.daily))assert(/^\d+$/.test(k)&&object(d)&&integer(d.planned??0,2000)&&Array.isArray(d.confidence)&&Array.isArray(d.right)&&d.confidence.length===3&&d.right.length===3&&+k<100000&&[d.n,d.ok,d.ms,d.due,d.remembered,d.official,d.labs,d.retried??0,d.duels??0,d.drills??0,...d.confidence,...d.right].every(n=>integer(n,1e12)))
  for(const [k,t] of Object.entries(p.topics))assert((Object.hasOwn(data.topics,k)||cfg.extraTopics?.includes(k))&&object(t)&&['n','correct','delayed','hits','blanks','high','ms','pn','pc','first','fc','official','officialHits'].every(j=>integer(t[j],1e13)))
  for(const t of Object.values(p.topics)){
   assert(integer(t.excluded??0,t.official)&&integer(t.excludedHits??0,Math.min(t.officialHits,t.excluded??0)))
   assert(t.officialHits-(t.excludedHits??0)<=t.official-(t.excluded??0))
  }
  for(const [k,a] of Object.entries(p.marks))assert(all.has(k)&&object(a)&&Object.entries(a).every(([key,v])=>['star','paused'].includes(key)&&typeof v==='boolean'))
  for(const a of Object.values(p.mistakes))assert(text(a,50))
  const order=(o,q)=>Array.isArray(o)&&o.length===q.a.length&&o.every(n=>integer(n,q.a.length-1))&&new Set(o).size===o.length
  for(const b of [p.brief,p.run?.brief]){
   if(b!==undefined&&b!==null){
    assert(object(b)&&['drill','duel'].includes(b.kind)&&integer(b.d,100000)&&Array.isArray(b.keys)&&b.keys.length>0&&b.keys.length<=4)
    assert(new Set(b.keys).size===b.keys.length&&b.keys.every(k=>briefIds[b.kind].has(k))&&integer(b.due,b.keys.length)&&integer(b.ms,600000))
   }
  }
  if(p.run){
   const r=p.run
   assert(Array.isArray(r.ids)&&r.ids.length&&r.ids.length<2000&&integer(r.i,r.ids.length-1)&&Array.isArray(r.orders)&&Array.isArray(r.answers)&&text(r.name,220))
   assert(integer(r.elapsed,1e14)&&integer(r.conf,2)&&(r.choice===null||integer(r.choice,(all.get(r.ids[r.i])?.a.length??0)-1))&&r.ids.length===r.orders.length&&new Set(r.ids).size===r.ids.length)
   r.ids.forEach((id,j)=>assert(all.has(id)&&order(r.orders[j],all.get(id))))
   assert(r.answers.length===r.i||r.answers.length===r.i+1)
   r.answers.forEach((a,i)=>assert(object(a)&&a.id===r.ids[i]&&p.seen[a.id]&&integer(a.conf,2)&&integer(a.ms,1e14)&&answer(a.ans,all.get(a.id))&&a.win===(a.ans===0)))
  }
  if(data.rules?.validate)data.rules.validate(data,p,{object,text,integer,assert,one,ids,order})
  else assert(!p.exam&&!p.history.length&&!p.log.length)
  if(p.audit){
    assert(Array.isArray(data.watched))
    if(!validAudit(data,p.audit)){
      const former=data.previousAudits?.find(watched=>validAudit({watched},p.audit))
      assert(former)
      for(const id of data.watched)if(!former.includes(id))p.audit.items.push({id,result:'error'})
      p.audit.items=p.audit.items.filter(x=>data.watched.includes(x.id))
      // Un informe previo no verifica el texto de una sede que ha cambiado.
      for(const x of p.audit.items)if(data.recheck?.includes(x.id)&&x.result==='igual')x.result='error'
    }
    assert(validAudit(data,p.audit))
  }
 }
 return db
}
export function parseBackup(data,s){
 if(typeof s!=='string'||s.length>5000000)throw Error('Tamaño de copia no admitido.')
 let value
 try{value=JSON.parse(s,(k,v)=>{
  if(['__proto__','prototype','constructor'].includes(k))throw Error()
  return v
 })}catch{throw Error('El archivo no contiene una copia JSON reconocible.')}
 return validDB(data,value)
}
