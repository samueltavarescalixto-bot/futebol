// Deterministic arena shared by the server and both renderers.
export const guns=[
 {name:'Pulso',desc:'Rajada contínua',power:13,rate:.235,speed:490,r:7,spread:[0]},
 {name:'Trinca',desc:'Três faíscas em leque',power:10,rate:.59,speed:398,r:7,spread:[-.22,0,.22]},
 {name:'Órbita',desc:'Ricochete nas paredes',power:19,rate:.46,speed:410,r:11,spread:[0],bounce:2},
 {name:'Cometa',desc:'Impacto e explosão',power:32,rate:.82,speed:455,r:14,spread:[0],splash:true}
]
export const upgrades=[
 ['Carga','+15% de impacto'],['Blindagem','+25 de armadura'],['Barreira','+20 de escudo'],['Turbina','+12% de velocidade']
]
export const colors=['#28ecff','#ff487e']
export const bounds=800
export function terrain(round){
 return [
 [135,134,150,54],[515,612,150,54],[515,134,150,54],[135,612,150,54],
 [174,315,55,170],[571,315,55,170],
 ...(round%2?[[335,246,130,48],[335,506,130,48]]:[[347,347,106,106]])
 ]
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const unit=v=>Number.isFinite(v)?clamp(v,-1,1):0
const fresh=()=>({x:0,y:0,ax:0,ay:0,fire:false,shield:false})
function fighter(i){
 return {x:i?710:90,y:400,a:i?Math.PI:0,life:100,armor:25,shield:65,credits:3,gun:0,mods:[0,0,0,0],wins:0,ready:false,cd:0,input:fresh(),active:false,hit:0}
}
export function arena(){
 return {round:0,phase:'shop',time:0,players:[fighter(0),fighter(1)],balls:[],winner:-1,tick:0,effects:[],serial:0}
}
export function order(g,i,action){
 const p=g.players[i]
 if(!action||action.round!==g.round)return
 if(g.phase==='shop'&&!p.ready&&action.buy){
 const {gun,mods}=action.buy
 if(!Number.isInteger(gun)||!guns[gun]||!Array.isArray(mods)||mods.length!==4||mods.some((m,j)=>!Number.isInteger(m)||m<p.mods[j]||m>3))return
 const price=mods.reduce((sum,m,j)=>sum+m-p.mods[j],0)
 if(price>p.credits)return
 p.credits-=price;p.gun=gun;p.mods=mods.slice();p.ready=true
 if(g.players.every(z=>z.ready)){
 g.phase='start';g.time=2.7;g.balls=[];g.effects=[]
 g.players.forEach((z,j)=>Object.assign(z,{x:j?704:96,y:400,a:j?Math.PI:0,life:100,armor:25+z.mods[1]*25,shield:65+z.mods[2]*20,cd:0,hit:0,active:false,input:fresh()}))
 }
 }
 if(g.phase==='play'||g.phase==='start'){
 const u=action.pad||{}
 p.input={x:unit(u.x),y:unit(u.y),ax:unit(u.ax),ay:unit(u.ay),fire:!!u.fire,shield:!!u.shield}
 }
}
function collides(x,y,r,walls){
 for(const [a,b,w,h] of walls)if(Math.hypot(x-clamp(x,a,a+w),y-clamp(y,b,b+h))<r)return true
 return x<r||y<r||x>800-r||y>800-r
}
function blast(g,b){
 g.effects.push({x:b.x,y:b.y,r:b.splash?94:32,i:b.i,ttl:.28})
}
function damage(p,v){
 if(p.active){const saved=Math.min(p.shield,v*1.5);p.shield-=saved;v-=saved/1.5}
 if(v<=0)return
 const armor=Math.min(p.armor,v);p.armor-=armor;p.life=Math.max(0,p.life-v+armor);p.hit=.14
}
function battle(g,dt,walls){
 for(const [i,p] of g.players.entries()){
 const other=g.players[1-i],u=p.input,dist=Math.max(1,Math.hypot(u.x,u.y))
 p.active=u.shield&&p.shield>0
 p.shield=clamp(p.shield+dt*(p.active?-19:u.shield?0:8),0,65+p.mods[2]*20)
 const v=dt*192*(1+.12*p.mods[3])*(p.active?.68:1)/dist
 const x=p.x+u.x*v,y=p.y+u.y*v
 if(!collides(x,p.y,24,walls)&&Math.hypot(x-other.x,p.y-other.y)>48)p.x=x
 if(!collides(p.x,y,24,walls)&&Math.hypot(p.x-other.x,y-other.y)>48)p.y=y
 p.a=Math.hypot(u.ax,u.ay)>.21?Math.atan2(u.ay,u.ax):Math.atan2(other.y-p.y,other.x-p.x)
 p.cd=Math.max(0,p.cd-dt);p.hit=Math.max(0,p.hit-dt)
 if(!u.fire||p.cd>0||p.active)continue
 const gun=guns[p.gun];p.cd=gun.rate
 for(const spread of gun.spread){
 const a=p.a+spread,dx=Math.cos(a),dy=Math.sin(a)
 g.balls.push({i,id:++g.serial,x:p.x+dx*18,y:p.y+dy*18,dx:gun.speed*dx,dy:gun.speed*dy,ttl:3,r:gun.r,power:gun.power*(1+.15*p.mods[0]),bounce:gun.bounce||0,splash:!!gun.splash})
 }
 }
 g.balls=g.balls.filter(b=>{
 const p=g.players[1-b.i],x=b.x+b.dx*dt,y=b.y+b.dy*dt,wall=collides(x,y,b.r,walls)
 b.ttl-=dt
 if(wall&&b.bounce>0){
 if(collides(x,b.y,b.r,walls))b.dx*=-1;else b.dy*=-1
 b.bounce--;return b.ttl>0
 }
 b.x=x;b.y=y
 const d=Math.hypot(p.x-x,p.y-y),hit=d<(p.active?41:24)+b.r
 if(hit||wall||b.ttl<=0){
 if(hit)damage(p,b.power)
 else if(b.splash&&d<95)damage(p,b.power*.55)
 blast(g,b);return false
 }
 return true
 })
 g.effects=g.effects.filter(e=>(e.ttl-=dt)>0)
 const [a,b]=g.players
 if(g.time<=0||a.life<=0||b.life<=0){
 const diff=(a.life+a.armor)-(b.life+b.armor)
 g.winner=diff===0?-1:diff>0?0:1
 if(g.winner>=0)g.players[g.winner].wins++
 g.phase='result';g.time=2.4
 }
}
export function step(g,elapsed){
 const walls=terrain(g.round)
 while(elapsed>0&&g.phase!=='shop'&&g.phase!=='done'){
 const dt=Math.min(elapsed,1/60)
 elapsed-=dt;g.tick+=dt;g.time-=dt
 if(g.phase==='start'&&g.time<=0){g.phase='play';g.time=48}
 else if(g.phase==='play')battle(g,dt,walls)
 else if(g.phase==='result'&&g.time<=0){
 if(g.players.some(p=>p.wins>=3)){g.phase='done';break}
 g.round++;g.phase='shop';g.balls=[]
 g.players.forEach((p,i)=>{p.credits+=i===g.winner?2:3;p.ready=false})
 }
 }
}
export function auto(g){
 const p=g.players[1],o=g.players[0],t=g.tick
 if(g.phase==='shop'){
 const mods=p.mods.slice()
 for(let j=0;j<p.credits;j++){let ix=(j+g.round)%4;if(mods[ix]<3)mods[ix]++}
 order(g,1,{round:g.round,buy:{gun:[0,2,1,3][g.round%4],mods}})
 }else{
 const theta=Math.atan2(o.y-p.y,o.x-p.x)+.18*Math.sin(t*4)
 const y=400+250*Math.sin(t*1.35),x=448+78*Math.sin(t*.77)
 order(g,1,{round:g.round,pad:{x:(x-p.x)/55,y:(y-p.y)/55,fire:Math.sin(t*2)>.0,shield:Math.cos(t*3)>.89,ax:Math.cos(theta),ay:Math.sin(theta)}})
 }
}
