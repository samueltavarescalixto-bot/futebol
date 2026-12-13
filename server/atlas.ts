import {newMatch,act} from '../game/dominion.js'
const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS'}
export function OPTIONS(){return new Response(null,{headers,status:204})}
const send=(data:object)=>Response.json(data,{headers})
const error=(msg:string)=>send({error:msg})
export async function POST(req:Request,db:any){
 const data=await req.json().catch(()=>null) as any
 if(!data||typeof data.key!=='string'||!/^[a-f0-9]{32}$/.test(data.key))return error('Dados inválidos.')
 const {action,key,op}=data,now=Date.now(),expiry=now-86400000
 let code=String(data.code||'')
 if(op==='create'){
 code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
 await db.batch([db.prepare('DELETE FROM atlas WHERE updated<?').bind(expiry),db.prepare('INSERT INTO atlas (code,host,state,updated) VALUES(?,?,?,?)').bind(code,key,JSON.stringify(newMatch()),now)])
 }
 if(!/^[A-Z2-9]{6}$/.test(code))return error('Confira o código de seis caracteres.')
 const read=()=>db.prepare('SELECT * FROM atlas WHERE code=? AND updated>=?').bind(code,expiry).first()
 if(op==='join')await db.prepare('UPDATE atlas SET guest=?,version=version+1,updated=? WHERE code=? AND guest IS NULL AND host<>? AND updated>=?').bind(key,now,code,key,expiry).run()
 let row=await read()
 if(!row)return error('Sala encerrada ou código incorreto.')
 const me=key===row.host?0:key===row.guest?1:-1
 if(me<0)return error('Sala cheia. Já existem dois comandantes.')
 if(op==='cancel'&&me===0&&!row.guest){
 await db.prepare('DELETE FROM atlas WHERE code=? AND guest IS NULL').bind(code).run()
 return send({closed:true})
 }
 if(op==='poll'&&data.version===row.version)return send({unchanged:true})
 if(row.guest&&data.version===row.version&&['play','again'].includes(op)){
 let state=JSON.parse(row.state)
 if(op==='again'){
 if(state.won===-1)return error('Partida em andamento.')
 state.votes??=[false,false];state.votes[me]=true
 if(state.votes.every(Boolean))state=newMatch(1-state.first)
 }else{
 if(state.turn!==me)return error('Aguarde seu turno.')
 if(!action||typeof action!=='object')return error('Ordem inválida.')
 const {kind,from,to,num,branch}=action
 if([from,to,num,branch].some(n=>n!=null&&!Number.isInteger(n)))return error('Ordem inválida.')
 const msg=act(state,{kind,from,to,num,branch})
 if(msg)return error(msg)
 }
 await db.prepare('UPDATE atlas SET version=version+1,state=?,updated=? WHERE code=? AND version=?').bind(JSON.stringify(state),now,code,data.version).run()
 row=await read()
 if(!row)return error('Sala encerrada.')
 }
 return send({code,me,ready:!!row.guest,version:row.version,state:JSON.parse(row.state)})
}

