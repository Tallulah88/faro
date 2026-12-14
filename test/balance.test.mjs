import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {profile} from '../src/motor.mjs'
import {examSet,gradeExam} from '../paquetes/tai-1188-li-2026/examen.mjs'
import {trainingFocus,partCosts,examTime,riskProfile,transformedScore} from '../paquetes/tai-1188-li-2026/balance.mjs'
const D=content()
test('Cambios de parte y tiempo máximo sin atribuir el tiempo descartado al supuesto corregido',()=>{
 const e=examSet(D,profile(D),{now:1000,minutes:120})
 examTime(e,6000);e.side='3';examTime(e,13000);e.side='4';examTime(e,15000)
 assert.deepEqual(e.time,{T:5000,'3':7000,'4':2000})
 assert.deepEqual(examTime(e,14000),e.time)
 examTime(e,9900000)
 assert.equal(e.time['4'],7200000-12000)
})
test('El desglose por tema suma exactamente las directas de cada parte, excluidas anulaciones y reservas sin uso',()=>{
 for(const paper of ['',...Object.keys(D.papers)]){
  for(const route of ['3','4']){
   const p=profile(D),e=examSet(D,p,{paper,route})
   for(const a of Object.values(e.answers))a.forEach((v,i)=>a[i]=(i%5)-1)
   const result=gradeExam(D,e)
   const costs=partCosts(D,e,result)
   assert.equal(Object.keys(costs).length,2)
   for(const k of ['T',route]){
    const sum=field=>costs[k].reduce((x,y)=>x+y[field],0)
    for(const field of ['n','right','wrong','blank'])assert.equal(sum(field),result[k][field])
    assert.ok(Math.abs(sum('net')-result[k].raw)<1e-8)
    assert.ok(Math.abs(sum('lost')-result[k].n+result[k].raw)<1e-8)
   }
   const focus=trainingFocus(D,p,e,result)
   assert.ok(focus.found.every(c=>c.cost>0&&D.topics[c.t]))
   if(!paper&&result.T.raw<24)assert.equal(focus.found[0].k,'T')
  }
 }
})
test('El perfil de riesgo calcula precisión sobre contestadas, coste de penalización y saldo de dudas señaladas',()=>{
 const p=profile(D),e=examSet(D,p,{route:'3'})
 // Responder 3 aciertos (pos 0,1,2) y 3 fallos (pos 3,4,5) en Teoría, señalando pos 0 (acierto), 3 (fallo) y 6 (blanco)
 for(const pos of [0,1,2])e.answers.T[pos]=e.parts.T[pos].order.indexOf(0)
 for(const pos of [3,4,5])e.answers.T[pos]=e.parts.T[pos].order.indexOf(1)
 e.flags.T={0:true,3:true,6:true,80:true} // 80 es reserva sin usar -> no debe entrar en dudas puntuadas
 const result=gradeExam(D,e)
 const risk=riskProfile(D,e,result)
 assert.equal(risk.answered,6)
 assert.equal(risk.right,3)
 assert.equal(risk.wrong,3)
 assert.equal(risk.accuracy,0.5)
 assert.equal(risk.penaltyCost,1)
 assert.equal(risk.breakEven,0.25)
 assert.deepEqual(risk.flagged,{total:3,right:1,wrong:1,blank:1,net:2/3})
})
test('La transformación de directa a nota de 25 a 50 respeta el piso del 30 % y la proporcionalidad marginal',()=>{
 assert.equal(transformedScore(23.67,80,24).pass,false)
 assert.equal(transformedScore(40,80,40).score,25)
 assert.equal(transformedScore(80,80,40).score,50)
 assert.equal(transformedScore(60,80,40).score,37.5)
 assert.equal(transformedScore(10,20,10).score,25)
 assert.equal(transformedScore(20,20,10).score,50)
 assert.equal(transformedScore(15,20,10).score,37.5)
 assert.equal(transformedScore(10,20,10).perPoint/transformedScore(40,80,40).perPoint,4)
 assert.equal(transformedScore(25,80,10).min,24)
})
