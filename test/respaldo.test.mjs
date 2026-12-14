import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
import {monitor} from '../paquetes/tai-1188-li-2026/compilar.mjs'
import {signature,inspect,fetchSource} from '../scripts/revisar.mjs'
import {initDB,record,buildRun} from '../src/motor.mjs'
import {examSet,applyExam} from '../paquetes/tai-1188-li-2026/examen.mjs'
import {parseBackup,validAudit} from '../src/respaldo.mjs'
const D=content()
function setup(){
 const db=initDB(D),p=db.users[0].state
 const q={id:'mine12',q:'Una pregunta',t:'17',k:'f',a:['Respuesta personal']}
 p.own.push(q)
 p.run=buildRun([q])
 const answer=record(p,q,0,2,5000,20800)
 p.run.answers=[{...answer,id:q.id,ms:5000,ans:0,conf:2}]
 p.lab.ip={n:2,w:1}
 const e=examSet(D,p,{route:'4',now:1e12})
 applyExam(D,p,e,20800,50000)
 p.exam=examSet(D,p,{full:false,route:'3',cs:'3a',now:1e12+100000})
 return db
}
test('Una copia con tarjetas propias, ensayo entregado y otro en curso conserva el estado exacto',()=>{
 const db=setup()
 assert.deepEqual(parseBackup(D,JSON.stringify(db)),db)
})
test('Se rechazan estados inconsistentes sin sustituir el objeto activo',()=>{
 const original=setup(),str=JSON.stringify(original)
 for(const alter of [
  p=>p.run.ids[0]='inventada',p=>p.run.answers[0].id='q11-1',p=>p.run.elapsed=-100,
  p=>p.exam.parts[3][0].order=[0,0,0,0],p=>p.exam.parts[3][0].id='q11-1',p=>p.exam.cs['3']='4b',
  p=>p.exam.paper='25A',p=>p.exam.route='4',p=>p.exam.pos=25,p=>p.exam.answers[3][5]=10,
  p=>p.settings.date='2027-02-29',p=>p.lab.ip.w=3,p=>p.topics[17]=[],p=>p.seen.mine12.n='abc',
  p=>p.own[0].src='MANIPULADA',p=>p.own[0].t=17,p=>p.own[0].cs='4c',
  p=>p.daily[20800].confidence=[],p=>p.history[0].scores.T.raw=200,p=>p.marks['q11-1']={paused:'sí'}
 ]){
  const copy=JSON.parse(str)
  alter(copy.users[0].state)
  assert.throws(()=>parseBackup(D,JSON.stringify(copy)),String(alter))
 }
 assert.equal(JSON.stringify(original),str)
 for(const s of ['{','[3]','{"constructor":true}',' '.repeat(5000001)])assert.throws(()=>parseBackup(D,s))
})
function source(id){return monitor(D).find(x=>x.id===id)}
test('Comprobador BOE · publicación inicial, actualización, cambio de fecha, respuesta incompleta y conexión fallida',async()=>{
 const src={...source('CE'),expected:'20/05/2026'}
 const mock=s=>Buffer.from('<p>BOE-A-1978-31229</p><span>'+s+'</span>')
 assert.equal(signature(src,mock('Última actualización publicada el 20/05/2026')),src.expected)
 assert.equal(signature(src,mock('Texto inicial publicado el 29/12/1978')),'29/12/1978')
 const row=await inspect(src,()=>mock('Última actualización publicada el 15/01/2027'))
 assert.equal(row.result,'cambio')
 assert.equal((await inspect(src,()=>mock('Falta fecha'))).result,'error')
 assert.equal((await inspect(src,()=>{throw Error('interrupción')})).result,'error')
 assert.equal((await inspect(src,()=>Buffer.from('otro documento 20/05/2026'))).result,'error')
})
test('Comprobador INAP · coteja enlaces y texto sin reaccionar ante cookies ni código dinámico',async()=>{
 const html=(url='/1.pdf',change='',time='12')=>Buffer.from('cabecera '+time+'<main> Técnicos Auxiliares de Informática 2026 <a href="'+url+'">Bases</a><script>t='+time+'</script>'+change+'</main><p>Pie</p>')
 const src=source('sede')
 src.expected=signature(src,html())
 assert.equal((await inspect(src,()=>html('/1.pdf','','15'))).result,'igual')
 assert.equal((await inspect(src,()=>html('/nueva.pdf'))).result,'cambio')
 assert.equal((await inspect(src,()=>html('/1.pdf','Listas provisionales'))).result,'cambio')
 assert.equal((await inspect(src,()=>Buffer.from('<title>Access denied</title>'))).result,'error')
})
test('El informe de fuentes debe ser completo, sin duplicados y de fecha válida',()=>{
 const rep={when:new Date().toISOString(),items:D.watched.map(id=>({id,result:'igual'}))}
 assert.ok(validAudit(D,rep))
 assert.ok(!validAudit(D,{...rep,when:'ahora'}))
 assert.ok(!validAudit(D,{...rep,items:rep.items.slice(1)}))
 assert.ok(!validAudit(D,{...rep,items:[...rep.items.slice(1),rep.items[2]]}))
 assert.ok(!validAudit(D,{...rep,items:[...rep.items.slice(1),{id:'externo',result:'error'}]}))
})

test('Una copia con el informe anterior sigue siendo legible y exige volver a comprobar la edición ampliada',()=>{
 const db=initDB(D)
 db.users[0].state.audit={when:new Date().toISOString(),items:D.previousAudits[0].map(id=>({id,result:'igual'}))}
 const copy=parseBackup(D,JSON.stringify(db))
 assert.deepEqual(copy.users[0].state.audit.items.filter(v=>v.result==='error').map(x=>x.id),['sede','cupo','L56'])
})

test('Los reintentos de una descarga incompleta quedan aislados. Un PDF inestable no es un cambio confirmado',async()=>{
 const src={id:'doc',kind:'pdf',url:'https://example.org/a.pdf'}
 const pdf=k=>Buffer.from('%PDF-1.6\\n'+k.repeat(6000)+'\\n%%EOF\\n')
 src.expected=signature(src,pdf('a'))
 let tries=0
 const b=await fetchSource(src,()=>{
  if(tries++===0)throw Object.assign(Error('incompleta'),{code:18,stdout:pdf('a').subarray(0,600)})
  return pdf('a')
 })
 assert.equal(signature(src,b),src.expected)
 assert.equal(tries,2)
 assert.throws(()=>signature(src,b.subarray(0,-12)))
 const files=[pdf('b'),pdf('c')]
 assert.equal((await inspect(src,()=>files.shift())).result,'error')
 assert.equal((await inspect(src,()=>pdf('b'))).result,'cambio')
})
