import fs from 'node:fs'
import {notices} from './vigencia.mjs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('./datos/',import.meta.url))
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
export function compile(){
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
       const block=tag[0],n=Number(tag[1])||10
       t=topics[tag]={id:tag,block,label:cfg.blockLabels[+block-1]+'.'+n,order:+block*100+n,title:p[1],refs:p[2].split(' '),scope:p[3],notes:[]}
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
 for(const [id,rows] of Object.entries(json('avisos'))){
   for(const [pos,kind] of Object.entries(rows)){
     const n=notes[id]?.[Number(pos)-1]
     assert(n&&Object.hasOwn(notices,kind),'Aviso sin explicación válida '+id+' '+pos)
     n.notice=kind
   }
 }
 cfg.programURL=sources.anexo
 const contrasts=[]
 if(fs.existsSync(path.join(dir,'contrastes.txt'))){
  let cur=null
  lines('contrastes.txt',p=>{
   if(p[0].startsWith('#')){
    assert.equal(p.length,5,'Cabecera de contraste inválida')
    const [rawId,t,title,opts,src]=p,id=rawId.slice(1)
    assert(topics[t],'Tema de contraste inválido '+t)
    for(const ref of src.split(' ')[0].split(','))assert(refs[ref],'Fuente desconocida '+ref)
    cur={id,t,title,options:opts.split(';').map(x=>x.trim()).filter(Boolean),src,items:[]}
    contrasts.push(cur)
    return
   }
   assert(cur&&p.length===3,'Caso de contraste sin cabecera')
   const [idx,prompt,why]=p,answer=Number(idx)
   assert(Number.isInteger(answer)&&answer>=0&&answer<cur.options.length,'Índice de contraste fuera de rango')
   assert(why.length>=30,'Explicación insuficiente en contraste '+cur.id)
   cur.items.push({prompt,answer,why})
  })
 }
 const watched=Object.keys(json('monitor'))
 const drills=[]
 if(fs.existsSync(path.join(dir,'retos.txt'))){
  let cat=''
  lines('retos.txt',p=>{
   if(p[0].startsWith('#')){
    assert.equal(p.length,1,'Cabecera de categoría de reto inválida')
    cat=p[0].slice(1).trim()
    assert(cat,'Categoría vacía')
    return
   }
   assert(cat&&(p.length===7||p.length===8),'Reto incompleto en retos.txt')
   const [id,t,src,prompt,ans,hint,why,match]=p
   assert(topics[t],'Tema de reto inválido '+t)
   for(const ref of src.split(' ')[0].split(','))assert(refs[ref],'Fuente desconocida '+ref)
   const answers=ans.split(';').map(x=>x.trim()).filter(Boolean)
   assert(answers.length>=1&&why.length>=30,'Reto inválido '+id)
   drills.push({id,cat,t,src,prompt,answers,hint,why,...(match?{match}:{})})
  })
 }
 const applications={}
 lines('aplicaciones.txt',p=>{
  const [t,src,prompt,answer,hint,...options]=p
  assert(p.length===7&&hint?.trim().length>=20&&topics[t]&&!Object.hasOwn(applications,t),'Caso sin tema único')
  assert(src.split(' ')[0].split(',').every(key=>refs[key]),'Referencia desconocida en el caso')
  applications[t]={t,src,prompt,answer,hint,options}
 })
 assert.equal(Object.keys(applications).length,Object.keys(topics).length,'Falta un caso de aplicación')
 const editions=json('ediciones')
 const dIds=new Set(drills.map(x=>x.id))
 for(const e of editions)assert(e.bank.every(id=>memo.has(id))&&e.drills.every(id=>dIds.has(id)),'Revisión editorial sin correspondencia')
 return {cfg,refs,sources,papers,topics,bank,cases,notes,contrasts,drills,applications,editions,watched,previousAudits:[watched.filter(k=>!['cupo','L56'].includes(k))],recheck:['sede']}
}

export function monitor(D){
 const baselines=json('monitor')
 const names={cupo:'Nota de la CPS de 14/12/2026 · Incapacidad permanente',sede:'Sede del INAP',boe:'Bases de la convocatoria',anexo:'Anexo V del INAP',guide:'Guía de inscripción',codigo:'Código TAI del BOE'}
 return Object.entries(baselines).map(([id,expected])=>{
   const ref=D.refs[id]||{url:D.sources[id],label:names[id]}
   const {url,label}=ref
   if(!label||!url?.startsWith('https://')||!expected||ref.date&&ref.date!==expected)throw Error('Revisar el testigo de '+id)
   const formats={codigo:'codigo',sede:'sede',boe:'diario',OMN:'diario'}
   const kind=formats[id]??(ref.date?'ley':url.endsWith('.pdf')?'pdf':'html')
   const terms=kind==='sede'?['Tecnicos Auxiliares de Informatica','2026']:kind==='codigo'?['Tecnicos Auxiliares de Informatica']:[]
   return {id,label,url,expected,kind,terms}
 })
}
