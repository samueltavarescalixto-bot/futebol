import * as T from 'three'
let seed=1321
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const V=(...a)=>new T.Vector3(...a)
export function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const colors=new Map()
export function mat(col){
 if(typeof col==='object')return col
 if(!colors.has(col))colors.set(col,new T.MeshStandardMaterial({color:col,roughness:.76}))
 return colors.get(col)
}
export const unlit=(color,opts)=>new T.MeshBasicMaterial({color,...opts})
export function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export function mesh(p,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,mat(m));p.add(o);o.position.set(x,y,z);return o}
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),sphere=new T.SphereGeometry(1,18,12)
export function box(p,m,x,y,z,a,b,c){let o=mesh(p,cube,m,x,y,z);o.scale.set(a,b,c);return o}
export function ell(p,m,x,y,z,a,b=a,c=a){let o=mesh(p,sphere,m,x,y,z);o.scale.set(a,b,c);return o}
export function rect(p,m,x,y,z,a,b){let o=mesh(p,plane,m,x,y,z);o.scale.set(a,b,1);return o}
const glow=canvas(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffffff');g.addColorStop(.25,'#ffffffad');g.addColorStop(.61,'#ffffff45');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
export function shadow(p,x,z,w,l,opacity=.8){const m=unlit(0x021526,{map:glow,transparent:true,opacity,depthWrite:false});const o=rect(p,m,x,.014,z,w,l);o.rotation.x=-Math.PI/2;return o}
function flare(p,x,y,z,w,h,color,opacity=.7){
 let o=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,1)
}
export function sunset(){
 return canvas(2048,1024,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,460)
 ;['#4040a1','#7955bd','#bb6db4','#ff958e','#ffc57a','#ffe39d'].forEach((s,i)=>g.addColorStop(i/5,s))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<110;i++){
 let x=rnd()*w,y=25+rnd()*260,a=rnd()*110+35
 c.fillStyle=i%2?'#ffd79829':'#aa59a81f';c.beginPath();c.ellipse(x,y,a,1+rnd()*6,-.04,0,7);c.fill()
 }
 for(let i=0;i<24;i++){
 let x=rnd()*w,y=rnd()*220+30,a=rnd()*190+80
 g=c.createLinearGradient(0,y-45,0,y+5);g.addColorStop(0,'#824fa673');g.addColorStop(.8,'#f78da0aa');g.addColorStop(1,'#ffddac99');c.fillStyle=g
 c.beginPath()
 for(let j=0;j<14;j++){let xx=x+a*(j/7-1),r=(1-Math.abs(j-7)/8)*rnd()*30+3;c.moveTo(xx,y);c.ellipse(xx,y-r*.64,50,r,-.015,0,7)}
 c.fill()
 }
 g=c.createRadialGradient(1420,136,23,1420,136,390);g.addColorStop(0,'#ffffba');g.addColorStop(.25,'#ffb44dc0');g.addColorStop(1,'#ff774400');c.fillStyle=g;c.fillRect(0,0,w,h)
 c.beginPath();c.arc(1420,136,39,0,7);c.fillStyle='#fffdeb';c.fill()
 for(let j=0;j<3;j++){
 c.fillStyle=['#aa5790aa','#774d8d','#4c3978'][j];c.beginPath();c.moveTo(0,h)
 for(let x=0;x<=w+10;x+=7){let y=253+j*29+Math.sin(x*.011+j*10)*26+Math.sin(x*.025+j)*12+rnd()*6
 c.lineTo(x,y)}
 c.lineTo(w,h);c.fill()
 }
 for(let i=0;i<130;i++){
 let x=rnd()*w,a=rnd()*33+9,y=229+rnd()*120+Math.cos(x*.015)*36
 c.fillStyle='#4d3d7fbb';c.fillRect(x,y,a,h);c.fillRect(x+a*.3,y-5,a*.5,9)
 if(i%6===1)c.fillRect(x+a*.5,y-23,2,24)
 c.fillStyle='#ffce9999'
 for(let v=y+6;v<320;v+=7)for(let u=x+3;u<x+a-3;u+=6)if(rnd()<.24)c.fillRect(u,v,3,2)
 }
 })
}
function lawn(p){
 const map=canvas(1024,1024,(c,w,h)=>{
 c.fillStyle='#23834e';c.fillRect(0,0,w,h)
 for(let i=0;i<120000;i++){
 c.fillStyle=i%2?'rgba(148,208,66,0.18)':'rgba(2,47,53,0.22)';c.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*7)
 }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(14,12)
 let turf=rect(p,new T.MeshStandardMaterial({map}),0,0,15,100,85);turf.rotation.x=-Math.PI/2
 const stripe=unlit(0xdfff71,{transparent:true,opacity:.093,depthWrite:false})
 for(let z=-6;z<48;z+=7)rect(p,stripe,0,.001,z,72,3.5).rotation.x=-Math.PI/2
 const line=unlit(0xf3fff5,{transparent:true,opacity:.89})
 function mark(x,z,a,b){rect(p,line,x,.009,z,a,b).rotation.x=-Math.PI/2}
 mark(0,0,68,.115)
 for(let [d,a] of [[16.5,40.3],[5.5,18.3]]){mark(0,d,a,.115);for(let s of [-1,1])mark(s*a/2,d,.11,d)}
 ell(p,line,0,.009,11,.14,.006,.14)
 mesh(p,new T.RingGeometry(9.1,9.21,64,1,Math.PI+.65,Math.PI-1.3),line,0,.009,11).rotation.x=-Math.PI/2
}
function stadium(p){
 const crowd=canvas(1536,384,(c,w,h)=>{
 c.fillStyle='#191939';c.fillRect(0,0,w,h)
 let colors=['#537fc9','#aaaaff','#342c68','#7548bd','#ff6560','#122846','#f6cc77','#ffaa81','#0869b1','#f5f7ff']
 for(let i=0;i<15;i++){
 const y=10+i*26;c.fillStyle='#555488';c.fillRect(0,y+18,w,2)
 for(let j=0;j<98;j++){
 const x=j*16+rnd()*5;if(j%32<3)continue
 let a=y+rnd()*9,b=rnd()
 c.fillStyle=b<.36?'#212048':colors[Math.floor(rnd()*colors.length)]
 c.fillRect(x,a,14,18)
 if(b>.74){c.fillRect(x-2,a-5,3,14);c.fillRect(x+12,a-6,3,16)}
 c.fillStyle=rnd()<.48?'#f5b399':'#935f64';c.fillRect(x+3,a-6,8,8)
 c.fillStyle='#141b39';c.fillRect(x+2,a-8,10,4)
 }
 }
 for(let i=0;i<130;i++){c.fillStyle='#fffcf2';c.fillRect(rnd()*w,rnd()*h,3,3)}
 })
 const banner=canvas(2048,100,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,w,0)
 ;['#271373','#7936e7','#173bc0','#6226d4','#161e76'].forEach((s,i)=>g.addColorStop(i*.25,s));c.fillStyle=g;c.fillRect(0,0,w,h)
 c.font='italic 900 67px Arial';c.textAlign='center'
 for(let i=0;i<4;i++){
 let x=256+512*i;c.fillStyle=i%2?'#bdff3c':'#ffffff';c.fillText('CURVA FC',x,74)
 for(let j=0;j<3;j++){c.save();c.translate(x+205+j*17,25);c.transform(1,0,-.4,1,0,0);c.fillRect(0,0,11,50);c.restore()}
 }
 })
 const fans=unlit(0x928bc1,{map:crowd}),ads=unlit(0xffffff,{map:banner}),neon=unlit(0xb8efff),rim=unlit(0x9454fc)
 for(let i=-3;i<=3;i++){
 let a=i*.507,st=group(p,Math.sin(a)*32,0,22-Math.cos(a)*32);st.rotation.y=-a
 let tall=Math.min(Math.abs(i),2)
 rect(st,ads,0,.51,0,16.65,1.02)
 box(st,neon,0,1.035,0,16.66,.04,.04)
 const height=3.55+tall*.97
 rect(st,fans,0,.9+height*.5,-3,18.4,Math.hypot(height,5.5)).rotation.x=-Math.atan(5.5/height)
 box(st,0x222143,0,height+1.06,-5.2,19.7,.44,1.35)
 box(st,rim,0,height+1.15,-4.5,19.7,.08,.1)
 box(st,neon,0,height+.89,-4.5,19.7,.06,.1)
 for(let j=-4;j<=4;j++){
 let x=j*2.1,y=height+.68
 box(st,0x322853,x,y+1,-5.5,.04,2,.04)
 let flag=box(st,unlit(j%2?0x9752fa:0x32dfed),x+.49,y+1.68,-5.5,1,.64,.045);flag.rotation.z=.1
 }
 }
 const lamps=canvas(600,220,(c,w,h)=>{
 c.fillStyle='#302e69';c.fillRect(0,0,w,h);c.fillStyle='white';c.shadowBlur=21;c.shadowColor='#a8daff'
 for(let i=0;i<11;i++)for(let j=0;j<4;j++)c.fillRect(i*54+8,j*54+8,40,40)
 })
 for(let s of [-1,1])for(let x of [10.25,22]){
 let o=group(p,s*x,0,-13),y=x>15?10:7.3;o.rotation.y=-s*.29
 box(o,0x26274b,0,y/2,0,.29,y,.28)
 let l=rect(o,unlit(0xffffff,{map:lamps}),0,y,0,4.45,1.65);l.rotation.z=s*.07
 flare(o,0,y,.15,10,6,0xc3e3ff,.95);flare(o,0,y,.24,14,1.25,0xcdeaff,.6)
 }
}
function goal(p){
 const white=unlit(0xfffaff)
 const net=canvas(512,256,c=>{c.strokeStyle='#f2faffcc';c.lineWidth=1.4;c.beginPath();for(let j=0;j<=512;j+=16){c.moveTo(j,0);c.lineTo(j,256);c.moveTo(0,j);c.lineTo(512,j)}c.stroke()})
 net.wrapS=net.wrapT=T.RepeatWrapping;net.repeat.set(1.52,1)
 const m=unlit(0xffffff,{map:net,side:T.DoubleSide,transparent:true,depthWrite:false})
 rect(p,m,0,1.22,-1.55,7.32,2.44)
 rect(p,m,0,2.43,-.775,7.32,1.55).rotation.x=Math.PI/2
 const side=m.clone();side.map=net.clone();side.map.repeat.set(.33,1)
 for(let s of [-1,1]){
 rect(p,side,s*3.66,1.22,-.77,1.54,2.44).rotation.y=Math.PI/2
 box(p,white,s*3.66,1.22,0,.115,2.5,.115)
 box(p,0xb5ccdc,s*3.66,1.22,-1.55,.055,2.44,.055)
 box(p,white,s*3.66,2.44,-.77,.065,.065,1.55)
 box(p,white,s*3.66,.03,-.77,.055,.055,1.55)
 }
 box(p,white,0,2.44,0,7.43,.115,.115)
 box(p,0xb5ccdc,0,2.44,-1.55,7.32,.055,.055)
}
export function world(scene){
 scene.background=sunset()
 scene.add(new T.HemisphereLight(0xfff4f5,0xc0b6d8,1.85))
 const sun=new T.DirectionalLight(0xffdfaf,2.25);sun.position.set(5,8,2);scene.add(sun)
 const edge=new T.DirectionalLight(0xffc387,3.1);edge.position.set(3,3,-6);scene.add(edge)
 lawn(scene)
 const stands=group(scene);stadium(stands)
 const back=stands.clone();back.rotation.y=Math.PI;back.position.z=44;scene.add(back)
 const posts=group(scene);goal(posts)
 const nets=posts.children.filter(o=>o.material.transparent||o.position.z<-.1)
 return defend=>{stands.visible=!defend;back.visible=defend;nets.forEach(o=>o.visible=!defend)}
}


