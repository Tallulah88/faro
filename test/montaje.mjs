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

const records=['uno','dos'].map(id=>({data:validateContent(sample(id),id),rules:{}}))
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
 await hit('go','temario');await hit('tema','clave_5');await hit('start','topic')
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
 console.log('✓ Núcleo sin paquete TAI · selector, aislamiento, alternativas variables, navegación y reanudación')
}finally{await browser.close()}

