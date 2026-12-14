import test from 'node:test'
import assert from 'node:assert/strict'
import {labProblem} from '../paquetes/tai-1188-li-2026/generador.mjs'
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
 if(kind==='sql'){
   const list=q.split('\n')[1].split(', '),valid=list.filter(x=>x!=='NULL').map(Number)
   return [list.length,valid.length,new Set(valid).size,valid.reduce((a,b)=>a+b),valid.sort((a,b)=>b-a)[0]][i]
 }
 if(kind==='ai'){
   const [a,b,c]=ns
   return i===0?100*a/(a+b):i===1?100*a/(a+c):i===3?a-b:a+b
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
for(const name of ['num','ip','sql','disks','ai','flow'])test(name+' · 2500 variantes recalculadas desde el enunciado',()=>{
 for(let z=0;z<2500;z++){
   const i=z%5,q=labProblem(name,i,rng)
   assert(Number.isSafeInteger(q.answer))
   assert.equal(q.answer,recompute(name,i,q.q),q.q)
 }
})

