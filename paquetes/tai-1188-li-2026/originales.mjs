// Descarga local, voluntaria y privada desde la sede del INAP. No se modifican los PDF.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {compile} from './compilar.mjs'
import {fetchSource} from '../../scripts/revisar.mjs'
import {fileURLToPath} from 'node:url'
const D=compile()
const hashes=JSON.parse(readFileSync(fileURLToPath(new URL('./datos/monitor.json',import.meta.url))))
const root=resolve(process.argv[2]||'dist','Originales INAP')
mkdirSync(root,{recursive:true})
const unique=new Map()
const list=[
 {title:'Convocatoria de 2026',file:'2026 - Anexo V.pdf',name:'Normas específicas',url:D.sources.anexo,sha:hashes.anexo},
 {title:'Convocatoria de 2026',file:'2026 - Guia de inscripcion.pdf',name:'Guía de inscripción',url:D.sources.guide,sha:hashes.guide},
 {title:'Convocatoria de 2026',file:'2026 - Nota CPS 14 diciembre.pdf',name:'Nota de la CPS de 14/12 · Cupo de discapacidad',url:D.sources.cupo,sha:hashes.cupo}
]
for(const [id,h] of Object.entries(D.papers)){
 const yr=h.title.match(/20\d{2}/)[0]
 const model=id==='25E'?'Extraordinario':h.buddy?'Modelo '+id.slice(-1):'Unico'
 for(const [f,title,file] of [['q','Cuestionario','Cuestionario'],['k','Plantilla definitiva','Plantilla definitiva'],['c','Criterios de corrección','Criterios'],['p','Mínimos publicados','Minimos']]){
  const common=f==='c'||f==='p'
  list.push({file:yr+' - '+(common?'':model+' - ')+file+'.pdf',name:title,title:common?'Conv. '+yr+' · Criterios y mínimos':h.title,...h[f]})
 }
}
for(const row of list)if(!unique.has(row.sha))unique.set(row.sha,row)
const rows=[...unique.values()]
let downloaded=0
for(const row of rows){
 const local=join(root,row.file)
 try{
   if(new URL(row.url).origin!=='https://sede.inap.gob.es')throw Error('Origen oficial no reconocido')
   const exists=existsSync(local)
   const buf=exists?readFileSync(local):await fetchSource(row)
   if(!buf.subarray(0,8).toString().startsWith('%PDF-')||row.sha!==createHash('sha256').update(buf).digest('hex'))throw Error('Ha cambiado el documento o su huella. Comprobar el original antes de utilizarlo.')
   if(!exists)writeFileSync(local,buf,{flag:'wx'})
   row.ok=true;downloaded++;console.log('Verificado · '+row.file)
 }catch(e){console.error(row.file+' · '+e.message);row.ok=false;process.exitCode=1}
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const groups=Array.from(new Set(rows.map(r=>r.title)))
const html=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Faro · Archivo privado del INAP</title><style>
*{box-sizing:border-box}body{margin:0;background:#f5f7f5;font:17px/1.5 "Segoe UI",sans-serif;color:#172e32}main{max-width:980px;margin:0 auto;padding:24px}header{background:#103f40;color:#fff;padding:1.55em;border-radius:20px;margin-top:18px}h1{font-size:clamp(22px,5vw,36px);line-height:1.17;margin:12px 0}h2{font-size:1.2em;margin:0}p{margin:10px 0}a{color:#075851;text-underline-offset:3px}header a{color:#b4eedc}small{color:#416269}section{background:white;border:1px solid #dae2df;border-radius:16px;padding:1.2em;margin:18px 0}article{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid #dae2df}details{width:100%;overflow-wrap:anywhere;font-size:.85em}summary{cursor:pointer}a.open{font-weight:600;background:#e1f1eb;padding:10px 16px;border-radius:10px;text-decoration:none}a:hover{text-decoration:underline}a:focus-visible,summary:focus-visible{outline:3px solid #3676b7;outline-offset:3px}</style>
<main><a href="../Faro%20TAI.html">Abrir Faro TAI</a><header><b>TAI · INGRESO LIBRE</b>
<h1>Archivo de documentos del INAP</h1>
<p>${downloaded} de ${rows.length} archivos verificados por SHA-256 al preparar esta carpeta. Uso privado. Documentos íntegros de la <a href="${D.sources.sede}">sede electrónica del INAP</a>. Consulta su <a href="${D.sources.aviso}">aviso legal</a>.</p></header>
<p>Para ensayar, abre solo el cuestionario y selecciona la misma convocatoria y modelo en <b>Simulacros</b> de Faro. El programa utiliza la plantilla definitiva. A y B reordenan preguntas de la misma prueba. El extraordinario es diferente.</p>
<p>Las normas y guías corresponden a su fecha de publicación. Contrasta los anuncios posteriores en la sede y en el <a href="${D.sources.boe}">BOE de la convocatoria</a>.</p>
${groups.map(g=>`<section><h2>${esc(g)}</h2>${rows.filter(r=>r.title===g).map(r=>`<article>${r.ok?`<a class="open" href="${encodeURIComponent(r.file)}">${esc(r.name)} · PDF</a>`:`${esc(r.name)} · Pendiente`}<a href="${esc(r.url)}">Fuente del INAP</a><details><summary>Comprobar procedencia</summary><p>${esc(r.url)}</p><p>SHA-256 · ${r.sha}</p></details></article>`).join('')}</section>`).join('')}<small>Faro · Material de apoyo independiente. Los originales no se publican en el repositorio.</small></main></html>`
writeFileSync(join(root,'Indice.html'),html)
console.log(downloaded+' documentos en '+root)
