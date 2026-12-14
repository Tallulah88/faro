import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('../',import.meta.url))
const load=path=>fs.readFileSync(here+path,'utf8').replace(/\r\n?/g,'\n')
export function buildAudit(D,items,suffix=''){
 const script='revisar'+suffix+'.mjs'
 const data={pack:D.cfg.id,title:D.cfg.title,reviewed:D.cfg.reviewed,items}
 fs.mkdirSync('dist/soporte',{recursive:true})
 fs.writeFileSync('dist/soporte/'+script,load('scripts/revisar.mjs')+'\nimport {fileURLToPath} from "node:url"\nconst manifest='+JSON.stringify(data,null,1)+'\nconst oi=process.argv.indexOf("--out")\nconst outDir=(oi>-1&&process.argv[oi+1])?process.argv[oi+1]:(process.argv[2]&&!process.argv[2].startsWith("--")?process.argv[2]:fileURLToPath(new URL("../",import.meta.url)))\nawait audit(manifest,outDir)\n')
 const bat=['@echo off','setlocal','pushd "%~dp0" || exit /b 1','where.exe node.exe >nul 2>nul','if errorlevel 1 (','  echo Instala Node.js 22 o superior desde https://nodejs.org para esta utilidad.','  echo La aplicacion de estudio funciona sin Node.js.','  pause','  popd','  exit /b 1',')','node.exe "soporte\\'+script+'"','if errorlevel 1 echo No se pudo guardar el informe. Comprueba los permisos de la carpeta.','popd','pause','']
 fs.writeFileSync('dist/Comprobar fuentes'+suffix+'.cmd',bat.join('\r\n'),'ascii')
}
