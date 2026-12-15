export function buscador(ctx){
 const {
  D,actions,btn,concat,dialog,empty,esc,external,get,go,ic,item,modal,slot,tag,tid,topicIds,topicLabel
 }=ctx
 const normal=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 let activeIdx=-1
 function syncActive(box){
  const hits=[...(box?.querySelectorAll('button.item,a')||[])]
  hits.forEach((el,i)=>el.classList.toggle('active-hit',i===activeIdx))
  if(activeIdx>=0&&hits[activeIdx])hits[activeIdx].scrollIntoView({block:'nearest'})
  return hits
 }
 function renderResults(query){
  activeIdx=-1
  const q=normal(query).trim()
  if(q.length<2){
   const recent=[...new Set([ctx.p.bookmark,...topicIds].filter(Boolean))].slice(0,4)
   return `<p class="dim mb12">Escribe al menos dos letras para buscar en guías, duelos de contraste, memoria exacta, tus notas, tarjetas y fuentes oficiales.</p>
   <div class="eyebrow mb8">Acceso rápido al temario</div>
   <div class="list">${concat(recent,t=>item('BookOpen',topicLabel(t),D.topics[t].scope,'tema',t,'','',t===ctx.p.bookmark?'bookmark':''))}</div>`
  }
  const topics=topicIds.map(t=>[t,ctx.guideMatch(t,q)]).filter(([,section])=>section!==null).slice(0,6)
  const contrasts=(D.contrasts||[]).filter(c=>normal([c.title,...c.options,...c.items.map(i=>i.prompt+' '+i.why)].join(' ')).includes(q)).slice(0,4)
  const drills=(D.drills||[]).filter(d=>normal([d.prompt,d.cat,...d.answers,d.why].join(' ')).includes(q)).slice(0,4)
  const notes=Object.entries(ctx.p.notes||{}).filter(([id,text])=>{
   const label=id.startsWith('t')?topicLabel(id.slice(1)):(ctx.qBy[id]?.q||'')
   return normal(text+' '+label).includes(q)
  }).slice(0,4)
  const cards=(ctx.p.own||[]).filter(c=>normal(c.q+' '+c.a[0]+' '+topicLabel(c.t)).includes(q)).slice(0,4)
  const refs=Object.entries(D.refs||{}).filter(([k,r])=>normal(k+' '+r.label).includes(q)).slice(0,5)
  const sections=[]
  if(topics.length){
   sections.push(`<div><div class="eyebrow mb8">Temario y guías · ${topics.length}</div><div class="list">${concat(topics,([t,section])=>{
    const description=section==='application'?D.applications[t].prompt:section.startsWith('section-')?D.topics[t].notes[Number(section.slice(8))][0]:D.topics[t].scope
    return item('BookOpen',topicLabel(t),description,'tema',t,'','',section)
   })}</div></div>`)
  }
  if(contrasts.length){
   sections.push(`<div><div class="eyebrow mb8">Duelos de contraste · ${contrasts.length}</div><div class="list">${concat(contrasts,c=>item('ArrowLeftRight',c.title,c.options.join(' vs ')+' · '+tid(c.t),'startDuel',c.id,'sky'))}</div></div>`)
  }
  if(drills.length){
   sections.push(`<div><div class="eyebrow mb8">Memoria exacta · ${drills.length}</div><div class="list">${concat(drills,d=>item('Sparkles',d.prompt.slice(0,95),d.cat+' · '+tid(d.t),'startDrill','one:'+d.id,'sand'))}</div></div>`)
  }
  const extra=slot('searchExtra',q)
  if(extra)sections.push(extra)
  if(notes.length){
   sections.push(`<div><div class="eyebrow mb8">Tus notas · ${notes.length}</div><div class="list">${concat(notes,([id,text])=>{
    const isTopic=id.startsWith('t')
    const title=isTopic?topicLabel(id.slice(1)):(ctx.qBy[id]?.q||'Nota personal').slice(0,90)
    return item('PencilLine',title,text.slice(0,110),isTopic?'tema':'drillOne',isTopic?id.slice(1):id,'sand')
   })}</div></div>`)
  }
  if(cards.length){
   sections.push(`<div><div class="eyebrow mb8">Tus tarjetas · ${cards.length}</div><div class="list">${concat(cards,c=>item('Layers',c.q.slice(0,95),topicLabel(c.t)+' · '+c.a[0].slice(0,85),'drillOne',c.id,'sand'))}</div></div>`)
  }
  if(refs.length){
   sections.push(`<div><div class="eyebrow mb8">Referencias y normativa · ${refs.length}</div><div class="stack tight">${concat(refs,([,r])=>`<div>${external(r.label,r.url)}</div>`)}</div></div>`)
  }
  return sections.length?`<div class="stack g16">${sections.join('')}</div>`:empty('No se encontraron resultados para «'+query.trim()+'». Prueba otro concepto o acrónimo.')
 }
 actions.search=()=>{
  if(ctx.p.exam&&ctx.page==='exam')return
  dialog('Buscar en Faro',`<div class="search mb8"><label class="sr" for="globalSearch">Buscar en Faro</label>${ic('Search')}<input type="search" id="globalSearch" placeholder="Busca un concepto, artículo, comando, contraste o nota…" autocomplete="off"></div><p class="dim small desktop mb12">↑/↓ mover por resultados · Intro abrir · Esc cerrar</p><div id="globalResults">${renderResults('')}</div>`,true)
  setTimeout(()=>get('globalSearch')?.focus(),20)
 }
 document.addEventListener('input',e=>{
  if(e.target.id!=='globalSearch')return
  const box=get('globalResults')
  if(box)box.innerHTML=renderResults(e.target.value)
 })
 document.addEventListener('keydown',e=>{
  if(e.target?.id==='globalSearch'){
   const box=get('globalResults')
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    const hits=[...(box?.querySelectorAll('button.item,a')||[])]
    if(!hits.length)return
    e.preventDefault()
    activeIdx=e.key==='ArrowDown'?(activeIdx+1)%hits.length:(activeIdx<=0?hits.length-1:activeIdx-1)
    syncActive(box)
    return
   }
   if(e.key==='Enter'){
    const hits=[...(box?.querySelectorAll('button.item,a')||[])]
    const target=hits[activeIdx>=0?activeIdx:0]
    if(target){e.preventDefault();target.click()}
    return
   }
  }
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'){
   if(ctx.p.exam&&ctx.page==='exam')return
   e.preventDefault()
   if(modal.open&&get('globalSearch'))get('globalSearch').focus()
   else actions.search()
  }
 })
}
