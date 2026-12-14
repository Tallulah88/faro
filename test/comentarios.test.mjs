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
