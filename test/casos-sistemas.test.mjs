import test from 'node:test'
import assert from 'node:assert/strict'
import {content} from '../scripts/datos.mjs'
const D=content()
const getQ=id=>D.bank.find(x=>x.id===id)
const solution=id=>getQ(id).a[0]
const numeric=id=>Number(solution(id).split(' ')[0].replaceAll('.','').replace(',','.'))
test('Sede · simular la asignación consecutiva de subredes desde los requisitos de capacidad',()=>{
 const plan=D.cases['4a'].context.split('\n').filter(l=>l.startsWith('VLAN')).map(s=>+s.match(/(\d+) direcciones/)[1])
 let start=0
 const rows=plan.map(n=>{
  const bits=Math.ceil(Math.log2(n+2)),len=2**bits,net=start
  assert.equal(net%len,0)
  start+=len
  return {net,end:start-1,prefix:32-bits,mask:256-len}
 })
 assert.equal(solution('p4a-1'),'/'+rows[0].prefix)
 assert.equal(solution('p4a-2'),'10.36.12.'+rows[1].net+'/'+rows[1].prefix)
 assert.equal(solution('p4a-3'),'10.36.12.'+rows[2].end)
 const gw='10.36.12.'+(rows[2].net+1)
 assert.equal(solution('p4a-7'),gw)
 assert.equal(solution('p4a-21'),'10.36.12.'+start+'/'+(32-Math.log2(256-start)))
 assert.equal(getQ('p4a-4').a.filter(a=>{
  const [addr,mask,gateway]=a.split(', ')
  const octet=+addr.split('.').at(-1)
  return octet>rows[2].net+1&&octet<rows[2].end&&mask.endsWith('.'+rows[2].mask)&&gateway==='puerta '+gw
 }).length,1)
 assert.equal(numeric('p4a-10'),Math.floor(.7*100/3))
 assert.equal(numeric('p4a-11'),125*8/100)
 assert.equal(numeric('p4a-13'),(6-2)*8)
 assert.equal(numeric('p4a-18'),2*15/60)
 assert.equal(numeric('p4a-23'),2/200000*1e6)
})
test('Plataforma · correo, memoria, caudal, IPv6 y sensibilidad',()=>{
 const ctx=D.cases['4b'].context
 const mx=[...ctx.matchAll(/^MX (\d+) (\S+)\.oficina\.example\./gm)].sort((a,b)=>a[1]-b[1])[0][2]
 assert.ok(ctx.includes(mx+' A '+solution('p4b-1')))
 const short=ctx.match(/api AAAA (\S+)/)[1]
 assert.equal(new URL('http://['+solution('p4b-4')+']/').hostname,'['+short+']')
 assert.equal(numeric('p4b-14'),4*1024*1024/64)
 assert.equal(numeric('p4b-17'),1500*8/300)
 assert.equal(numeric('p4b-24'),2**(64-48))
 assert.equal(numeric('p4b-25'),72*100/120)
})
test('CPD · capacidad en contingencia, energía, direcciones y ventana de copia',()=>{
 assert.equal(numeric('p4c-1'),(128-16)*2/4)
 assert.equal(numeric('p4c-3'),8/2*6)
 assert.equal(numeric('p4c-6'),600*8/.8/60)
 assert.equal(numeric('p4c-7'),90*60*.8/8)
 const network=37-(37%8)
 assert.equal(solution('p4c-9'),'172.20.'+network+'.0')
 assert.equal(solution('p4c-10'),`172.20.${network}.1 y 172.20.${network+7}.255`)
 assert.equal(solution('p4c-11'),'172.20.40.0/22')
 assert.equal(solution('p4c-15'),'10/3 kWh')
 assert.ok(Math.abs((18/6)/.90-10/3)<1e-8)
 assert.equal(numeric('p4c-16'),4*1024**3/(4*1024))
 assert.equal(numeric('p4c-21'),2**11-2)
 assert.equal(numeric('p4c-22'),1750000000*8/20/1e9*100)
})
test('Híbrido · capacidad de nodos, subredes CIDR, RAID 5, incrementales, VPN, fibra y métricas',()=>{
 assert.equal(numeric('p4d-1'),(64-8)*2/4)
 assert.equal(solution('p4d-5'),'10.84.2.192/26')
 assert.equal(solution('p4d-6'),'10.84.2.127')
 assert.equal(numeric('p4d-7'),(5-1)*4)
 assert.equal(numeric('p4d-8'),1+4)
 assert.equal(numeric('p4d-9'),600*8/(200*.8))
 assert.equal(numeric('p4d-10'),2*400/200000*1e3)
 assert.equal(solution('p4d-11'),'12 bits de desplazamiento y 20 bits de número de página')
 assert.equal(solution('p4d-12'),`${60*100/75} % y ${60*100/(60+40)} %`)
})
test('Directorio activo · VLSM consecutivo, fragmentación IPv4, BDP, RAID 6, diferenciales, páginas y complemento a dos',()=>{
 const plan=D.cases['4e'].context.split('\n').filter(l=>l.startsWith('VLAN')).map(s=>+s.match(/(\d+) direcciones/)[1])
 const prefixes=plan.map(n=>32-Math.ceil(Math.log2(n+2)))
 assert.deepEqual(prefixes,[23,25,26])
 assert.equal(solution('p4e-1'),'/23 y 172.24.65.255')
 assert.equal(solution('p4e-2'),'172.24.66.0/25')
 assert.equal(solution('p4e-3'),'172.24.66.192/26')
 const maxPayload=Math.floor((1400-20)/8)*8
 assert.equal(numeric('p4e-4'),Math.ceil(3000/maxPayload))
 assert.equal(numeric('p4e-5'),100*24/8)
 assert.equal(numeric('p4e-6'),(8-2)*6)
 assert.equal(numeric('p4e-7'),2)
 assert.equal(numeric('p4e-12'),64*1024/8)
 assert.equal(solution('p4e-13'),`${68*100/(68+12)} % y ${68*100/80} %`)
 assert.equal(parseInt('11111011',2)-256,-5)
 assert.equal(solution('p4e-15'),'−5')
})
test('Ransomware · VLSM de contingencia, RAID 10, incrementales, VPN, claves, SHA-256, Round Robin, paginación y EDR',()=>{
 const plan=D.cases['4f'].context.split('\n').filter(l=>l.startsWith('VLAN')).map(s=>+s.match(/(\d+) direcciones/)[1])
 const prefixes=plan.map(n=>32-Math.ceil(Math.log2(n+2)))
 assert.deepEqual(prefixes,[25,26,27])
 assert.equal(solution('p4f-1'),'/25 y 10.72.16.127')
 assert.equal(solution('p4f-2'),'10.72.16.128/26')
 assert.equal(solution('p4f-3'),'10.72.16.224/27')
 assert.equal(numeric('p4f-4'),(10/2)*4)
 assert.equal(numeric('p4f-5'),1+3)
 assert.equal(numeric('p4f-6'),(900*8000)/(250*.8)/3600)
 assert.equal(numeric('p4f-8'),8*7/2)
 assert.equal(numeric('p4f-9'),256/4)
 const qlist=[[0,5],[1,3],[2,4]]
 let clk=0,done0=0
 while(qlist.length){
  const [id,left]=qlist.shift(),run=Math.min(2,left)
  clk+=run
  if(left>run)qlist.push([id,left-run])
  else if(id===0)done0=clk
 }
 assert.equal(numeric('p4f-16'),done0)
 assert.equal(solution('p4f-17'),'12 bits de desplazamiento y 20 bits de VPN')
 assert.equal(solution('p4f-19'),`${45*100/(45+15)} % y ${45*100/50} %`)
 assert.equal(numeric('p4f-20'),parseInt('0xA5',16))
})
