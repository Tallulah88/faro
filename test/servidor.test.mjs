import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from '../scripts/servir.mjs'

test('Servidor local · sirve únicamente el HTML, manifiesto e icono y bloquea otras rutas y métodos',async()=>{
 const srv=createServer({html:'<!doctype html><html><head><title>Faro</title></head><body>OK</body></html>',title:'Faro · Prueba'})
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 const {port}=srv.address()
 const base='http://127.0.0.1:'+port
 try{
  const r1=await fetch(base+'/')
  assert.equal(r1.status,200)
  assert.equal(r1.headers.get('x-content-type-options'),'nosniff')
  const html=await r1.text()
  assert.match(html,/manifest\.webmanifest/)
  assert.match(html,/OK/)

  const r2=await fetch(base+'/manifest.webmanifest')
  assert.equal(r2.status,200)
  const mf=await r2.json()
  assert.equal(mf.name,'Faro · Prueba')
  assert.equal(mf.display,'standalone')

  const r3=await fetch(base+'/icon.svg')
  assert.equal(r3.status,200)
  assert.match(await r3.text(),/^<svg /)

  for(const bad of ['/package.json','/../package.json','/..%2fpackage.json','/datos/refs.json']){
   const r=await fetch(base+bad)
   assert.equal(r.status,404,bad)
  }
  const rPost=await fetch(base+'/',{method:'POST'})
  assert.equal(rPost.status,405)
 }finally{
  await new Promise(r=>srv.close(r))
 }
})
