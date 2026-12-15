// Empaquetado estático. El HTML portátil sigue funcionando directamente con file://.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import qrcode from 'qrcode-generator'
import {ICON_SVG} from './servir.mjs'
import {index} from './catalogo.mjs'
const {homepage,version}=JSON.parse(readFileSync('package.json','utf8'))
const source=readFileSync('dist/'+index.filename,'utf8')
const write=(k,bytes)=>writeFileSync('web-dist/'+k,bytes)
mkdirSync('web-dist',{recursive:true})
const head=`<meta name="description" content="Faro · Prepara tu oposición con guías, práctica espaciada y simulacros. Sin cuenta y con progreso local.">
<link rel="manifest" data-faro-web href="./manifest.webmanifest">
<link rel="icon" href="./icon-192.png"><link rel="apple-touch-icon" href="./icon-192.png">`
const html=source.replace("manifest-src 'self';","manifest-src 'self'; worker-src 'self';").replace('</head>',head+'</head>')
if(!html.includes("worker-src 'self'")||!html.includes('data-faro-web href='))throw Error('Falta el manifiesto o la directiva del trabajador web')
write('index.html',html)
write('.nojekyll','')
write('manifest.webmanifest',JSON.stringify({
 name:'Faro · Preparación de oposiciones',short_name:'Faro',id:'./',start_url:'./',scope:'./',
 display:'standalone',background_color:'#f6f7f4',theme_color:'#103f40',lang:'es',
 description:'Guías de estudio, práctica adaptativa y simulacros de oposición.',
 icons:[192,512].map(n=>({src:'./icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'}))
},null,2))
const browser=await chromium.launch({channel:process.env.FARO_BROWSER||'msedge',headless:true})
try{
 const page=await browser.newPage()
 // El icono vectorial está incorporado en el servidor local de Faro.
 const raster=async(data,n)=>Buffer.from(await page.evaluate(async({data,n})=>{
  const img=new Image()
  img.src=data;await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=n;canvas.height=n
  const g=canvas.getContext('2d')
  g.imageSmoothingEnabled=false
  g.drawImage(img,0,0,n,n)
  return canvas.toDataURL('image/png').split(',')[1]
 },{data,n}),'base64')
 const svg='data:image/svg+xml;base64,'+Buffer.from(ICON_SVG.replace('<svg ','<svg width="512" height="512" ')).toString('base64')
 const sizes=[16,24,32,48,64,128,256],header=Buffer.alloc(6+16*sizes.length)
 header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
 let offset=header.length
 const images=[]
 for(const [i,n] of sizes.entries()){
  const png=await raster(svg,n),k=6+i*16
  header[k]=header[k+1]=n%256
  header.writeUInt16LE(1,k+4);header.writeUInt16LE(32,k+6)
  header.writeUInt32LE(png.length,k+8);header.writeUInt32LE(offset,k+12)
  images.push(png);offset+=png.length
 }
 write('Faro.ico',Buffer.concat([header,...images]))
 for(const n of [192,512])write('icon-'+n+'.png',await raster(svg,n))
 const qr=qrcode(0,'M');qr.addData(homepage);qr.make()
 write('Faro-QR.png',await raster(qr.createDataURL(14,56),(qr.getModuleCount()+8)*14))
}finally{await browser.close()}
const assets=['index.html','manifest.webmanifest','icon-192.png','icon-512.png']
const hash=createHash('sha256')
for(const k of assets)hash.update(readFileSync('web-dist/'+k))
const sw=readFileSync('scripts/offline.js','utf8').replace(/\r\n/g,'\n')
const key=hash.update(sw).digest('hex').slice(0,20)
write('sw.js',sw.replace('__REV__',key).replace('__FILES__',JSON.stringify(assets)))
console.log('Faro',version,'·',homepage,'·',key)
