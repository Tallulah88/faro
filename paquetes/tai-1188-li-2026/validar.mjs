import {gradeExam} from './examen.mjs'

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
  assert(Object.entries(p.lab).every(([k,v])=>['ip','num','disks','net','sched','sql','ai','sec','web','flow','mixed'].includes(k)&&object(v)&&integer(v.n)&&integer(v.w,v.n)&&(v.perfectMs===undefined||integer(v.perfectMs,1e10))&&(v.bestMs===undefined||v.bestMs===null||integer(v.bestMs,1e10))))
  assert(Object.entries(p.stats).every(([k,v])=>/^weak(?:[1-4]\d|X0)$/.test(k)&&integer(v,4)))
  assert(Number.isFinite(s.goalP)&&s.goalP>=0&&s.goalP<=cfg.countP&&Number.isFinite(s.goalT)&&s.goalT>=0&&s.goalT<=cfg.countT)
  const routes=Object.keys(cfg.routes),allSides=['T',...routes]
  const boolean=x=>typeof x==='boolean'
  const exactKeys=(o,list)=>object(o)&&Object.keys(o).length===list.length&&list.every(k=>Object.hasOwn(o,k))
  function header(e){
   assert(object(e)&&one(e.mode,['official','full','case'])&&text(e.name,200)&&one(e.route,['',...routes]))
   assert(typeof e.paper==='string'&&!!e.paper===(e.mode==='official')&&(!e.paper||Object.hasOwn(data.papers,e.paper)))
   assert(e.mode!=='case'||!!e.route)
   for(const k of ['first','custom','autoNext','collapse','timedOut'])if(e[k]!==undefined)assert(boolean(e[k]))
   if(e.unseen!==undefined)assert(object(e.unseen)&&Object.entries(e.unseen).every(([k,v])=>allSides.includes(k)&&boolean(v)))
   if(e.time!=null)assert(exactKeys(e.time,allSides)&&allSides.every(k=>integer(e.time[k],1e14)))
  }
  assert(p.exam==null||object(p.exam))
  for(const e of [...(p.exam?[p.exam]:[]),...p.log]){
   header(e)
   assert(integer(e.start,8e12)&&(e.end===null||integer(e.end,8e12)&&e.end>=e.start))
   const sides=e.mode==='case'?[e.route]:allSides
   for(const o of [e.parts,e.answers,e.flags])assert(exactKeys(o,sides))
   assert(object(e.cs)&&sides.includes(e.side)&&['T',e.route].includes(e.side))
   if(e.time!=null){
    assert(integer(e.lastTiming,1e14)&&e.lastTiming>=e.start)
    assert(allSides.reduce((ms,k)=>ms+e.time[k],0)===e.lastTiming-e.start)
   }
   for(const [k,list] of Object.entries(e.parts)){
    const max=(k==='T'?cfg.countT:cfg.countP)+cfg.reserves
    assert(Array.isArray(list)&&list.length===max&&Array.isArray(e.answers[k])&&e.answers[k].length===max&&object(e.flags[k]))
    assert(list.every(object))
    assert(Object.entries(e.flags[k]).every(([j,v])=>/^(0|[1-9]\d*)$/.test(j)&&Number(j)<max&&boolean(v)))
    if(!e.paper)assert(new Set(list.map(it=>it.id)).size===list.length)
    list.forEach((it,i)=>{
      if(!e.paper){
       const q=ids.get(it.id)
       assert(q&&order(it.order,q))
       if(k==='T')assert(q.k==='q')
       else assert(typeof e.cs[k]==='string'&&Object.hasOwn(data.cases,e.cs[k])&&data.cases[e.cs[k]].route===k&&q.cs===e.cs[k])
       if(it.previous!==undefined)assert(boolean(it.previous))
       if(it.strikes!==undefined)assert(Array.isArray(it.strikes)&&new Set(it.strikes).size===it.strikes.length&&it.strikes.every(j=>integer(j,3)&&j!==e.answers[k][i]))
      }else assert(!Object.keys(it).length)
      assert(one(e.answers[k][i],[-1,0,1,2,3]))
    })
   }
   if(e.last!==undefined)assert(object(e.last)&&Object.entries(e.last).every(([k,v])=>sides.includes(k)&&integer(v,e.parts[k].length-1)))
   assert(integer(e.pos,e.parts[e.side].length-1))
  }
  assert(p.log.length<=p.history.length)
  for(const [i,h] of p.history.entries()){
   header(h)
   const sides=[...(h.mode==='case'?[]:['T']),...(h.route?[h.route]:[])]
   assert(integer(h.day,100000)&&integer(h.spent,1e14)&&integer(h.stamp,8e12)&&exactKeys(h.scores,sides))
   // Solo se conservan las últimas hojas. Para las demás se comprueba la aritmética.
   const e=p.log[i]
   if(e)assert(e.start===h.stamp&&e.route===h.route&&e.mode===h.mode&&e.paper===h.paper&&e.spent===h.spent)
   const checked=e&&gradeExam(data,e)
   for(const k of sides){
    const x=h.scores[k],n=k==='T'?cfg.countT:cfg.countP
    assert(object(x)&&x.n===n&&[x.right,x.wrong,x.blank].every(v=>integer(v,n))&&n===x.right+x.wrong+x.blank)
    assert(Number.isFinite(x.raw)&&Math.abs(x.raw-(x.right-x.wrong/cfg.penalty))<1e-8)
    if(checked)assert(['right','wrong','blank','n'].every(field=>x[field]===checked[k][field]))
   }
  }
}
