import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {terrain} from './arena.js'

let seed=81
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function group(parent,x=0,y=0,z=0){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
export function painted(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h
 fn(c.getContext('2d'),w,h)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
}
export const flat=(color)=>new T.MeshBasicMaterial({color})
const palette=new Map()
export function material(color){
 if(color?.isMaterial)return color
 if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.8}))
 return palette.get(color)
}
export function mesh(parent,geo,m,x,y,z){
 const o=new T.Mesh(geo,material(m));parent.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o
}
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,12,9)
export function box(parent,m,x,y,z,w,h,d){
 const o=mesh(parent,cube,m,x,y,z);o.scale.set(w,h,d);return o
}
export function oval(parent,m,x,y,z,w,h,d){
 const o=mesh(parent,orb,m,x,y,z);o.scale.set(w,h,d);return o
}
export function rod(parent,m,a,b,r,sides=8){
 const start=new T.Vector3(...a),end=new T.Vector3(...b)
 const v=end.clone().sub(start),mid=start.clone().lerp(end,.5)
 const o=mesh(parent,new T.CylinderGeometry(r,r,v.length(),sides),m,...mid.toArray())
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
}
// Batch fixed architecture. World-scaled UVs keep the texture grain consistent.
export function batch(src){
 src.updateWorldMatrix(true,true)
 const inv=src.matrixWorld.clone().invert(),buckets=new Map()
 src.traverse(o=>{
 if(!o.isMesh)return
 const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 if(o.material.userData.tile&&o.geometry===cube){
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++){
 const face=Math.floor(i/12),w=face===0?o.scale.z:o.scale.x,h=face===1?o.scale.z:o.scale.y
 uv.setXY(i,uv.getX(i)*w/o.material.userData.tile,uv.getY(i)*h/o.material.userData.tile)
 }
 }
 geo.applyMatrix4(inv.clone().multiply(o.matrixWorld))
 if(!buckets.has(o.material))buckets.set(o.material,[])
 buckets.get(o.material).push(geo)
 })
 src.clear()
 for(const [mat,list] of buckets){
 const g=mergeGeometries(list);for(const geo of list)geo.dispose()
 const o=mesh(src,g,mat,0,0,0)
 if(mat.isMeshBasicMaterial)o.castShadow=false
 }
 return src
}
const maps={}
export function texture(name,color,tile=3,roughness=.88,metalness=.04){
 if(!maps[name]){
 const tex=new T.TextureLoader().load('./'+name+'.jpg')
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 maps[name]=tex
 }
 const m=new T.MeshStandardMaterial({map:maps[name],color,roughness,metalness})
 m.userData.tile=tile;return m
}
function sky(dock){
 const skyMap=painted(2048,1024,(c,w,h)=>{
 const g=c.createLinearGradient(0,80,0,570)
 const stops=dock?['#142944','#3c638e','#88abc9','#efbe92','#f9d5b0']:['#1761a4','#508fc1','#bcd5e6','#ffe4bb','#ffcf97']
 stops.forEach((s,i)=>g.addColorStop([0,.36,.68,.88,1][i],s))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<210;i++){
 const x=random()*w,y=220+random()*273
 const cloud=c.createRadialGradient(x,y,0,x,y,95)
 cloud.addColorStop(0,i%4?'#fff9e731':'#42476c26')
 cloud.addColorStop(1,'#ffffff00')
 c.save();c.translate(0,y*.74);c.scale(1,.26)
 c.fillStyle=cloud;c.fillRect(x-100,y-100,200,200);c.restore()
 }
 })
 const o=new T.Mesh(new T.SphereGeometry(118,56,24),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false,depthWrite:false}))
 o.position.set(16,0,16);o.renderOrder=-10;return o
}
export function battlefield(dock){
 seed=dock?303:81
 const scene=new T.Scene(),staticSet=group(scene)
 scene.background=new T.Color(dock?0x9db6ce:0xf7d6ae)
 scene.fog=new T.FogExp2(dock?0x9eb4cc:0xf3d6b4,dock?.028:.023)
 scene.add(sky(dock))
 const sun=new T.DirectionalLight(dock?0xffd2a9:0xffefd0,dock?2.45:3.45)
 sun.position.set(dock?35:44,dock?16:28,-10);sun.target.position.set(16,0,16)
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:100})
 sun.shadow.normalBias=.027;sun.shadow.bias=-.00028;scene.add(sun,sun.target)
 scene.add(new T.HemisphereLight(dock?0xc5dcff:0xe0efff,dock?0x878290:0xe4c29d,1.39))
 const stone=texture('concrete_wall_007',0xe6e4db),plaster=texture('concrete_wall_007',0xfffcf4,5),dark=texture('concrete_wall_007',0x918e82)
 const metal=texture('rusty_metal_04',0x676c72,4,.69,.31),wood=texture('weathered_brown_planks',0xffecbc,1.9)
 const brick=texture('red_brick_03',0xdfdcd7,3)
 const red=texture('rusty_metal_04',0xc24f31,5),blue=texture('rusty_metal_04',0x39759e,5)
 const road=texture('aerial_asphalt_01',dock?0x81889c:0xe5c79f,8,dock?.4:.95)
 const chalk=texture('concrete_wall_007',0xe8a839,1.3)
 const gold=flat(0xffcb6a),glow=flat(0xfff8d1),wire=flat(0x201f22)
 box(staticSet,road,16,-.1,16,72,.2,72)
 for(let i=0;i<12;i++){
 for(const z of [13.1,18.9])box(staticSet,chalk,i*3,.006,z,1.67,.01,.12)
 }
 function sign(p,label,x,y,z,w,h,col='#f2b137',bg='#202b32'){
 const map=painted(512,192,(c)=>{
 c.fillStyle=bg;c.fillRect(0,0,512,192);c.strokeStyle=col;c.lineWidth=6;c.strokeRect(9,9,494,174)
 c.fillStyle=col;c.textAlign='center';c.font='900 132px Arial';c.fillText(label,256,145,441)
 for(let i=0;i<7900;i++){c.fillStyle='#43271439';c.fillRect(random()*512,random()*192,random()*7,3)}
 })
 const m=new T.MeshStandardMaterial({map})
 box(p,m,x,y,z,w,h,.038)
 }
 function warehouse(p,w,h,d,style){
 const facade=style===1?brick:style===2?dark:plaster
 box(p,facade,0,h*.5,0,w,h,d)
 const f=d/2
 box(p,dark,0,.38,f,w,.76,.13)
 for(let i=0;i<Math.floor(h/3);i++){
 const y=i*3+1.7
 box(p,stone,0,y+1.26,f,w+.25,.18,.38)
 for(let j=-w/2+1.2;j<w/2-.4;j+=2.45){
 box(p,0x222830,j,y,f+.035,1.28,1.48,.1)
 box(p,metal,j,y-.74,f+.08,1.46,.095,.24)
 if(random()>.90){
 box(p,glow,j,y-.34,f+.11,.96,.064,.063)
 }else if(random()>.44){
 box(p,0x545759,j,y,f+.105,.063,1.46,.065)
 box(p,0x545759,j,y+.27,f+.105,1.25,.065,.065)
 }else if(random()>.35){
 const plank=box(p,wood,j,y+.1,f+.1,1.49,.34,.14);plank.rotation.z=.24
 }
 }
 }
 box(p,dark,0,h+.08,0,w+.36,.2,d+.29)
 for(let j=0;j<9;j++){
 const u=random()
 box(p,style===1?brick:dark,(u-.5)*w,h+.19,f-.14,.29+random()*.72,.26+random()*.57,.32)
 }
 const pipe=w*.5-.32
 rod(p,metal,[pipe,0,f+.27],[pipe,h+.06,f+.27],.079,7)
 if(style===1)for(let j=0;j<10;j++)rod(p,metal,[w*(j/10-.5),h,0],[w*(j/10-.46),h+random()*1.8,0],.031,4)
 for(let j=0;j<3;j++)box(p,facade,(random()-.5)*w*.75,h+.4,random()*d*.4,1+random()*1.7,.5+random()*1.8,1.25)
 if(style===1){
 box(p,metal,0,h+1.1,0,1.5,2,1.55)
 rod(p,metal,[0,h,0],[0,h+4,0],.052)
 }
 }
 function container(p,w,h,d,isRed){
 const m=isRed?red:blue
 box(p,m,0,h/2,0,w,h,d)
 for(let i=-w/2+.12;i<w/2;i+=.29)for(const z of [-1,1])box(p,m,i,h/2,z*d/2,.08,h-.23,.082)
 for(const y of [.08,h-.08])box(p,metal,0,y,0,w+.08,.13,d+.08)
 for(const x of [-1,1]){
 for(let z=-.33;z<=.34;z+=.22)box(p,metal,x*(w/2+.022),h/2,z*d,.08,h-.16,.054)
 for(let z of [-1,1])box(p,metal,x*w/2,h/2,z*d/2,.103,h,.113)
 }
 }
 function crate(p,w,h,d){
 box(p,wood,0,h/2,0,w,h,d)
 for(let y of [.07,h-.07])box(p,metal,0,y,0,w+.07,.14,d+.07)
 for(let x of [-1,1])for(let z of [-1,1])box(p,wood,x*(w/2-.047),h/2,z*(d/2-.044),.18,h,.18)
 for(let s of [-1,1]){
 box(p,wood,0,h/2,d*s/2,Math.hypot(w-.2,h-.25),.15,.085).rotation.z=.73
 box(p,wood,w*s/2,h/2,0,.085,.15,Math.hypot(d-.2,h-.25)).rotation.x=.74
 }
 }
 for(let [a,b,w,d,h,type] of terrain(dock?1:0)){
 const p=group(staticSet,(a+w/2)/25,0,(b+d/2)/25);w/=25;d/=25
 if(type==='house')warehouse(p,w,h,d,1)
 else if(type==='box')crate(p,w,h,d)
 else if(type==='red'||type==='blue'){
 if(w<d){p.rotation.y=Math.PI*.5;[w,d]=[d,w]}
 container(p,w,h,d,type==='red')
 }else{
 box(p,stone,0,h/2,0,w,h,d);box(p,dark,0,.15,0,w+.09,.3,d+.08)
 for(const sx of [-1,1])for(const sz of [-1,1]){
 box(p,chalk,sx*(w/2-.16),h*.77,sz*d/2,.16,.28,.03)
 box(p,chalk,sx*w/2,h*.77,sz*(d/2-.16),.03,.28,.16)
 }
 }
 }
 for(let face=0;face<4;face++){
 const edge=group(staticSet,16,0,16);edge.rotation.y=face*Math.PI/2
 const base=group(edge,0,0,-16.21)
 box(base,dock?metal:dark,0,1.26,0,33,2.52,.4)
 for(let j=-16;j<=16;j+=4)box(base,stone,j,1.38,.09,.33,2.77,.52)
 for(let j=-15;j<=15;j+=3){
 const h=2.55+random()*.14
 rod(base,metal,[j,h,0],[j,h+.87,0],.033)
 }
 for(let k=0;k<3;k++)rod(base,wire,[-16,2.72+k*.26,0],[16,2.72+k*.26,0],.014)
 const gate=group(base,0,0,.22)
 box(gate,metal,0,1.83,0,5.8,3.66,.12)
 for(let i=-2.7;i<3;i+=.26)box(gate,0x44494b,i,1.76,.065,.042,3.38,.05)
 box(gate,stone,0,3.8,0,6.32,.28,.48)
 for(const x of [-3,3])box(gate,stone,x,1.88,0,.36,3.76,.42)
 sign(gate,dock?'PIER 7':face===1?'B  09':'A  09',0,3.09,.13,2.44,.88)
 for(const x of [-1.8,1.8])box(gate,glow,x,3.59,.16,.83,.08,.14)
 for(let j=-22;j<=22;j+=7.4){
 const house=group(base,j,0,-4.1-random()*4)
 if(dock){
 container(house,7,2.65,3.2,random()>.5)
 if(random()>.28)container(group(house,0,2.67,0),6.8,2.64,3.2,random()>.5)
 }else warehouse(house,7.18,3.23+3*Math.floor(random()*3),5.1,Math.floor(random()*3))
 }
 // Utility poles, sagging cables and silhouettes outside the playable bounds.
 for(const x of [-11,11]){
 box(base,wood,x,3.77,-.4,.24,7.54,.24)
 box(base,metal,x,7.13,-.4,.18,.15,2.25)
 }
 for(let l=0;l<3;l++){
 const path=t=>[22*t-11,7.26-Math.sin(t*Math.PI)*(1.3+l*.29),-.98+l*.59]
 for(let j=0;j<12;j++)rod(base,wire,path(j/12),path((j+1)/12),.022,5)
 }
 if(dock||face===2){
 const crane=group(base,-8+random()*11,0,-13)
 for(const x of [-.81,.81]){
 box(crane,chalk,x,8,0,.26,16,.38)
 box(crane,chalk,0,14.3+x,0,19,.21,.36)
 }
 for(let i=0;i<12;i++){
 box(crane,chalk,0,i*1.3+.6,0,2.06,.12,.21).rotation.z=i%2?.66:-.66
 box(crane,chalk,-8.38+1.51*i,14.3,0,2.2,.14,.21).rotation.z=i%2?.81:-.81
 }
 box(crane,metal,-5.2,13,0,2.49,1.17,1.5)
 rod(crane,wire,[7,14,0],[7,9,0],.045)
 box(crane,gold,0,16.24,0,.23,.19,.24)
 }
 for(let i=0;i<10;i++){
 const p=group(base,random()*94-47,0,-22-random()*20)
 const h=3+random()*14
 box(p,random()>.55?dark:plaster,0,h*.5,0,random()*6+3,h,4)
 }
 }
 for(let i=0;i<450;i++){
 const r=.025+random()**3*.21,x=random()*32,z=random()*32
 const piece=box(staticSet,i%3===0?dark:stone,x,.012,z,r,r*.29,r*.67)
 piece.rotation.y=random()*6.28
 }
 // Ground contact shadows for walls and crates.
 const shade=painted(64,64,c=>{
 const gr=c.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'#0009');gr.addColorStop(1,'#0000')
 c.fillStyle=gr;c.fillRect(0,0,64,64)
 })
 const sm=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
 for(const [a,b,w,d] of terrain(dock?1:0)){
 const o=mesh(staticSet,new T.PlaneGeometry(w/25+2,d/25+2),sm,(a+w/2)/25,.014,(b+d/2)/25);o.rotation.x=-Math.PI/2
 }
 batch(staticSet)
 // Soft blown smoke beyond the outer walls.
 const smoke=painted(128,128,(c,w,h)=>{
 for(let i=0;i<160;i++){
 const a=random()*6.28,d=random()*42,u=64+Math.cos(a)*d,v=64+Math.sin(a)*d
 const gr=c.createRadialGradient(u,v,1,u,v,7+random()*15)
 gr.addColorStop(0,'#cdc9c456');gr.addColorStop(1,'#ffffff00')
 c.fillStyle=gr;c.fillRect(0,0,w,h)
 }
 })
 const haze=[]
 for(let side of [-1,1])for(let j=0;j<11;j++){
 const m=new T.SpriteMaterial({map:smoke,color:j%2?0x473f3d:0x302e2c,opacity:(dock?.32:.58)*(1-j/13),transparent:true,depthWrite:false,rotation:random()*6})
 const s=new T.Sprite(m)
 s.position.set(16+side*21,3+j*1.54,16+side*(6+j*.92)+random()*1.65)
 s.scale.setScalar((5+j*.61)*(j%2?.81:1.05));scene.add(s);haze.push(s)
 }
 scene.userData.haze=haze
 const fire=painted(64,64,c=>{
 const g=c.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#ffffff');g.addColorStop(.25,'#ffba37e8');g.addColorStop(.65,'#ff5e0d88');g.addColorStop(1,'#ff3c0000');c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const flames=[]
 for(const side of [-1,1])for(let j=0;j<8;j++){
 const lamp=new T.Sprite(new T.SpriteMaterial({map:fire,blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 lamp.position.set(16+side*15.57,.32,16+side*(5.25+random()*1.94))
 scene.add(lamp);flames.push(lamp)
 }
 scene.userData.flames=flames
 return scene
}

