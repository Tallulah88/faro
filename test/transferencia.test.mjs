import {test} from 'node:test'
import assert from 'node:assert/strict'
import {addProfile,singleProfile} from '../src/copias.mjs'
import {initDB} from '../src/motor.mjs'
import {parseBackup} from '../src/respaldo.mjs'
import {content} from '../scripts/datos.mjs'
import {sample} from './muestra.mjs'

test('Transferencia · exporta solo el perfil activo y no cambia los datos de otros perfiles',()=>{
 const data=content(),db=initDB(data)
 db.users.push({...structuredClone(db.users[0]),id:'u2',name:'Otro perfil'})
 db.users[0].state.notes['t11']='Nota privada del primer perfil'
 db.active='u2'
 const original=structuredClone(db)
 const raw=singleProfile(data,db,20800)
 assert.ok(!raw.includes('Nota privada'))
 const selected=parseBackup(data,raw)
 assert.equal(selected.users.length,1)
 assert.equal(selected.users[0].id,selected.active)
 assert.equal(selected.users[0].state.lastBackup,20800)
 assert.deepEqual(db,original)
 assert.throws(()=>parseBackup(sample(),raw))
})
test('Transferencia · evita colisiones, mantiene los perfiles y respeta el máximo',()=>{
 const data=sample(),local=initDB(data)
 const backup=structuredClone(local)
 for(let i=2;i<=20;i++){
  const result=addProfile(data,local,backup,'u1')
  assert.deepEqual(result.users.slice(0,-1),local.users)
  assert.equal(result.users.at(-1).name,'Mi perfil ('+i+')')
  assert.equal(result.users.at(-1).id,result.active)
  Object.assign(local,result)
 }
 assert.throws(()=>addProfile(data,local,backup,'u1'))
 assert.throws(()=>addProfile(data,initDB(data),backup,'u55'))
 assert.equal(local.users.length,20)
})
