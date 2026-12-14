// Solo los paquetes de confianza registrados al construir pueden aportar código.
import {readFileSync} from 'node:fs'
import {index,packURL,validateContent} from './catalogo.mjs'

const evidence=readFileSync(new URL('../src/evidencia.txt',import.meta.url),'utf8').trim().split(/\r?\n/).map(s=>{
 const parts=s.split('|')
 if(parts.length!==4||!parts[2].startsWith('https://'))throw Error('Revisar la referencia pedagógica '+parts[0])
 return parts
})
const packages=new Map()
for(const id of index.packages){
 const {compile}=await import(packURL(id,'compilar.mjs'))
 const {rules}=await import(packURL(id,'reglas.mjs'))
 packages.set(id,{compile,rules})
}
export function content(id=index.defaultId){
 if(!packages.has(id))throw Error('Paquete no instalado')
 const {compile,rules}=packages.get(id)
 return validateContent({cases:{},watched:[],...compile(),evidence,rules},id)
}

