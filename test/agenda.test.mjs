import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {dayISO,isoDay,weekPlan,profile,record,initDB,localWeekday,studyWeekdays} from '../src/motor.mjs'
import {parseBackup} from '../src/respaldo.mjs'
const D=content(),day=isoDay('2026-12-14')
const qBy=Object.fromEntries(D.bank.map(q=>[q.id,q]))
test('La primera agenda respeta minutos, descansos, diagnóstico, reservas y disponibilidad local',()=>{
 for(const days of [1,2,3,4,5,6,7])for(const minutes of [5,13,25,120,180]){
   const p=profile(D)
   Object.assign(p.settings,{days,minutes})
   const before=JSON.stringify(p)
   const {rows}=weekPlan(D,p,day)
   assert.equal(JSON.stringify(p),before)
   assert.equal(rows[0].kind,'diagnostic')
   assert.equal(new Set(rows[0].ids.map(id=>qBy[id].t[0])).size,4)
   assert.equal(rows.filter(r=>r.status==='study').length,days)
   assert.ok(rows.every(r=>r.ms<=minutes*60000))
   const ids=rows.flatMap(r=>r.ids)
   assert.equal(new Set(ids).size,ids.length)
   assert.ok(ids.every(id=>!qBy[id].hold))
 }
})
test('Agrupa solo repasos existentes, recupera los muy seguros y protege lo pausado o con fecha posterior',()=>{
 const p=profile(D),list=D.bank.filter(q=>q.k==='q'&&!q.hold).slice(0,40)
 for(const q of list)record(p,q,0,1,64000,day-1)
 const urgent=list.at(-1),paused=list.at(-2),later=list.at(-3)
 record(p,urgent,3,2,80000,day-1)
 p.marks[paused.id]={paused:true}
 p.seen[later.id].due=day+3
 p.settings.minutes=5
 const plan=weekPlan(D,p,day)
 assert.ok(plan.unplanned>0)
 assert.equal(plan.rows[0].ids[0],urgent.id)
 assert.ok(plan.rows.flatMap(r=>r.ids).every(id=>id!==paused.id))
 assert.ok(plan.rows.slice(0,3).every(r=>!r.ids.includes(later.id)))
 assert.equal(plan.known,39)
 assert.equal(plan.unplanned+plan.rows.reduce((n,r)=>n+r.due,0),plan.known)
})
test('El día de práctico no se aleja cada vez que se recalcula la ventana',()=>{
 const p=profile(D)
 record(p,D.bank[0],0,1,25000,day)
 p.settings.route='4'
 const slots=weekPlan(D,p,day).rows.filter(r=>r.cs)
 assert.ok(slots.length)
 for(const r of slots){
   const same=weekPlan(D,p,r.d).rows[0]
   assert.equal(same.cs[0],'4')
   assert.ok(same.ids.some(id=>qBy[id].cs===r.cs))
 }
})
test('Los días personalizados se restauran, los corruptos se rechazan y el objetivo limita la propuesta',()=>{
 const db=initDB(D),p=db.users[0].state
 Object.assign(p.settings,{weekdays:[0,3,6],days:3,date:dayISO(day+4)})
 const copy=parseBackup(D,JSON.stringify(db))
 assert.deepEqual(studyWeekdays(copy.users[0].state.settings),[0,3,6])
 const {rows}=weekPlan(D,p,day)
 assert.equal(rows[0].status,'study')
 assert.equal(rows[1].status,'rest')
 assert.equal(rows[3].kind,'light')
 assert.equal(rows[4].status,'end')
 assert.equal(rows[6].status,'end')
 for(const invalid of [[0,0,1],[3,4],[12,3,4],['1',2,3],{},[3,1,5]]){
   p.settings.weekdays=invalid
   assert.throws(()=>parseBackup(D,JSON.stringify(db)))
 }
 assert.equal(localWeekday(isoDay('2026-03-29')),6)
 assert.equal(localWeekday(isoDay('2026-10-25')),6)
})
test('Un simulacro queda condicionado por experiencia, fecha, duración y la disponibilidad de los casos',()=>{
 const p=profile(D)
 p.settings.minutes=120
 assert.ok(!weekPlan(D,p,day).rows.some(r=>r.kind==='full'))
 for(const t of Object.keys(D.topics))record(p,D.bank.find(q=>q.t===t),0,1,25000,day-7)
 p.history.push({day:day-3,route:'4',scores:{'4':{raw:12}}})
 const row=weekPlan(D,p,day).rows.find(r=>r.kind==='full')
 assert.equal(row.d,day+4)
 assert.equal(weekPlan(D,p,row.d).rows[0].kind,'full')
 p.settings.minutes=119
 assert.ok(!weekPlan(D,p,day).rows.some(r=>r.kind==='full'))
 p.settings.minutes=125
 for(const q of D.bank.filter(q=>q.cs?.startsWith('3')))p.marks[q.id]={paused:true}
 assert.ok(!weekPlan(D,p,day).rows.some(r=>r.kind==='full'))
})

test('La agenda integra un solo formato breve, reserva tiempo y no repite preguntas sin evidencia nueva',()=>{
 const db=initDB(D),p=db.users[0].state
 const key='c-tutela-ce:3'
 p.duels={mixed:{n:1,w:0,rounds:0,goodRounds:0}}
 p.duelItems={[key]:{n:1,w:0,open:true,last:day-1,due:day,gap:1,streak:0}}
 record(p,D.bank[0],1,2,30000,day-1)
 const before=JSON.stringify(db)
 const {rows}=weekPlan(D,p,day)
 assert.equal(JSON.stringify(db),before)
 const [today]=rows
 assert.equal(today.brief.kind,'duel')
 assert.equal(today.brief.keys[0],key)
 assert.equal(today.ids[0],D.bank[0].id)
 const keys=rows.flatMap(r=>r.brief?.keys||[])
 assert.equal(keys.length,new Set(keys).size)
 assert.ok(rows.every(r=>r.ms<=p.settings.minutes*60000&&(!r.brief||r.status==='study'&&!r.cs&&r.brief.ms<=r.ms*.4)))
 p.brief=today.brief
 assert.equal(weekPlan(D,p,day).rows[0].kind,'brief')
 assert.deepEqual(parseBackup(D,JSON.stringify(db)),db)
 p.brief.keys=['c-tutela-ce:77']
 assert.throws(()=>parseBackup(D,JSON.stringify(db)))
})
test('Con el día de estudio al límite se conserva el control del horario y de los fallos',()=>{
 const p=profile(D)
 for(const q of D.bank.slice(0,10))record(p,q,1,2,54000,day-1)
 for(const minutes of [5,8,15,20,45,75,120]){
  Object.assign(p.settings,{days:7,minutes,date:dayISO(day+4)})
  for(const r of weekPlan(D,p,day).rows){
   assert.ok(r.ms<=minutes*60000)
   if(r.d>=day+3)assert.ok(!r.brief)
  }
 }
})
