import {test} from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
const {papers,notes,refs}=content()

test('Los comentarios didácticos cubren cada posición válida del cuadernillo correspondiente sin cambiar la plantilla',()=>{
 assert.equal(Object.keys(notes['25A']).length,133)
 assert.notEqual(notes['25A'][0],undefined)
 for(const [id,h] of Object.entries(papers)){
   if(!notes[h.base])continue
   const set=new Set()
   for(let i=0;i<135;i++){
     const n=notes[h.base][h.map?.[i]??i]
     if(h.key[i]==='X'){
       assert.equal(n,undefined)
       continue
     }
     assert.ok(n?.why?.length>=48,id+' '+i)
     assert.ok(!set.has(n.why))
     set.add(n.why)
     assert.ok(n.src.split(' ')[0].split(',').every(k=>Object.hasOwn(refs,k)&&new URL(refs[k].url).protocol==='https:'))
   }
   assert.equal(set.size,h.key.replaceAll('X','').length)
 }
})
test('Las dos versiones de 2025 conservan la referencia correcta tras permutar la pregunta inicial',()=>{
 assert.match(notes['25A'][0].src,/57\.1/)
 assert.match(notes['25A'][papers['25B'].map[0]].src,/9\.3/)
})

test('Extraordinario · comprobación de posiciones, conversiones y alternativas con datos sintéticos',()=>{
 const group=notes['25E']
 assert.equal(Object.keys(group).length,135)
 // Dos caracteres iniciales, otras coincidencias en las posiciones 5 y 14.
 const input='xoryor1234567or'
 const starts=[...input.matchAll(/or/g)].map(m=>m.index+1)
 assert.deepEqual(starts,[2,5,14])
 assert.match(group[39].why,new RegExp('empieza en '+starts.filter(n=>n>=3)[1]))
 assert.equal(2**4-1,15)
 assert.equal(32-Math.ceil(Math.log2(100+2)),25)
 assert.equal(Number('013')==13,true)
 assert.equal(Number('013')==='013',false)
 assert.match(group[93].why,/AS TotalExpedientes/)
})
test('El patrón telefónico distingue búsqueda parcial de validación completa',()=>{
 // Clase de caracteres reducida al conjunto equivalente. Únicamente cadenas de prueba.
 const source=String.raw`[+34|]*[ -]*3\d{8}`
 const partial=new RegExp(source),strict=new RegExp('^'+source+'$')
 const samples=['600000000','600 000 000','+34 600000000','+34600000000']
 assert.deepEqual(samples.map(v=>partial.test(v)),[false,false,false,true])
 assert.deepEqual(samples.map(v=>strict.test(v)),[false,false,false,false])
 assert.equal(samples[3].length-partial.exec(samples[3])[0].length,2)
 assert.match(notes['25E'][106].why,/coincidencia completa/)
})

test('2023 · todas las válidas, matices de vigencia y cálculo de la tercera /26',()=>{
 const group=notes['23A']
 assert.equal(Object.keys(group).length,129)
 assert.equal(group[75].notice,'discrepancia')
 assert.equal(group[121].notice,'discrepancia')
 assert.match(group[121].why,/Wi-Fi 6E/)
 const size=2**(32-26)
 assert.ok(group[134].why.includes('.'+(3*size-2)))
 assert.ok(group[116].why.includes('.'+(size-1)))
 assert.match(group[10].why,/tarjeta/)
 assert.match(group[11].why,/máximo general/)
})

test('Archivo completo · cinco bases, 675 posiciones y 663 explicaciones independientes sin anuladas',()=>{
 const bases=Object.values(papers).filter(h=>!h.map)
 assert.equal(bases.length,5)
 assert.equal(bases.reduce((v,h)=>v+h.key.length,0),675)
 assert.equal(bases.reduce((v,h)=>v+h.key.replaceAll('X','').length,0),663)
 assert.equal(Object.values(notes).reduce((n,t)=>n+Object.keys(t).length,0),663)
 assert.deepEqual(Object.keys(notes).sort(),[...new Set(Object.values(papers).map(h=>h.base))].sort())
 const set=new Set(Object.values(notes).flatMap(rows=>Object.values(rows).map(q=>q.why)))
 assert.equal(set.size,663)
 assert.equal(notes['22A'][12].notice,'cambio')
 assert.match(notes['22A'][12].why,/23 de octubre de 2026/)
 assert.equal(notes['22A'][92].notice,'discrepancia')
 assert.ok(notes['22A'][121].why.includes((5-2)*6+' TB'))
 assert.match(notes['22A'][52].why,/tres para aplicaciones/)
 assert.match(notes['22A'][68].why,/34\.10/)
 assert.match(notes['22A'][25].why,/80 Gbit/)
})
