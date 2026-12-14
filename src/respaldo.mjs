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
  assert(p.history.length<=250&&p.log.length<=20&&p.own.length<=4000)
  if(p.archive!==undefined){
   assert(object(p.archive))
   for(const [id,m] of Object.entries(p.archive)){
     assert(object(m)&&text(m.paper,8)&&Object.hasOwn(data.papers,m.paper))
     const h=data.papers[m.paper],ix=m.ix
     assert(integer(ix,h.key.length-1)&&h.key[ix]!=='X'&&id===h.base+'-'+(h.map?.[ix]??ix))
     assert(['n','correct','err','streak','gap','due','last','delayed','hits','repairs','tries','letters','reasons'].every(k=>integer(m[k])))
     assert(m.err>0&&m.correct+m.err===m.n&&m.n>m.tries&&m.tries>=m.letters&&m.letters===m.correct&&m.letters>=m.reasons&&m.hits<=m.delayed&&m.delayed<=m.n)
     assert(m.due<=100000&&m.last<=100000&&one(m.attempt,[-1,0,1,2,3])&&typeof m.open==='boolean'&&typeof m.parked==='boolean')
     assert(m.attempt!=='abcd'.indexOf(h.key[ix])&&(m.lastAnswer===undefined||one(m.lastAnswer,[-1,0,1,2,3])))
   }
  }
  if(p.exposed)assert(object(p.exposed)&&Object.entries(p.exposed).every(([k,v])=>ids.has(k)&&typeof v==='boolean'))
  assert(Object.entries(p.lab).every(([k,v])=>['ip','num','disks','sql','ai','flow','mixed'].includes(k)&&object(v)&&integer(v.n)&&integer(v.w,v.n)))
  assert(Object.entries(p.stats).every(([k,v])=>/^weak(?:[1-4]\d|X0)$/.test(k)&&integer(v,4)))
  const s=p.settings
  if(s.weekdays!==undefined)assert(Array.isArray(s.weekdays)&&s.weekdays.length===s.days&&s.weekdays.every((n,i)=>integer(n,6)&&(!i||n>s.weekdays[i-1])))
  assert(integer(s.minutes,240)&&s.minutes>0&&integer(s.days,7)&&s.days>0&&one(s.route,['0',...Object.keys(cfg.routes)])&&text(s.cue,250)&&text(s.date,10)&&(!s.date||/^\d{4}-\d\d-\d\d$/.test(s.date))&&integer(s.scale,140)&&s.scale>=80)
  assert(Number.isFinite(s.goalP)&&s.goalP>=0&&s.goalP<=cfg.countP&&Number.isFinite(s.goalT)&&s.goalT>=0&&s.goalT<=cfg.countT)
  assert(!s.date||Number.isFinite(Date.parse(s.date))&&new Date(s.date+'T00:00:00Z').toISOString().slice(0,10)===s.date)
  for(const k of ['dim','hide','shownDeadline'])assert(typeof s[k]==='boolean')
  for(const [k,v] of Object.entries(p.notes))assert(text(v,6000))
  const all=new Map(ids)
  for(const q of p.own){
   assert(object(q)&&Object.keys(q).every(k=>['id','t','q','a','k'].includes(k))&&typeof q.id==='string'&&typeof q.t==='string'&&/^mine\d+$/.test(q.id)&&!all.has(q.id)&&Object.hasOwn(data.topics,q.t)&&text(q.q,700)&&q.k==='f'&&Array.isArray(q.a)&&q.a.length===1&&text(q.a[0],2500))
   all.set(q.id,q)
  }
  for(const [id,m] of Object.entries(p.seen)){
    assert(all.has(id)&&object(m)&&['n','correct','streak','gap','due','last','err','delayed','hits','repairs'].every(k=>integer(m[k])))
    assert(m.due<=100000&&m.last<=100000&&m.n===m.correct+m.err&&m.hits<=m.delayed&&m.delayed<=m.n&&integer(m.conf,2)&&one(m.ans,[-1,0,1,2,3])&&typeof m.open==='boolean')
  }
  for(const [k,d] of Object.entries(p.daily))assert(/^\d+$/.test(k)&&object(d)&&Array.isArray(d.confidence)&&Array.isArray(d.right)&&d.confidence.length===3&&d.right.length===3&&+k<100000&&[d.n,d.ok,d.ms,d.due,d.remembered,d.official,d.labs,d.retried??0,...d.confidence,...d.right].every(n=>integer(n,1e12)))
  for(const [k,t] of Object.entries(p.topics))assert((Object.hasOwn(data.topics,k)||k==='X0')&&object(t)&&['n','correct','delayed','hits','blanks','high','ms','pn','pc','first','fc','official','officialHits'].every(j=>integer(t[j],1e13)))
  for(const [k,a] of Object.entries(p.marks))assert(all.has(k)&&object(a)&&Object.entries(a).every(([key,v])=>['star','paused'].includes(key)&&typeof v==='boolean'))
  for(const a of Object.values(p.mistakes))assert(text(a,50))
  const order=(o,q)=>Array.isArray(o)&&o.length===q.a.length&&o.every(n=>integer(n,q.a.length-1))&&new Set(o).size===o.length
  if(p.run){
   const r=p.run
   assert(Array.isArray(r.ids)&&r.ids.length&&r.ids.length<2000&&integer(r.i,r.ids.length-1)&&Array.isArray(r.orders)&&Array.isArray(r.answers)&&text(r.name,220))
   assert(integer(r.elapsed,1e14)&&integer(r.conf,2)&&one(r.choice,[null,0,1,2,3])&&r.ids.length===r.orders.length&&new Set(r.ids).size===r.ids.length)
   r.ids.forEach((id,j)=>assert(all.has(id)&&order(r.orders[j],all.get(id))))
   assert(r.answers.length===r.i||r.answers.length===r.i+1)
   r.answers.forEach((a,i)=>assert(object(a)&&a.id===r.ids[i]&&p.seen[a.id]&&integer(a.conf,2)&&integer(a.ms,1e14)&&one(a.ans,[-1,0,1,2,3])&&a.win===(a.ans===0)))
  }
  for(const e of [p.exam,...p.log].filter(Boolean)){
   assert(object(e)&&one(e.mode,['official','full','case'])&&integer(e.start,1e14)&&(e.end===null||integer(e.end,1e14)))
   assert(text(e.name,200)&&(!e.paper||Object.hasOwn(data.papers,e.paper))&&one(e.route,['',...Object.keys(cfg.routes)])&&object(e.parts)&&Object.hasOwn(e.parts,e.side))
   assert(typeof e.paper==='string'&&!!e.paper===(e.mode==='official')&&object(e.answers)&&object(e.flags)&&object(e.cs)&&typeof e.side==='string'&&['T',e.route].includes(e.side))
   if(e.time)assert(object(e.time)&&integer(e.lastTiming,1e14)&&e.lastTiming>=e.start&&['T','3','4'].every(k=>integer(e.time[k],1e14)))
   if(e.last)assert(object(e.last)&&Object.entries(e.last).every(([k,v])=>Object.hasOwn(e.parts,k)&&integer(v,e.parts[k].length-1)))
   assert(e.mode==='case'?e.route&&e.parts[e.route]&&Object.keys(e.parts).length===1:e.parts.T&&Object.keys(cfg.routes).every(k=>e.parts[k]))
   for(const [k,list] of Object.entries(e.parts)){
    const max=(k==='T'?cfg.countT:cfg.countP)+cfg.reserves
    assert(one(k,['T',...Object.keys(cfg.routes)])&&Array.isArray(list)&&list.length===max&&Array.isArray(e.answers[k])&&e.answers[k].length===max&&object(e.flags[k]))
    assert(list.every(object))
    assert(Object.entries(e.flags[k]).every(([j,v])=>/^\d+$/.test(j)&&Number(j)<max&&typeof v==='boolean'))
    if(!e.paper)assert(new Set(list.map(it=>it.id)).size===list.length)
    list.forEach((it,i)=>{
      if(!e.paper){assert(ids.has(it.id)&&order(it.order,ids.get(it.id)));if(k==='T')assert(ids.get(it.id).k==='q');else assert(Object.hasOwn(data.cases,e.cs[k])&&data.cases[e.cs[k]].route===k&&ids.get(it.id).cs===e.cs[k])}
      assert(one(e.answers[k][i],[-1,0,1,2,3]))
    })
   }
   assert(integer(e.pos,e.parts[e.side].length-1))
  }
  for(const h of p.history)assert(object(h)&&integer(h.day,100000)&&text(h.name,200)&&one(h.route,['',...Object.keys(cfg.routes)])&&typeof h.paper==='string'&&(!h.paper||Object.hasOwn(data.papers,h.paper))&&integer(h.spent,1e14)&&integer(h.stamp,1e14)&&object(h.scores)&&Object.values(h.scores).every(x=>object(x)&&Number.isFinite(x.raw)&&integer(x.n)&&integer(x.right)&&integer(x.wrong)&&integer(x.blank)&&x.n===x.right+x.wrong+x.blank&&Math.abs(x.raw-(x.right-x.wrong/cfg.penalty))<0.00001))
  if(p.audit){
    if(!validAudit(data,p.audit)){
      const former=data.previousAudits?.find(watched=>validAudit({watched},p.audit))
      assert(former)
      for(const id of data.watched)if(!former.includes(id))p.audit.items.push({id,result:'error'})
      p.audit.items=p.audit.items.filter(x=>data.watched.includes(x.id))
      // Un informe previo no verifica el texto de una sede que ha cambiado.
      for(const x of p.audit.items)if(x.id==='sede'&&x.result==='igual')x.result='error'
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
