import test from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
 const D=content(),{bank,topics,refs,papers,cases,contrasts,drills}=D
test('Programa TAI · temas oficiales y amplitud mínima de la guía',()=>{
 const expected=[9,6,9,10].flatMap((n,i)=>Array.from({length:n},(_,j)=>String(i+1)+(j+1)%10))
 assert.deepEqual(Object.keys(topics).sort(),expected.sort())
 assert.equal(bank.length,1150)
 assert.equal(new Set(bank.map(q=>q.q.toLowerCase().replace(/\s+/g,' '))).size,bank.length)
 for(const [id,t] of Object.entries(topics)){
  assert.ok(t.scope.length>=45,id)
  assert.ok(t.notes.length>=4,id)
  assert.ok(t.notes.every(([title,n])=>title.length>2&&n.length>=100),id)
  const qs=bank.filter(q=>q.t===id&&q.k==='q')
  assert.equal(bank.filter(q=>q.t===id&&q.k==='f').length,5,id)
  assert.equal(qs.length,20,id)
  assert.equal(qs.filter(q=>q.hold).length,3,id)
  assert.ok(t.refs.length>0&&t.refs.every(k=>refs[k]))
 }
})
test('Los supuestos mezclan el bloque común y la ruta en las 20 principales',()=>{
 assert.equal(Object.keys(cases).length,12)
 for(const route of ['3','4']){
  const list=Object.values(cases).filter(c=>c.route===route)
  assert.equal(list.length,6)
  assert.equal(list.filter(c=>c.hold).length,1)
  for(const c of list){
   const qs=bank.filter(q=>q.cs===c.id)
   assert.equal(qs.length,25)
   assert.ok(qs.every(q=>q.k==='p'&&q.hold===c.hold&&[route,'2'].includes(q.t[0])))
   const count=qs.slice(0,20).filter(q=>q.t[0]==='2').length
   assert.ok(count>=3&&count<=7,`${c.id} contiene ${count} ítems comunes`)
   assert.ok(c.context.length>400)
  }
 }
})
test('Cada clave didáctica de test o supuesto tiene explicación, localizador y una o varias referencias',()=>{
 for(const q of bank){
   assert.ok(Object.hasOwn(topics,q.t))
   if(q.k==='f')continue
   const [ids,...extra]=q.src.split(' ')
   assert.ok(extra.join(' ').trim().length>=2,q.id)
   assert.ok(ids.split(',').every(i=>refs[i]&&new URL(refs[i].url).protocol==='https:'))
   assert.ok(q.why.length>=45,q.id)
   assert.equal(q.a.length,4)
   const grammar=['q23-5','p3b-15'].includes(q.id)
   assert.equal(new Set(q.a.map(x=>grammar?x.trim():x.toLowerCase().trim())).size,4,q.id)
   if(q.id==='q23-5')assert.deepEqual(q.a.map(x=>{try{JSON.parse(x);return true}catch{return false}}),[true,false,false,false])
   assert.ok(!/(?:todas|ninguna) (?:las |de las )?anteriores/i.test(q.a.join(' ')),q.id)
 }
})
test('Las alternativas de red IPv4 son canónicas y distintas al interpretar solo los bits de prefijo',()=>{
 let checked=0
 for(const q of bank.filter(q=>q.a.every(x=>/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(x)))){
   const unique=new Set()
   for(const a of q.a){
    const [ip,prefix]=a.split('/'),octets=ip.split('.').map(Number)
    assert.ok(octets.every(x=>x>=0&&x<256)&&Number(prefix)<=32)
    const n=octets.reduce((v,k)=>256*v+k,0),len=2**(32-Number(prefix))
    assert.equal(n%len,0,q.id+' '+a)
    unique.add(Math.trunc(n/len)+'/'+prefix)
   }
   assert.equal(unique.size,4)
   checked++
 }
 assert.ok(checked>=4)
})
test('Cuadernillos · claves, paginación, enlaces, temas y permutaciones de A/B',()=>{
 assert.equal(Object.keys(papers).length,7)
 assert.equal(new Set(Object.values(papers).map(x=>x.base)).size,5)
 for(const [id,h] of Object.entries(papers)){
   for(const f of ['q','k','p','c']){
    assert.match(h[f].url,/^https:\/\/sede\.inap\.gob\.es\//)
    assert.match(h[f].sha,/^[\da-f]{64}$/)
   }
   assert.match(h.key,/^[abcdX]{135}$/)
   assert.equal(h.pg.length,135)
   assert.ok(h.pg.every(n=>Number.isInteger(n)&&n>0))
   assert.equal(h.topics.length,135)
   assert.ok(h.topics.every(t=>t==='X0'||topics[t]))
   if(h.map){
     const a=papers[h.base]
     assert.equal(h.map.length,135)
     assert.equal(new Set(h.map).size,135)
     for(const [i,j] of h.map.entries()){
       assert.equal(h.key[i],a.key[j],id+' '+i)
       assert.equal(h.topics[i],a.topics[j],id+' '+i)
       for(const edge of [80,85,105,110,130])assert.equal(i<edge,j<edge)
     }
   }
 }
})
test('Contrastes TAI · cubren todos los temas y los cuatro bloques con fuentes verificadas y sin duplicados',()=>{
 assert.equal(contrasts.length,38)
 assert.equal(new Set(contrasts.map(c=>c.t)).size,34)
 for(const b of '1234')assert.ok(contrasts.filter(c=>topics[c.t].block===b).length>=6)
 const prompts=new Set()
 for(const c of contrasts){
  assert.ok(c.items.length>=4,c.id)
  assert.ok(c.src.split(' ')[0].split(',').every(k=>refs[k]))
  for(const it of c.items){
   const key=it.prompt.toLowerCase().replace(/\s+/g,' ')
   assert.ok(!prompts.has(key),c.id+' duplicado')
   prompts.add(key)
  }
 }
})
test('Retos de memoria exacta TAI · 100 datos clave verificados en 4 categorías cubriendo todos los temas sin duplicados',()=>{
 assert.equal(drills.length,100)
 assert.equal(new Set(drills.map(d=>d.cat)).size,4)
 assert.equal(new Set(drills.map(d=>d.t)).size,34)
 const prompts=new Set()
 for(const d of drills){
  assert.ok(topics[d.t],d.id)
  assert.ok(d.answers.length>=1&&d.hint.length>=5&&d.why.length>=30,d.id)
  assert.ok(d.src.split(' ')[0].split(',').every(k=>refs[k]),d.id)
  const key=d.prompt.toLowerCase().replace(/\s+/g,' ')
  assert.ok(!prompts.has(key),d.id+' duplicado')
  prompts.add(key)
 }
})
