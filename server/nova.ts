
import {arena,order,step} from '../game/arena.js'
type Row={code:string,host:string,guest:string|null,state:string,version:number,updated:number,a:number,b:number}
const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS'}
export function OPTIONS(){return new Response(null,{headers,status:204})}
const send=(data:object)=>Response.json(data,{headers})
const error=(msg:string)=>send({error:msg})
export async function POST(req:Request,db:any){
 
 const data=await req.json().catch(()=>null) as any
 if(!data||typeof data.key!=='string'||!/^[a-f0-9]{32}$/.test(data.key))return error('Dados inválidos.')
 const {act,key,action}=data, start=Date.now(),expiry=start-3600000
 let code=String(data.code||'')
 if(act==='create'){
  code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
  await db.batch([db.prepare('DELETE FROM nova WHERE updated<?').bind(expiry),db.prepare('INSERT INTO nova (code,host,state,updated,a,b) VALUES(?,?,?,?,?,?)').bind(code,key,JSON.stringify(arena()),start,start,start)])
 }
 if(!/^[A-Z2-9]{6}$/.test(code))return error('Confira o código da sala.')
 if(act==='join')await db.prepare('UPDATE nova SET guest=?,b=?,version=version+1 WHERE code=? AND guest IS NULL AND host<>? AND updated>=?').bind(key,start,code,key,expiry).run()
 for(let attempt=0;attempt<4;attempt++){
 const r=await db.prepare('SELECT * FROM nova WHERE code=? AND updated>=?').bind(code,expiry).first()
 if(!r)return error('Sala encerrada ou código incorreto.')
 const me=key===r.host?0:key===r.guest?1:-1
 if(me<0)return error('Esta sala já tem dois jogadores.')
 if(act==='leave'){
 await db.prepare('DELETE FROM nova WHERE code=?').bind(code).run()
 return send({ok:true})
 }
 const state=JSON.parse(r.state),now=Date.now()
 if(state.edition!==3)return error('Versão anterior. Crie uma nova sala.')
 const lag=now-(me?r.a:r.b)
 if(!r.guest||state.phase==='done')return send({state,code,me,joined:!!r.guest})
 if(lag<4000)step(state,Math.min(1.25,Math.max(0,now-r.updated)/1000))
 order(state,me,action)
 const changed=await db.prepare('UPDATE nova SET version=version+1,state=?,updated=?,a=?,b=? WHERE code=? AND version=?').bind(JSON.stringify(state),now,me?r.a:now,me?now:r.b,code,r.version).run()
 if(changed.meta.changes)return send({state,code,me,joined:true,paused:lag>=4000,lag})
 }
 return send({retry:true})
}


