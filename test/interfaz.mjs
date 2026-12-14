import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import {content} from '../scripts/datos.mjs'
import assert from 'node:assert/strict'
export const D=content(),file=pathToFileURL(resolve(process.env.FARO_HTML||'dist/Faro TAI.html')).href
export const launch=()=>chromium.launch({channel:process.env.FARO_BROWSER||'msedge',headless:true})
export async function windowTest(browser,width=1366,height=850,options={}){
 const context=await browser.newContext({viewport:{width,height},locale:'es-ES',timezoneId:'Europe/Madrid',...(width<500?{isMobile:true,hasTouch:true}:{}),...options})
 const p=await context.newPage()
 const errors=[],requests=[]
 const onPage=pg=>{
   pg.setDefaultTimeout(4500)
   pg.on('pageerror',err=>errors.push(err.message))
   pg.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
   pg.on('request',req=>{if(req.url().startsWith('http'))requests.push(req.url())})
 }
 onPage(p)
 const loc=selector=>p.locator(selector)
 const action=(act,x,y)=>loc(`[data-do="${act}"]${x==null?'':'[data-x="'+x+'"]'}${y==null?'':'[data-y="'+y+'"]'}:visible`).first()
 const hit=(...args)=>action(...args).click()
 const nav=async k=>{if(!await action('go',k).count())await hit('more');await hit('go',k)}
 const submit=selector=>loc('#'+selector+' button[type=submit]').first().click()
 const drop=(name,value)=>loc('[name="'+name+'"]:visible').first().selectOption(String(value))
 const fill=(name,value)=>loc('[name="'+name+'"]:visible').first().fill(String(value))
 const body=()=>loc('body').innerText()
 const db=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),'faro.'+D.cfg.id+'.v1')
 const state=async()=>{const d=await db();return d?.users.find(u=>u.id===d.active).state}
 const snap=async(key,fullPage=false)=>{
  if(!process.env.FARO_SNAP)return
  mkdirSync('test-results',{recursive:true})
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:'test-results/'+key+'-'+width+'.png',fullPage})
 }
 const check=async (label='screen')=>{
  assert.deepEqual(errors,[],label+' '+errors.join('; '))
  assert.deepEqual(requests,[],label+' · la aplicación hizo una petición al cargar')
  assert.equal(await loc('#storage [role=alert]').count(),0,'Almacenamiento '+label)
  assert.ok(!(await body()).includes('No se pudo completar la acción'),label+': fallo visible')
  const over=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
  if(over>1)await snap('exceso-'+label)
  assert.ok(over<2,`${label} a ${width}px, sobran ${over} píxeles${String.fromCharCode(10)}`)
  const visible=(await body()).replaceAll('undefined, NaN e Infinity quedan fuera de la gramática.','')
  assert.ok(!/(undefined|NaN|\\u0000|\u0000)/.test(visible),label+' valor sin resolver')
 }
 const reload=async()=>{await p.reload();await check('recarga')}
 const start=async(id,timing='normal')=>{
   await nav('simulacros')
   await hit('examIntro',id)
   if(timing!=='normal')await drop('timing',timing)
   if(timing==='custom')await fill('minutes',1)
   await submit('beginExam')
 }
 const upload=async(data,mode='loadBackup')=>{
  const chooser=p.waitForEvent('filechooser')
  await hit(mode)
  await (await chooser).setFiles({name:'datos.json',mimeType:'application/json',buffer:Buffer.from(typeof data==='string'?data:JSON.stringify(data))})
 }
 const close=async()=>{try{await check('final')}finally{await context.close()}}
 await p.goto(file)
 await p.evaluate(()=>document.fonts.ready)
 return {p,context,onPage,loc,body,hit,action,nav,submit,drop,fill,db,state,snap,check,reload,start,upload,errors,requests,close}
}
