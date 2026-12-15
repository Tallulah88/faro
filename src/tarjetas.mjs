export const maxCards=4000
// Un lote puede ocupar varios identificadores consecutivos en el mismo milisegundo.
export function newId(prefix,list,now=Date.now()){
 const used=new Set(list.map(x=>x.id))
 return ()=>{
  while(used.has(prefix+now))now++
  return prefix+now++
 }
}
const header=['#separator:Tab','#html:true','#columns:Pregunta\tRespuesta\tTema','#Faro TSV 1']
const escapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\t':'&#9;','\r':'&#13;','\n':'<br>'}
const unescapes=Object.fromEntries(Object.entries(escapes).map(([k,v])=>[v,k]))
const unsafe=/^[\s\u0000-\u001f\u007f\u200b\u200e\u200f]*['=+\-@#＝＋－＠]/u
function cell(str){
 // El TSV se importa como HTML en Anki. Solo Faro genera saltos de línea, nunca etiquetas del usuario.
 const text=str.replace(/[&<>"\t\r\n]/g,ch=>escapes[ch])
 return unsafe.test(str)?"'"+text:text
}
function decode(s){
 const value=s.replace(/&(?:amp|lt|gt|quot|#9|#13);|<br>/g,t=>unescapes[t])
 return value.startsWith("'")&&unsafe.test(value.slice(1))?value.slice(1):value
}
export function exportTSV(cards,topicLabel){
 return [...header,...cards.map(c=>[c.q,c.a[0],topicLabel(c.t)].map(cell).join('\t'))].join('\n')+'\n'
}
export function importCards(input,own,destination,topics,now=Date.now()){
 const lines=input.replace(/^\uFEFF/,'').split(/\r\n?|\n/)
 const native=header.every((h,i)=>h===lines[i])
 const byName=new Map(Object.entries(topics).map(([k,v])=>[v,k]))
 const key=(t,q,a)=>JSON.stringify([t,q.normalize('NFC'),a.normalize('NFC')])
 const seen=new Set(own.map(c=>key(c.t,c.q,c.a[0])))
 const nextId=newId('mine',own,now)
 const cards=[],omitted={invalid:0,duplicate:0,limit:0}
 for(const s of lines.slice(native?header.length:0)){
  if(!s.trim())continue
  const i=s.indexOf('|')
  const parts=s.includes('\t')?s.split('\t'):i<0?[]:[s.slice(0,i),s.slice(i+1)]
  const [q,a,topic]=parts.map(f=>native?decode(f):f.trim())
  // El TSV de ediciones anteriores ya incluía el rótulo del tema en la tercera columna.
  const t=topic?byName.get(topic):destination
  if(!t||!q?.trim()||!a?.trim()||q.length>(native?700:650)||a.length>(native?2500:2400)||parts.length>3||native&&parts.length!==3){
   omitted.invalid++;continue
  }
  const id=key(t,q,a)
  if(seen.has(id)){omitted.duplicate++;continue}
  if(own.length+cards.length>=maxCards){omitted.limit++;continue}
  seen.add(id)
  cards.push({id:nextId(),t,q,a:[a],k:'f'})
 }
 return {cards,omitted}
}
