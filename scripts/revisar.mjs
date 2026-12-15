// Solo usa el manifiesto compilado y nunca abre las bases de datos del alumno.
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const hash=b=>createHash('sha256').update(b).digest('hex')
const clean=s=>s.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
const textOf=s=>clean(s).replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&([aeiou])acute;/gi,'$1').normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim()
export function signature(source,buffer) {
 const {kind,url,terms=[]}=source
 const matches=t=>terms.every(v=>t.toLowerCase().includes(v.toLowerCase()))
 if(!buffer.length)throw Error('Respuesta vacía')
 if(kind==='pdf'){
   if(!buffer.subarray(0,8).toString().startsWith('%PDF-')||buffer.length<5000||!buffer.subarray(-1024).includes('%%EOF'))throw Error('PDF no disponible')
   return hash(buffer)
 }
 const html=buffer.toString('utf8')
 if(/<title>[^<]{0,80}(captcha|access denied|just a moment|verify you|forbidden|403 |404 )/i.test(html))throw Error('Acceso restringido')
 const txt=textOf(html)
 if(kind==='ley'){
   const doc=new URL(url).searchParams.get('id')
   const m=txt.match(/(?:ultima actualizacion publicada|texto inicial publicado) el (\d{2}\/\d{2}\/\d{4})/i)
   if(!doc||!txt.includes(doc)||!m)throw Error('No se pudo identificar la edición consolidada')
   return m[1]
 }
 if(kind==='codigo'){
   const m=txt.match(/ultima modificacion\s*:\s*(\d{1,2} de \w+ de \d{4})/i)
   if(!m||!matches(txt))throw Error('No se encontró la edición del código')
   return m[1]
 }
 if(kind==='sede'){
   const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||''
   const links=Array.from(clean(main).matchAll(/\bhref\s*=\s*['"]([^'"]+)['"]/gi),x=>x[1])
   if(!matches(textOf(main))||!links.length)throw Error('Revisar el formato de la sede')
   return hash(JSON.stringify([textOf(main),links]))
 }
 if(kind==='diario'){
   const ref=new URL(url).searchParams.get('id')
   const body=html.split(/<div\s+id=['"]textoxslt['"][^>]*>/i)[1]?.split(/<footer\b|<div\s+id=['"]pie['"]/i)[0]
   if(!ref||!txt.includes(ref)||!body||body.length<50000)throw Error('Texto del diario no localizado')
   return hash(textOf(body))
 }
 if(txt.length<1700||!html.match(/<title>[\s\S]+?<\/title>/i))throw Error('Respuesta incompleta')
 return hash(textOf(html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||html))
}
const execute=promisify(execFile)
async function request({url}){
 if(new URL(url).protocol!=='https:')throw Error('Protocolo no válido')
 const exe=process.platform==='win32'?resolve(process.env.SystemRoot||'C:\\Windows','System32/curl.exe'):'curl'
 const {stdout}=await execute(exe,['-q','--fail','--silent','--show-error','--location','--max-redirs','4','--proto','=https','--proto-redir','=https','--connect-timeout','9','--max-time','24','--max-filesize','14000000','--globoff','--',url],{encoding:'buffer',timeout:28000,windowsHide:true,maxBuffer:15000000})
 return stdout
}
// En una tubería, mezclar la salida parcial de curl con la de otro intento altera la huella.
// Cada intento tiene su propio proceso y su propio búfer.
export async function fetchSource(source,get=request){
 try{return await get(source)}
 catch(err){
   if(![5,6,7,18,22,28,35,52,55,56,92].includes(err.code))throw err
   return get(source)
 }
}
export async function inspect(source,load=fetchSource){
 const {id,expected}=source
 try{
    const observed=signature(source,await load(source))
    if(source.kind==='pdf'&&observed!==expected&&signature(source,await load(source))!==observed){
     return {id,result:'error',reason:'El PDF dio resultados diferentes al repetir la lectura'}
    }
    return {id,result:observed===expected?'igual':'cambio',expected,observed}
 }catch(e){return {id,result:'error',reason:e.code?'No se pudo descargar la fuente':e.message}}
}
export async function audit(manifest,dir){
 mkdirSync(dir,{recursive:true})
 const {pack,items,reviewed}=manifest
 const results=[]
 let next=0,done=0
 async function worker(){
   while(next<items.length){
     const idx=next++,src=items[idx]
     const row=results[idx]=await inspect(src)
     console.log(`[${++done}/${items.length}] ${row.result.padEnd(7)}  ${src.label}${row.result==='cambio'&&row.observed.length<45?' · '+row.observed:''}`)
   }
 }
 console.log('Faro '+manifest.title+' | Contraste con la revisión de '+reviewed+'\nSe consultarán '+items.length+' fuentes públicas por HTTPS. Se tarda unos minutos.')
 await Promise.all([worker(),worker(),worker()])
 const when=new Date().toISOString(),file=resolve(dir,'Faro-revision.json')
 const report={type:'faro-audit-1',pack,reviewed,when,items:results}
 writeFileSync(file,JSON.stringify(report,null,2)+'\n')
 console.log('\n'+results.filter(r=>r.result==='cambio').length+' posibles cambios. '+results.filter(r=>r.result==='error').length+' sin comprobar.')
 console.log('Importa el informe en Faro, en Fuentes y método > Importar revisión.\n'+file)
 return report
}
