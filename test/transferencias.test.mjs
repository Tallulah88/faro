import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exportTSV,importCards,newId,maxCards} from '../src/tarjetas.mjs'
import {writeVerified} from '../src/copias.mjs'
import {maxBackupBytes,maxBackupUnits,validateSize} from '../src/respaldo.mjs'
import {record,resetRecall,initDB} from '../src/motor.mjs'
import {sample} from './muestra.mjs'

const topics={a:'Tema A',b:'Tema B'}
const card=(q,t='a',a='Respuesta',n=10)=>({id:'mine'+n,k:'f',q,a:[a],t})
test('TSV de Faro y Anki · texto literal, tema, fórmulas, separadores y controles conservados en la vuelta',()=>{
 const values=['#no borrar','=SUMA()','<b>ejemplo</b>','+12','-X','@valor','＝factor','  \t=texto',"'=ya protegido","''","'prefijo",'"una cita"','1 | 2','<br> &quot;','línea\ncon\ttab','cámara\rfin','C:\\ruta']
 const cards=values.map((q,i)=>card(q,i%2?'a':'b',values.at(-i-1),i))
 const tsv=exportTSV(cards,k=>topics[k])
 assert.ok(tsv.startsWith('#separator:Tab\n#html:true\n'))
 const rows=tsv.trimEnd().split('\n').slice(4)
 assert.equal(rows.length,cards.length)
 for(const line of rows){
  assert.equal(line.split('\t').length,3)
  for(const s of line.split('\t')){
   assert.doesNotMatch(s,/^[\s]*[#="＠＋＝－+\-@]|[\r\n]|<(?!br>)/)
  }
 }
 const {cards:back,omitted}=importCards(tsv,[],'b',topics,0)
 assert.deepEqual(back,cards)
 assert.equal(Object.values(omitted).reduce((a,b)=>a+b),0)
 assert.equal(importCards(tsv,back,'a',topics).omitted.duplicate,cards.length)
})
test('Importar respeta mayúsculas, identificadores, temas anteriores y la longitud sin truncar ni perder la fila 201',()=>{
 const prev=[card('A','b','B',10),card('Otra','a','B',12)]
 const input=['A | B','a | B','A\tB\tTema B','A\tC\tTema A','A\tC\tDesconocido','X | '+'Z'.repeat(2401),' | B','X\tY\tZ\tW','Solo'].join('\n')
 const {cards,omitted}=importCards(input,prev,'a',topics,10)
 assert.deepEqual(omitted,{duplicate:1,invalid:5,limit:0})
 assert.deepEqual(cards,[card('A','a','B',11),card('a','a','B',13),card('A','a','C',14)])
 const next=newId('u',[{id:'u1'},{id:'u2'}],1)
 assert.equal(next(),'u3')
 const many=importCards(Array.from({length:maxCards+1},(_,i)=>'Texto '+i+' | Explicación | original').join('\n'),[],'a',topics)
 assert.equal(many.cards.length,maxCards)
 assert.equal(many.cards[200].a[0],'Explicación | original')
 assert.equal(many.omitted.limit,1)
})
test('La primera recuperación de una tarjeta editada no se cuenta como diferida ni borra un fallo',()=>{
 const db=initDB(sample()),p=db.users[0].state,c=card('Tema')
 record(p,c,1,1,0,20000)
 p.seen[c.id]=resetRecall(p.seen[c.id])
 const step=record(p,c,0,2,1000,20020)
 assert.equal(step.eligible,false)
 assert.equal(step.repaired,false)
 assert.equal(p.seen[c.id].streak,1)
 assert.equal(p.seen[c.id].revised,undefined)
 assert.equal(record(p,c,0,2,1000,20021).repaired,true)
 assert.equal(p.seen[c.id].correct,2)
})
test('El límite de archivo admite cualquier cadena válida del almacén, incluso con tres bytes por unidad',()=>{
 const example='漢'.repeat(maxBackupUnits)
 assert.ok(Buffer.byteLength(validateSize(example))<=maxBackupBytes)
 assert.throws(()=>validateSize(example+'z'))
})
test('La escritura directa aborta si cambia la copia, se revoca el permiso o cambia el perfil antes de cerrar',async()=>{
 for(const mode of ['antes','durante','pestaña','permiso','lectura','correcto']){
  let text=mode==='antes'?'externo':'pre',pending='',aborted=false,closed=false,valid=true
  const handle={
   getFile:async()=>new Blob([text]),
   createWritable:async opts=>{
    assert.equal(opts.mode,'exclusive')
    return {
     async write(v){
      pending=v
      if(mode==='durante')text='externo'
      if(mode==='pestaña')valid=false
     },
     async close(){
      if(mode==='permiso')throw Error('error')
      text=mode==='lectura'?'inesperado':pending
      closed=true
     },
     async abort(){aborted=true}
    }
   }
  }
  const done=writeVerified(handle,'actual','pre',()=>valid)
  if(mode==='correcto')await done
  else await assert.rejects(done)
  assert.equal(closed,['lectura','correcto'].includes(mode))
  assert.equal(aborted,['durante','pestaña','permiso'].includes(mode))
  if(!closed)assert.equal(text,['antes','durante'].includes(mode)?'externo':'pre')
 }
})
