import * as T from 'three'
import {guns,maps,terrain,ray,turn,clamp} from './arena.js'
import {battlefield,box,mesh,material,oval,rod,batch,group,flat,texture,painted} from './scenery.js'

const steel=texture('concrete_wall_007',0x696f7c,.3,.36,.38)
const black=texture('concrete_wall_007',0x2d3035,.24,.46,.14)
const coat=new T.MeshStandardMaterial({color:0x6a7376,roughness:.42,metalness:.43})
const glove=texture("concrete_wall_007",0x373942,.17),cloth=texture('concrete_wall_007',0x828571,.27)
const light=flat(0xffba3d)
function model(type){
 const root=new T.Group(),p=group(root)
 const long=type===2,heavy=type===1
 const accent=texture('rusty_metal_04',[0xb3bbab,0xd46839,0x83a6a6][type],.29,.56,.22)
 const panel=[0x897558,0x9a3921,0x565f59][type]
 // Custom silhouettes and surface decoration for the three fictional loadouts.
 const body=(m,x,y,z,w,h,d)=>box(p,m,x,y,z,w,h,d)
 const ring=(m,z,r,l,y=.01,x=0)=>rod(p,m,[x,y,z-l/2],[x,y,z+l/2],r,16)
 body(black,0,-.01,.11,.135,.15,.58)
 body(accent,0,.014,.065,.144,.096,.45)
 body(panel,0,.005,.05,.148,.055,.42)
 body(steel,0,.05,-.21,.115,.032,.78)
 body(black,0,-.023,-.36,.123,.116,.4)
 body(accent,0,-.004,-.38,.129,.073,.365)
 for(let k=0;k<16;k++)body(black,0,.072,.148-k*.041,.108,.012,.027)
 for(let k=0;k<8;k++){
 body(black,-.068,.009,-.225-k*.041,.009,.026,.023)
 body(steel,-.071,-.024,-.225-k*.041,.007,.009,.031)
 }
 for(let k=0;k<3;k++){
 body(coat,-.077,.01,.12-k*.025,.006,.05,.008).rotation.x=-.28
 body(light,-.081,.015,.12-k*.025,.004,.032,.004).rotation.x=-.28
 }
 for(let z of [-.097,.16,.215]){
 rod(p,black,[-.077,-.008,z],[-.07,-.008,z],.012)
 rod(p,coat,[-.078,-.008,z],[-.077,-.008,z],.007,6)
 }
 body(steel,0,-.06,.21,.144,.06,.1)
 ring(steel,-.64,.032,.24)
 if(long){
 ring(black,-.91,.051,.37);ring(coat,-.738,.055,.025)
 body(steel,0,.094,-.043,.087,.07,.32)
 ring(black,-.032,.058,.43,.164)
 ring(steel,.153,.073,.144,.164)
 ring(black,.213,.077,.049,.164)
 ring(coat,.239,.071,.009,.164)
 ring(black,.245,.061,.009,.164)
 ring(new T.MeshStandardMaterial({color:0x244264,metalness:.28,roughness:.11,emissive:0x0d1e34}),.252,.054,.006,.164)
 ring(black,-.309,.082,.17,.164)
 for(let z of [-.16,.044])ring(accent,z,.067,.034,.164)
 for(let j=0;j<14;j++)ring(j%2?steel:black,.179-j*.008,.074,.005,.164)
 rod(p,steel,[0,.19,-.08],[0,.261,-.08],.039,12)
 }else if(heavy){
 ring(steel,-.62,.047,.28,-.032,-.031);ring(black,-.62,.047,.28,-.032,.042)
 for(let k=0;k<8;k++)body(black,0,-.042,-.25-k*.035,.156,.106,.023)
 body(steel,0,.079,.087,.112,.02,.098)
 for(const i of [-1,1])body(black,i*.044,.096,.087,.022,.03,.05)
 body(light,0,.096,-.57,.016,.031,.014)
 }else{
 ring(black,-.759,.042,.145)
 body(black,0,.083,-.01,.114,.024,.17)
 for(let i of [-1,1]){
 body(steel,.055*i,.142,-.014,.015,.104,.086)
 body(black,.052*i,.145,.034,.012,.113,.014)
 }
 body(steel,0,.195,-.014,.118,.016,.086)
 body(black,0,.192,.032,.114,.011,.01)
 body(light,0,.138,.02,.006,.006,.006)
 body(black,0,.09,-.55,.014,.055,.015)
 }
 // Gloved hands, sleeves and bracers
 rod(p,cloth,[-.46,-.36,.22],[-.115,-.121,-.282],.091)
 rod(p,black,[-.191,-.176,-.177],[-.152,-.14,-.24],.095)
 oval(p,glove,-.093,-.089,-.308,.093,.083,.13)
 for(let i=0;i<4;i++){
 oval(p,glove,-.058,-.06,-.385+i*.041,.062,.073,.027)
 oval(p,0x434342,-.099,-.026,-.385+i*.041,.024,.022,.018)
 }
 oval(p,glove,-.111,-.005,-.281,.04,.041,.102).rotation.x=.39
 for(let j=0;j<3;j++)body(0x191e20,-.133,-.002,-.283+j*.016,.034,.067,.009).rotation.x=.44
 for(let j=0;j<4;j++){
 body(black,-.19+j*.011,-.119+j*.01,-.165-j*.014,.115,.036,.021).rotation.y=.53
 body(0x534b3f,-.201,-.151-j*.019,-.086+j*.021,.13,.019,.011)
 }
 body(black,-.099,-.03,-.239,.045,.078,.097).rotation.x=.43
 rod(p,cloth,[.175,-.29,.42],[.042,-.136,.17],.093)
 oval(p,glove,.055,-.12,.161,.091,.108,.104)
 for(let i=0;i<6;i++){
 body(black,-.082,-.069,-.26-i*.022,.025,.062,.016).rotation.z=-.24
 body(coat,-.064,.042,-.28-i*.04,.01,.012,.021)
 }
 body(steel,-.077,-.013,.011,.01,.074,.135)
 for(const z of [-.04,.057])rod(p,black,[-.088,.002,z],[-.08,.002,z],.009,8)
 body(black,-.085,-.005,.007,.01,.009,.051)
 batch(p)
 const flash=group(root,0,.008,long?-1.11:heavy?-.81:-.85)
 const flare=flat(0xffb32c),core=flat(0xfff4b5)
 oval(flash,core,0,0,0,.044,.044,.19)
 for(let k=0;k<6;k++)oval(flash,flare,0,0,0,.012,.125,.046).rotation.z=k*.51
 flash.visible=false
 return {root,flash}
}
function opponent(){
 const root=new T.Group(),p=group(root),feet=[]
 const contact=painted(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#0b0810bb');g.addColorStop(1,'#0b081000');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const blob=mesh(root,new T.PlaneGeometry(1.9,1.45),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}),0,.02,0)
 blob.rotation.x=-Math.PI/2;blob.castShadow=false
 const suit=texture('concrete_wall_007',0x929386,.64),vest=texture('rusty_metal_04',0x4b5148,.44)
 for(const s of [-1,1]){
 const leg=group(root,.135*s,.87,s*.083);feet.push(leg)
 leg.rotation.z=s*.05
 rod(leg,suit,[0,0,0],[.035*s,-.42,-.035],.12)
 rod(leg,suit,[.035*s,-.42,-.035],[.076*s,-.775,.012],.099)
 oval(leg,black,.036*s,-.44,-.109,.094,.107,.042)
 box(leg,vest,s*.124,-.228,-.015,.098,.159,.142)
 box(leg,vest,.031*s,-.32,-.031,.203,.051,.21)
 box(leg,black,.072*s,-.722,.004,.198,.111,.211)
 box(leg,black,.072*s,-.79,-.052,.194,.16,.33)
 }
 oval(p,suit,0,1.17,0,.269,.429,.184)
 box(p,vest,0,1.22,-.048,.476,.47,.312)
 box(p,black,0,1.27,.165,.409,.502,.204)
 for(let k=0;k<5;k++)box(p,black,0,1.18+k*.043,-.215,.403,.019,.022)
 for(let s of [-1,1]){
 box(p,suit,.19*s,1.38,-.094,.072,.249,.211).rotation.z=s*.15
 box(p,vest,.241*s,.964,-.121,.116,.125,.121)
 }
 box(p,0x91753f,-.084,1.31,-.232,.117,.05,.015)
 box(p,black,0,.937,0,.565,.105,.354)
 for(let j=-1;j<=1;j++)box(p,0x625942,j*.142,1.111,-.241,.129,.205,.085)
 oval(p,black,0,1.622,-.068,.138,.207,.175)
 oval(p,vest,0,1.733,-.057,.176,.154,.202)
 box(p,0x22272a,0,1.77,-.241,.111,.088,.071)
 box(p,coat,0,1.798,-.274,.06,.041,.025)
 for(const s of [-1,1]){
 oval(p,steel,.151*s,1.622,-.029,.051,.092,.077)
 box(p,black,.137*s,1.71,-.101,.052,.066,.158)
 oval(p,0x413e37,s*.042,1.531,-.211,.06,.057,.049)
 }
 for(let k=0;k<3;k++)box(p,0x161a1a,0,1.521+k*.021,-.255,.101,.008,.017)
 box(p,steel,0,1.651,-.198,.294,.091,.14)
 box(p,flat(0xf36b36),0,1.633,-.273,.231,.025,.012)
 for(let s of [-1,1]){
 rod(p,suit,[.238*s,1.401,0],[.303*s,1.19,-.204],.091)
 rod(p,vest,[.303*s,1.19,-.204],[.1,1.36,s<0?-.64:-.37],.079)
 oval(p,vest,s*.25,1.393,-.058,.13,.145,.14)
 box(p,0xb34923,s*.254,1.37,-.174,.146,.058,.046)
 oval(p,black,s*.302,1.198,-.21,.091,.097,.094)
 oval(p,black,.091,1.358,s<0?-.64:-.37,.1,.082,.093)
 }
 box(p,steel,.103,1.439,-.531,.108,.154,.685)
 box(p,black,.103,1.452,-.723,.129,.102,.385)
 box(p,black,.103,1.328,-.423,.088,.23,.16)
 box(p,black,.103,1.552,-.51,.081,.083,.132)
 rod(p,steel,[.1,1.41,-.78],[.1,1.41,-1.02],.05)
 batch(p)
 const hit=group(root,.1,1.41,-1)
 for(let k=0;k<5;k++)oval(hit,flat(k%2?0xffc352:0xffefb9),0,0,0,.017,.125,.102).rotation.z=k*1.28
 const shield=oval(root,new T.MeshBasicMaterial({color:0x35dcff,wireframe:true,transparent:true,opacity:.38}),0,1,0,.87,1.17,.87)
 return {root,feet,hit,shield}
}
export function painter(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false
 r.autoClear=false
 const levels=[],cam=new T.PerspectiveCamera(64,1,.035,155),handCam=new T.PerspectiveCamera(55,1,.012,4)
 const hud=new T.Scene(),glow=new T.DirectionalLight(0xfff2da,3.45)
 glow.position.set(-2,4,.45)
 hud.add(glow,new T.HemisphereLight(0xdaebff,0xb79c83,1.89))
 const models=guns.map((_,i)=>model(i))
 models.forEach(({root})=>hud.add(root))
 const enemy=opponent()
 const sparks=Array.from({length:18},(_,i)=>oval(new T.Group(),flat(i%2?0xffc145:0xffee82),0,0,0,.06,.07,.06))
 let width,height,index=-1,scene,last=0,jolt=0,lastFired=0,shown=1,oldX=0,oldY=0,ex=0,ey=0,walk=0
 const label=document.getElementById('op')
 return (g,me,control)=>{
 const id=g.round%2,hero=g.players[me],other=g.players[1-me],type=hero.gun
 const now=performance.now(),dt=clamp((now-last)/1000,0,.1);last=now
 if(index!==id){
 index=id
 scene=levels[id]??=battlefield(!!id)
 scene.add(enemy.root,...sparks)
 r.shadowMap.needsUpdate=true
 oldX=hero.x;oldY=hero.y;ex=other.x;ey=other.y
 }
 if(width!==innerWidth||height!==innerHeight){
 width=innerWidth;height=innerHeight
 r.setPixelRatio(Math.min(devicePixelRatio,1.8,1620/Math.max(width,height)))
 r.setSize(width,height,false)
 cam.aspect=handCam.aspect=width/height;handCam.updateProjectionMatrix()
 }
 const move=Math.hypot(hero.x-oldX,hero.y-oldY)
 if(move>55){oldX=hero.x;oldY=hero.y}
 const mix=1-Math.exp(-dt*22)
 oldX+=(hero.x-oldX)*mix;oldY+=(hero.y-oldY)*mix
 ex+=(other.x-ex)*mix;ey+=(other.y-ey)*mix
 walk+=Math.min(1,move*.14)*dt*10
 const side=width<height,zoom=control.zoom&&!hero.charge&&g.phase==='play'
 shown+=((zoom?guns[type].zoom:1)-shown)*Math.min(1,dt*17)
 cam.fov=2*Math.atan(Math.tan((side?73:59)*Math.PI/360)/shown)*180/Math.PI;cam.updateProjectionMatrix()
 const angle=control.a,pitch=control.pitch*.86
 if(hero.fired>lastFired)jolt=1
 lastFired=hero.fired
 jolt=Math.max(0,jolt-dt*6.1)
 cam.position.set(oldX/25,1.6+Math.sin(walk*2)*.015,oldY/25)
 cam.rotation.order='YXZ';cam.rotation.set(pitch+jolt*.012,-angle-Math.PI*.5,0)
 enemy.root.position.set(ex/25,.007*Math.sin(g.tick*11),ey/25)
 enemy.root.rotation.y=-other.a-Math.PI*.5
 enemy.root.rotation.z=other.life<=0?1.43:0
 enemy.feet.forEach((l,i)=>l.rotation.x=Math.sin(g.tick*11+i*Math.PI)*Math.min(.53,.4*Math.hypot(other.input.x||0,other.input.y||0)))
 enemy.shield.visible=!!other.active;enemy.hit.visible=other.flash>0
 sparks.forEach((s,i)=>{
 const effect=g.effects[Math.floor(i/3)]
 s.visible=!!effect
 if(effect){s.position.set(effect.x/25+Math.sin(i*8)*effect.ttl,effect.h+Math.cos(i)*effect.ttl,effect.y/25-.1);s.scale.setScalar(effect.ttl*.34)}
 })
 cam.updateMatrixWorld()
 const pos=new T.Vector3(ex/25,2.19,ey/25).project(cam)
 const available=pos.z<1&&pos.z>0&&Math.abs(pos.x)<.99&&Math.abs(pos.y)<.99&&Math.hypot(other.x-hero.x,other.y-hero.y)<=ray(hero,Math.atan2(other.y-hero.y,other.x-hero.x),0,terrain(id))+2
 label.hidden=!available
 if(available){label.style.left=(pos.x+1)*50+'%';label.style.top=((1-pos.y)*height*.5-7)+'px'}
 scene.userData.haze.forEach((o,i)=>o.material.rotation+=dt*(i%2?.047:-.082))
 scene.userData.flames.forEach((o,i)=>{const v=Math.sin(now*.016+i*12.8);o.scale.set(.76+.18*v,1.33+.62*v,1)})
 r.clear();r.render(scene,cam)
 for(let i=0;i<models.length;i++)models[i].root.visible=i===type
 const {root,flash}=models[type]
 if(type===2&&zoom)return
 const sway=Math.sin(walk)*.007
 const scale=side?.59:.89
 root.scale.setScalar(scale)
 root.position.set(((side?.081:.168)+sway)*(zoom?.36:1),-(side?.173:.203)+Math.cos(walk*2)*.006-jolt*.006,-(side?.49:.584)+jolt*.034)
 root.rotation.set(.081+.045*jolt,zoom?.043:side?.124:.19,hero.charge?-.38:-.039)
 flash.visible=jolt>.64;flash.rotation.z=now*.024
 r.clearDepth();r.render(hud,handCam)
 }
}



