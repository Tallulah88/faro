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
 for(const u of db.users){
  assert(object(u)&&typeof u.id==='string'&&/^u[0-9]+$/.test(u.id)&&!names.has(u.id)&&text(u.name,45))
  names.add(u.id)
  const p=u.state
  assert(object(p))
  for(const k of ['settings','seen','daily','topics','marks','notes','mistakes','stats','read','check','lab'])assert(object(p[k]))
  for(const k of ['history','log','own'])assert(Array.isArray(p[k]))
  const s=p.settings
  assert(integer(s.minutes,240)&&s.minutes>0&&integer(s.days,7)&&s.days>0&&one(s.route,['0',...Object.keys(cfg.routes)])&&text(s.cue,250)&&text(s.date,10)&&(!s.date||/^\d{4}-\d\d-\d\d$/.test(s.date))&&integer(s.scale,140)&&s.scale>=80)
  assert(Number.isFinite(s.goalP)&&Number.isFinite(s.goalT))
  for(const [k,v] of Object.entries(p.notes))assert(text(v,6000))
  const all=new Map(ids)
  for(const q of p.own){
   assert(/^mine\d+$/.test(q.id)&&!all.has(q.id)&&Object.hasOwn(data.topics,q.t)&&text(q.q,700)&&q.k==='f'&&Array.isArray(q.a)&&q.a.length===1&&text(q.a[0],2500))
   all.set(q.id,q)
  }
  for(const [id,m] of Object.entries(p.seen))assert(all.has(id)&&object(m)&&['n','correct','streak','gap','due','last','err'].every(k=>integer(m[k])))
  for(const [k,d] of Object.entries(p.daily))assert(/^\d+$/.test(k)&&object(d)&&Array.isArray(d.confidence)&&Array.isArray(d.right)&&[d.n,d.ok,d.ms,d.due,d.remembered,d.official,d.labs,...d.confidence,...d.right].every(n=>integer(n,1e12)))
  for(const [k,t] of Object.entries(p.topics))assert((Object.hasOwn(data.topics,k)||k==='X0')&&Object.values(t).every(n=>integer(n,1e13)))
  for(const a of Object.values(p.marks))assert(object(a))
  for(const a of Object.values(p.mistakes))assert(text(a,50))
  const order=(o,q)=>Array.isArray(o)&&o.length===q.a.length&&o.every(n=>integer(n,q.a.length-1))&&new Set(o).size===o.length
  if(p.run){
   const r=p.run
   assert(Array.isArray(r.ids)&&r.ids.length&&r.ids.length<2000&&integer(r.i,r.ids.length-1)&&Array.isArray(r.orders)&&Array.isArray(r.answers)&&text(r.name,220))
   r.ids.forEach((id,j)=>assert(all.has(id)&&order(r.orders[j],all.get(id))))
   assert(r.answers.length===r.i||r.answers.length===r.i+1)
   for(const a of r.answers)assert(object(a)&&all.has(a.id))
  }
  for(const e of [p.exam,...p.log].filter(Boolean)){
   assert(object(e)&&one(e.mode,['official','full','case'])&&integer(e.start,1e14)&&(e.end===null||integer(e.end,1e14)))
   assert(text(e.name,200)&&(!e.paper||Object.hasOwn(data.papers,e.paper))&&one(e.route,['',...Object.keys(cfg.routes)])&&object(e.parts)&&Object.hasOwn(e.parts,e.side))
   assert(e.mode==='case'?e.route&&e.parts[e.route]:e.parts.T&&Object.keys(cfg.routes).every(k=>e.parts[k]))
   for(const [k,list] of Object.entries(e.parts)){
    const max=(k==='T'?cfg.countT:cfg.countP)+cfg.reserves
    assert(one(k,['T',...Object.keys(cfg.routes)])&&Array.isArray(list)&&list.length===max&&e.answers[k].length===max&&object(e.flags[k]))
    list.forEach((it,i)=>{
      if(!e.paper){assert(ids.has(it.id)&&order(it.order,ids.get(it.id)));if(k!=='T')assert(Object.hasOwn(data.cases,e.cs[k])&&ids.get(it.id).cs===e.cs[k])}
      assert(one(e.answers[k][i],[-1,0,1,2,3]))
    })
   }
   assert(integer(e.pos,e.parts[e.side].length-1))
  }
  for(const h of p.history)assert(object(h)&&integer(h.day)&&text(h.name,200)&&object(h.scores)&&Object.values(h.scores).every(x=>Number.isFinite(x.raw)&&integer(x.n)))
  if(p.audit)assert(validAudit(data,p.audit))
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
