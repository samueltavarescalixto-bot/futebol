
import {stage,strike,resolve,setup} from '../game/physics.js'
type Row={code:string,host:string,guest:string|null,state:string,version:number,updated:number}
const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS'}
export function OPTIONS(){return new Response(null,{headers,status:204})}
const send=(data:object)=>Response.json(data,{headers})
const error=(msg:string)=>send({error:msg})
const valid=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b
export async function POST(req:Request,db:any){
 
 const data=await req.json().catch(()=>null) as any
 if(!data||typeof data.key!=='string'||!/^[a-f0-9]{32}$/.test(data.key))return error('Dados inválidos.')
 const {act,key,s,guard}=data,now=Date.now(),expiry=now-3600000
 let code=String(data.code||'')
 if(act==='create'){
  code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
  const state=JSON.stringify({mode:[0,1,2,3].includes(data.mode)?data.mode:3,seed:crypto.getRandomValues(new Uint8Array(1))[0]%5,moves:[],pending:null})
  await db.batch([db.prepare('DELETE FROM duels WHERE updated<?').bind(expiry),db.prepare('INSERT INTO duels (code,host,state,updated) VALUES(?,?,?,?)').bind(code,key,state,now)])
 }
 if(!/^[A-Z2-9]{6}$/.test(code))return error('Confira o código da sala.')
 const read=()=>db.prepare('SELECT * FROM duels WHERE code=? AND updated>=?').bind(code,expiry).first()
 if(act==='join')await db.prepare('UPDATE duels SET guest=?,updated=? WHERE code=? AND guest IS NULL AND host<>? AND updated>=?').bind(key,now,code,key,expiry).run()
 let row=await read()
 if(!row)return error('Sala encerrada ou código incorreto.')
 const me=key===row.host?0:key===row.guest?1:-1
 if(me<0)return error('Esta sala já tem dois jogadores.')
 if(act==='leave'){
  await db.prepare('DELETE FROM duels WHERE code=?').bind(code).run()
  return send({ok:true})
 }
 let state=JSON.parse(row.state)
 const rev=state.moves.length, attacking=me===rev%2, n=stage(state.mode,Math.floor(rev/2),state.seed)
 let changed=false
 if(row.guest&&rev<10){
  if(state.pending&&now>=state.pending.deadline){
   state.moves.push(resolve(n,state.pending.move,{x:setup(n).k,y:1,late:true}))
   state.pending=null;changed=true
  }else if(data.rev===rev){
   if(act==='kick'&&attacking&&!state.pending){
    if(!s||!valid(s.x,-5,5)||!valid(s.y,0,3.5)||!valid(s.c,-1,1)||!valid(s.p,10,100)||!valid(s.delay,-1,1))return error('Chute inválido.')
    state.pending={move:strike(n,s,1),deadline:now+45000}
    changed=true
   }else if(act==='save'&&!attacking&&state.pending){
    if(!guard||!valid(guard.x,-3.65,3.65)||!valid(guard.y,0,2.44))return error('Defesa inválida.')
    state.moves.push(resolve(n,state.pending.move,{x:guard.x,y:guard.y,late:!!guard.late}))
    state.pending=null;changed=true
   }
  }
 }
 if(changed){
  await db.prepare('UPDATE duels SET version=version+1,state=?,updated=? WHERE code=? AND version=?').bind(JSON.stringify(state),now,code,row.version).run()
  row=await read()
  if(!row)return error('Sala encerrada.')
  state=JSON.parse(row.state)
 }
 return send({code,me,ready:!!row.guest,version:row.version,...state,remaining:state.pending?Math.max(0,state.pending.deadline-Date.now()):0})
}

