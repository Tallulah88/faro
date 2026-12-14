import {index,packURL} from './catalogo.mjs'
const id=process.env.FARO_PACK||index.defaultId
await import(packURL(id,'originales.mjs'))

