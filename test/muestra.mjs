// Datos mínimos sin programa, oposición, textos de estudio ni registro en el catálogo.
export function sample(id='test'){
 const topics={}
 const bank=[]
 for(const [i,t] of ['zeta','a','clave_5'].entries()){
  topics[t]={id:t,title:'T',scope:'S',order:i+1,block:String(i===2?2:1),refs:['ref'],notes:[['T','S']],label:String(i)}
  for(let n=0;n<6;n++)bank.push({id:t+n,t,k:'q',q:'?',a:['0','1','2','3','4','5'].slice(0,n%2?6:2),why:'test'})
 }
 return {cfg:{id,reviewed:'2020-01-01',name:'Prueba',title:id,subtitle:'Test',blocks:['Uno','Dos'],blockLabels:['A','B'],diagnostic:5},topics,bank,
  watched:[],evidence:[],cases:{},refs:{ref:{label:'ref',url:'https://example.org/'}},rules:{}}
}
