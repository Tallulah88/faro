import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('../datos/',import.meta.url))
function lines(file,fn){
 const input=fs.readFileSync(path.join(dir,file),'utf8').replace(/^\uFEFF/,'').split(/\r?\n/)
 input.forEach((s,i)=>{
  if(!s.trim()||s.startsWith('//'))return
  const p=s.trim().split('|').map(v=>v.trim().replaceAll('\\n','\n').replaceAll('¦','|'))
  assert(p.every(Boolean),file+':'+(i+1)+' Campo vacío')
  try{fn(p)}catch(e){throw Error(file+':'+(i+1)+' '+e.message+' ('+p[0]+')')}
 })
}
function files(start) {return fs.readdirSync(dir).filter(s=>s.startsWith(start+'-')&&s.endsWith('.txt')).sort()}
function json(name){return JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'))}
export function content(){
 const cfg=json('convocatoria'),refs=json('refs'),sources=json('sources'),papers=json('papers'),topics={},bank=[],cases={}
 const memo=new Set()
 const add=q=>{
   assert(!memo.has(q.id),'id duplicado '+q.id)
   memo.add(q.id)
   if(q.k!=='f'){
    assert(q.a.length===4 && new Set(q.a.map(x=>x.trim())).size===4,'Opciones repetidas '+q.id)
    assert(q.why.length>25,'Falta fundamento '+q.id)
    for(const ref of q.src.split(' ')[0].split(','))assert(refs[ref],'Fuente desconocida '+ref)
    assert(q.q.length>=12,'Pregunta incompleta')
   }
   bank.push(q)
 }
 for(const file of files('temas')){
   let t,i
   lines(file,p=>{
     const mark=p[0][0],tag=p[0].slice(1)
     if(mark==='#'){
       assert.equal(p.length,4)
       assert(/^[1-4]\d$/.test(tag)&&!topics[tag])
       t=topics[tag]={id:tag,title:p[1],refs:p[2].split(' '),scope:p[3],notes:[]}
       for(const k of t.refs)assert(refs[k],'Fuente desconocida '+k)
       i=0
     }else if(mark==='+'){
       assert.equal(p.length,2)
       t.notes.push([tag,p[1]])
     }else if(mark==='?'){
       assert.equal(p.length,2)
       add({id:'f'+t.id+'-'+ ++i,t:t.id,k:'f',q:tag,a:[p[1]]})
     }else throw Error('Se esperaba #, + o ?')
   })
 }
 for(const file of [...files('test'),...files('casos')]){
   let t,cs,i=0
   lines(file,p=>{
     if(p[0].startsWith('#')){
       t=p[0].slice(1);i=0
       if(file.startsWith('casos')){
         assert.equal(p.length,4)
         assert(!cases[t]&&/^[34][a-z]$/.test(t))
         cs=cases[t]={id:t,route:t[0],name:p[1],intro:p[2],context:p[3],hold:t[1]==='c'}
       }else assert(topics[t]&&p.length===1)
       return
     }
     let topic=cs?p.shift():t
     assert(topics[topic],'Tema incorrecto '+topic)
     if(cs)assert(['2',cs.route].includes(topic[0]),'Caso de otra ruta')
     assert.equal(p.length,7,'Se esperaban siete campos')
     const [src,q,a,b,c,d,why]=p
     ++i
     add({id:(cs?'p':'q')+t+'-'+i,t:topic,k:cs?'p':'q',q,a:[a,b,c,d],why,src,cs:cs?.id,hold:cs?cs.hold:(i>=10&&i<=12)})
   })
 }
 const notes={}
 for(const file of files('comentarios')){
   const id=file.slice('comentarios-'.length,-4)
   const h=papers[id]
   assert(h?.base===id && !h.map && !notes[id],'Modelo base desconocido')
   const group=notes[id]={}
   lines(file,p=>{
     assert.equal(p.length,3,'Posición, referencia y comentario')
     const [pos,src,why]=p,ix=Number(pos)-1
     assert(Number.isInteger(ix)&&/[abcd]/.test(h.key[ix]||'')&&!group[ix],'Posición incorrecta, anulada o repetida')
     for(const ref of src.split(' ')[0].split(','))assert(refs[ref],'Fuente desconocida '+ref)
     assert(why.length>=48,'Comentario insuficiente')
     group[ix]={src,why}
   })
   assert.equal(Object.keys(group).length,h.key.replaceAll('X','').length,'Comentarios incompletos '+file)
 }
 const evidence=[]
 lines('evidencia.txt',p=>{assert.equal(p.length,4);evidence.push(p)})
 const watched=Object.keys(json('monitor'))
 return {cfg,refs,sources,papers,topics,bank,cases,evidence,notes,watched,previousAudits:[watched.filter(k=>!['cupo','L56'].includes(k))]}
}
