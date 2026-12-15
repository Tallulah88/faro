// Recuerdo breve con o sin pistas y distinción entre opciones.
// Ninguno de estos ensayos modifica la nota de examen ni el acierto del test de tema.
export const duelKeyFor=(id,index)=>id+':'+index
export function briefState(m,day){
 if(!m)return 'new'
 if(m.open||m.due<=day)return 'due'
 return m.gap>=7&&m.streak>=3?'mastered':'seen'
}
export function stepBrief(prev,ok,hinted,day,until=Infinity){
 const m={n:0,w:0,streak:0,gap:0,last:0,open:false,due:day,...prev}
 const eligible=!m.n||day>m.last&&day>=m.due
 m.n++;m.w+=+ok;m.last=day
 if(!ok||hinted){
  m.open=true;m.streak=0;m.gap=1;m.due=day+1
 }else if(eligible){
  m.open=false
  const steps=[1,3,7,17,42]
  m.streak++
  m.gap=Math.min(steps[Math.min(m.streak,steps.length)-1],until>day?Math.max(1,until-day-1):Infinity)
  m.due=day+m.gap
 }
 // Un reintento anticipado puede mostrar la corrección. No adelanta un peldaño ni cierra el fallo.
 return m
}
export function scoreDrill(p,id,ok,hinted,day,until){
 const s=p.drills??={n:0,w:0,daily:{}}
 s.n++;s.w+=+ok
 s.items??={}
 s.items[id]=stepBrief(s.items[id],ok,hinted,day,until)
 // Antes de distinguir pistas, w también incluía respuestas ayudadas. No se pueden reclasificar.
 const measured=s.measured??={n:0,solo:0,helped:0}
 measured.n++
 if(ok)measured[hinted?'helped':'solo']++
 return s.items[id]
}
export function scoreDaily(s,day,answers){
 s.daily??={}
 if(!Object.hasOwn(s.daily,day))s.daily[day]=answers.filter(a=>a.ok&&!a.hinted).length
}
export const completedDaily=(s,day)=>Object.hasOwn(s?.daily||{},day)
export function briefLists(data){
 const drills=(data.drills||[]).map(d=>({kind:'drill',key:d.id,t:d.t}))
 const duels=(data.contrasts||[]).flatMap(c=>c.items.map((it,i)=>({kind:'duel',key:duelKeyFor(c.id,i),t:c.t})))
 return {drill:drills,duel:duels}
}
export const memoryFor=(p,kind,key)=>kind==='duel'?p.duelItems?.[key]:p.drills?.items?.[key]
export function briefBatch(lists,p,day,{topics=[],used=new Set(),budget=0,reviewOnly=false}={}){
 const candidates=[]
 for(const [kind,entries] of Object.entries(lists)){
  for(const entry of entries){
   const {key,t}=entry
   if(used.has(key))continue
   const m=memoryFor(p,kind,key),rank=topics.indexOf(t)
   if(m){
    if(m.due>day||m.last>=day)continue
   }else if(reviewOnly||rank<0)continue
   const score=(m?100+Math.min(30,day-m.due)+(m.open?40:0):0)+(rank<0?0:10/(rank+1))
   candidates.push({kind,key,t,score,pending:!!m})
  }
 }
 if(!candidates.length)return
 // Un solo formato por sesión para evitar saltos. En empate se alternan los formatos.
 const prefer=day%2?'duel':'drill'
 candidates.sort((a,b)=>b.score-a.score+0.01*(Number(b.kind===prefer)-Number(a.kind===prefer)))
 const kind=candidates[0].kind
 const cost=kind==='drill'?40000:30000
 const items=candidates.filter(x=>x.kind===kind).slice(0,Math.min(4,Math.floor(budget/cost)))
 if(!items.length)return
 const keys=items.map(x=>x.key)
 for(const key of keys)used.add(key)
 return {kind,keys,d:day,ms:cost*items.length,due:items.filter(i=>i.pending).length}
}

// Guardamos solo claves verificables y el día civil. Al cruzar medianoche se vuelve
// a elegir por vencimiento. También cuenta si se respondió por otra vía.
export function remainingBrief(p,b,day){
 if(!b||b.d!==day)return null
 const keys=b.keys.filter(k=>memoryFor(p,b.kind,k)?.last!==day)
 if(!keys.length)return null
 const due=keys.filter(k=>memoryFor(p,b.kind,k)?.due<=day).length
 return {...b,keys,due,ms:keys.length*(b.kind==='drill'?40000:30000)}
}
