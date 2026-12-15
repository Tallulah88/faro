// Comprobación independiente de cálculos relacionales en SQL común.
// No simula la concurrencia ni pretende certificar la sintaxis propia de cada motor.
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { content } from '../scripts/datos.mjs'
const D=content()
const getQ=id=>D.bank.find(x=>x.id===id)
const solution=id=>getQ(id).a[0]
const values=(db,s)=>db.prepare(s).all().map(row=>Object.values(row))
test('Ediciones · resolver las versiones que se pueden servir y reconstruir descargas',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec("CREATE TABLE Edicion(doc INTEGER,rev INTEGER,estado TEXT,kib INTEGER,PRIMARY KEY(doc,rev)); CREATE TABLE Descarga(doc INTEGER,rev INTEGER,dia INTEGER,FOREIGN KEY(doc,rev) REFERENCES Edicion(doc,rev));")
 for(const line of D.cases['3c'].context.split('\n')){
   if(/^\d\d \d [PB] /.test(line))db.prepare('INSERT INTO Edicion VALUES(?,?,?,?)').run(...line.split(' '))
   if(/^\d\d \d \d$/.test(line))db.prepare('INSERT INTO Descarga VALUES(?,?,?)').run(...line.split(' '))
 }
 const selected='SELECT doc, MAX(rev) AS rev FROM Edicion WHERE estado=\'P\' GROUP BY doc ORDER BY doc'
 assert.equal(values(db,selected).map(r=>'('+r.join(',')+')').join(', '),solution('p3c-2'))
 assert.equal(String(values(db,'SELECT count(*) FROM Edicion JOIN Descarga USING(doc) WHERE doc=10')[0][0]),solution('p3c-4'))
 assert.equal(String(values(db,'SELECT sum(kib) FROM Edicion JOIN Descarga USING(doc,rev)')[0][0]),solution('p3c-5'))
 const sizes=values(db,'SELECT kib FROM Edicion JOIN ('+selected+') USING(doc,rev) ORDER BY doc').flat()
 assert.equal(sizes.reduce((a,b)=>a+b*1024,0),Number(solution('p3c-6').replaceAll('.','')))
 assert.equal(sizes.reduce((a,b)=>a+Math.ceil(b/16),0),Number(solution('p3c-7')))
 db.close()
})
const sql=id=>getQ(id).q.split('\n').slice(1).join('\n')
test('Agenda · datos iniciales, índice parcial, agregados, nulos, ventanas y subconsultas',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(`CREATE TABLE Oficina(cod TEXT PRIMARY KEY, nombre TEXT);
 CREATE TABLE Cita(id INTEGER PRIMARY KEY,oficina TEXT NOT NULL REFERENCES Oficina(cod),inicio TEXT,persona INTEGER,estado TEXT);
 INSERT INTO Oficina VALUES ('A','Norte'),('B','Sur'),('C','Este');`)
 const rows=D.cases['3a'].context.split('\n').filter(l=>/^\d{3} /.test(l))
 assert.equal(rows.length,5)
 for(const line of rows)db.prepare('INSERT INTO Cita VALUES(?,?,?,?,?)').run(...line.split(' '))
 const counts=values(db,sql('p3a-3'))
 const format=rs=>rs.map(r=>'('+r.join(',')+')').join(', ')
 assert.equal(format(counts),solution('p3a-3'))
 const moved=sql('p3a-3').replace(' AND ',' WHERE ')
 assert.deepEqual(values(db,moved),counts.slice(0,2))
 assert.equal(solution('p3a-4'),'Se pierde la fila de C')
 assert.deepEqual(values(db,sql('p3a-14')),[['C']])
 assert.equal(solution('p3a-14'),'Solo C')
 assert.equal(values(db,'SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY oficina ORDER BY inicio DESC, id DESC) rn FROM Cita) WHERE rn=1 ORDER BY id').flat().join(' y '),solution('p3a-17'))
 assert.equal(String(values(db,"SELECT COUNT(DISTINCT persona) FROM Cita WHERE oficina='A' AND estado='V'")[0][0]),solution('p3a-21'))
 db.exec(solution('p3a-2'))
 db.exec("INSERT INTO Cita VALUES(106,'A','09:00',17,'X'),(107,'A','09:00',18,'X')")
 assert.throws(()=>db.exec("INSERT INTO Cita VALUES(108,'A','09:00',17,'V')"),/UNIQUE/)
 db.close()
})
test('Expedientes · grano, cardinalidades, medias sin nulos y desempate',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(`CREATE TABLE Exp(id INTEGER PRIMARY KEY,depto TEXT,importe NUMERIC);
 CREATE TABLE Paso(exp_id INTEGER NOT NULL REFERENCES Exp(id),sec INTEGER CHECK(sec>0),fase TEXT,PRIMARY KEY(exp_id,sec));`)
 for(const line of D.cases['3b'].context.split('\n')){
   if(/^\d [NS] /.test(line))db.prepare('INSERT INTO Exp VALUES(?,?,?)').run(...line.split(' ').map(it=>it==='NULL'?null:it))
   if(/^\d \d /.test(line))db.prepare('INSERT INTO Paso VALUES(?,?,?)').run(...line.split(' '))
 }
 assert.throws(()=>db.exec("INSERT INTO Paso VALUES(3,2,'FIN')"),/UNIQUE/)
 assert.deepEqual(values(db,`SELECT exp_id,fase FROM (SELECT exp_id,fase,${solution('p3b-2')} rn FROM Paso) WHERE rn=1 ORDER BY exp_id`),[[1,'FIN'],[2,'ALTA'],[3,'ESTUDIO'],[4,'FIN']])
 assert.deepEqual(values(db,"SELECT id FROM Exp WHERE NOT EXISTS(SELECT 1 FROM Paso WHERE exp_id=Exp.id AND fase='FIN') ORDER BY id").flat(),[2,3,5])
 assert.equal(solution('p3b-3'),'2, 3 y 5')
 assert.equal(String(values(db,"SELECT AVG(importe) FROM Exp WHERE depto='S'")[0][0]),solution('p3b-4'))
 assert.equal(String(values(db,"SELECT SUM(e.importe) FROM Exp e JOIN Paso p ON p.exp_id=e.id")[0][0]),solution('p3b-5'))
 assert.equal(values(db,'SELECT id FROM Exp ORDER BY importe DESC NULLS LAST, id ASC LIMIT 2').flat().join(' y '),solution('p3b-21'))
 db.close()
})
test('Becas · LEFT JOIN con COALESCE, HAVING, AVG con NULL, NOT EXISTS, ventanas y métricas',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(`CREATE TABLE Linea(cod TEXT PRIMARY KEY, presupuesto INTEGER);
 CREATE TABLE Solicitud(id INTEGER PRIMARY KEY, linea TEXT NOT NULL REFERENCES Linea(cod), solicitante INTEGER, importe INTEGER, estado TEXT);`)
 for(const line of D.cases['3d'].context.split('\n')){
  if(/^L\d /.test(line))db.prepare('INSERT INTO Linea VALUES(?,?)').run(...line.split(' '))
  if(/^20\d /.test(line))db.prepare('INSERT INTO Solicitud VALUES(?,?,?,?,?)').run(...line.split(' ').map(v=>v==='NULL'?null:v))
 }
 const format=rs=>rs.map(r=>'('+r.join(',')+')').join(', ')
 assert.equal(format(values(db,sql('p3d-1'))),solution('p3d-1'))
 assert.deepEqual(values(db,sql('p3d-2')),[['L1']])
 assert.equal(solution('p3d-2'),'Solo L1')
 assert.equal(String(values(db,"SELECT AVG(importe) FROM Solicitud WHERE linea='L2'")[0][0]),solution('p3d-3'))
 assert.deepEqual(values(db,sql('p3d-4')),[['L3']])
 assert.equal(solution('p3d-4'),'Solo L3')
 assert.equal(30*100/50+' %',solution('p3d-8'))
 assert.equal(4*1024/512,Number(solution('p3d-9')))
 const arr=[400,300,200,150]
 let sum=0
 for(let i=0;i<arr.length;i++){if(i===2)continue;if(arr[i]>=300)sum+=arr[i]}
 assert.equal(String(sum),solution('p3d-13'))
 const total=[[201,'L1',400,850],[202,'L1',300,850],[204,'L2',500,500],[206,'L1',150,850]]
 const results=getQ('p3d-22').a.map(s=>values(db,s+' ORDER BY id'))
 assert.deepEqual(results[0],total)
 // Datos por id, acumulado y suma global. Las tres consultas son válidas y tienen cuatro filas.
 assert.deepEqual(results.slice(1).map(rs=>rs.map(r=>r[3])),[[400,300,500,150],[400,700,500,850],[1350,1350,1350,1350]])
 for(const rs of results.slice(1))assert.notDeepEqual(rs,total)
 assert.equal(30*100/(30+10)+' %',solution('p3d-24'))
 db.close()
})
test('Sede electrónica · LEFT JOIN con plazo, HAVING, COUNT con NULL, DISTINCT, WebRTC, ML y JS',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(`CREATE TABLE Tramite(cod TEXT PRIMARY KEY, canal TEXT, plazo_dias INTEGER);
 CREATE TABLE Registro(id INTEGER PRIMARY KEY, tramite TEXT NOT NULL REFERENCES Tramite(cod), sede TEXT, dias INTEGER, estado TEXT);`)
 for(const line of D.cases['3e'].context.split('\n')){
  if(/^T\d /.test(line))db.prepare('INSERT INTO Tramite VALUES(?,?,?)').run(...line.split(' '))
  if(/^30\d /.test(line))db.prepare('INSERT INTO Registro VALUES(?,?,?,?,?)').run(...line.split(' ').map(v=>v==='NULL'?null:v))
 }
 const format=rs=>rs.map(r=>'('+r.join(',')+')').join(', ')
 assert.equal(format(values(db,sql('p3e-1'))),solution('p3e-1'))
 assert.deepEqual(values(db,sql('p3e-2')),[['BCN']])
 assert.equal(solution('p3e-2'),'Solo BCN')
 assert.equal(values(db,"SELECT COUNT(*), COUNT(dias) FROM Registro WHERE tramite='T1'")[0].join(' y '),solution('p3e-3'))
 assert.equal(values(db,sql('p3e-4')).flat().join(' y '),solution('p3e-4'))
 assert.equal(45*1000/1500,Number(solution('p3e-14')))
 assert.equal(`${72*100/(72+18)} % y ${72*100/(72+28)} %`,solution('p3e-16'))
 assert.equal(String([8,12,14,4,6,9].filter(x=>x>=8&&x<=12).reduce((a,b)=>a+b,0)),solution('p3e-19'))
 assert.equal(String(values(db,"SELECT COUNT(DISTINCT sede) FROM Registro WHERE estado='RES' AND dias < 10")[0][0]),solution('p3e-21'))
 db.close()
})
test('Asistente IA · LEFT JOIN, CTE WITH, ROW_NUMBER, NOT EXISTS, COALESCE, control de versión, HAVING, UTF-8, F1 y Python',()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(`CREATE TABLE Modelo(id TEXT PRIMARY KEY, version TEXT, umbral REAL);
 CREATE TABLE Prediccion(id INTEGER PRIMARY KEY, modelo TEXT NOT NULL REFERENCES Modelo(id), area TEXT, latencia_ms INTEGER, revisada TEXT, acierto INTEGER);`)
 for(const line of D.cases['3f'].context.split('\n')){
  if(/^M\d /.test(line))db.prepare('INSERT INTO Modelo VALUES(?,?,?)').run(...line.split(' '))
  if(/^40\d /.test(line))db.prepare('INSERT INTO Prediccion VALUES(?,?,?,?,?,?)').run(...line.split(' ').map(v=>v==='NULL'?null:v))
 }
 const format=rs=>rs.map(r=>'('+r.join(',')+')').join(', ')
 assert.equal(format(values(db,sql('p3f-1'))),solution('p3f-1'))
 assert.deepEqual(values(db,sql('p3f-2')),[['FIS']])
 assert.equal(solution('p3f-2'),'Solo FIS')
 assert.equal(values(db,sql('p3f-3')).flat().join(' y '),solution('p3f-3'))
 assert.deepEqual(values(db,sql('p3f-4')),[['M3']])
 assert.equal(solution('p3f-4'),'Solo M3')
 assert.equal(values(db,sql('p3f-5'))[0].join(' y '),solution('p3f-5'))
 const context=D.cases['3f'].context
 const [vp,fp,fn]=['VP','FP','FN'].map(name=>Number(context.match(new RegExp(name+' = ([0-9]+)'))[1]))
 const prec=vp/(vp+fp),rec=vp/(vp+fn),f1=2/(1/prec+1/rec)
 assert.notEqual(prec,rec)
 const percent=n=>Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(100*n)+' %'
 assert.equal(`${percent(prec)} y ${percent(f1)}`,solution('p3f-6'))
 assert.notEqual(percent(f1),percent((prec+rec)/2))
 // Simula el predicado de versión tras la primera actualización. No emula aislamiento PostgreSQL.
 db.exec('ALTER TABLE Prediccion ADD COLUMN version INTEGER NOT NULL DEFAULT 7')
 const upd=cond=>db.prepare('UPDATE Prediccion SET version=version+1 '+cond).run().changes
 assert.equal(upd(solution('p3f-10')),1)
 for(const cond of getQ('p3f-10').a){
  db.exec('SAVEPOINT probar')
  assert.equal(upd(cond),Number(cond!==solution('p3f-10')))
  db.exec('ROLLBACK TO probar; RELEASE probar')
 }
 assert.equal(values(db,'SELECT DISTINCT m.id FROM Modelo m JOIN Prediccion p ON p.modelo=m.id ORDER BY m.id').flat().join(' y '),solution('p3f-14'))
 assert.equal(Buffer.byteLength('tramite-año€','utf8')+' bytes',solution('p3f-8'))
 assert.equal(String(Math.floor(Math.log2(1023))+1),solution('p3f-9'))
 assert.equal(String([120,180,240,90,150,300,110].filter(x=>x<=150).length),solution('p3f-12'))
 assert.deepEqual(values(db,sql('p3f-21')),[['M1']])
 assert.equal(solution('p3f-21'),'Solo M1')
 assert.deepEqual(JSON.parse(solution('p3f-23')),{modelo:'M2',umbral:values(db,"SELECT umbral FROM Modelo WHERE id='M2'")[0][0]})
 assert.deepEqual(getQ('p3f-23').a.map(x=>{try{JSON.parse(x);return true}catch{return false}}),[true,false,false,false])
 db.close()
})
