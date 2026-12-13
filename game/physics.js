export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const names=['Faltas','Pênaltis','Cabeceios','Misto','Goleiro']
export const kind=n=>Math.floor(n/10)
export function stage(mode,round,seed=0){
 const type=mode<3?mode:[0,1,2,0,1][round%5]
 return type*10+(round+seed)%5
}
export function setup(n){
 const type=kind(n)
 const [d,w,k,b,j]=[[18,-.87,.67,0,.14],[20,.85,-.55,3.1,.32],[17,-.05,-.8,-2,.22],[21,-.72,.82,-3.6,.36],[19,.29,-.28,1.4,.31]][n%5]
 if(type===1)return {d:11,w:0,k:0,b:0,j:0}
 if(type===2)return {d:[8,9,8.5,9.3,8][n%5],b:[0,-1.2,.8,1.6,-.6][n%5],k:k*.4,j:0,w:0}
 return {d,w,k,b,j}
}
export const speed=(n,p)=>kind(n)===2?8.2+p*.131:12.5+p*.196
export const lift=(n,p)=>(p-70)*[.015,.011,.013][kind(n)]
export function curve(n,s,t){
 const {d,b}=setup(n), type=kind(n),bend=4*t*(1-t), secs=d/speed(n,s.p)
 const curv=[2.32,.58,.29][type]*s.c
 return [b*(1-t)+s.x*t+curv*bend,(type===2?2.17:.14)*(1-t)+(s.y+lift(n,s.p))*t+(type===0?7.65:4.9)*secs*secs*bend/4,d*(1-t)]
}
export function precision(n,p,level){
 return clamp(([.225,.165,.112][level]-(p-60)*.0011)*(kind(n)===2?.87:1),.048,.2)
}
export function strike(n,input,level=1){
 const {p,c,x,y}=input,delay=clamp(input.delay,-1,1)
 const miss=Math.max(0,Math.abs(delay)-precision(n,p,level)*2)
 const bias=Math.sign(delay)*miss**1.38*(.72+p/125+Math.abs(c)*.28)
 return {p,c,x:x+bias*1.64,y:y+bias*(delay>0?1.14:.91),delay,whiff:kind(n)===2&&Math.abs(delay)>.72}
}
export function bot(n,s,level,r=Math.random){
 const [x,y]=curve(n,s,1),{k,d}=setup(n)
 // Travel after the first reaction. A penalty forces an early commitment.
 const flight=d/speed(n,s.p),type=kind(n),reaction=[.34,.29,.22][level]
 const read=type===1?r()<[.42,.51,.61][level]:r()<[.72,.84,.93][level]
 const anticipation=type===1?.36:type===2?.232:0
 const reach=clamp(.18+(type!==0?.17:0)+Math.max(0,flight-reaction+anticipation)*[2.8,3.14,3.6][level],.24,2.88)
 const noise=[.92,.62,.33][level]
 const target=(read?1:-1)*(x-k)+s.c*(type===0?1.18:.34)+(r()-.5)*noise
 const high=clamp(1.08+(y-1.08)*(type===1?.43:.74)+(r()-.5)*noise,.4,1.95)
 return {x:k+clamp(target,-reach,reach),y:high,late:false}
}
export function computerShot(n,level){
 for(let i=0;i<22;i++){
 const p=49+Math.random()*24+level*9,x=(Math.random()<.5?-1:1)*(.32+Math.random()*2.92)
 const move={x,y:.28+Math.random()*1.9-lift(n,p),p,c:Math.random()*1.6-.8,delay:0}
 if(shot(n,move,{late:true,x:0,y:0}).result==='GOL!')return move
 }
 return {x:2.75,y:1.5,p:75,c:1,delay:0}
}
export function shot(n,s,guard=s.guard){
 const {d,w,k,b,j}=setup(n)
 const t=8.5/d,[u,v]=curve(n,s,t),[x,y]=curve(n,s,1)
 // Test the ball against each jumping player, leaving gaps between heads.
 const stop=kind(n)===0&&[0,1,2,3].some(i=>{
 const dx=Math.abs(u-w-b*(1-t)-(i-1.5)*.595),dy=v-j
 return Math.hypot(dx,dy-1.68)<.247 ||
   Math.hypot(Math.max(0,dx-.235),Math.max(0,.65-dy,dy-1.42))<.14 ||
   (Math.abs(dx-.156)<.196&&dy>.01&&dy<.85)
 })
 const defend=guard||{x:k,y:1,late:true}
 const dive=defend.late?0:clamp(defend.x-k,-3.35,3.35),high=defend.late?1:defend.y
 const reach=1.12-(s.p-50)*.0055
 const dist=Math.hypot((x-k-dive)/reach,(y-high)/.89)
 const caught=!defend.late&&dist<.50&&s.p<80
 let end=1,result='GOL!'
 if(s.whiff)result='FUROU!'
 else if(stop){end=t;result='NA BARREIRA'}
 else if(y<.04)result='SEM FORÇA'
 else if(Math.abs(x)<=3.83&&y<=2.61&&(Math.abs(Math.abs(x)-3.66)<.16||Math.abs(y-2.44)<.16))result='NA TRAVE!'
 else if(Math.abs(x)>3.66||y>2.44)result='PRA FORA'
 else if((!defend.late&&dist<1)||(Math.abs(x-k)<.34&&y<1.77&&Math.abs(dive)<.55))result=caught?'AGARROU!':'DEFESA!'
 return {end,result,dive,high,time:d/speed(n,s.p)}
}
export function resolve(n,s,guard){
 const {result}=shot(n,s,guard)
 return {...s,guard,n,result,goal:result==='GOL!'}
}




