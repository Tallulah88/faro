import {base} from './base.mjs'
import {principal} from './principal.mjs'
import {estudio} from './estudio.mjs'
import {contrastes} from './contrastes.mjs'
import {rapido} from './rapido.mjs'
import {buscador} from './buscador.mjs'
import {semana} from './semana.mjs'
import {seguimiento} from './seguimiento.mjs'
import {copias} from './copias.mjs'
import {ajustes} from './ajustes.mjs'
import {aplicaciones} from './aplicaciones.mjs'
import {foco} from './foco.mjs'
import {inicio} from './inicio.mjs'

export function selectPackage(available,fallback,requested){
 const selected=available.find(x=>x.data.cfg.id===requested)||available.find(x=>x.data.cfg.id===fallback)
 if(!selected)throw Error('No se encuentra el programa inicial.')
 return selected
}

// Cada documento monta un solo programa. Cambiar recarga la página y libera visores, temporizadores y eventos.
export function mount(available,fallback,assets){
 const url=new URL(location.href)
 const active=selectPackage(available,fallback,url.searchParams.get('programa'))
 const catalog=available.map(({data})=>data.cfg)
 const changePack=id=>{
  if(!catalog.some(c=>c.id===id))throw Error('El programa no está instalado.')
  url.hash=''
  if(id===fallback)url.searchParams.delete('programa')
  else url.searchParams.set('programa',id)
  location.assign(url.href)
 }
 const D={...active.data,rules:active.rules}
 document.title='Faro · '+D.cfg.title
 const ctx={...assets,D,catalog,changePack}
 for(const install of [base,principal,estudio,foco,aplicaciones,contrastes,rapido,buscador,semana,seguimiento,ajustes,copias,resources,active.install,inicio])install(ctx)
}
function resources(ctx){
 const {D,views,heading,sourceList,btn,esc,concat,external,link}=ctx
 views.fuentes=()=>heading('Fuentes','Referencias del programa.',btn('Cómo estudiar','go','metodo'))+
  '<section class="card">'+sourceList(Object.keys(D.refs))+'</section>'
 views.metodo=()=>link('Fuentes','go','fuentes','ChevronLeft')+heading('Cómo estudiar con Faro')+
  '<div class="stack">'+concat(D.evidence,([title,author,url,text])=>`<article class="card"><h2>${esc(title)}</h2><p>${esc(text)}</p>${external(author,url)}</article>`)+'</div>'
}

