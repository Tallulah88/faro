import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {initDB,recallScore} from '../src/motor.mjs'
import {parseBackup} from '../src/respaldo.mjs'
import {applyExam,examSet,gradeExam,archiveReview,archiveStatus} from '../paquetes/tai-1188-li-2026/examen.mjs'
import {notices,omitReview,paperComment} from '../paquetes/tai-1188-li-2026/vigencia.mjs'
import {trainingFocus} from '../paquetes/tai-1188-li-2026/balance.mjs'
const D=content()

test('Los avisos se vinculan a la misma pregunta del modelo base incluso si la hoja se permuta',()=>{
 for(const h of Object.values(D.papers)){
  const base=D.papers[h.base]
  for(let ix=0;ix<h.key.length;ix++){
    const n=paperComment(D,h,ix)
    assert.equal(n,paperComment(D,base,h.map?.[ix]??ix))
    if(n?.notice)assert.ok(h.key[ix]!=='X'&&notices[n.notice])
  }
 }
 assert.equal(Object.keys(D.notes['24A']).length,131)
 assert.match(D.notes['24A'][12].why,/dos años/)
 assert.match(D.notes['24A'][130].why,/smtp_helo_name.*smtpd_banner/)
 assert.match(D.notes['24A'][98].why,/PostgreSQL/)
})
test('Una clave histórica superada conserva su valor al calificar y queda fuera de las prioridades y reintentos',()=>{
 for(const id of ['24A','24B']){
  const db=initDB(D),p=db.users[0].state,h=D.papers[id]
  const e=examSet(D,p,{paper:id,route:'4',now:1e12})
  const target=h.map?h.map.indexOf(12):12
  for(const [k,part] of Object.entries(gradeExam(D,e))){
    e.answers[k]=part.rows.map(r=>r.key)
  }
  e.answers.T[target]=-1
  assert.ok(omitReview(D,h,target))
  const parts=gradeExam(D,e)
  assert.equal(parts.T.raw,79)
  assert.equal(parts.T.blank,1)
  assert.equal(trainingFocus(D,p,e,parts).found.length,0)
  applyExam(D,p,e,20200,300)
  const m=p.archive['24A-12']
  assert.equal(archiveStatus(m,20210),'parked')
  assert.throws(()=>archiveReview(D,p,'24A-12',0,true,20210))
  assert.equal(p.stats['weak'+h.topics[target]],undefined)
  const s=p.topics[h.topics[target]],sum=s.official-s.excluded
  assert.equal(recallScore(p,h.topics[target]),(sum+2)/(sum+4))
  assert.deepEqual(parseBackup(D,JSON.stringify(db)),db)
  m.parked=false
  D.rules.activate(D,p)
  assert.ok(m.parked)
 }
})
