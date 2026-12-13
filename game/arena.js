// Units in the arena are game coordinates. Both clients and the room server use this simulation.
export const guns=[
 {name:'Assalto',model:'VÉRTICE',desc:'Automática',power:16,rate:.143,capacity:26,zoom:1.65,restore:1.48,spread:[0]},
 {name:'Escopeta',model:'BRASA',desc:'Disparo em leque',power:12,rate:.81,capacity:6,zoom:1.24,restore:1.8,spread:[-.115,-.082,-.056,-.03,0,.03,.056,.082,.115]},
 {name:'Sniper',model:'ECLIPSE',desc:'Mira ampliada',power:86,rate:1.13,capacity:5,zoom:3.6,restore:1.96,spread:[0]}
]
export const upgrades=[['Impacto','+12% de dano'],['Armadura','+25 de proteção'],['Escudo','+20 de energia'],['Agilidade','+12% de velocidade']]
export const maps=['Distrito 09','Porto Cinza']
export const bounds=800
export const colors=['#59efff','#ff764d']
export function terrain(round){
 // x, z, width, depth, height, visual family
 return round%2?[
 [100,125,194,68,3,'blue'],[506,607,194,68,3,'red'],
 [130,525,180,70,2.9,'red'],[490,205,180,70,2.9,'blue'],
 [345,45,70,210,2.95,'red'],[385,545,70,210,2.95,'blue'],
 [240,306,62,62,2.15,'box'],[498,432,62,62,2.15,'box'],
 [142,445,60,52,1.12,'box'],[598,303,60,52,1.12,'box'],
 [355,408,90,40,1.06,'concrete'],[355,352,90,40,1.06,'concrete']
 ]:[
 [124,126,132,78,3.75,'house'],[544,596,132,78,3.75,'house'],
 [108,578,140,58,2.6,'red'],[552,164,140,58,2.6,'red'],
 [305,242,60,112,2.28,'concrete'],[435,446,60,112,2.28,'concrete'],
 [366,95,80,46,1.2,'box'],[354,660,80,46,1.2,'box'],
 [161,440,100,40,1.24,'concrete'],[539,320,100,40,1.24,'concrete'],
 [190,290,56,58,2,'box'],[554,452,56,58,2,'box'],
 [348,478,50,55,1.1,'box'],[402,267,50,55,1.1,'box']
 ]
}
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const norm=v=>Number.isFinite(v)?clamp(v,-1,1):0
function spawn(i,gun=0,mods=[0,0,0,0]){
 return {x:i?667:133,y:400,a:i?Math.PI:0,pitch:0,life:100,armor:25+mods[1]*25,shield:65+mods[2]*20,active:false,cd:0,input:{},hit:0,gun,ammo:guns[gun].capacity,charge:0,flash:0,fired:0,landed:0,seq:0}
}
function fighter(i){return {...spawn(i),credits:3,mods:[0,0,0,0],wins:0,ready:false}}
export function arena(){
 return {edition:3,round:0,phase:'shop',time:0,players:[fighter(0),fighter(1)],winner:-1,tick:0,effects:[],serial:0}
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
 g.phase='start';g.time=2.5;g.effects=[]
 g.players.forEach((z,j)=>Object.assign(z,spawn(j,z.gun,z.mods)))
 }
 }
 if(g.phase==='play'||g.phase==='start'){
 const u=action.pad||{}
 if(Number.isFinite(u.a)&&(g.phase==='play'||g.time<2.35))p.a=turn(u.a)
 p.pitch=norm(u.pitch)*.86
 const trigger=Number.isSafeInteger(u.seq)&&u.seq>p.seq
 if(trigger)p.seq=u.seq
 p.input={x:norm(u.x),y:norm(u.y),fire:!!u.fire,trigger,shield:!!u.shield,zoom:!!u.zoom,reload:!!u.reload}
 }
}
export function move(p,o,u,dt,walls){
 const v=dt*128*(1+.12*p.mods[3])*(u.shield?.7:u.zoom?.61:1)/Math.max(1,Math.hypot(u.x||0,u.y||0))
 const x=clamp(p.x+(u.x||0)*v,14,786),y=clamp(p.y+(u.y||0)*v,14,786)
 function free(x,y){return Math.hypot(x-o.x,y-o.y)>31&&!walls.some(([a,b,w,h])=>Math.hypot(x-clamp(x,a,a+w),y-clamp(y,b,b+h))<14)}
 if(free(x,p.y))p.x=x
 if(free(p.x,y))p.y=y
}
export function ray(p,a,pitch,walls){
 const dx=Math.cos(a)||1e-8,dy=Math.sin(a)||1e-8,vert=Math.tan(pitch)
 let distance=Math.min(((dx>0?800:0)-p.x)/dx,((dy>0?800:0)-p.y)/dy,vert<0?-40/vert:1500)
 for(const [x,y,w,h,high] of walls){
 const x0=(x-p.x)/dx,x1=(x+w-p.x)/dx,y0=(y-p.y)/dy,y1=(y+h-p.y)/dy
 let near=Math.max(Math.min(x0,x1),Math.min(y0,y1),0),far=Math.min(Math.max(x0,x1),Math.max(y0,y1))
 if(vert<0)near=Math.max(near,(high*25-40)/vert)
 if(near>far||near>=distance||40+near*vert>high*25+.001)continue
 distance=near
 }
 return distance
}
function damage(p,v){
 if(p.input.shield&&p.shield>0){const saved=Math.min(p.shield,v*.6);p.shield-=saved;v-=saved/.6}
 if(v<=0)return
 const armor=Math.min(p.armor,v);p.armor-=armor;p.life=Math.max(0,p.life-v+armor);p.hit=.21
}
function fire(g,p,other,i,walls){
 const gun=guns[p.gun]
 p.cd=gun.rate;p.flash=.095;p.fired++;p.ammo--;g.serial++
 const dx=other.x-p.x,dy=other.y-p.y,d=Math.hypot(dx,dy)
 let total=0
 for(const offset of gun.spread){
 const a=p.a+offset,side=Math.abs(turn(a-Math.atan2(dy,dx))),py=40+Math.tan(p.pitch)*d
 let length=ray(p,a,p.pitch,walls)
 const radius=(other.active?22:14)+(p.gun===2?0:2)
 const hit=d<=length+1&&side<Math.atan2(radius,d)&&py>=0&&py<=51
 if(hit){length=d;total+=gun.power}
 if(!offset||hit)g.effects.push({x:p.x+Math.cos(a)*length,y:p.y+Math.sin(a)*length,h:1.6+length*Math.tan(p.pitch)/25,ttl:.19,hit,i})
 }
 if(total){p.landed++;damage(other,total*(1+.12*p.mods[0]))}
}
function battle(g,dt,walls){
 for(const [i,p] of g.players.entries()){
 const o=g.players[1-i],u=p.input,gun=guns[p.gun]
 p.active=u.shield&&p.shield>0
 p.shield=clamp(p.shield+dt*(p.active?-19:u.shield?0:8),0,65+p.mods[2]*20)
 move(p,o,u,dt,walls)
 for(const k of ['hit','cd','flash'])p[k]=Math.max(0,p[k]-dt)
 if(p.charge>0){
 p.charge=Math.max(0,p.charge-dt)
 if(!p.charge)p.ammo=gun.capacity
 }else if(p.ammo<=0||u.reload&&p.ammo<gun.capacity)p.charge=gun.restore
 else if((u.fire||u.trigger)&&p.cd===0&&!p.active)fire(g,p,o,i,walls)
 u.trigger=false
 }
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
 if(g.phase==='start'&&g.time<=0){g.phase='play';g.time=60}
 else if(g.phase==='play')battle(g,dt,walls)
 else if(g.phase==='result'&&g.time<=0){
 if(g.players.some(p=>p.wins>=3)){g.phase='done';break}
 g.round++;g.phase='shop';g.effects=[]
 g.players.forEach((p,i)=>{p.credits+=i===g.winner?2:3;p.ready=false})
 }
 }
}
export function auto(g){
 const p=g.players[1],o=g.players[0],t=g.tick
 if(g.phase==='shop'){
 const mods=p.mods.slice()
 for(let j=0;j<p.credits;j++){let ix=(j+g.round)%4;if(mods[ix]<3)mods[ix]++}
 order(g,1,{round:g.round,buy:{gun:[0,1,2][g.round%3],mods}})
 }else if(g.phase==='play'){
 const bearing=Math.atan2(o.y-p.y,o.x-p.x),dist=Math.hypot(o.x-p.x,o.y-p.y)
 const visible=dist<ray(p,bearing,0,terrain(g.round))
 const theta=bearing+(.057+.022*Math.sin(t*.82))*Math.sin(t*3.6)
 const y=visible?o.y+95*Math.sin(t*1.8):400+170*Math.sin(t*.93)
 const x=visible?o.x+Math.cos(bearing+Math.PI)*(p.gun===1?125:278):398
 order(g,1,{round:g.round,pad:{x:(x-p.x)/84,y:(y-p.y)/72,fire:visible&&g.time<58.75&&Math.sin(t*2.8)>.08,shield:Math.cos(t*2.8)>.90,a:theta}})
 }
}



