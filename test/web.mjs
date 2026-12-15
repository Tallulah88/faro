import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {launch} from './interfaz.mjs'
import assert from 'node:assert/strict'
const files={'index.html':'text/html; charset=utf-8','manifest.webmanifest':'application/manifest+json','sw.js':'text/javascript','icon-192.png':'image/png','icon-512.png':'image/png'}
const site=JSON.parse(readFileSync('package.json','utf8')).homepage
const folder=new URL(site).pathname
const local=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const file=path.slice(folder.length)||'index.html'
 if(!path.startsWith(folder)||!Object.hasOwn(files,file)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':files[file]});res.end(readFileSync('web-dist/'+file))
})
if(!process.env.FARO_PUBLIC)await new Promise(r=>local.listen(0,'127.0.0.1',r))
const url=process.env.FARO_PUBLIC?site:'http://127.0.0.1:'+local.address().port+folder
const browser=await launch()
try{
 const ctx=await browser.newContext({locale:'es-ES',viewport:{width:360,height:800},isMobile:true,hasTouch:true})
 const p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(12500)
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200))})
 const start=await p.goto(url)
 assert.equal(start.status(),200)
 assert.equal(await start.text(),readFileSync('web-dist/index.html','utf8'))
 const click=async (action,x)=>p.locator('[data-do="'+action+'"]'+(x?'[data-x="'+x+'"]':'')+':visible').first().click()
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null)
 const client=await ctx.newCDPSession(p)
 const result=await client.send('Page.getAppManifest')
 assert.ok(result.data)
 assert.equal(JSON.parse(result.data).display,'standalone')
 assert.equal(result.errors.filter(e=>e.critical).length,0)
 console.log('Manifiesto y control sin conexión verificados',url)
 if(!await p.locator('[data-do=go][data-x=ajustes]:visible').count())await click('more')
 await click('go','ajustes')
 await p.locator('#offlineStatus').filter({hasText:'Disponible sin conexión'}).waitFor()
 await click('shareFaro')
 assert.equal(await p.locator('#modal a').getAttribute('href'),site)
 assert.ok(await p.locator('#modal img').evaluate(img=>img.complete&&img.naturalWidth>100))
 await click('close')
 await click('go','hoy')
 await click('start','diagnostic')
 await click('choose','0')
 await ctx.setOffline(true)
 await p.reload()
 await click('go','study')
 assert.equal(await p.locator('.choice.chosen').count(),1)
 await click('answer')
 await p.locator('#feedback').waitFor()
 assert.deepEqual(errors,[])
 console.log('QR, enlace público, datos locales y práctica al reabrir sin red verificados')
}finally{await browser.close();local.close()}
