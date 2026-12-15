// Referencia opcional a una compilación anterior, sin acceso al perfil real del navegador.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import {D,windowTest,launch,file} from './interfaz.mjs'
import {parseBackup} from '../src/respaldo.mjs'
import {storageKey} from '../src/motor.mjs'

for(const previous of new Set([process.env.FARO_PREVIOUS,process.env.FARO_RECENT,process.env.FARO_LAST,process.env.FARO_120,process.env.FARO_130,process.env.FARO_140,process.env.FARO_141].filter(Boolean))){
 const browser=await launch()
 try{
  const {p,hit,db,fill,submit,nav,start,check,state,upload,close}=await windowTest(browser)
  await p.goto(pathToFileURL(resolve(previous)).href)
  await hit('start','diagnostic')
  await hit('note')
  await fill('note','Recordar tras actualizar')
  await submit('writeNote')
  await hit('choose',0);await hit('answer')
  await hit('quitRun')
  await start('full','free')
  await hit('examPick',2)
  await hit('leaveExam')
  await p.locator('#modal [data-do=go]').click()
  await nav('ajustes')
  const download=p.waitForEvent('download')
  await hit('backup')
  const json=await readFile(await (await download).path(),'utf8')
  const prior=parseBackup(D,json)
  const st=prior.users[0].state
  assert.ok(st.run&&st.exam)
  assert.ok(Object.values(st.notes).includes('Recordar tras actualizar'))
  await p.goto(file)
  const shared=await db()
  if(shared){
   assert.deepEqual(parseBackup(D,JSON.stringify(shared)).users,prior.users)
   await p.evaluate(key=>localStorage.removeItem(key),storageKey(D.cfg.id))
   await p.reload()
  }
  await nav('ajustes')
  await upload(json)
  await p.locator('.restore-full summary').click();await hit('restore')
  assert.deepEqual((await db()).users,prior.users)
  await check('restauración entre versiones')
  await hit('go','exam')
  assert.equal((await state()).exam.answers.T[0],2)
  await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[storageKey(D.cfg.id),json])
  await p.reload()
  await check('actualización en la misma ruta')
  assert.equal((await p.locator('#storage [role=alert]').count()),0)
  const after=parseBackup(D,JSON.stringify(await db())).users[0].state
  assert.deepEqual(after.seen,st.seen)
  assert.deepEqual(after.notes,st.notes)
  assert.deepEqual(after.run,st.run)
  assert.deepEqual(after.exam.answers,st.exam.answers)
  await close()
  console.log('✓ Copia y almacenamiento de la versión anterior · notas, sesión y simulacro abiertos',previous.split(/[\\/]/).at(-1))
 }finally{await browser.close()}
}

