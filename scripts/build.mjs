import fs from 'node:fs'
import qrcode from 'qrcode-generator'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import * as icons from 'lucide'
import {buildSync} from 'esbuild'
import {index,packURL} from './catalogo.mjs'
import {content} from './datos.mjs'
import {buildAudit} from './crear-monitor.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const raw=file=>fs.readFileSync(file,'utf8').replace(/\r\n?/g,'\n')
const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const json=data=>JSON.stringify(data).replaceAll('<','\\u003c')
const compiled=index.packages.map(id=>content(id))
const D=compiled.find(d=>d.cfg.id===index.defaultId)
const names='House BookOpen BookOpenCheck Layers CalendarDays NotebookPen ListChecks ChartNoAxesCombined ClipboardCheck Settings ArrowRight ChevronRight ChevronLeft ChevronDown ArrowLeft Clock Clock3 Timer Trophy ShieldCheck FileCheck2 FileText ExternalLink CircleCheck CircleAlert CircleHelp CircleX Check X Plus Minus Search Play Sparkles Library Compass Flag Star Eye EyeOff Brain Save Download Upload SlidersHorizontal RotateCcw Trash2 SquareArrowOutUpRight Pencil Target ListFilter History Flame ChartColumn Zap Lightbulb CheckCheck Lock LockOpen PanelLeft Menu Ellipsis UserRound Users RoundAlert AlertTriangle Coffee Info Pause Hash Calculator Activity BookMarked GraduationCap ListRestart CalendarCheck List Todo ArrowUpRight CircleDashed Sunrise Laptop Sun Moon Repeat2 RefreshCw Crosshair Monitor Smartphone MousePointerClick BookText PencilLine Gauge BadgeCheck MapPin FileDown Archive HelpCircle Copy Wrench Keyboard Waves Radar Binary Network Database Server CodeXml Notebook CirclePlay CircleStop Filter Bookmark FileClock SquareCheck FlaskConical SquarePen Eraser PlusCircle Send TableProperties CircleArrowRight Calendar ArrowDown BadgeInfo FileQuestion FileSearch ClockAlert FolderOpen MessageCircle MoveRight ArrowUpDown ArrowLeftRight Shuffle TrendingUp Undo2 Briefcase FoldVertical ThumbsUp FolderHeart RotateCw Circle BookCopy LockKeyhole Folder Kanban Sticker LifeBuoy Boxes ListTodo Waypoints SearchCheck FileWarning FolderSync Award Paperclip Vault RefreshCcw HardDrive FolderCheck Printer FileUp'.split(' ')
const symbols={}
for(const key of names){
 if(!icons[key])continue
 symbols[key]=icons[key].map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
}
let fonts='',licenses=''
for(const [pkg,name] of [['manrope','Manrope'],['source-sans-3','Source Sans 3']]){
 const folder='node_modules/@fontsource-variable/'+pkg
 fonts+='@font-face{font-family:"'+name+'";font-weight:200 900;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,'+fs.readFileSync(folder+'/files/'+pkg+'-latin-wght-normal.woff2').toString('base64')+') format("woff2")}\n'
 licenses+=name+'\n'+raw(folder+'/LICENSE')+'\n'
}
licenses+='Lucide\n'+raw('node_modules/lucide/LICENSE')
const entries=compiled.map(({rules,...data},i)=>{
 const prefix='./paquetes/'+data.cfg.id+'/'
 return {
  imports:`import {rules as r${i}} from '${prefix}reglas.mjs'\nimport {install as i${i}} from '${prefix}interfaz.mjs'`,
  entry:`{data:${json(data)},rules:r${i},install:i${i}}`
 }
})
const {homepage,version}=JSON.parse(raw('package.json'))
let share
if(homepage){
 const site=new URL(homepage)
 if(site.protocol!=='https:'||site.search||site.hash||site.username||site.password)throw Error('Dirección pública no válida')
 const qr=qrcode(0,'M')
 qr.addData(site.href);qr.make()
 share={url:site.href,qr:qr.createDataURL(6,24)}
}
const assets={icons:symbols,scene:raw('src/faro.svg'),version,share}
const contents=`import {mount} from './src/plataforma.mjs'
${entries.map(x=>x.imports).join('\n')}
mount([${entries.map(x=>x.entry).join(',\n')}],${json(index.defaultId)},${json(assets)})
`
const script=buildSync({
 stdin:{contents,resolveDir:process.cwd(),loader:'js'},format:'iife',platform:'browser',charset:'utf8',
 target:'es2022',write:false,bundle:true,legalComments:'none',minifySyntax:true,minifyWhitespace:true
}).outputFiles[0].text
if(/<\/script/i.test(script))throw Error('Script sin escapar')
new Function(script)
const hash=createHash('sha256').update(script).digest('base64')
const html='<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'+
'<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-'+hash+'\'; style-src \'unsafe-inline\'; font-src data:; img-src \'self\' data: blob:; manifest-src \'self\'; frame-src blob:; object-src \'none\'; base-uri \'none\'; form-action \'none\'">'+
'<meta name="theme-color" content="#103f40"><title>Faro</title><style>'+fonts+raw('src/estilo.css')+'</style></head><body>'+
'<a class="skip" href="#main">Ir al contenido</a><div id="app"><p style="padding:2em">Abre el archivo completo en Microsoft Edge o Chrome con JavaScript habilitado. Una vista previa puede impedir que se inicie Faro.</p></div>'+
'<aside id="visor" hidden aria-label="Lector del documento oficial"></aside><dialog id="modal" aria-labelledby="modal-title"></dialog><div role="status" id="toast"></div><input hidden type="file" id="pick" accept=".json,application/json"><template id="licencias"><pre>'+esc(licenses)+'</pre></template>'+
'<script>'+script+'</script></body></html>'
fs.mkdirSync('dist/soporte',{recursive:true})
fs.writeFileSync('dist/'+index.filename,html)
const startGuide=new URL('Empezar.txt',packURL(index.defaultId,'compilar.mjs'))
if(fs.existsSync(startGuide))fs.writeFileSync('dist/Empezar.txt',raw(startGuide).replaceAll('\n','\r\n'))
fs.copyFileSync('scripts/servir.mjs','dist/soporte/servir.mjs')
const serveCmd='@echo off\r\nchcp 65001 >nul\r\nwhere node >nul 2>nul\r\nif errorlevel 1 (\r\n  echo Se necesita Node.js para iniciar el servidor local. Tambien puedes abrir "'+index.filename+'" directamente en Edge o Chrome.\r\n  pause\r\n  exit /b 1\r\n)\r\nnode "%~dp0soporte\\servir.mjs" "%~dp0'+index.filename+'" %*\r\npause\r\n'
fs.writeFileSync('dist/Abrir Faro en servidor local.cmd',serveCmd)
for(const data of compiled){
 const {monitor}=await import(packURL(data.cfg.id,'compilar.mjs'))
 if(monitor)buildAudit(data,monitor(data),data===D?'':'-'+data.cfg.id)
}
console.log('Faro',Object.keys(D.topics).length,'temas',D.bank.length,'actividades',Buffer.byteLength(html),'bytes')

