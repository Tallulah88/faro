// Indicadores editoriales. La revisión de fuente y la unicidad semántica siguen siendo humanas.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {content} from '../scripts/datos.mjs'
const D=content()
const get=id=>D.bank.find(x=>x.id===id)
const solution=id=>get(id).a[0]
const toNumber=id=>parseFloat(solution(id).replace(',','.'))
function clue(items,choose){
 let hits=0
 for(const {a,id} of items){
  const n=a.map(x=>[...x.trim()].length)
  assert.ok(n[0]<2*Math.max(...n.slice(1)),id+' duplica en longitud al distractor más largo')
  if(n[0]===choose(...n))hits+=1/n.filter(v=>v===n[0]).length
 }
 return hits/items.length
}
test('Test y supuestos · sin ventaja marcada al elegir por longitud (empates uniformes)',()=>{
 const subsets=[[/^q\d+-(1[3-9]|2[0-2])$/,340],[/^p[34][def]-/,150],[/^q/,748],[/^p/,300]]
 for(const [re,size] of subsets){
  const items=D.bank.filter(x=>re.test(x.id))
  assert.equal(items.length,size)
  // Una banda de aviso editorial, no un contraste de significación ni una nota esperable.
  for(const choose of [Math.min,Math.max]){
   const p=clue(items,choose)
   assert.ok(p>=.16&&p<=.34,`${re} · ${choose.name} → ${p}`)
  }
 }
})
test('Normativa · las remisiones corregidas siguen vinculadas a la regla evaluada',()=>{
 for(const [id,source,key] of [
  ['q12-21',/^CE art. 78\.1/,/proporcional/],
  ['q15-22',/^VG art. 24/,/excedencia/],
  ['q16-19',/^FIR art. 5\.1/,/Revocación/],
  ['q18-22',/^R203 art. 12/,/enlazada B/],
  ['q19-18',/^NTID apartado III/,/metadatos/],
  ['p3f-7',/113\.c\.i/,/revertir/],
  ['p4e-22',/^ENS anexo I, apartado 4\.1\.a/,/basta una/],
  ['p4f-10',/^ENS,RG,/,/CCN .*AEPD/]
 ]){
  assert.match(get(id).src,source,id)
  assert.match(solution(id),key,id)
 }
 assert.match(get('p3f-7').why,/2 de diciembre de 2027/)
 assert.match(get('p4f-10').why,/de ser posible.*72 horas desde que tiene constancia/)
})
test('Formatos · decodificar el campo CSV y comprobar todas las alternativas JSON',()=>{
 const singleField=v=>/^"(?:[^"]|"")*"$/.test(v)?v.slice(1,-1).replaceAll('""','"'):null
 assert.deepEqual(get('q23-22').a.map(x=>singleField(x)==='Sala "A", norte'),[true,false,false,false])
 assert.deepEqual(get('q23-20').a.map(x=>{try{JSON.parse(x);return true}catch{return false}}),[false,true,true,true])
})
test('Modelo relacional · cierre, RANK, DENSE_RANK y nulos en SQL común',()=>{
 const attrs=new Set('AD'),rules=[['CD','E'],['B','C'],['A','B']]
 let prev
 do{
  prev=attrs.size
  for(const [from,to] of rules)if([...from].every(k=>attrs.has(k)))attrs.add(to)
 }while(prev!==attrs.size)
 assert.equal(solution('q31-15'),'{'+[...attrs].sort().join(', ')+'}')
 const db=new DatabaseSync(':memory:')
 try{
  const rows=db.prepare('WITH T(x) AS (VALUES(10),(10),(10),(8)) SELECT RANK() OVER w AS r, DENSE_RANK() OVER w AS d FROM T WINDOW w AS (ORDER BY x DESC) ORDER BY x DESC').all()
  assert.equal(solution('q33-13'),['r','d'].map(k=>rows.map(r=>r[k]).join(', ')).join(' y '))
  assert.equal(toNumber('q33-20'),db.prepare('WITH T(x) AS (VALUES(10),(NULL),(20)) SELECT * FROM T WHERE x <> 10').all().length)
 }finally{db.close()}
})
test('Cálculo · F1, almacenamiento, capacidad de canal y agregado por flujo',()=>{
 assert.equal(toNumber('q26-14'),Math.round(1000*2/(1/.8+1/.5))/10)
 assert.equal(toNumber('q42-21'),120+80-90-70)
 assert.equal(toNumber('q46-15'),3*Math.log2(1+15))
 const members=[1,1]
 assert.equal(solution('q40-22'),`${members.reduce((a,b)=>a+b)} Gbit/s y ${Math.max(...members)} Gbit/s`)
})
