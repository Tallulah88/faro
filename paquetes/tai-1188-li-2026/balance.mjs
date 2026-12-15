import {omitReview} from './vigencia.mjs'
// Calcular cada parte por separado. La unidad entera equivale a 1/penalty de acierto.
export function partCosts(data,e,parts){
 const map=new Map(data.bank.map(q=>[q.id,q.t]))
 const h=data.papers[e.paper],pen=data.cfg.penalty
 return Object.fromEntries(Object.entries(parts).map(([k,part])=>{
   const counts={}
   part.rows.forEach((v,i)=>{
    if(!v.scored)return
    const t=h?h.topics[part.offset+i]:map.get(e.parts[k][i].id)
    const b=counts[t]??={t,n:0,right:0,wrong:0,blank:0,cost:0,practice:0}
    b.n++;b[v.state]++
    const lost=v.state==='wrong'?pen+1:v.state==='blank'?pen:0
    b.cost+=lost
    if(!h||!omitReview(data,h,part.offset+i))b.practice+=lost
   })
   const rows=Object.values(counts).map(b=>({...b,lost:b.cost/pen,net:(b.right*pen-b.wrong)/pen}))
   rows.sort((a,b)=>b.cost-a.cost||b.wrong-a.wrong||a.t.localeCompare(b.t))
   return [k,rows]
 }))
}
export function examTime(e,now=Date.now()){
 const from=e.lastTiming??e.start
 const at=Math.max(from,Math.min(e.end??now,now))
 const ms={T:0,'3':0,'4':0,...e.time}
 ms[e.side]+=at-from
 e.lastTiming=at
 e.time=ms
 return ms
}
export function trainingFocus(data,p,e,parts){
 const costs=partCosts(data,e,parts),order=['T',e.route].filter(k=>k&&parts[k])
 const floors=k=>data.cfg.floor*parts[k].n
 const below=k=>parts[k].raw<floors(k)
 const deficit=k=>((k==='T'?p.settings.goalT:p.settings.goalP)-parts[k].raw)/parts[k].n
 // Solo orienta el siguiente entrenamiento, no intenta decidir el resultado oficial.
 if(e.paper||!parts.T||!below('T'))order.sort((a,b)=>deficit(b)-deficit(a))
 const found=[]
 for(const k of order){
  const best=costs[k].filter(row=>row.practice>0&&data.topics[row.t]).sort((a,b)=>b.practice-a.practice)
  if(best[0])found.push({k,...best[0]})
 }
 return {costs,found}
}
export function riskProfile(data,e,parts){
 const pen=data.cfg.penalty
 const byPart={}
 const flagged={total:0,right:0,wrong:0,blank:0,net:0}
 let answered=0,right=0,wrong=0,blank=0
 for(const [k,part] of Object.entries(parts)){
  const ans=part.right+part.wrong
  const pf={total:0,right:0,wrong:0,blank:0,net:0}
  part.rows.forEach((v,i)=>{
   if(!v.scored||!e.flags?.[k]?.[i])return
   pf.total++;pf[v.state]++
   flagged.total++;flagged[v.state]++
  })
  pf.net=(pf.right*pen-pf.wrong)/pen
  byPart[k]={answered:ans,right:part.right,wrong:part.wrong,blank:part.blank,accuracy:ans?part.right/ans:null,penaltyCost:part.wrong/pen,flagged:pf}
  answered+=ans;right+=part.right;wrong+=part.wrong;blank+=part.blank
 }
 flagged.net=(flagged.right*pen-flagged.wrong)/pen
 return {
  byPart,
  answered,right,wrong,blank,
  accuracy:answered?right/answered:null,
  penaltyCost:wrong/pen,
  breakEven:1/(pen+1),
  flagged
 }
}
export function transformedScore(raw,max,min){
 if(![raw,max,min].every(Number.isFinite)||max<=0||min>=max)throw Error('Escenario fuera del intervalo de la simulación.')
 const safeMin=Math.max(max*.3,min)
 const perPoint=25/(max-safeMin)
 if(raw<safeMin)return {pass:false,score:0,min:safeMin,perPoint}
 const clamped=Math.min(max,Number(raw)||0)
 return {pass:true,score:25+perPoint*(clamped-safeMin),min:safeMin,perPoint}
}
