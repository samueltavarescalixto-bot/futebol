import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {continents,seas,capitals,groupOf,adjacent} from './dominion.js'
const palette=[0x51bbf6,0xff6b52,0xf8edc2]
const land=[0xb2dcd6,0x9ac965,0xaf8c91,0x51b58a,0xe8b862,0x8fcfa1]
const team=[0x218eef,0xe64134,0x565b59]
let seed=28
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const V=(...args)=>new T.Vector3(...args)
const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
const mats=new Map()
function paint(c){
 if(c.isMaterial)return c
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.89,flatShading:true}))
 return mats.get(c)
}
const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),sphere=new T.SphereGeometry(1,10,7)
const cone=new T.ConeGeometry(1,1,7),cyl=new T.CylinderGeometry(1,1,1,12)
function obj(p,geo,c,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(geo,paint(c));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
}
const box=(p,...a)=>obj(p,cube,...a)
const ball=(p,...a)=>obj(p,sphere,...a)
const tube=(p,c,x,y,z,w,h)=>obj(p,cyl,c,x,y,z,w,h,w)
const peak=(p,c,x,y,z,w,h)=>obj(p,cone,c,x,y,z,w,h,w)
function merge(root){
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert(),geos=[]
 root.traverse(m=>{
 if(!m.isMesh)return
 const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 g.applyMatrix4(inverse.clone().multiply(m.matrixWorld))
 const tint=m.material.color,arr=new Float32Array(g.attributes.position.count*3)
 for(let j=0;j<arr.length;j+=3)tint.toArray(arr,j)
 g.setAttribute('color',new T.BufferAttribute(arr,3))
 g.deleteAttribute('uv');geos.push(g)
 })
 root.clear()
 if(geos.length){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,flatShading:true})
 obj(root,mergeGeometries(geos),mat,0,0,0)
 for(const g of geos)g.dispose()
 }
 return root
}
function dispose(group){
 group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
 group.clear()
}
function tree(root,x,z,s,c){
 const p=group(root,x,0,z);p.scale.setScalar(s)
 tube(p,0x72462f,0,.19,0,.07,.4)
 if(c===4){
 const trunk=tube(p,0x89623e,0,.36,0,.065,.76);trunk.rotation.z=.14
 for(let i=0;i<6;i++){const l=group(p,-.05,.71,0);l.rotation.y=i*1.04
 obj(l,rock,0x429658,.18,0,0,.34,.073,.108).rotation.z=-.3}
 }else{
 const col=c===0?0x24626c:c===2?0x6f4740:c===3?0x08754e:0x277349
 peak(p,col,0,.46,0,.31,.63)
 peak(p,c===0?0xe4ffff:c===2?0xf49a49:0x529438,0,.72,0,.234,.62)
 }
}
function mountain(p,x,z,s,c){
 const node=group(p,x,0,z);node.scale.setScalar(s)
 const base=peak(node,c===4?0xb06e43:c===2?0x614960:0x747e80,0,.46,0,.81,1.38)
 base.scale.z=.69;base.rotation.z=.09
 const top=peak(node,c===4?0xf8c977:c===2?0xff704c:0xf4ffff,-.035,.93,0,.31,.55)
 top.scale.z=.265;top.rotation.z=.09
}
function castle(p,x,z,side,level,capital){
 const node=group(p,x,.02,z),col=team[side]
 const stone=capital?0xffebaf:0xe1dacf
 box(node,0x725e51,0,.085,0,1.17,.16,.94)
 box(node,stone,0,.36,0,1.01,.46,.82)
 box(node,0x563d37,0,.29,.424,.24,.35,.026)
 for(let k of [-1,1]){
 const h=.72+level*.13
 tube(node,stone,.46*k,h/2,.29,.193,h)
 peak(node,col,.46*k,h+.154,.29,.27,.38)
 box(node,0x403638,.46*k,h-.18,.474,.068,.135,.03)
 }
 box(node,stone,0,.57,0,.51,.96,.44)
 peak(node,col,0,1.22,0,.446,.47)
 tube(node,0x513725,0,1.53,0,.025,.6)
 box(node,capital?0xffbe2d:col,.184,1.739,0,.377,.223,.047)
 if(level>1||capital)for(let a of [-1,1])tube(node,stone,.412*a,.47,-.33,.179,.94)
 if(level>2)box(node,col,0,.07,0,1.35,.15,1.06)
}
function soldier(p,x,z,side,k){
 const node=group(p,x,.02,z),col=team[side]
 node.rotation.y=side?-.45:.37
 for(const s of [-1,1]){
 box(node,0x222838,.085*s,.108,0,.115,.218,.17)
 ball(node,col,.171*s,.35,0,.068,.13,.08)
 }
 tube(node,col,0,.334,0,.155,.255)
 ball(node,0xefae73,0,.579,0,.148,.15,.143)
 ball(node,0x283241,0,.57,.11,.121,.044,.043)
 ball(node,col,0,.675,0,.19,.149,.186)
 tube(node,0x243448,0,.658,0,.202,.035)
 if(k>1)tube(node,0xffc534,0,.41,0,.167,.048)
 if(k===3)peak(node,0xffc534,0,.87,0,.071,.17)
}
function ship(side){
 const root=new T.Group(),col=team[side]
 box(root,0x3b393a,0,.106,0,.81,.216,.313)
 for(const i of [-1,1])obj(root,rock,0x674332,i*.36,.113,0,.24,.14,.167)
 box(root,0xf4b057,0,.227,0,.85,.042,.313)
 tube(root,0x674332,0,.622,0,.03,.86)
 for(const i of [-1,1]){
 const sail=box(root,i===1?col:0xfff5d3,i*.144,.627,0,.254,.54,.049)
 sail.rotation.z=i*.22
 }
 box(root,col,.126,1.02,0,.277,.157,.05)
 return merge(root)
}
function rocket(side){
 const o=new T.Group()
 tube(o,0xfff5d8,0,0,0,.176,.82);peak(o,team[side],0,.565,0,.181,.335)
 peak(o,0xffb42c,0,-.66,0,.15,.56).rotation.z=Math.PI
 for(const s of [-1,1])box(o,team[side],s*.177,-.29,0,.123,.312,.073)
 return merge(o)
}
function slab(coords,h){
 const path=new T.Shape(coords.map(([x,z])=>new T.Vector2(x,-z)))
 const geo=new T.ExtrudeGeometry(path,{depth:h,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:1})
 geo.rotateX(-Math.PI/2)
 return geo
}
function outlines(c){
 const x=3.94+rnd()*.3,z=4.04+rnd()*.26
 const ring=[[0,-z],[-2.3,-z+.32],[-3.5,-z+.83],[-x,-2.1],[-x+.22,0],[-x,-.05+2.2],[-3.4,z-.7],[-2,z-.12],[0,z-.36],[2.1,z],[3.4,z-.8],[x,2],[x-.18,0],[x,-2.15],[3.4,-z+.74],[2,-z+.13]]
 const points=ring.map(([a,b])=>[a+(rnd()-.5)*.74,b+(rnd()-.5)*.64])
 const rim=[]
 for(let j=0;j<16;j++){
 const a=points[j],b=points[(j+1)%16];rim.push(a)
 for(let k=1;k<=3;k++)rim.push([a[0]+(b[0]-a[0])*k/4+(rnd()-.5)*.56,a[1]+(b[1]-a[1])*k/4+(rnd()-.5)*.56])
 }
 const inner=[[0,-2],[1.97,0],[0,2.14],[-2,0]].map(([x,y])=>[x+(rnd()-.5)*.3,y+(rnd()-.5)*.32])
 const side=(a,j,b)=>[inner[a],...Array.from({length:17},(_,k)=>rim[(j+k)%64]),inner[b]]
 return {rim,parts:[side(0,0,3),side(1,48,0),inner,side(3,16,2),side(2,32,1)]}
}
function ocean(){
 const mat=new T.ShaderMaterial({uniforms:{clock:{value:0}},vertexShader:`
 varying vec2 pos;
 void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 uniform float clock;
 varying vec2 pos;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
 float water(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),u.x),u.y);}
 void main(){
 vec2 p=pos*.7;
 float n=water(p*.36)*.62+water(p*.89+clock*.014)*.28+water(p*1.5)*.1;
 float wave=water(p*vec2(3.,19.)+vec2(clock*.58,clock*.26));
 vec3 sea=mix(vec3(.013,.115,.235),vec3(.025,.385,.545),n);
 sea+=vec3(.035,.21,.20)*smoothstep(.75,.99,wave);
 sea+=.024*(step(.986,fract(pos.x/2.))+step(.986,fract(pos.y/2.)));
 gl_FragColor=vec4(sea,1.);
 }`})
 const o=new T.Mesh(new T.PlaneGeometry(160,160),mat);o.rotation.x=-Math.PI/2;return o
}
const centers=[[-1.99,-1.94],[2.07,-1.92],[0,0],[-2.03,1.99],[2.04,1.97]]
export function mapView(field,onSelect){
 const r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 field.appendChild(r.domElement)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-20,20,15,-15,.05,165)
 const seaPlane=ocean();scene.add(seaPlane)
 const sun=new T.DirectionalLight(0xffebbe,2.32)
 sun.position.set(-11,24,13);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.2,far:65});sun.shadow.normalBias=.024;sun.shadow.bias=-.0006
 scene.add(sun,new T.HemisphereLight(0xe5f6ff,0xa0c5bf,1.89))
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false
 const slots=[],regions=[],pick=[],events=group(scene),fleet=[],paths=group(scene)
 let state,selected=-1,target=-1,targets=[],width=0,height=0,port=false,dx=0,dz=0,zoom=1,unit=1,space=0,anim,lastTime=0
 const overlay=document.createElement('div');overlay.className='atlas-pins';field.appendChild(overlay)
 const point=(x,z)=>port?[z,x]:[x,z]
 for(let c=0;c<6;c++){
 const center=group(scene),coast=group(center),props=group(center)
 const {rim,parts}=outlines(c)
 for(const [scale,y,color] of [[1.15,.003,0x188da3],[1.085,.025,0x35bec1],[1.035,.05,0xbaeee0],[1,.083,0xe2b971],[.977,.198,0x705947]]){
 const layer=obj(coast,slab(rim,y===.083?.13:.055),color,0,y,0,scale,1,scale);layer.castShadow=false
 }
 const text=document.createElement('div');text.className='atlas-continent';text.textContent=continents[c][0];overlay.appendChild(text)
 regions.push({center,text,coast,props})
 for(let j=0;j<5;j++){
 const id=c*5+j,[x,z]=centers[j]
 const tile=obj(coast,slab(parts[j].map(([a,b])=>[(a*.965-x)*.973+x,(b*.965-z)*.973+z]),.186),new T.MeshStandardMaterial({color:land[c],roughness:.9}),0,.224,0)
 tile.userData.id=id;pick.push(tile)
 const pin=document.createElement('button');pin.className='atlas-pin';pin.dataset.id=id
 pin.onclick=e=>{e.stopPropagation();onSelect(id)}
 overlay.appendChild(pin)
 const token=group(center)
 slots.push({id,tile,c,token,pin,point:V(),signature:''})
 for(let m=0;m<3;m++){
 const sx=j===2?.35:(j%2===0?1:-1)
 const edge=j===2?-.95:Math.sign(z)*1.04
 tree(props,x+sx*(.3+m*.32),z+edge+(rnd()-.5)*.57,.44+rnd()*.54,c)
 }
 if(j!==2){
 const a=x*.78,b=z+Math.sign(z)*.96
 mountain(props,a,b,.83+rnd()*.5,c)
 mountain(props,a+Math.sign(x)*.6,b-.2,.56+rnd()*.33,c)
 }else{
 for(let l=0;l<3;l++)obj(props,rock,0xffc02f,-.91+l*.22,.19,-.74,.15,.3+rnd()*.18,.17)
 }
 }
 for(let m=0;m<21;m++){
 const [x,z]=rim[Math.floor(rnd()*64)]
 obj(props,rock,0x8e8578,x*1.07,-.355,z*1.07,.14+rnd()*.19,.09+rnd()*.24,.15+rnd()*.13)
 }
 props.position.y=.412;merge(props)
 }
 const routes=seas.map(([a,b],idx)=>{
 const m=new T.LineDashedMaterial({color:0xe8ffff,dashSize:.204,gapSize:.135,transparent:true,opacity:.79})
 const o=new T.Line(new T.BufferGeometry(),m);paths.add(o)
 const boat=idx%2===0?ship(idx%3===0?0:1):null
 if(boat){scene.add(boat);fleet.push(boat)}
 return {a,b,o,boat}
 })
 function arrange(){
 for(const [i,{center,coast,props}] of regions.entries()){
 const [x,z]=point((i%3-1)*10.48,(Math.floor(i/3)-.5)*10.83)
 center.position.set(x,0,z)
 for(const o of [coast,props]){o.rotation.y=port?Math.PI/2:0;o.scale.x=port?-1:1}
 }
 for(const s of slots){
 const [x,z]=point(...centers[s.id%5])
 s.point.copy(regions[s.c].center.position).add(V(x,.41,z))
 s.token.position.set(x,.415,z)
 }
 scene.updateMatrixWorld(true)
 for(const {a,b,o,boat} of routes){
 const start=slots[a].point.clone(),end=slots[b].point.clone(),dir=end.clone().sub(start).normalize()
 start.y=end.y=.159
 o.geometry.dispose()
 o.geometry=new T.BufferGeometry().setFromPoints([start.clone().addScaledVector(dir,1.78),end.clone().addScaledVector(dir,-1.78)])
 o.computeLineDistances()
 if(boat){boat.position.copy(start.lerp(end,.5));boat.rotation.y=-Math.atan2(dir.z,dir.x)+.35}
 }
 r.shadowMap.needsUpdate=true
 }
 let bounds
 function place(el,v,off=0){
 const a=v.clone().project(cam)
 el.style.left=((a.x+1)*innerWidth/2-bounds.left)+'px';el.style.top=((1-a.y)*innerHeight/2-bounds.top+off)+'px'
 }
 function project(){
 const span=width/unit/zoom,h=height/unit/zoom
 dx=Math.max(-space,Math.min(space,dx));dz=Math.max(-space,Math.min(space,dz))
 cam.left=-span/2-bounds.left/unit/zoom;cam.right=cam.left+innerWidth/unit/zoom;cam.top=h/2+bounds.top/unit/zoom;cam.bottom=cam.top-innerHeight/unit/zoom
 cam.position.set(dx,46,dz+30);cam.lookAt(dx,0,dz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 for(const s of slots)place(s.pin,s.point,Math.min(22,unit*.48*zoom))
 regions.forEach(({center,text})=>place(text,center.position.clone().add(V(0,.51,-4.49))))
 }
 function resize(){
 width=field.clientWidth;height=field.clientHeight
 if(!height||!width)return
 port=width/height<1.13
 unit=Math.min(width/(port?21:31.4),height/(port?26.9:18.45))
 space=port?15:13
 bounds=field.getBoundingClientRect()
 Object.assign(canvas.style,{left:-bounds.left+'px',top:-bounds.top+'px',width:innerWidth+'px',height:innerHeight+'px'})
 r.setPixelRatio(Math.min(devicePixelRatio,2,1850/Math.max(innerWidth,innerHeight)));r.setSize(innerWidth,innerHeight,false)
 field.style.setProperty('--pixel',Math.max(22,Math.min(39,unit*1.14))+'px')
 arrange();project()
 }
 function update(g,from,to,available=[]){
 state=g;selected=from;target=to;targets=available
 slots.forEach(s=>{
 const t=g.tiles[s.id],owned=t.owner<2,capital=capitals.includes(s.id)
 const key=[t.owner,t.units,t.fort,g.players[t.owner]?.level[0]].join('-')
 if(s.signature!==key){
 s.signature=key;dispose(s.token)
 if(capital||t.fort)castle(s.token,-.43,-.48,t.owner,t.fort,capital)
 if(owned){
 const troops=Math.min(3,Math.ceil(t.units/4))
 for(let i=0;i<troops;i++)soldier(s.token,.54-i*.43*(capital||t.fort?.12:1),-.07-i*.3,t.owner,g.players[t.owner].level[0])
 const col=team[t.owner]
 tube(s.token,0x432b28,.82,.69,-.53,.032,1.37)
 box(s.token,col,1.133,1.134,-.53,.62,.41,.069)
 box(s.token,0xfff5e3,1.12,1.15,-.485,.105,.103,.018)
 }else{
 for(let k=0;k<(s.id%5===2?2:1);k++){
 box(s.token,0xf3dcad,.38+k*.54,.185,-.33,.4,.36,.4)
 peak(s.token,0x875d47,.38+k*.54,.507,-.33,.37,.35)
 }
 }
 merge(s.token)
 s.pin.innerHTML=(capital?'<b>♛</b>':'')+t.units+(t.fort?'<i>'+t.fort+'</i>':'')
 s.pin.setAttribute('aria-label',continents[s.c][s.id%5+1]+', '+t.units+' soldados')
 }
 const active=from===s.id||to===s.id
 s.pin.className='atlas-pin own'+t.owner+(active?' current':'')+(available.includes(s.id)?' available':'')
 const color=new T.Color(land[s.c]);if(owned)color.lerp(new T.Color(palette[t.owner]),.79)
 if(active)color.lerp(new T.Color(0xffdd75),.62)
 s.tile.material.color.copy(color)
 s.tile.material.emissive.setHex(active?0x635121:available.includes(s.id)?0x243022:0)
 })
 routes.forEach(({a,b,o,boat})=>{
 const own=g.tiles[a].owner===g.tiles[b].owner?g.tiles[a].owner:2
 o.material.color.setHex(own===2?0xbbefff:palette[own])
 })
 r.shadowMap.needsUpdate=true
 }
 function animate(event){
 dispose(events);anim=null
 if(!event||!['move','rocket','recruit','fort'].includes(event.kind))return
 let marker
 if(event.kind==='rocket')marker=rocket(event.side)
 else if(event.water)marker=ship(event.side)
 else{marker=new T.Group();soldier(marker,0,0,event.side,1);merge(marker)}
 events.add(marker)
 anim={event,marker,start:performance.now()}
 }
 let pointers=new Map(),dragged=false,prevGap=0
 function scale(m){
 zoom=Math.max(1,Math.min(2.9,zoom*m));if(zoom===1)dx=dz=0;project()
 }
 const canvas=r.domElement
 canvas.onwheel=e=>{e.preventDefault();scale(e.deltaY>0?.88:1.15)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragged=pointers.size>1;prevGap=0}
 canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId)
 if(!p)return
 const a=e.clientX-p.x,b=e.clientY-p.y
 if(Math.abs(a)+Math.abs(b)>3)dragged=true
 if(pointers.size===2){
 p.x=e.clientX;p.y=e.clientY
 const [u,v]=[...pointers.values()],gap=Math.hypot(u.x-v.x,u.y-v.y)
 if(prevGap>0)scale(gap/prevGap)
 prevGap=gap
 }else if(dragged&&zoom>1){
 dx-=a/(unit*zoom);dz-=b/(unit*.838*zoom);project();p.x=e.clientX;p.y=e.clientY
 }
 }
 canvas.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(dragged)return
 const rect=canvas.getBoundingClientRect(),cast=new T.Raycaster()
 cast.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
 const hit=cast.intersectObjects(pick,false)[0]
 if(hit)onSelect(hit.object.userData.id)
 }
 canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 new ResizeObserver(resize).observe(field)
 resize()
 function tick(t){
 requestAnimationFrame(tick)
 if(document.hidden||!height||t-lastTime<30)return
 lastTime=t;const time=t*.001
 seaPlane.material.uniforms.clock.value=time
 fleet.forEach((o,i)=>{o.position.y=.101+Math.sin(time*2+i)*.039;o.rotation.z=Math.sin(time*1.75+i)*.053})
 if(anim){
 const {marker,event,start}=anim,u=Math.min(1,(t-start)/870)
 const a=slots[event.from].point,b=slots[event.to??event.from].point
 marker.position.copy(a).lerp(b,u);marker.position.y+=.42+Math.sin(u*Math.PI)*(event.kind==='rocket'?5:event.water?.27:1.35)
 if(event.kind==='rocket')marker.quaternion.setFromUnitVectors(V(0,1,0),V(b.x-a.x,16*Math.cos(Math.PI*u),b.z-a.z).normalize())
 if(event.water)marker.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x)
 if(u>=1){anim=null;dispose(events)}
 }
 r.render(scene,cam)
 }
 requestAnimationFrame(tick)
 return {update,animate,scale,reset(){zoom=1;dx=dz=0;project()},focus(id){zoom=1.68;dx=slots[id].point.x*.69;dz=slots[id].point.z*.69;project()}}
}


