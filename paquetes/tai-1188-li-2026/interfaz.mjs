import {lector} from './vistas/lector.mjs'
import {examen} from './vistas/examen.mjs'
import {resultados} from './vistas/resultados.mjs'
import {archivo} from './vistas/archivo.mjs'
import {laboratorio} from './vistas/laboratorio.mjs'
import {fuentes} from './vistas/fuentes.mjs'
import {adaptacion} from './vistas/adaptacion.mjs'

export function install(ctx){
 for(const register of [lector,examen,resultados,archivo,laboratorio,fuentes,adaptacion])register(ctx)
}

