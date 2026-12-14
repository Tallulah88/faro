// Validación de intentos, plantillas y parámetros que solo existen en este programa.
export function validate(data,p,{object,text,integer,assert,one,ids,order}){
 const {cfg}=data,s=p.settings
 assert(object(p.lab)&&one(s.route,['0',...Object.keys(cfg.routes)])&&typeof s.shownDeadline==='boolean')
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
  assert(Object.entries(p.lab).every(([k,v])=>['ip','num','disks','net','sched','sql','ai','sec','web','flow','mixed'].includes(k)&&object(v)&&integer(v.n)&&integer(v.w,v.n)&&(v.bestMs===undefined||v.bestMs===null||integer(v.bestMs,1e10))))
  assert(Object.entries(p.stats).every(([k,v])=>/^weak(?:[1-4]\d|X0)$/.test(k)&&integer(v,4)))
  assert(Number.isFinite(s.goalP)&&s.goalP>=0&&s.goalP<=cfg.countP&&Number.isFinite(s.goalT)&&s.goalT>=0&&s.goalT<=cfg.countT)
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
}
