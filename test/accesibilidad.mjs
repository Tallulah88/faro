import {launch,windowTest} from './interfaz.mjs'
import {AxeBuilder} from '@axe-core/playwright'
import fs from 'node:fs'
const browser=await launch()
const errors={}
async function scan(width){
 // La auditoría inyecta axe solo en un contexto desechable. El resto de pruebas mantiene CSP.
 const {p,hit,loc,nav,submit,check,close,snap,db,upload}=await windowTest(browser,width,850,{bypassCSP:true})
 let reviewed=0
 async function review(label){
  reviewed++
  await check(label)
  const {violations}=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
  for(const v of violations){
    const tag=label+' / '+v.id
    if(!errors[tag])errors[tag]=[v.nodes.length,width,v.nodes[0].html.slice(0,230),v.nodes[0].failureSummary]
  }
 }
 await review('Inicio')
 await hit('dailyCase');await review('Caso del día');await hit('casePick','0');await review('Caso resuelto');await hit('close')
 await hit('search');await loc('#globalSearch').fill('SQL');await review('Buscador global');await hit('close')
 await p.keyboard.press('?');await review('Atajos de teclado');await hit('close')
 await hit('go','semana');await review('Agenda')
 await nav('temario');await review('Temario')
 await hit('tema','47');await review('Guía')
 await hit('focusGuide','47');await hit('focusSize');await review('Modo foco');await hit('close')
 await hit('toggleRecite');await loc('details.keyfacts summary').click();await review('Guía en lectura activa')
 await hit('toggleRecite')
 await hit('start','topic','47')
 await loc('[data-do=strike]').first().click()
 await review('Test');await hit('choose',1);await hit('answer')
 await review('Corrección')
 await hit('next');await hit('blank');await hit('endRun');await hit('finishRun')
 await hit('focusRetry');await review('Segunda vuelta');await hit('close')
 await hit('go','hoy')
 await nav('practica');await review('Práctica')
 await hit('duels');await review('Diálogo de contrastes');await hit('startDuel','c-sql-where-having')
 await review('Duelo de contraste');await hit('duelPick',0);await review('Corrección de contraste')
 await hit('go','practica')
 await hit('drills');await review('Diálogo de memoria exacta');await hit('startDrill','daily')
 await review('Reto de memoria exacta')
 await hit('go','practica')
 await hit('lab');await review('Diálogo');await hit('startLab','net')
 await review('Laboratorio')
 await nav('simulacros');await review('Simulacros')
 await hit('examIntro','full');await submit('beginExam');await hit('sheetFilter','blank');await review('Examen');await hit('sheetFilter','all')
 await hit('compare');await hit('route','3')
 await review('Supuesto');await hit('examPick',1)
 await hit('sendExam');await hit('finishExam');await review('Resultados')
 await nav('cuaderno');await review('Cuaderno')
 await hit('newCard');await loc('#createCard textarea[name=q]').fill('Pregunta de prueba WCAG');await loc('#createCard textarea[name=answer]').fill('Respuesta de prueba');await submit('createCard')
 await hit('bookFilter','cards');await hit('importCards');await review('Importar tarjetas');await hit('close')
 await loc('[data-do=editCard]').first().click();await review('Editar tarjeta');await hit('close')
 await nav('progreso');await review('Progreso')
 await nav('fuentes');await review('Fuentes')
 await hit('go','historia');await review('Exámenes históricos')
 await nav('fuentes')
 await hit('go','convocatoria');await review('Convocatoria')
 await nav('ajustes');await review('Plan')
 await hit('shareFaro');await review('Compartir Faro');await hit('close')
 await upload(await db());await loc('#importProfile').waitFor();await review('Añadir perfil')
 await loc('.restore-full summary').click();await review('Restauración completa');await hit('close')
 if(width===360){await hit('more');await review('Menú móvil');await hit('close')}
 await loc('[name=dim]').check()
 await submit('settings');await review('Inicio oscuro')
 await nav('progreso');await review('Progreso oscuro')
 await nav('temario');await hit('tema','47');await hit('toggleRecite');await loc('details.keyfacts summary').click();await review('Guía oscura en lectura activa')
 await nav('simulacros');await hit('examIntro','25E');await submit('beginExam')
 await hit('compare');await hit('route','4');await hit('sendExam');await hit('finishExam')
 await review('Revisión INAP')
 await hit('retryOfficial');await review('Volver a resolver')
 await hit('pickRetry',2);await hit('markRetry');await review('Reintento corregido')
 await hit('go','cuaderno');await hit('openMisses');await review('Fallos INAP')
 await close()
 console.log('Revisados '+reviewed+' estados de pantalla a '+width+' px')
}
try{
 await Promise.all([scan(1366),scan(360)])
 fs.mkdirSync('test-results',{recursive:true})
 fs.writeFileSync('test-results/accesibilidad.json',JSON.stringify(errors,null,2))
 console.log(Object.keys(errors).length+' grupos de hallazgos axe WCAG A y AA')
 if(Object.keys(errors).length){console.log(Object.keys(errors).join(', '));process.exitCode=1}
}finally{await browser.close()}
