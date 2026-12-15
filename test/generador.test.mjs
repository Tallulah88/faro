import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {labProblem} from '../paquetes/tai-1188-li-2026/generador.mjs'
const refs=JSON.parse(readFileSync(new URL('../paquetes/tai-1188-li-2026/datos/refs.json',import.meta.url),'utf8'))
let seed=47
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
function recompute(kind,i,q){
 const ns=q.match(/\d+/g).map(Number)
 if(kind==='num'){
   const [a,b]=ns
   if(!i)return parseInt(q.match(/0x[0-9A-F]+/)[0],16)
   if(i===1){const bin=q.match(/[10]{8}/)[0];return -128+parseInt(bin.slice(1),2)}
   if(i===2)return a*2**10
   if(i===3)return a/(b/8)
   return parseInt('1'.repeat(a),2)
 }
 if(kind==='ip'){
    const [byte,n]=q.match(/\d+\/\d+/)[0].split('/').map(Number)
    const mask=(255<<(32-n))&255
    if(i===0)return 254-mask
    if(i===1)return byte&mask
    if(i===2)return byte|(~mask&255)
    const count=ns[5]
    if(i===3)return 32-Math.log2(256/count)
    return Array.from({length:256},(_,j)=>j).filter(j=>j%(256/count)===0)[ns[6]-1]
 }
 if(kind==='disks'){
   if(i===4)return ns[0]+1
   const [r,n,c]=ns
   return n*c-({0:0,5:c,6:c*2,10:n*c/2})[r]
 }
 if(kind==='net'){
   if(i===0){const [,rate,kb]=q.match(/de (\d+) Mbit\/s transmite (\d+) KB/).map(Number);return (kb*8000)/(rate*1000)}
   if(i===1){const dist=Number(q.match(/fibra de (\d+) km/)[1]);return (2*dist)/200}
   if(i===2){const [,bw,rtt]=q.match(/banda de (\d+) Mbit\/s y un RTT de (\d+) ms/).map(Number);return (bw*1000*rtt)/8000}
   if(i===3){const [,payload,mtu]=q.match(/lleva (\d+) bytes de carga útil.*MTU de (\d+) bytes/).map(Number);let left=payload,total=1;while(left+20>mtu){left-=(mtu-20)&~7;total++}return total}
   const [,cap,stream]=q.match(/dispone de (\d+) Mbit\/s útiles y cada videollamada consume (\d+) kbit\/s/).map(Number)
   return Math.floor((cap*1000)/stream)
 }
 if(kind==='sched'){
   if(i===0){const [,bits,pg]=q.match(/virtuales de (\d+) bits y páginas de (\d+) KiB/).map(Number);return bits-Math.log2(pg*1024)}
   if(i===1){const [,ram,pg]=q.match(/física de (\d+) MiB.*marcos de (\d+) KiB/).map(Number);return (ram*1024)/pg}
   if(i===2){const [,space,pg,pte]=q.match(/virtual de (\d+) MiB con páginas de (\d+) KiB.*ocupa (\d+) bytes/).map(Number);return ((space*1024)/pg)*pte/1024}
   if(i===3){
     const [,b1,b2,b3,qtm]=q.match(/CPU de (\d+), (\d+) y (\d+) ms.*cuanto (\d+) ms/).map(Number)
     const qlist=[[0,b1],[1,b2],[2,b3]]
     let t=0
     while(qlist.length){
       const [id,left]=qlist.shift(),run=Math.min(qtm,left)
       t+=run
       if(left>run)qlist.push([id,left-run])
       else if(id===0)return t
     }
   }
   const frames=Number(q.match(/Con (\d+) marcos/)[1])
   const seq=q.split('\n')[1].split(', ').map(Number)
   const seen=new Map()
   let faults=0
   for(let step=0;step<seq.length;step++){
     const pg=seq[step]
     if(!seen.has(pg)){
       faults++
       if(seen.size===frames){
         let victim=null,oldest=Infinity
         for(const [k,last] of seen)if(last<oldest){oldest=last;victim=k}
         seen.delete(victim)
       }
     }
     seen.set(pg,step)
   }
   return faults
 }
 if(kind==='sql'){
   const list=q.split('\n')[1].split(', '),valid=list.filter(x=>x!=='NULL').map(Number)
   return [list.length,valid.length,new Set(valid).size,valid.reduce((a,b)=>a+b),valid.sort((a,b)=>b-a)[0]][i]
 }
 if(kind==='ai'){
   const [a,b,c]=ns
   return i===0?100*a/(a+b):i===1?100*a/(a+c):i===3?a-b:a+b
 }
 if(kind==='sec'){
   if(i===0){const n=ns[0];return (n*(n-1))/2}
   if(i===1)return ns[0]*2
   if(i===2)return ns[0]/4
   if(i===3)return ns[0]/8
   return Math.floor(Math.log2(ns[0]))+1
 }
 if(kind==='web'){
   if(i===0){const bytes=Number(q.match(/codifican (\d+) bytes/)[1]);return Buffer.alloc(bytes).toString('base64').length}
   if(i===1){const str=q.match(/«([^»]+)»/)[1];return Buffer.byteLength(str,'utf8')}
   if(i===2){
     const hex=q.match(/#([0-9A-F]{6})/)[1]
     const ch=q.includes('rojo')?0:q.includes('verde')?2:4
     return parseInt(hex.slice(ch,ch+2),16)
   }
   if(i===3){const [,w,h,bpp]=q.match(/mide (\d+) × (\d+) píxeles.*de (\d+) bits/).map(Number);return (w*h*bpp)/(8*1024)}
   return Buffer.byteLength(q.split('\n')[1],'utf8')
 }
 if(kind==='flow'){
   const [a,n,j]=ns
   let s=a
   if(i===0)for(let k=0;k<n;k++)s+=k
   if(i===1)for(let k=n;k<j;k++)s+=ns[3]
   if(i===2)for(let k=0;k<n;k++)if(k%2===0)s++
   if(i===3)while(s<n)s+=j
   if(i===4)for(let k=0;k<n;k++)for(let u=0;u<j;u++)s++
   return s
 }
}
test('IPv4 · el último fragmento admite bytes fuera del múltiplo de ocho',()=>{
 const forPayload=n=>{const values=[.2,(n-1200+.1)/4001];return labProblem('net',3,()=>values.shift())}
 assert.equal(forPayload(1660).answer,3) // 552 + 552 + 556 con MTU 576
 assert.equal(forPayload(1661).answer,4)
})
for(const name of ['num','ip','sql','disks','net','sched','ai','sec','web','flow'])test(name+' · 2500 muestras recalculadas desde el enunciado',()=>{
 for(let z=0;z<2500;z++){
   const i=z%5,q=labProblem(name,i,rng)
   assert(Number.isSafeInteger(q.answer))
   assert.ok(Object.hasOwn(refs,q.src.split(' ')[0]),q.src)
   assert.equal(q.answer,recompute(name,i,q.q),q.q)
 }
})

