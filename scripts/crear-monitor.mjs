import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('../',import.meta.url))
const load=path=>fs.readFileSync(here+path,'utf8').replace(/\r\n?/g,'\n')
export function buildAudit(D){
 const baselines=JSON.parse(load('datos/monitor.json'))
 const names={cupo:'Nota de la CPS de 14/12/2026 · Incapacidad permanente',sede:'Sede del INAP',boe:'Bases de la convocatoria',anexo:'Anexo V del INAP',guide:'Guía de inscripción',codigo:'Código TAI del BOE'}
 const items=Object.entries(baselines).map(([id,expected])=>{
   const ref=D.refs[id]||{url:D.sources[id],label:names[id]}
   const {url,label}=ref
   if(!label||!url?.startsWith('https://')||!expected||ref.date&&ref.date!==expected)throw Error('Revisar el testigo de '+id)
   return {id,label,url,expected,kind:ref.date?'ley':url.endsWith('.pdf')?'pdf':'html'}
 })
 const data={pack:D.cfg.id,reviewed:D.cfg.reviewed,items}
 fs.mkdirSync('dist/soporte',{recursive:true})
 fs.writeFileSync('dist/soporte/revisar.mjs',load('scripts/revisar.mjs')+'\nimport {fileURLToPath} from "node:url"\nconst manifest='+JSON.stringify(data,null,1)+'\nawait audit(manifest,process.argv[2]||fileURLToPath(new URL("../",import.meta.url)))\n')
 const bat=['@echo off','setlocal','pushd "%~dp0" || exit /b 1','where.exe node.exe >nul 2>nul','if errorlevel 1 (','  echo Instala Node.js 22 o superior desde https://nodejs.org para esta utilidad.','  echo Faro TAI.html funciona sin Node.js.','  pause','  popd','  exit /b 1',')','node.exe "soporte\\revisar.mjs"','if errorlevel 1 echo No se pudo guardar el informe. Comprueba los permisos de la carpeta.','popd','pause','']
 fs.writeFileSync('dist/Comprobar fuentes.cmd',bat.join('\r\n'),'ascii')
}
