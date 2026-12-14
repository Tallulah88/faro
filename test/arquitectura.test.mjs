import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {selectPackage} from '../src/plataforma.mjs'
import {initDB,storageKey,weekPlan,record,makeQueue,buildRun,priorityTopics} from '../src/motor.mjs'
import {parseBackup} from '../src/respaldo.mjs'
import {index,validateContent,validateIndex,packURL} from '../scripts/catalogo.mjs'
import {content} from '../scripts/datos.mjs'

import {sample} from './muestra.mjs'
test('Aislamiento · catálogo registrado, selección segura y nombres de fichero acotados',()=>{
 assert.deepEqual(index.packages,['tai-1188-li-2026'])
 const pack=content()
 assert.equal(pack.cfg.id,index.defaultId)
 for(const bad of ['../test','..','__proto__','file:///c:/','Unknown','pack/test','constructor','c:']){
  assert.throws(()=>validateIndex({packages:[bad],defaultId:bad,filename:'Faro.html'}))
  assert.throws(()=>packURL(bad,'compilar.mjs'))
  assert.throws(()=>content(bad))
 }
 assert.throws(()=>validateIndex({...index,packages:index.packages.concat(index.packages)}))
 assert.throws(()=>validateIndex({...index,defaultId:'missing'}))
 assert.throws(()=>validateIndex({...index,filename:'../extract.html'}))
 const list=[{data:sample('a')},{data:sample('b')}]
 assert.equal(selectPackage(list,'a','b'),list[1])
 assert.equal(selectPackage(list,'a','missing'),list[0])
 assert.throws(()=>selectPackage(list,'missing',''))
})
test('Independencia · sin datos específicos ni dependencias de paquetes en el núcleo',()=>{
 for(const file of readdirSync('src').filter(x=>x.endsWith('.mjs'))){
  const code=readFileSync('src/'+file,'utf8')
  assert.doesNotMatch(code,/\b(TAI|INAP|IPS|1188)\b|paquetes\/|\.countP\b|\.countT\b|\bgoal[TP]\b|\.routes\b|\.papers\b|q\.t\[0\]/,file)
 }
})
test('Núcleo · temas alfanuméricos, bloques sin relación con el identificador, 2 o 6 alternativas, sin examen',()=>{
 const data=validateContent(sample(),'test'),db=initDB(data),p=db.users[0].state
 const queue=makeQueue(data,p,{type:'custom',block:'2',count:10})
 assert.equal(queue.length,6)
 assert.ok(queue.every(q=>q.t==='clave_5'))
 assert.equal(weekPlan(data,p,21000).rows.find(x=>x.status==='study').ids.length,5)
 const q=queue.find(x=>x.a.length===6)
 p.run=buildRun([q]);p.run.choice=5
 p.run.answers.push({...record(p,q,5,1,1000,21000),id:q.id,ms:1000,ans:5,conf:1})
 assert.deepEqual(parseBackup(data,JSON.stringify(db)),db)
 assert.throws(()=>parseBackup(sample('otro'),JSON.stringify(db)))
 assert.notEqual(storageKey('a'),storageKey('b'))
 p.run.choice=6
 assert.throws(()=>parseBackup(data,JSON.stringify(db)))
})
test('Adaptación · un paquete puede variar prioridades, secuencia, estado y validaciones sin contaminar a otro',()=>{
 const data=sample()
 data.rules={defaults:()=>({config:{level:2},settings:{tip:true}}),boost:t=>t.id==='a'?10:0,weekPlan:()=>({rows:[]}),
  validate:(d,p,h)=>h.assert(p.config.level===2),queue:(d,p)=>d.bank.slice(-1)}
 const db=initDB(data),p=db.users[0].state
 assert.equal(p.settings.tip,true)
 assert.equal(priorityTopics(data,p,()=>0)[0].id,'a')
 assert.deepEqual(weekPlan(data,p),{rows:[]})
 assert.deepEqual(makeQueue(data,p),data.bank.slice(-1))
 assert.deepEqual(parseBackup(data,JSON.stringify(db)),db)
 p.config.level=1
 assert.throws(()=>parseBackup(data,JSON.stringify(db)))
 assert.equal(initDB(sample()).users[0].state.config,undefined)
})
test('Un paquete con huecos o referencias incoherentes no se publica',()=>{
 for(const mutate of [s=>s.bank[0].t='bad',s=>s.bank[2].id=s.bank[1].id,s=>s.bank[0].a=['x','x'],
  s=>s.topics.a.order=1,s=>s.topics.a.refs=['bad'],s=>s.refs.ref.url='javascript:void(0)',s=>s.bank[0].src='bad art. 1',s=>s.bank[0].id='mine7']){
  const data=sample()
  mutate(data)
  assert.throws(()=>validateContent(data,'test'))
 }
})

