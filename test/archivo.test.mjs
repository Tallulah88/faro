import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {initDB,isoDay} from '../src/motor.mjs'
import {applyExam,examSet,gradeExam,paperItem,historicalPosition,archiveQueue,archiveStatus,archiveReview,initArchive} from '../paquetes/tai-1188-li-2026/examen.mjs'
import {parseBackup} from '../src/respaldo.mjs'
const D=content(),d=isoDay('2026-12-14')
const example=()=>{
 const db=initDB(D),p=db.users[0].state
 const e=examSet(D,p,{paper:'25A',route:'3'})
 applyExam(D,p,e,d,45000)
 return {p,db,e}
}
test('El archivo solo incluye posiciones puntuadas y deduplica las equivalencias de A y B',()=>{
 const {p,db,e}=example()
 assert.equal(archiveQueue(p,d).length,100)
 const expected=gradeExam(D,e)
 const paper=D.papers[e.paper]
 for(const k of Object.keys(expected)){
  const s=expected[k]
  s.rows.forEach((v,i)=>{
    const ix=s.offset+i
    assert.deepEqual(historicalPosition(D.cfg,ix),{side:k,pos:i})
    assert.equal(!!p.archive[paperItem(paper,ix)],v.scored)
  })
 }
 const b=examSet(D,p,{paper:'25B',route:'3'})
 applyExam(D,p,b,d,20000)
 assert.equal(archiveQueue(p,d).length,100)
 for(const m of Object.values(p.archive)){
    assert.equal(m.n,2);assert.equal(m.paper,'25B')
 }
 assert.deepEqual(parseBackup(D,JSON.stringify(db)),db)
})
test('Justificación y separación temporal son necesarias para reconocer una recuperación',()=>{
 const {p,db}=example()
 const history=JSON.stringify(p.history),topics=JSON.stringify(p.topics)
 const id='25A-0',key='abcd'.indexOf(D.papers['25A'].key[0])
 const at=()=>p.archive[id]
 assert.equal(archiveStatus(at(),d),'later')
 assert.equal(archiveReview(D,p,id,key,true,d).repaired,false)
 assert.equal(at().open,true)
 assert.equal(archiveStatus(at(),d+1),'due')
 const x=archiveReview(D,p,id,key,false,d+1)
 assert.equal(x.hit,true)
 assert.equal(x.reasoned,false)
 assert.equal(x.repaired,false)
 assert.equal(at().open,true)
 assert.equal(archiveReview(D,p,id,key,true,d+2).repaired,true)
 assert.equal(archiveStatus(at(),d+2),'review')
 for(let i=0;i<2;i++)archiveReview(D,p,id,key,true,at().due)
 assert.equal(archiveStatus(at(),at().due+1),'firm')
 assert.equal(at().tries,5);assert.equal(at().letters,5);assert.equal(at().reasons,4)
 assert.equal(JSON.stringify(p.history),history)
 assert.equal(JSON.stringify(p.topics),topics)
 assert.equal(p.daily[d+1].retried,1)
 assert.deepEqual(parseBackup(D,JSON.stringify(db)),db)
 at().parked=true
 assert.throws(()=>archiveReview(D,p,id,2,false,d+25))
})
test('La migración desde hojas conservadas es idempotente y rechaza posiciones manipuladas',()=>{
 const {db,p}=example()
 const old=p.archive
 delete p.archive
 parseBackup(D,JSON.stringify(db))
 initArchive(D,p);initArchive(D,p)
 assert.deepEqual(p.archive,old)
 for(const edit of [{ix:19},{ix:1},{ix:135},{paper:'25E'},{attempt:2},{n:0},{tries:3},{parked:'false'}]){
   const bad=structuredClone(db)
   Object.assign(bad.users[0].state.archive['25A-0'],edit)
   assert.throws(()=>parseBackup(D,JSON.stringify(bad)))
 }
})
