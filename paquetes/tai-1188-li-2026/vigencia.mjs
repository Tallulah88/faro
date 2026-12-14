// Metadatos de estudio. Nunca cambian una clave histórica ni su puntuación.
export const notices={
 cambio:'Ha cambiado la norma',
 discrepancia:'La clave requiere cautela',
 criterio:'Depende del contexto',
 precision:'Matiz de la respuesta',
 version:'Comprueba la versión'
}
export function paperComment(data,h,ix){
 return data.notes?.[h.base]?.[h.map?.[ix]??ix]
}
export function omitReview(data,h,ix){
 const kind=paperComment(data,h,ix)?.notice
 return kind==='cambio'||kind==='discrepancia'
}

