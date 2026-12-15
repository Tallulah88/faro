// Servidor HTTP local de solo lectura para abrir Faro con origen estable en Windows y Android (Wi-Fi local opcional).
// Sirve únicamente el HTML compilado, el manifiesto web y el icono de la aplicación. No lee ni guarda datos del usuario.
import http from 'node:http'
import os from 'node:os'
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

export const ICON_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 42"><rect width="40" height="42" rx="13" fill="#115650"/><path d="M5 31c7 0 8-4 15-2s8 4 15 0M6 35c7 0 9-4 15-2s8 4 13 0" fill="none" stroke="#9be1be" stroke-width="2"/><path d="m20 5-6 6h12zM17 17h6l2 11-10-2z" fill="#fcf1d8"/><path d="M10 15h20l-8-2h-4z" fill="#ffb982"/><path d="M18 12h4v4h-4z" fill="#ffc083"/></svg>'

export function createServer({html,title='Faro',shortName='Faro'}){
 const manifest=JSON.stringify({
  name:title,
  short_name:shortName,
  start_url:'/',
  display:'standalone',
  background_color:'#f6f7f4',
  theme_color:'#103f40',
  icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml'}]
 })
 const headTag='<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg" type="image/svg+xml"></head>'
 const page=html.includes('</head>')?html.replace('</head>',headTag):html
 return http.createServer((req,res)=>{
  const path=new URL(req.url||'/','http://localhost').pathname
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cache-Control','no-cache')
  if(req.method!=='GET'&&req.method!=='HEAD'){
   res.writeHead(405,{Allow:'GET, HEAD'})
   return res.end()
  }
  if(path==='/'||path==='/index.html'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
   return res.end(req.method==='HEAD'?undefined:page)
  }
  if(path==='/manifest.webmanifest'){
   res.writeHead(200,{'Content-Type':'application/manifest+json; charset=utf-8'})
   return res.end(req.method==='HEAD'?undefined:manifest)
  }
  if(path==='/icon.svg'){
   res.writeHead(200,{'Content-Type':'image/svg+xml; charset=utf-8'})
   return res.end(req.method==='HEAD'?undefined:ICON_SVG)
  }
  res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'})
  res.end('No encontrado')
 })
}

export function lanAddresses(){
 const out=[]
 for(const list of Object.values(os.networkInterfaces())){
  for(const item of list||[]){
   if(item.family==='IPv4'&&!item.internal)out.push(item.address)
  }
 }
 return out
}

const main=process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))
if(main){
 const args=process.argv.slice(2)
 const lan=args.includes('--lan')
 const portArg=args.find(a=>/^\d+$/.test(a))
 const port=portArg?Number(portArg):4173
 const fileArg=args.find(a=>a.endsWith('.html'))
 const baseDir=dirname(fileURLToPath(import.meta.url))
 const htmlPath=fileArg?resolve(fileArg):resolve(baseDir,'..','Faro.html')
 const html=readFileSync(htmlPath,'utf8')
 const host=lan?'0.0.0.0':'127.0.0.1'
 const server=createServer({html,title:'Faro · Estudio local',shortName:'Faro'})
 server.listen(port,host,()=>{
  console.log('Faro disponible en local: http://localhost:'+port+'/')
  if(lan){
   const ips=lanAddresses()
   if(ips.length){
    console.log('Acceso desde Android u otros equipos en la misma red Wi-Fi:')
    for(const ip of ips)console.log('  http://'+ip+':'+port+'/')
   }
  }else{
   console.log('Solo accesible desde este equipo. Para abrirlo desde Android en tu Wi-Fi, ejecuta con --lan.')
  }
  console.log('Pulsa Ctrl+C para cerrar el servidor. Tus respuestas se guardan en el navegador de cada dispositivo.')
 })
}
