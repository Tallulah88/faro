// Comprobador estructural de paquetes de oposiciones registrados en paquetes/indice.json.
import {index} from './catalogo.mjs'
import {content} from './datos.mjs'

const args=process.argv.slice(2)
const targets=args.length?args:index.packages

for(const id of targets){
 const d=content(id)
 const topicCount=Object.keys(d.topics).length
 const qs=d.bank.filter(x=>x.k==='q').length
 const fs=d.bank.filter(x=>x.k==='f').length
 const ps=d.bank.filter(x=>x.k==='p').length
 const holds=d.bank.filter(x=>x.hold).length
 const contrasts=Array.isArray(d.contrasts)?d.contrasts:[]
 const contrastTopics=new Set(contrasts.map(c=>c.t)).size
 const drills=Array.isArray(d.drills)?d.drills:[]
 const drillTopics=new Set(drills.map(x=>x.t)).size
 const applicationCount=Object.keys(d.applications||{}).length
 const refCount=Object.keys(d.refs).length
 console.log(`✓ ${id} (${d.cfg.title} · revisión ${d.cfg.reviewed})`)
 console.log(`  Temas: ${topicCount} en ${d.cfg.blocks.length} bloques · Fuentes HTTPS: ${refCount} · Vigiladas: ${d.watched?.length??0}`)
 console.log(`  Banco: ${d.bank.length} actividades (${qs} test, ${fs} tarjetas, ${ps} casos, ${holds} en reserva)`)
 if(applicationCount)console.log(`  Caso del día · ${applicationCount}/${topicCount} temas con alternativas, pista y solución`)
 console.log(`  Contrastes: ${contrasts.length} (${contrastTopics}/${topicCount} temas) · Memoria exacta: ${drills.length} (${drillTopics}/${topicCount} temas)`)
}
