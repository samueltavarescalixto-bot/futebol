import {newMatch,advance,dispatch} from '../game/dominion.js'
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

 if(op==='join')await db.prepare('UPDATE atlas SET guest=?,state=?,version=version+1,updated=? WHERE code=? AND guest IS NULL AND host<>? AND updated>=?').bind(key,JSON.stringify(newMatch(now+3500)),now,code,key,expiry).run()
 for(let attempt=0;attempt<6;attempt++){
 const row=await read()
 if(!row)return error('Sala encerrada ou código incorreto.')
 const me=key===row.host?0:key===row.guest?1:-1
 if(me<0)return error('Sala cheia. Já existem dois jogadores.')
 if(op==='cancel'&&me===0&&!row.guest){
 await db.prepare('DELETE FROM atlas WHERE code=? AND guest IS NULL').bind(code).run()
 return send({closed:true})
 }
 let state=JSON.parse(row.state)
 if(state.edition!==5)return error('Versão anterior. Crie outra sala.')
 const time=Date.now()
 let dirty=!!row.guest&&time-row.updated>60000
 if(row.guest){
 advance(state,time)
 if(data.round===state.round){
 if(op==='leave'&&state.won===-1){
 state.won=1-me;state.reason='Desistência';dirty=true
 }
 if(op==='again'&&state.won!==-1&&!state.votes[me]){
 state.votes[me]=true
 if(state.votes.every(Boolean))state=newMatch(time+3500,state.round+1)
 dirty=true
 }
 if(op==='play'&&state.won===-1&&action&&typeof action.id==='string'&&/^[a-f0-9]{16}$/.test(action.id)&&!state.ids[me].includes(action.id)){
 if(dispatch(state,me,action.from,action.to)){
 state.ids[me].push(action.id)
 if(state.ids[me].length>20)state.ids[me].shift()
 dirty=true
 }
 }
 }
 }
 if(dirty){
 const r=await db.prepare('UPDATE atlas SET version=version+1,state=?,updated=? WHERE code=? AND version=?').bind(JSON.stringify(state),time,code,row.version).run()
 if(!r.meta.changes)continue
 }
 return send({code,me,ready:!!row.guest,state,time})
 }
 return send({retry:true})
}

