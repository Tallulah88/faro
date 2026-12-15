import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {applicationCycle} from '../src/aplicaciones.mjs'
import {selectPackage} from '../src/plataforma.mjs'
import {initDB,storageKey,weekPlan,record,makeQueue,buildRun,priorityTopics,topicMastery,learningMilestones} from '../src/motor.mjs'
import {parseBackup} from '../src/respaldo.mjs'
import {dailyDrillSet,matchesDrill} from '../src/rapido.mjs'
import {index,validateContent,validateIndex,packURL} from '../scripts/catalogo.mjs'
import {content} from '../scripts/datos.mjs'

import {sample} from './muestra.mjs'
test('Aislamiento · catálogo registrado, selección segura y nombres de fichero acotados',()=>{
 assert.deepEqual(index.packages,['tai-1188-li-2026'])
 const pack=content()
 assert.equal(index.filename,'Faro.html')
 assert.deepEqual(Object.keys(pack.applications),Object.keys(pack.topics))
 assert.ok(Object.values(pack.applications).every(c=>c.prompt.length>32&&c.answer.length>60&&c.hint.length>=20))
 assert.equal(new Set(Object.values(pack.applications).map(c=>c.prompt)).size,34)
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
test('Casos opcionales · se intercalan bloques, se aísla el progreso y se validan copias',()=>{
 const data=content(),deck=applicationCycle(data)
 assert.equal(new Set(deck.map(c=>c.t)).size,34)
 assert.equal(new Set(deck.slice(0,4).map(c=>data.topics[c.t].block)).size,4)
 assert.ok(deck.every(c=>c.options.length===2&&new Set(c.options).size===2))
 const other=sample()
 assert.deepEqual(applicationCycle(other),[])
 const db=initDB(data),p=db.users[0].state
 p.dailyCase={day:20000,t:deck[0].t,pick:1}
 p.bookmark=deck[0].t
 p.bookmarkPart=data.topics[p.bookmark].notes[0][0]
 assert.deepEqual(parseBackup(data,JSON.stringify(db)),db)
 p.dailyCase.pick=2
 assert.throws(()=>parseBackup(data,JSON.stringify(db)))
})
test('Independencia · sin datos específicos ni dependencias de paquetes en el núcleo',()=>{
 for(const file of readdirSync('src').filter(x=>x.endsWith('.mjs'))){
  const code=readFileSync('src/'+file,'utf8')
  assert.doesNotMatch(code,/\b(TAI|INAP|IPS|1188)\b|paquetes\/|\.countP\b|\.countT\b|\bgoal[TP]\b|\.routes?\b|\.papers\b|q\.t\[0\]|stats\['weak'|penalización típica|25 %|1\/3/,file)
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
test('Núcleo · contrastes opcionales, mapa de dominio e hitos sin depender del paquete',()=>{
 const data=sample('neutro')
 data.contrasts=[{
  id:'par1',t:'a',title:'Alfa vs Beta',options:['Alfa','Beta'],src:'ref art. 1',
  items:[
   {prompt:'Rasgo propio de Alfa',answer:0,why:'Diferencia clara entre Alfa y Beta.'},
   {prompt:'Rasgo propio de Beta',answer:1,why:'Beta actúa en este otro caso.'}
  ]
 }]
 validateContent(data,'neutro')
 const db=initDB(data),p=db.users[0].state
 const m0=topicMastery(data,p,21000)
 assert.equal(m0.a.state,'untouched')
 assert.ok(learningMilestones(data,p,21000).some(x=>x.id==='duels'))
 assert.ok(!learningMilestones(sample('sin-duelos'),p,21000).some(x=>x.id==='duels'))
 // Tres respuestas recuperadas una vez al día siguiente aún son evidencia escasa.
 for(const q of data.bank.filter(x=>x.t==='a').slice(0,3)){
  record(p,q,0,2,10000,21000)
  record(p,q,0,2,10000,21001)
 }
 assert.equal(topicMastery(data,p,21001).a.state,'progress')
 for(const q of data.bank.filter(x=>x.t==='a').slice(0,3))record(p,q,0,2,10000,21004)
 assert.equal(topicMastery(data,p,21004).a.state,'solid')
 assert.equal(topicMastery(data,p,21013).a.state,'progress')
 p.duels={mixed:{n:8,w:7,rounds:1,goodRounds:1,bestMs:22000},par1:{n:4,w:4,rounds:1,goodRounds:1}}
 p.daily[21001].duels=12
 assert.deepEqual(parseBackup(data,JSON.stringify(db)),db)
 p.duels.inexistente={n:1,w:1}
 assert.throws(()=>parseBackup(data,JSON.stringify(db)))
 const bad=sample('malo')
 bad.contrasts=[{id:'mixed',t:'a',title:'X',options:['1','2'],items:[{prompt:'p',answer:0,why:'w'},{prompt:'q',answer:1,why:'w'}]}]
 assert.throws(()=>validateContent(bad,'malo'))
})
test('Núcleo · memoria exacta opcional, normalización, reto diario determinista y respaldo',()=>{
 const data=sample('retos')
 const [t1,t2]=Object.keys(data.topics)
 data.drills=[
  {id:'r1',cat:'Plazos',t:t1,src:'ref art. 1',prompt:'¿Plazo exacto?',answers:['30 días','30'],hint:'Un mes',why:'Explicación clara del plazo de treinta días.'},
  {id:'r2',cat:'Códigos',t:t2||t1,src:'ref art. 2',prompt:'¿Código decimal?',answers:['4,5:1','4.5:1'],hint:'Ratio',why:'Relación estándar de contraste comprobable.'}
 ]
 validateContent(data,'retos')
 assert.equal(matchesDrill('30 dias',data.drills[0].answers),true)
 assert.equal(matchesDrill('4.5:1',data.drills[1].answers),true)
 assert.equal(matchesDrill('500000',['500.000']),true)
 assert.equal(matchesDrill('incorrecto',data.drills[0].answers),false)
 assert.deepEqual(dailyDrillSet(data.drills,20800,2).map(x=>x.id),dailyDrillSet(data.drills,20800,2).map(x=>x.id))
 const db=initDB(data),p=db.users[0].state
 assert.ok(learningMilestones(data,p,20800).some(x=>x.id==='drills'))
 p.drills={n:4,w:3,daily:{20800:2},items:{r1:{n:2,w:2,due:20803,gap:3,last:20800,open:false},r2:{n:2,w:1,due:20801,gap:1,last:20800,open:true}}}
 p.daily[20800]={n:0,ok:0,ms:0,due:0,remembered:0,confidence:[0,0,0],right:[0,0,0],labs:0,official:0,drills:4}
 assert.deepEqual(parseBackup(data,JSON.stringify(db)),db)
 p.drills.items.inexistente={n:1,w:1,due:20801,gap:1,last:20800,open:false}
 assert.throws(()=>parseBackup(data,JSON.stringify(db)))
 delete p.drills.items.inexistente
 p.drills.w=9
 assert.throws(()=>parseBackup(data,JSON.stringify(db)))
})

