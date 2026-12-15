// Montaje efímero del núcleo sin cargar ningún módulo TAI. Nada de aquí se distribuye con Faro.
import {buildSync} from 'esbuild'
import {sample} from './muestra.mjs'
import {storageKey} from '../src/motor.mjs'
import {launch} from './interfaz.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {index,validateContent} from '../scripts/catalogo.mjs'
import assert from 'node:assert/strict'

const packOne=sample('uno')
packOne.topics.clave_5.notes=[['Regla A','Síntesis de prueba para comprobar el modo de lectura activa.'],['Regla B','Segundo apartado sintético para verificar el despliegue individual.']]
packOne.contrasts=[{
 id:'c-uno',t:'clave_5',title:'Alpha vs Beta',options:['Alpha','Beta'],src:'ref sección 1',
 items:[
  {prompt:'Caso correspondiente a Alpha',answer:0,why:'Alpha aplica en el primer supuesto.'},
  {prompt:'Caso correspondiente a Beta',answer:1,why:'Beta aplica en el segundo supuesto.'}
 ]
}]
packOne.drills=[{
 id:'d-uno',t:'clave_5',cat:'Datos clave',src:'ref sección 1',
 prompt:'¿Qué valor exacto corresponde al parámetro de prueba?',answers:['42','cuarenta y dos'],
 hint:'Número entero entre 40 y 45.',why:'Valor sintético verificado en el paquete neutro de montaje.'
}]
const records=[{data:validateContent(packOne,'uno'),rules:{}},{data:validateContent(sample('dos'),'dos'),rules:{}}]
const contents=`import {mount} from './src/plataforma.mjs'
mount(${JSON.stringify(records)}.map(x=>({...x,install:()=>{}})),'uno',{icons:{Circle:''},scene:'',version:'test'})`
const script=buildSync({stdin:{contents,resolveDir:process.cwd()},bundle:true,format:'iife',platform:'browser',write:false}).outputFiles[0].text
const hash=createHash('sha256').update(script).digest('base64')
const html=readFileSync('dist/'+index.filename,'utf8').replace(/sha256-[^']+/,()=>('sha256-'+hash)).replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+script+'</script>')
assert.doesNotMatch(html,/\b(TAI|INAP|tai-1188-li-2026)\b/)
mkdirSync('test-results',{recursive:true})
const name=resolve('test-results/montaje.html')
writeFileSync(name,html)
const browser=await launch()
try{
 const p=await browser.newPage()
 const errors=[]
 p.setDefaultTimeout(4800)
 p.on('pageerror',err=>errors.push(err.message))
 p.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())})
 const hit=async(k,x)=>p.locator('[data-do="'+k+'"]'+(x?'[data-x="'+x+'"]':'')+':visible').first().click()
 const db=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),storageKey(key))
 const change=async id=>{await hit('pack');await hit('switchPack',id);await p.waitForFunction(t=>document.title.includes(t),id)}
 await p.goto(pathToFileURL(name).href)
 await hit('go','temario');await hit('tema','clave_5')
 // Lectura activa (3R) y tabla de datos clave en un paquete sin código específico
 assert.equal(await p.locator('details.keyfacts').count(),1)
 await hit('toggleRecite')
 assert.equal(await p.locator('details.recite-sec').count(),2)
 await hit('toggleRecite')
 assert.equal(await p.locator('details.recite-sec').count(),0)
 await hit('focusGuide','clave_5')
 assert.equal(await p.locator('#focusStem').innerText(),'Regla A')
 await hit('focusStep','next')
 assert.equal(await p.locator('#focusStem').innerText(),'Regla B')
 await hit('focusStep','back');await hit('focusStep','next')
 await hit('focusStep','next');await hit('focusAgain')
 assert.equal(await p.locator('#focusAnswer').count(),0)
 await hit('close')
 // Memoria exacta por tema en paquete neutro
 await hit('startDrill','topic:clave_5')
 await p.locator('#drillInput').fill('42')
 await p.locator('#solveDrill button[type=submit]').click()
 assert.equal((await db('uno')).users[0].state.drills.w,1)
 // Duelo de contraste en paquete neutro
 await hit('tema','clave_5')
 await hit('duels','clave_5');await hit('startDuel','c-uno')
 await p.locator('.duel-opt').first().click()
 assert.equal((await db('uno')).users[0].state.duels['c-uno'].n,1)
 await hit('tema','clave_5');await hit('start','topic')
 const r=(await db('uno')).users[0].state.run
 const count=r.orders[0].length
 assert.ok([2,6].includes(count))
 assert.equal(await p.locator('[data-do=choose]').count(),count)
 await p.keyboard.press('9')
 assert.equal((await db('uno')).users[0].state.run.choice,null)
 await p.keyboard.press(String(count));await p.keyboard.press('Enter')
 await hit('quitRun')
 for(const page of ['cuaderno','progreso','ajustes','fuentes','practica','semana']){
   if(page==='semana')await hit('go','hoy')
   await hit('go',page)
   assert.doesNotMatch(await p.locator('body').innerText(),/INAP|TAI|undefined|NaN|No se pudo completar/)
 }
 await change('dos')
 assert.equal(await db('dos'),null)
 await hit('start','diagnostic')
 assert.equal((await db('dos')).users[0].state.run.ids.length,5)
 await hit('quitRun')
 await change('uno')
 assert.equal((await db('uno')).users[0].state.run.answers.length,1)
 assert.deepEqual(errors,[])
 console.log('✓ Núcleo sin paquete TAI · selector, aislamiento, alternativas variables, lectura activa, contrastes y memoria exacta')
}finally{await browser.close()}

