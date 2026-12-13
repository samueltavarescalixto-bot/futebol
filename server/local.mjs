import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import * as atlas from './atlas.ts'
import * as nova from './nova.ts'
import * as duelo from './duelo.ts'
const sql=new DatabaseSync('dupla.sqlite')
for(const name of ['0001_duels','0002_nova','0003_atlas']){
 const schema=readFileSync(new URL('./'+name+'.sql',import.meta.url),'utf8')
 sql.exec(schema.replace('CREATE TABLE ','CREATE TABLE IF NOT EXISTS '))
}
const db={
 prepare(query){
 const statement=sql.prepare(query)
 return {bind(...params){return {
 first:()=>statement.get(...params),
 run:()=>({meta:statement.run(...params)})
 }}}
 },
 batch:items=>items.map(s=>s.run())
}
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',woff2:'font/woff2',jpg:'image/jpeg',svg:'image/svg+xml',txt:'text/plain'}
const port=Number(process.env.PORT||4180)
createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://127.0.0.1:'+port)
 const api=url.pathname==='/api/atlas'?atlas:url.pathname==='/api/nova'?nova:url.pathname==='/api/duelo'?duelo:null
 if(api&&['POST','OPTIONS'].includes(req.method)){
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>8192){res.writeHead(413);res.end();return}}
 const response=req.method==='POST'?await api.POST(new Request(url,{method:'POST',body:raw}),db):api.OPTIONS()
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return
 }
 const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
 const ext=file.split('.').pop()
 if(!/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)||!Object.hasOwn(types,ext))throw Error()
 const body=readFileSync(new URL('../docs/'+file,import.meta.url))
 res.writeHead(200,{'Content-Type':types[ext]});res.end(body)
 }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))

