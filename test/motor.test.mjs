import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {dayISO,dayOf,isoDay,stepMemory,record,statusOf,initDB,profile,diagnostic,makeQueue,priorityTopics,getDue,expectedMs,buildRun} from '../src/motor.mjs'
import {examSet,applyExam,gradePart,gradeExam,remaining,atExam} from '../paquetes/tai-1188-li-2026/examen.mjs'
import {parseBackup} from '../src/respaldo.mjs'
const D=content(),p0=()=>profile(D),q0=D.bank.find(x=>x.id==='q11-1')
const day=isoDay('2026-12-14')
const rng=(seed=42)=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
test('Días locales incluso en cambios estacionales y medianoche',()=>{
 for(const s of ['2026-03-29','2026-10-25','2026-12-29','2028-02-29']){
  assert.equal(dayISO(isoDay(s)),s)
  assert.equal(dayOf(new Date(s+'T00:02:11')),dayOf(new Date(s+'T23:59:55')))
 }
})
test('Alta confianza · 1, 3, 7, 17 y sin aumento por repeticiones adelantadas',()=>{
 let m,now=day
 for(const [i,n] of [1,3,7,17,42,60,60].entries()){
   const a=stepMemory(m,true,2,now)
   assert.equal(a.eligible,i>0)
   m=a.m
   assert.equal(m.gap,n)
   assert.equal(m.streak,i+1)
   assert.equal(statusOf(m,now),i<2?'learning':'firm')
   const repeated=stepMemory(m,true,2,now).m
   assert.equal(repeated.due,m.due)
   assert.equal(repeated.streak,m.streak)
   now=m.due
   assert.equal(statusOf(m,now),'due')
 }
 const b=stepMemory(m,true,2,now,dayISO(now+6))
 assert.equal(b.m.due,now+5)
 // Una actividad con fallos acumulados expande de forma más prudente al recuperarse
 let hard
 hard=stepMemory(hard,false,2,day).m
 hard=stepMemory(hard,false,1,day+1).m
 hard=stepMemory(hard,false,1,day+2).m
 let t=day+3
 hard=stepMemory(hard,true,2,t).m;t=hard.due
 hard=stepMemory(hard,true,2,t).m;t=hard.due
 hard=stepMemory(hard,true,2,t).m
 assert.ok(hard.gap<7&&hard.gap>=4)
})
test('Fallo seguro, repetición al instante, azar y recuperación genuina',()=>{
 const p=p0(),q=q0
 record(p,q,2,2,20000,day)
 assert.ok(p.seen[q.id].urgent)
 assert.equal(getDue(D.bank,p,day).length,0)
 assert.equal(getDue(D.bank,p,day+1).length,1)
 assert.equal(record(p,q,0,2,1000,day).repaired,false)
 assert.ok(p.seen[q.id].open)
 assert.equal(record(p,q,0,0,2000,day+1).repaired,false)
 assert.equal(p.daily[day+1].remembered,0)
 assert.equal(p.seen[q.id].hits,0)
 assert.equal(p.topics['11'].hits,0)
 assert.equal(record(p,q,0,1,10000,day+2).repaired,true)
 assert.equal(p.seen[q.id].repairs,1)
 assert.equal(p.seen[q.id].open,false)
 assert.equal(p.topics['11'].first,1)
 assert.equal(p.topics['11'].fc,0)
 assert.equal(p.daily[day+2].remembered,1)
 assert.ok(!p.seen[q.id].urgent)
})
test('Diagnóstico inicial equilibrado y material exclusivo protegido en 100 variantes',()=>{
 for(let seed=0;seed<100;seed++){
   const list=diagnostic(D,p0(),day,rng(seed))
   assert.equal(new Set(list).size,12)
   for(const k of '1234')assert.equal(list.filter(q=>q.t[0]===k).length,3)
   assert.ok(list.every(q=>q.k==='q'&&!q.hold))
 }
})
test('La práctica respeta filtros, ritmo, errores, aplazadas y material reservado',()=>{
 const p=p0()
 p.marks[q0.id]={star:true,paused:true}
 record(p,q0,2,2,20000,day)
 assert.equal(makeQueue(D,p,{type:'errors',day:day+1}).length,0)
 assert.equal(getDue(D.bank,p,day+1).length,0)
 p.marks[q0.id].paused=false
 assert.deepEqual(makeQueue(D,p,{type:'stars',day,count:5}),[q0])
 assert.deepEqual(makeQueue(D,p,{type:'errors',day}),[q0])
 assert.deepEqual(makeQueue(D,p,{type:'urgent',day}),[q0])
 const q1=D.bank.find(q=>q.t==='11'&&q.k==='q'&&!q.hold&&q.id!==q0.id)
 record(p,q1,2,0,15000,day) // fallo sin alta confianza -> en errors pero no en urgent
 assert.deepEqual(makeQueue(D,p,{type:'urgent',day}),[q0])
 const freshTopic=makeQueue(D,p,{type:'unseen',topic:'11',kind:'q',count:50,day})
 assert.equal(freshTopic.length,17)
 assert.ok(freshTopic.every(q=>!p.seen[q.id]&&!q.hold))
 const list=makeQueue(D,p,{type:'topic',topic:'11',kind:'q',count:50,day})
 assert.equal(list.length,19)
 assert.ok(list.every(q=>q.k==='q'&&q.t==='11'&&!q.hold))
 const all=makeQueue(D,p,{type:'custom',kind:'q',count:1200,day})
 assert.equal(all.length,646)
 assert.ok(all.every(q=>!q.hold))
 const min5=makeQueue(D,p,{day,minutes:5,random:rng()}),min50=makeQueue(D,p,{day,minutes:50,random:rng()})
 assert.ok(min50.length>min5.length&&min5.length>=3&&min50.length<=50)
 const spent=min5.reduce((s,q)=>s+expectedMs(p,q),0)
 assert.ok(spent>=300000&&spent<440000)
 p.settings.route='4'
 const byId=Object.fromEntries(priorityTopics(D,p,()=>0).map(x=>[x.id,x.score]))
 assert.ok(byId['41']>byId['31'])
})
test('Una deuda de repasos deja un hueco periódico para contenido nuevo',()=>{
 const p=p0()
 const qs=D.bank.filter(q=>q.k==='q'&&!q.hold).slice(0,40)
 for(const q of qs)record(p,q,0,2,19000,day)
 const list=makeQueue(D,p,{day:day+1,type:'daily',count:10,random:rng()})
 assert.equal(list.filter(q=>!p.seen[q.id]).length,2)
 assert.equal(list.filter(q=>p.seen[q.id]).length,8)
 assert.equal(new Set(list).size,list.length)
})
test('Clave de anulación, reservas anuladas y blancos no se mezclan',()=>{
 const a=gradePart([0,-1,1,2,-1,3,1],[0,2,-1,1,0,3,1],4)
 assert.deepEqual(a.rows.map(x=>x.state),['right','void','blank','wrong','void','right','spare'])
 assert.deepEqual([a.right,a.wrong,a.blank,a.n,a.used],[2,1,1,4,1])
 assert.equal(a.raw,5/3)
 assert.equal(gradePart([1,1,1],[0,0,0],3).raw,-1)
 assert.equal(gradePart([1,1,1],[-1,-1,-1],3).raw,0)
})
test('Cronómetro absoluto, posiciones y práctico sin elegir',()=>{
 const e=examSet(D,p0(),{now:100})
 assert.equal(remaining(e,100),7200)
 assert.equal(remaining(e,101),7200)
 assert.equal(remaining(e,1100),7199)
 assert.equal(remaining(e,9000000),0)
 assert.equal(remaining(examSet(D,p0(),{timed:false})),null)
 assert.equal(atExam(D.cfg,'T',80),'R1')
 assert.equal(atExam(D.cfg,'4',24),'R5')
 assert.deepEqual(Object.keys(gradeExam(D,e)),['T'])
})
test('Siete juegos de claves por ambas rutas y sustituciones publicadas',()=>{
 const use={'25A':[1,0,0],'25B':[1,0,0],'25E':[0,0,0],'24A':[3,0,1],'24B':[3,0,1],'23A':[4,1,0],'22A':[0,0,0]}
 for(const [paper,h] of Object.entries(D.papers)){
  for(const route of ['3','4']){
   const p=p0(),e=examSet(D,p,{paper,route})
   for(const [side,offset] of [['T',0],['3',85],['4',110]])e.answers[side]=Array.from({length:side==='T'?85:25},(_,i)=>'abcd'.indexOf(h.key[offset+i]))
   const g=gradeExam(D,e)
   assert.equal(g.T.raw,80,paper)
   assert.equal(g[route].raw,20,paper)
   assert.equal(g.T.used,use[paper][0])
   assert.equal(g[route].used,use[paper][route==='3'?1:2])
   assert.equal(Object.keys(g).length,2)
   if(paper==='23A'&&route==='3'){
    assert.equal(g['3'].rows[20].state,'void')
    assert.ok(g['3'].rows[21].scored)
   }
   applyExam(D,p,e,day,6500000)
   assert.equal(p.daily[day].official,100)
   assert.equal(Object.keys(p.seen).length,0)
   assert.equal(Object.values(p.topics).reduce((s,t)=>s+t.officialHits,0),100)
   if(h.buddy)assert.equal(examSet(D,p,{paper:h.buddy}).first,false)
  }
 }
})
test('Asignación de bloques, ausencia de repetidos y calificación de material propio',()=>{
 for(let seed=0;seed<50;seed++){
  const p=p0(),e=examSet(D,p,{random:rng(seed),route:'4'}),byId=new Map(D.bank.map(q=>[q.id,q]))
  assert.deepEqual(e.cs,{'3':'3c','4':'4c'})
  assert.equal(e.parts.T.length,85)
  assert.equal(new Set(e.parts.T.map(it=>it.id)).size,85)
  assert.deepEqual(['1','2','3','4'].map(b=>e.parts.T.slice(0,80).filter(it=>byId.get(it.id).t[0]===b).length),D.cfg.weights)
  assert.ok(e.parts.T.every(it=>byId.get(it.id).hold))
  for(const k of ['T','3','4'])e.answers[k]=e.parts[k].map(it=>it.order.indexOf(0))
  const out=applyExam(D,p,e,day,6000000)
  assert.ok(out.first)
  assert.equal(out.scores.T.raw,80)
  assert.equal(out.scores[4].raw,20)
  assert.equal(p.daily[day].n,100)
  assert.equal(Object.keys(p.exposed).length,110)
  assert.equal(Object.keys(p.seen).length,100)
  const next=examSet(D,p,{random:rng(seed+1)})
  assert.ok(next.parts.T.every(q=>!p.exposed[q.id]))
  assert.notEqual(next.cs[4],e.cs[4])
 }
})
test('Aislamiento de perfiles y reanudación tras serializar',()=>{
 const db=initDB(D),p=db.users[0].state
 db.users.push({id:'u2',name:'Otro',state:p0()})
 p.run=buildRun(diagnostic(D,p,day))
 record(p,q0,1,2,9000,day)
 p.exam=examSet(D,p,{paper:'24B'})
 const other=parseBackup(D,JSON.stringify(db))
 assert.deepEqual(other,db)
 assert.equal(Object.keys(other.users[1].state.seen).length,0)
 assert.equal(other.users[1].state.run,null)
 assert.equal(other.users[1].state.exam,null)
})
