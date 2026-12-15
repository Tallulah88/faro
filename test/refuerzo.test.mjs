import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {validateContent} from '../scripts/catalogo.mjs'
import {initDB} from '../src/motor.mjs'
import {parseBackup} from '../src/respaldo.mjs'
import {matchesDrill,dailyDrillSet} from '../src/rapido.mjs'
import {briefState,briefLists,briefBatch,completedDaily,scoreDaily,scoreDrill,stepBrief} from '../src/refuerzo.mjs'
const D=content(),day=20800
const matches=(id,given)=>{
 const d=D.drills.find(d=>d.id===id)
 return matchesDrill(given,d.answers,d.match)
}
test('El paquete decide cuándo una respuesta es literal. No cambian puertos, identificadores ni opciones de órdenes',()=>{
 for(const d of D.drills)for(const a of d.answers)assert.ok(matches(d.id,a),d.id+' '+a)
 for(const [id,yes,no] of [
  ['d-cmd-journal','journalctl -b -1','journalctl -B -1'],
  ['d-cmd-cron','crontab -e','crontab'],
  ['d-cmd-cron',' crontab  -e ','crontab -E'],
  ['d-sql-notrack','AsNoTracking()','asnotracking()'],
  ['d-py-len','len','LEN'],
  ['d-vlan-8021q','IEEE 802.1Q','802,1Q'],
  ['d-port-https','443','0.443'],
  ['d-num-kib','1.024','1,024'],
  ['d-ce-reforma168','2/3','3/5'],
  ['d-ce-alarma','15 dias','15 meses'],
  ['d-sig-wcag','4.5 : 1','3:1'],
  ['d-sql-explain','explain','explain analyze'],
  ['d-cmd-flushdns','IPCONFIG /FLUSHDNS','flushdns']
 ]){
  assert.ok(matches(id,yes),id+' no acepta '+yes)
  assert.ok(!matches(id,no),id+' acepta '+no)
 }
 const d=D.drills[0]
 assert.throws(()=>validateContent({...D,drills:[{...d,match:'script'}]},D.cfg.id))
})
test('El reto diario con cero aciertos sí queda completado y repetir no aumenta la primera marca',()=>{
 const s={}
 scoreDaily(s,day,[{ok:true,hinted:true},{ok:false}])
 assert.ok(completedDaily(s,day))
 assert.equal(s.daily[day],0)
 scoreDaily(s,day,[{ok:true}])
 assert.equal(s.daily[day],0)
 assert.ok(!completedDaily(s,day+1))
 const pool=[{id:'uno',cat:'constructor'},{id:'dos',cat:'__proto__'}]
 assert.equal(dailyDrillSet(pool,day).length,2)
 const sets=Array.from({length:14},(_,i)=>dailyDrillSet(D.drills,day+i))
 for(const items of sets){
  assert.equal(new Set(items.map(x=>x.id)).size,8)
  assert.equal(new Set(items.map(x=>x.cat)).size,4)
 }
 assert.equal(new Set(sets.map(xs=>xs.map(x=>x.id).join(','))).size,14)
})
test('Una pista, un reintento inmediato o un repaso anticipado no acreditan retención',()=>{
 let m=stepBrief(undefined,true,true,day)
 assert.ok(m.open)
 m=stepBrief(m,true,false,day)
 assert.ok(m.open)
 assert.equal(m.streak,0)
 m=stepBrief(m,true,false,day+1)
 assert.equal(m.gap,1)
 assert.equal(m.open,false)
 m=stepBrief(m,true,false,day+2)
 assert.equal(m.due,day+5)
 m=stepBrief(m,true,false,day+4)
 assert.equal(m.due,day+5)
 assert.equal(m.streak,2)
 assert.equal(briefState(m,day+4),'seen')
 assert.equal(briefState(m,day+5),'due')
 m=stepBrief(m,true,false,day+5)
 assert.equal(briefState(m,day+5),'mastered')
 assert.equal(m.gap,7)
 assert.equal(stepBrief(m,true,false,day+12,day+16).due,day+15)
 assert.ok(stepBrief(m,false,false,day+12).open)
})
test('Copia compatible de retos y contrastes, sin atribuir pistas desconocidas a los intentos antiguos',()=>{
 const db=initDB(D),p=db.users[0].state,id=D.drills[0].id
 p.drills={n:5,w:4,daily:{[day-2]:0}}
 scoreDrill(p,id,true,true,day)
 scoreDrill(p,id,true,false,day+1)
 scoreDrill(p,id,false,false,day+2)
 assert.deepEqual(p.drills.measured,{n:3,solo:1,helped:1})
 assert.equal(p.drills.w,6)
 const key=briefLists(D).duel[0].key
 p.duelItems={[key]:stepBrief(null,false,false,day)}
 const parse=()=>parseBackup(D,JSON.stringify(db))
 assert.deepEqual(parse(),db)
 p.drills.measured.helped=3
 assert.throws(parse)
 p.drills.measured.helped=1
 p.duelItems.ghost=p.duelItems[key]
 assert.throws(parse)
 delete p.duelItems.ghost
 p.duelItems[key].streak=11
 assert.throws(parse)
})
test('Refuerzo breve · prioriza los vencimientos, respeta tiempo, fecha y unicidad de la selección',()=>{
 const lists=briefLists(D),p=initDB(D).users[0].state
 const key=lists.duel[0].key
 p.duelItems={[key]:stepBrief(null,false,false,day)}
 const used=new Set()
 assert.equal(briefBatch(lists,p,day,{budget:90000}),undefined)
 assert.equal(briefBatch(lists,p,day+1,{budget:25000}),undefined)
 const first=briefBatch(lists,p,day+1,{used,budget:80000,topics:[lists.drill[0].t]})
 assert.equal(first.kind,'duel')
 assert.equal(first.keys[0],key)
 assert.ok(first.ms<=80000)
 assert.equal(first.due,1)
 assert.equal(briefBatch(lists,p,day+1,{used,budget:90000,reviewOnly:true}),undefined)
})
