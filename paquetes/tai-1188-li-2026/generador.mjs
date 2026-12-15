export const labKinds={ip:'Subredes IPv4',num:'Bits y capacidad',disks:'Discos y copias',net:'Redes y transmisión',sched:'CPU y memoria virtual',sql:'SQL y agregación',ai:'Evaluación de IA',sec:'Criptografía y algoritmos',web:'Web, codificación y multimedia',flow:'Trazas de código',mixed:'Reto combinado'}
export function labProblem(kind,i,rng=Math.random){
 const int=(lo,hi)=>lo+Math.floor(rng()*(hi-lo+1))
 const v=i%5
 let q,answer,why,t,src
 if(kind==='ip'){
  t='47';src='CIDR RFC 4632'
  const prefix=int(24,29),n=2**(32-prefix),a=int(2,225),b=int(1,254),network=Math.floor(b/n)*n,end=network+n-1
  const base='192.168.'+a+'.',address=base+int(network+1,end-1)+'/'+prefix
  const parts=int(1,5),length=2**(8-parts),idx=int(2,2**parts)
  if(v===0){q='¿Cuántos hosts IPv4 utilizables caben en la subred convencional '+address+'?';answer=n-2;why='Quedan '+(32-prefix)+' bits de host. Hay '+n+' direcciones y se restan red y difusión.'}
  if(v===1){q='Indica el último octeto de la dirección de red que contiene '+address+'.';answer=network;why='El salto es '+n+'. Redondea el octeto hacia abajo al múltiplo de '+n+'. La red es '+base+network+'.'}
  if(v===2){q='¿Qué último octeto tiene la dirección de difusión de la subred de '+address+'?';answer=end;why='La red empieza en '+base+network+'. Suma el tamaño del bloque menos uno, '+(n-1)+'.'}
  if(v===3){q='Se divide '+base+'0/24 en '+2**parts+' subredes iguales. ¿Qué longitud de prefijo tendrán? Escribe solo el número.';answer=24+parts;why='Hacen falta '+parts+' bits adicionales. Se pasa de /24 a /'+answer+'.'}
  if(v===4){q='Divide '+base+'0/24 en '+2**parts+' partes iguales. ¿Cuál es el último octeto de la dirección de red de la subred número '+idx+', contando desde 1?';answer=length*(idx-1);why='Cada bloque tiene '+length+' direcciones. El primero empieza en cero, así que hay que sumar '+(idx-1)+' saltos de '+length+'.'}
 }else if(kind==='num'){
  t='21';src='BIN unidades binarias'
  const n=int(8,15),b=int(130,254),d=int(1,12),speed=8*int(2,14),m=speed*d
  if(v===0){q='Convierte 0x'+b.toString(16).toUpperCase()+' a decimal sin signo.';answer=b;why='Multiplica la cifra alta ('+Math.floor(b/16)+') por 16 y suma '+b%16+'.';src='CPU enteros'}
  if(v===1){q='Interpreta '+b.toString(2)+' como entero de 8 bits en complemento a dos.';answer=b-256;why='El bit alto es 1. Su valor sin signo es '+b+'. Resta 256.';src='CPU enteros'}
  if(v===2){q='¿Cuántos KiB son '+d+' MiB?';answer=d*1024;why='Cada MiB contiene 1.024 KiB. Multiplica '+d+' por 1.024.'}
  if(v===3){q='¿Cuántos segundos tarda idealmente un fichero de '+m+' MB decimales en un enlace de '+speed+' Mbit/s sin sobrecarga?';answer=m*8/speed;why='Multiplica '+m+' por 8 y divide los Mbit calculados entre '+speed+'.'}
  if(v===4){q='Con '+n+' bits sin signo, ¿cuál es el valor entero máximo que se puede representar?';answer=2**n-1;why='Hay '+2**n+' patrones contando el cero. El máximo es una unidad menor.'}
 }else if(kind==='disks'){
  t='42';src='RAIDA niveles RAID'
  const r=[0,5,6,10][v],n=2*int(3,7),cap=int(1,9),days=int(2,10)
  if(v<4){
   const f=[n,n-1,n-2,n/2][v]
   q='RAID '+r+' con '+n+' discos idénticos de '+cap+' TB, '+(r===10?'en parejas espejo, ':'')+'sin repuestos ni sobrecarga. ¿Cuántos TB útiles hay?'
   answer=f*cap;why=['Se suman las capacidades sin redundancia.','La paridad equivale a un disco.','La doble paridad equivale a dos discos.','Cada pareja conserva una única capacidad útil.'][v]+' Quedan '+f+' × '+cap+' TB.'
  }else{
   q='Hay una copia completa y después '+days+' incrementales consecutivas, cada una desde la copia anterior. ¿Cuántos conjuntos necesitas en total para recuperar el último estado?'
   answer=days+1;why='La base completa más todas las incrementales forman la cadena. Con diferenciales respecto de la completa bastarían la completa y la última diferencial.';src='DR recuperación'
  }
 }else if(kind==='net'){
  t='46';src='NETS tiempo de transmisión'
  if(v===0){
   const rate=[10,20,40,50,100,200][int(0,5)],m=int(1,15),kb=(rate/2)*m
   q='Un enlace de '+rate+' Mbit/s transmite '+kb+' KB decimales (1 KB = 1.000 bytes) sin sobrecarga. ¿Cuántos milisegundos dura la transmisión?'
   answer=4*m;why=kb+' KB decimales son '+(kb*8)+' kbit. A '+rate+' kbit/ms ('+rate+' Mbit/s), '+(kb*8)+' / '+rate+' = '+answer+' ms.'
  }else if(v===1){
   const dist=100*int(2,35)
   q='Un enlace de fibra de '+dist+' km propaga la señal a 200.000 km/s. Sin contar transmisión ni colas, ¿cuántos milisegundos tarda la propagación de ida y vuelta (RTT)?'
   answer=dist/100;why='La distancia de ida y vuelta es '+(2*dist)+' km. A 200 km/ms, el RTT de propagación es '+(2*dist)+' / 200 = '+answer+' ms.';src='NETS retardo de propagación'
  }else if(v===2){
   const bw=[10,20,40,50,80,100][int(0,5)],rtt=4*int(1,15)
   q='Una conexión TCP dispone de un ancho de banda de '+bw+' Mbit/s y un RTT de '+rtt+' ms. ¿Cuántos KB decimales (1 KB = 1.000 bytes) corresponden al producto ancho de banda por retardo (BDP)?'
   answer=(bw*rtt)/8;why='En vuelo caben '+bw+' Mbit/s × '+rtt+' ms = '+(bw*rtt)+' kbit. Al dividir entre 8 bits por byte resultan '+answer+' KB decimales.';src='BDP producto de la tasa por el RTT'
  }else if(v===3){
   const mtu=[500,576,620,1000,1400,1500][int(0,5)],max=Math.floor((mtu-20)/8)*8,payload=int(1200,5200)
   q='Un datagrama IPv4 lleva '+payload+' bytes de carga útil (cabecera estándar de 20 bytes) y atraviesa un enlace con MTU de '+mtu+' bytes. Se permite fragmentar (DF = 0), sin opciones. ¿Cuántos datagramas saldrán como mínimo? Cuenta uno si cabe entero.'
   const room=mtu-20
   answer=1+Math.ceil(Math.max(0,payload-room)/max)
   why=payload<=room?'Los '+payload+' bytes de datos y los 20 de cabecera caben en la MTU. Sale un datagrama sin fragmentar.':
    'Cada fragmento salvo el último lleva un múltiplo de 8 bytes de datos, hasta '+max+'. El último admite hasta '+room+'. Con '+(answer-1)+' fragmentos de '+max+' bytes de carga quedan '+(payload-(answer-1)*max)+' para el último. Total, '+answer+'.'
   t='47';src='IP apartado 3.2 · fragmentación'
  }else{
   const cap=int(6,80),stream=[250,400,500,800,1200,1500,2000][int(0,6)]
   q='Un enlace dispone de '+cap+' Mbit/s útiles y cada videollamada consume '+stream+' kbit/s (1 Mbit/s = 1.000 kbit/s). ¿Cuántas videollamadas completas caben a la vez?'
   answer=Math.floor((cap*1000)/stream);why=cap+' Mbit/s equivalen a '+(cap*1000)+' kbit/s. Dividiendo entre '+stream+' kbit/s y tomando la parte entera caben '+answer+' sesiones completas.';src='NETS ancho de banda'
  }
 }else if(kind==='sched'){
  t='24';src='ARCH paginación'
  if(v===0){
   const bits=[24,32,36,48][int(0,3)],k=int(0,5),pg=2**k
   q='Un sistema direccionable por bytes usa direcciones virtuales de '+bits+' bits y páginas de '+pg+' KiB. ¿Cuántos bits se dedican al número de página virtual (VPN)?'
   answer=bits-(10+k);why=pg+' KiB = 2^'+(10+k)+' bytes, así que el desplazamiento consume '+(10+k)+' bits. Restándolos a '+bits+' quedan '+answer+' bits de VPN.'
  }else if(v===1){
   const ram=int(2,32),pg=2**int(1,5)
   q='Una memoria física de '+ram+' MiB se divide en marcos de '+pg+' KiB. ¿Cuántos marcos físicos contiene en total?'
   answer=(ram*1024)/pg;why=ram+' MiB equivalen a '+(ram*1024)+' KiB. Al dividir entre '+pg+' KiB por marco resultan '+answer+' marcos.';src='ARCH memoria virtual'
  }else if(v===2){
   const pg=[2,4,8,16][int(0,3)],pte=[4,8][int(0,1)],space=pg*int(2,16)
   q='Un proceso tiene un espacio virtual de '+space+' MiB con páginas de '+pg+' KiB, y cada entrada de su tabla de páginas ocupa '+pte+' bytes. ¿Cuántos KiB ocupa la tabla de páginas completa de un nivel?'
   answer=(space*pte)/pg;why='Hay ('+space+' × 1.024) / '+pg+' = '+((space*1024)/pg)+' entradas. Multiplicando por '+pte+' bytes y dividiendo entre 1.024 bytes/KiB se obtienen '+answer+' KiB.';src='ARCH tablas de páginas'
  }else if(v===3){
   const qtm=int(2,5),b1=int(qtm+1,3*qtm),b2=int(2,3*qtm),b3=int(2,3*qtm)
   const rem=[b1,b2,b3],done=[0,0,0],trace=[]
   let clk=0
   while(rem.some(x=>x>0))for(let idx=0;idx<3;idx++)if(rem[idx]>0){
    const s=Math.min(qtm,rem[idx])
    trace.push('P'+(idx+1)+'('+clk+'-'+(clk+s)+')')
    clk+=s;rem[idx]-=s
    if(!rem[idx])done[idx]=clk
   }
   q='Tres procesos llegan en t = 0 en orden P1, P2 y P3 con ráfagas de CPU de '+b1+', '+b2+' y '+b3+' ms. Con planificación Round Robin de cuanto '+qtm+' ms (sin coste de cambio de contexto), ¿en qué instante en ms termina P1?'
   answer=done[0];why='Turnos Round Robin: '+trace.join(' → ')+'. P1 finaliza en t = '+done[0]+' ms.';src='OSW planificación Round Robin'
  }else{
   const frames=3,seq=Array.from({length:7},()=>int(1,5)),cache=[],steps=[]
   let faults=0
   for(const pg of seq){
    const ix=cache.indexOf(pg)
    if(ix>=0){cache.splice(ix,1);cache.push(pg);steps.push(pg+'(A)')}
    else{faults++;if(cache.length===frames)cache.shift();cache.push(pg);steps.push(pg+'(F)')}
   }
   q='Con '+frames+' marcos físicos inicialmente vacíos y reemplazo LRU, se accede a esta secuencia de páginas:\\n'+seq.join(', ')+'\\n\\n¿Cuántos fallos de página se producen en total?'
   answer=faults;why='Traza (F = fallo, A = acierto): '+steps.join(', ')+'. Total: '+faults+' fallos.';src='ARCH reemplazo LRU'
  }
 }else if(kind==='sql'){
  t='33';src='PGF agregados'
  const n=int(3,6),values=Array.from({length:n},()=>int(1,7));values.splice(int(0,n),0,null)
  const str=values.map(s=>s===null?'NULL':s).join(', ')
  const fn=['COUNT(*)','COUNT(x)','COUNT(DISTINCT x)','SUM(x)','MAX(x)'][v]
  const valid=values.filter(x=>x!==null)
  q='Una tabla T tiene una única columna entera x y estas filas en orden de presentación\\n'+str+'\\n\\n¿Qué número devuelve SELECT '+fn+' FROM T?'
  answer=[n+1,n,new Set(valid).size,valid.reduce((a,b)=>a+b,0),Math.max(...valid)][v]
  why=['COUNT(*) incluye todas las filas, incluso la que tiene NULL.','COUNT(x) omite el NULL y conserva duplicados.','Elimina NULL y repeticiones. Quedan '+[...new Set(valid)].join(', ')+'.','Suma los valores presentes. NULL no aporta un valor.','Se toma el mayor valor no nulo entre los presentes.'][v]
 }else if(kind==='ai'){
  t='26';src='ML matriz de confusión'
  const a=int(1,9),m=int(2,8),n=int(1,9),other=int(1,9)
  const vp=a*m,fp=(10-a)*m,fn=n*m,vn=other*m
  if(v===0||v===1){
   const field=v?'sensibilidad':'precisión positiva',fpa=v?fn:fp,fna=v?fp:fn
   q='Hay '+vp+' verdaderos positivos, '+fpa+' falsos positivos y '+fna+' falsos negativos. ¿Qué porcentaje entero de '+field+' se obtiene?'
   answer=a*10;why='El denominador es VP + '+(v?'FN':'FP')+'. Divide '+vp+' entre '+10*m+' y multiplica por 100.'
  }else if(v===2){q='Un modelo reconoce '+vp+' positivos y deja escapar '+fn+' positivos reales. ¿Cuántos positivos reales había?';answer=vp+fn;why='Los positivos reales se reparten entre verdaderos positivos y falsos negativos.'}
  else if(v===3){q='El modelo emite '+(vp+fp)+' alertas. Se confirman '+vp+'. ¿Cuántos falsos positivos hay?';answer=fp;why='Resta los verdaderos positivos del total de predicciones positivas.'}
  else{q='Con VP = '+vp+', VN = '+vn+', FP = '+fp+' y FN = '+fn+', ¿cuántas clasificaciones son correctas?';answer=vp+vn;why='Suma los dos tipos de aciertos, verdaderos positivos y verdaderos negativos.'}
 }else if(kind==='sec'){
  t='45';src='GUARD cifrado simétrico'
  if(v===0){
   const n=int(4,24)
   q='Una red de '+n+' servidores usa una única clave simétrica exclusiva por pareja, válida en ambos sentidos. ¿Cuántas claves distintas hacen falta?'
   answer=(n*(n-1))/2;why='En cifrado simétrico por parejas hacen falta n × (n − 1) / 2 claves: '+n+' × '+(n-1)+' / 2 = '+answer+'.'
  }else if(v===1){
   const n=int(5,40)
   q='En un esquema de criptografía asimétrica (clave pública y privada por participante) con '+n+' usuarios que se comunican entre sí, ¿cuántas claves individuales existen en total?'
   answer=2*n;why='Cada participante mantiene un único par de claves, por lo que el total crece linealmente: 2 × '+n+' = '+answer+' claves.';src='RSA claves asimétricas'
  }else if(v===2){
   const bits=[128,160,224,256,384,512][int(0,5)]
   q='Un resumen criptográfico (hash) tiene una longitud de '+bits+' bits. ¿Cuántos caracteres hexadecimales ocupa su representación estándar sin separadores?'
   answer=bits/4;why='Cada dígito hexadecimal codifica 4 bits. Divide '+bits+' entre 4: '+answer+' caracteres.';src='HASH longitud de resumen'
  }else if(v===3){
   const bits=[128,192,256,384,512,1024,2048,4096][int(0,7)]
   q='La secuencia de bits de una clave mide '+bits+' bits. ¿Cuántos bytes completos ocupa en formato binario crudo?'
   answer=bits/8;why='Cada byte contiene 8 bits. Divide '+bits+' entre 8: '+answer+' bytes.';src='BASE64 apartado 4 · octetos de ocho bits'
  }else{
   const k=int(4,14),m=2**k-1
   q='Sobre un vector ordenado de '+m+' elementos, una búsqueda binaria compara la clave con el elemento central y descarta la mitad que no interesa. Cuenta una comparación de tres resultados por iteración. ¿Cuántas realiza como máximo?'
   answer=k;why='La búsqueda binaria realiza como máximo ⌊log₂(n)⌋ + 1 comparaciones. Como '+m+' = 2^'+k+' − 1, el máximo es '+k+'.';t='23';src='SEARCHBIN búsqueda binaria'
  }
 }else if(kind==='web'){
  t='37';src='BASE64 apartado 4'
  if(v===0){
   const bytes=int(4,90)
   q='Se codifican '+bytes+' bytes binarios en Base64 estándar (con relleno = cuando procede y sin saltos de línea). ¿Cuántos caracteres ASCII produce el resultado?'
   answer=4*Math.ceil(bytes/3);why='Base64 agrupa bloques de 3 bytes en 4 caracteres ASCII, rellenando el último bloque si queda incompleto: 4 × ceil('+bytes+' / 3) = '+answer+'.'
  }else if(v===1){
   const w1=['API','SQL','BOE','DNI','RED','XML','TCP','JWT'][int(0,7)]
   const w2=['año','día','redacción','técnico','código','gestión','módulo','sesión'][int(0,7)]
   const euro=int(0,1),str=w1+'-'+w2+(euro?'€':'')
   const chars=[...str],two=chars.filter(c=>c.codePointAt(0)>127&&c.codePointAt(0)<2048).length,three=chars.filter(c=>c.codePointAt(0)>=2048).length,ascii=chars.length-two-three
   q='¿Cuántos bytes ocupa exactamente la cadena «'+str+'» codificada en UTF-8 (letras precompuestas, sin BOM ni salto de línea)?'
   answer=ascii+two*2+three*3;why='En UTF-8 los caracteres ASCII ocupan 1 byte ('+ascii+'), las vocales acentuadas y la ñ de este ejemplo ocupan 2 bytes ('+two+' × 2 = '+(two*2)+')'+(three?' y el símbolo € ocupa 3 bytes':'')+'. Total: '+answer+' bytes.';t='21';src='UTF codificación UTF-8'
  }else if(v===2){
   const r=int(16,255),g=int(16,255),b=int(16,255),ch=int(0,2)
   const hex='#'+[r,g,b].map(x=>x.toString(16).toUpperCase().padStart(2,'0')).join('')
   const cname=['rojo (R)','verde (G)','azul (B)'][ch],val=[r,g,b][ch],pair=hex.slice(1+ch*2,3+ch*2)
   q='En CSS, el color hexadecimal '+hex+' representa tres canales RGB de 8 bits. ¿Qué valor decimal (0 a 255) corresponde al canal '+cname+'?'
   answer=val;why='El canal '+cname+' corresponde al par hexadecimal '+pair+': '+Math.floor(val/16)+' × 16 + '+(val%16)+' = '+val+'.';src='CSSRGB apartado 5.2'
  }else if(v===3){
   const w=[256,512,640,1024,1280][int(0,4)],h=[128,256,384,512,768][int(0,4)],bpp=[8,16,24,32][int(0,3)]
   q='Un mapa de píxeles sin compresión, paleta, relleno ni cabecera mide '+w+' × '+h+' píxeles con una profundidad de color de '+bpp+' bits por píxel. ¿Cuántos KiB ocupa exactamente (1 KiB = 1.024 bytes)?'
   answer=(w*h*(bpp/8))/1024;why='Son '+(w*h)+' píxeles × '+(bpp/8)+' bytes/píxel = '+(w*h*(bpp/8))+' bytes. Dividiendo entre 1.024 bytes/KiB resultan '+answer+' KiB.';t='22';src='IMAGE imagen sin compresión'
  }else{
   const id=int(10,9999),ok=int(0,1)?'true':'false',code=['OK','NO','ERR','RUN','FIN'][int(0,4)]
   const payload='{"id":'+id+',"ok":'+ok+',"st":"'+code+'"}'
   q='Una API responde a un GET con 200 y este cuerpo JSON sin comprimir en ASCII sin espacios ni salto de línea final:\\n'+payload+'\\n\\n¿Qué valor entero corresponde a la cabecera Content-Length (en bytes)?'
   answer=payload.length;why='En ASCII cada carácter (incluidas llaves, comillas, comas y dos puntos) ocupa 1 byte. La cadena tiene '+answer+' caracteres, luego Content-Length es '+answer+'.';src='HTTP apartado 8.6 · Content-Length'
  }
 }else{
  t='32';src='PY control del flujo'
  const a=int(2,7),n=int(3,7),step=int(2,5)
  const code=[
   's = '+a+'\nfor i in range('+n+'):\n    s += i',
   's = 0\nfor i in range(1, '+n+'):\n    s += '+step,
   's = '+a+'\nfor i in range('+n+'):\n    if i % 2 == 0:\n        s += 1',
   's = '+a+'\nwhile s < '+(a+n)+':\n    s += '+step,
   's = 0\nfor i in range('+n+'):\n    for j in range('+a+'):\n        s += 1'
  ][v]
  q='¿Qué valor final tiene s en este fragmento de Python?\\n\\n'+code
  answer=[a+n*(n-1)/2,(n-1)*step,a+Math.ceil(n/2),a+Math.ceil(n/step)*step,n*a][v]
  why=['range excluye el límite superior. Suma a '+a+' los enteros de 0 a '+(n-1)+'.','Hay '+(n-1)+' iteraciones y cada una suma '+step+'.','El cero es par. En ese rango entran '+Math.ceil(n/2)+' valores pares.','Se detiene en el primer valor mayor o igual que '+(a+n)+', con saltos de '+step+'.','El bucle interior recorre '+a+' valores por cada una de las '+n+' vueltas del exterior.'][v]
 }
 return {q:q.replaceAll('\\n','\n'),answer,why,t,src,kind}
}
