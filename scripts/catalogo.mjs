import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const validId=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,62}$/.test(s)&&!(s in Object.prototype)
const allowedKey=k=>typeof k==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(k)&&!(k in Object.prototype)
const string=s=>typeof s==='string'&&s.trim()
export function validateIndex(index){
 const {defaultId,packages,filename}=index
 assert(Array.isArray(packages)&&packages.length&&packages.every(validId),'Identificador de paquete no válido')
 assert(new Set(packages).size===packages.length&&packages.includes(defaultId),'Catálogo duplicado o sin paquete inicial')
 assert(/^Faro[ a-zA-Z0-9-]*\.html$/.test(filename),'Nombre de salida no válido')
 return index
}
export function validateContent(data,id){
 const {cfg,topics,bank,refs,rules}=data
 assert(validId(id)&&cfg.id===id&&[cfg.title,cfg.name,cfg.subtitle].every(string),'Identidad del paquete incorrecta')
 assert(/^\d{4}-\d\d-\d\d$/.test(cfg.reviewed)&&new Date(cfg.reviewed).toISOString().slice(0,10)===cfg.reviewed,'Fecha editorial no válida')
 assert(Array.isArray(cfg.blocks)&&cfg.blocks.length&&cfg.blocks.every(string),'Faltan bloques')
 assert(cfg.blockLabels.length===cfg.blocks.length&&cfg.blockLabels.every(string),'Etiquetas de bloques no válidas')
 assert(Object.keys(topics).length,'Falta temario')
 const orders=new Set()
 for(const [key,t] of Object.entries(topics)){
  assert(allowedKey(key)&&t.id===key&&string(t.title)&&string(t.label)&&string(t.scope)&&Array.isArray(t.notes)&&t.notes.length,'Tema inválido '+key)
  assert(Number.isInteger(t.order)&&!orders.has(t.order),'Orden repetido en '+key)
  orders.add(t.order)
  assert(/^[1-9]\d*$/.test(t.block)&&+t.block<=cfg.blocks.length,'Bloque no válido en '+key)
  assert(t.refs.length&&t.refs.every(k=>Object.hasOwn(refs,k)),'Tema sin referencias verificables '+key)
 }
 const safeURL=url=>{if(typeof url!=='string')return false;const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password}
 if(cfg.programURL)assert(safeURL(cfg.programURL))
 for(const [key,v] of Object.entries(refs))assert(allowedKey(key)&&string(v.label)&&safeURL(v.url),'Referencia no válida '+key)
 const ids=new Set()
 assert(Array.isArray(bank)&&bank.length,'Banco vacío')
 for(const q of bank){
  assert(allowedKey(q.id)&&!/^mine\d/.test(q.id)&&!ids.has(q.id)&&Object.hasOwn(topics,q.t),'Actividad repetida o sin tema '+q.id)
  assert(['q','f','p'].includes(q.k)&&string(q.q)&&Array.isArray(q.a)&&q.a.every(string),'Actividad incompleta '+q.id)
  assert(q.k==='f'?q.a.length===1:q.a.length>=2&&q.a.length<=9&&new Set(q.a).size===q.a.length&&string(q.why),'Soluciones no válidas '+q.id)
  if(q.src)assert(q.src.split(' ')[0].split(',').every(k=>Object.hasOwn(refs,k)),'Referencia no resuelta en '+q.id)
  ids.add(q.id)
 }
 if(data.applications!==undefined){
  assert(data.applications&&typeof data.applications==='object'&&!Array.isArray(data.applications),'Casos no válidos')
  for(const [t,c] of Object.entries(data.applications)){
   assert(c&&Object.hasOwn(topics,t)&&c.t===t&&[c.prompt,c.hint,c.answer,c.src].every(string),'Caso sin tema, pista o explicación')
   assert(c.src.split(' ')[0].split(',').every(k=>Object.hasOwn(refs,k)),'Referencia no resuelta en caso '+t)
   assert(Array.isArray(c.options)&&c.options.length>=2&&c.options.length<=9&&c.options.every(string)&&new Set(c.options.map(x=>x.trim().toLowerCase())).size===c.options.length,'Alternativas no válidas en caso '+t)
  }
 }
 if(data.contrasts!==undefined){
  assert(Array.isArray(data.contrasts),'Contrastes no válidos')
  const cids=new Set()
  for(const c of data.contrasts){
   assert(c&&allowedKey(c.id)&&!cids.has(c.id)&&c.id!=='mixed','Identificador de contraste no válido')
   assert(Object.hasOwn(topics,c.t)&&string(c.title),'Tema o título de contraste no válido '+c.id)
   assert(Array.isArray(c.options)&&c.options.length>=2&&c.options.length<=4&&c.options.every(string)&&new Set(c.options).size===c.options.length,'Opciones de contraste no válidas '+c.id)
   if(c.src)assert(c.src.split(' ')[0].split(',').every(k=>Object.hasOwn(refs,k)),'Referencia no resuelta en contraste '+c.id)
   assert(Array.isArray(c.items)&&c.items.length>=2,'Faltan casos en contraste '+c.id)
   for(const it of c.items){
    assert(it&&string(it.prompt)&&string(it.why)&&Number.isInteger(it.answer)&&it.answer>=0&&it.answer<c.options.length,'Caso de contraste no válido '+c.id)
   }
   cids.add(c.id)
  }
 }
 if(data.drills!==undefined){
  assert(Array.isArray(data.drills),'Retos de memoria exacta no válidos')
  const dids=new Set()
  for(const d of data.drills){
   assert(d&&allowedKey(d.id)&&!dids.has(d.id)&&Object.hasOwn(topics,d.t)&&string(d.cat)&&string(d.prompt)&&string(d.hint)&&string(d.why),'Reto de memoria no válido '+(d?.id||''))
   assert(Array.isArray(d.answers)&&d.answers.length>=1&&d.answers.every(string),'Respuestas de reto no válidas '+d.id)
   assert(d.match===undefined||d.match==='literal','Modo de corrección no válido '+d.id)
   assert(d.answers.every(a=>a.length<=120&&a===a.trim()),'Respuesta no representable en el campo '+d.id)
   if(d.src)assert(d.src.split(' ')[0].split(',').every(k=>Object.hasOwn(refs,k)),'Referencia no resuelta en reto '+d.id)
   dids.add(d.id)
  }
 }
 assert(rules&&Object.values(rules).every(x=>typeof x==='function'),'Reglas no válidas')
 return data
}
export const index=validateIndex(JSON.parse(readFileSync(new URL('../paquetes/indice.json',import.meta.url))))
export function packURL(id,file){
 assert(index.packages.includes(id)&&/^[a-z-]+\.mjs$/.test(file),'Módulo ajeno al catálogo')
 return new URL('../paquetes/'+id+'/'+file,import.meta.url)
}

