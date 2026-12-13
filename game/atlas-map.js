import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {regions,size} from './dominion.js'
// The server can assign a predicted sequence number to the other player.
// Reuse a formation only when its team, route and headcount still match.
export const marchKey=({id,side,from,to,num})=>[side,id,from,to,num].join(':')
const team=[0x1273ff,0xfa3023,0x565b59]
let seed=28
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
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


// Geographic silhouettes, split along the perpendicular bisectors of the region centres.
const continents=[
 [[0,1,2,3],[[3,21],[6,17],[5,15],[13,13],[18,16],[24,13],[29,14],[31,11],[38,12],[41,16],[39,19],[44,17],[49,22],[46,26],[39,27],[36,31],[34,35],[37,39],[35,40],[31,37],[28,39],[31,43],[36,41],[36,45],[40,47],[38,49],[31,46],[26,44],[22,39],[20,36],[19,40],[16,33],[16,27],[14,24],[11,23],[5,26],[9,21]]],
 [[4],[[44,11],[51,9],[63,11],[61,16],[56,19],[53,23],[49,19],[48,15]]],
 [[5,6,7,8],[[36,49],[41,46],[50,48],[52,52],[61,55],[60,61],[55,64],[53,69],[49,73],[47,79],[48,84],[44,83],[41,78],[40,70],[40,64],[36,59],[34,55]]],
 [[9,10,11],[[65,30],[70,27],[76,26],[80,24],[77,22],[73,23],[75,18],[82,12],[89,13],[91,17],[88,21],[94,23],[93,30],[90,34],[85,33],[82,38],[79,34],[77,32],[79,37],[75,35],[73,33],[70,37],[65,36]]],
 [[9],[[65,20],[69,19],[70,21],[65,22]]],
 [[10],[[67,23],[68,20],[71,24],[71,26],[67,26]]],
 [[12,13,14,15],[[61,47],[65,41],[70,39],[77,38],[80,41],[88,40],[91,47],[96,49],[90,56],[90,61],[87,64],[89,69],[85,75],[80,76],[76,68],[75,62],[73,55],[67,55],[63,53]]],
 [[15],[[93,63],[95,61],[94,69],[91,71],[91,67]]],
 [[16,17,18,19,20,21,22],[[90,15],[98,12],[102,15],[109,12],[116,13],[123,10],[133,14],[138,12],[144,14],[156,15],[153,20],[149,19],[146,26],[144,28],[144,21],[139,23],[134,27],[137,30],[133,35],[131,39],[128,40],[132,47],[130,51],[125,47],[125,53],[122,51],[120,43],[117,42],[112,51],[109,52],[106,44],[102,42],[103,45],[96,48],[91,39],[86,37],[89,34],[94,32],[92,27],[94,22],[90,20]]],
 [[18],[[143,29],[143,34],[139,38],[136,38],[140,34]]],
 [[23],[[124,55],[129,55],[134,52],[137,55],[135,60],[129,60]]],
 [[23],[[139,57],[144,55],[151,59],[150,61],[142,60]]],
 [[23],[[119,52],[124,57],[126,61],[122,60],[118,55]]],
 [[24,25],[[115,71],[120,68],[125,64],[130,65],[134,62],[138,65],[142,63],[144,67],[148,72],[145,78],[140,80],[134,76],[130,75],[123,78],[116,77]]],
 [[25],[[153,75],[155,77],[150,84],[148,82]]]
]
function clip(poly,i,j){
 const [x,y]=regions[i],[u,v]=regions[j]
 const d=([a,b])=>(a-(x+u)/2)*(u-x)+(b-(y+v)/2)*(v-y)
 const out=[]
 poly.forEach((p,k)=>{
 const q=poly[(k+1)%poly.length],a=d(p),b=d(q)
 if(a<=0)out.push(p)
 if((a>0)!==(b>0))out.push([p[0]+(q[0]-p[0])*a/(a-b),p[1]+(q[1]-p[1])*a/(a-b)])
 })
 return out
}
const ratio=.825,Z=y=>(y-45)/ratio
function slab(poly,h){
 const path=new T.Shape(poly.map(([x,y])=>new T.Vector2(x-80,-Z(y))))
 const geo=new T.ExtrudeGeometry(path,{depth:h,bevelEnabled:true,bevelSize:.024,bevelThickness:.03,bevelSegments:1})
 geo.rotateX(-Math.PI/2);return geo
}
function expand(poly,f){
 const a=poly.reduce((v,p)=>[v[0]+p[0]/poly.length,v[1]+p[1]/poly.length],[0,0])
 return poly.map(p=>p.map((x,i)=>a[i]+(x-a[i])*f))
}
function soldier(side){
 const root=new T.Group(),col=team[side]
 for(const s of [-1,1]){
 box(root,0x202e4a,.15*s,.115,.06,.23,.23,.36)
 tube(root,col,.15*s,.29,0,.119,.23)
 ball(root,col,.31*s,.59,0,.129,.215,.135)
 ball(root,0x283550,.31*s,.46,.095,.114,.105,.108)
 }
 tube(root,col,0,.582,0,.286,.429)
 tube(root,0x283453,0,.43,0,.294,.084)
 box(root,0xffcd4c,0,.435,.29,.122,.084,.043)
 ball(root,0x24334c,0,.923,0,.352,.326,.33)
 ball(root,0xffba7e,0,.948,.188,.313,.25,.253)
 for(const s of [-1,1])ball(root,0x292036,.111*s,.979,.419,.042,.066,.032)
 ball(root,col,0,1.208,-.068,.425,.34,.395)
 tube(root,col,0,1.145,-.03,.44,.1).rotation.x=-.174
 box(root,0xffffff,0,1.285,.324,.132,.095,.021)
 return merge(root)
}
function flag(side){
 const o=new T.Group()
 tube(o,0x714529,0,1.47,0,.084,2.94)
 ball(o,0xffd246,0,3,0,.164,.164,.164)
 for(let i=0;i<5;i++)box(o,team[side],.23+i*.4,2.24+Math.sin(i*1.5)*.1,.15*Math.sin(i),.414,1.12,.196)
 return merge(o)
}
function water(){
 const mat=new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:`
 varying vec2 pos;
 void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 pos;uniform float t;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),u.x),u.y);}
 void main(){
 vec2 p=pos*.07;
 float n=noise(p*.47)*.65+noise(p*2.+t*.021)*.35;
 vec3 sea=mix(vec3(.01,.56,.875),vec3(.025,.919,.934),n);
 float w=noise(p*vec2(4.,24.)+vec2(t*.42,t*.3));
 sea+=vec3(.38,.18,.08)*smoothstep(.74,.99,w);
 sea+=.045*noise(p*vec2(3.,8.)+vec2(t*.3,0.));
 gl_FragColor=vec4(sea,1.);}`})
 const o=new T.Mesh(new T.PlaneGeometry(600,600),mat);o.rotation.x=-Math.PI/2;return o
}


export function mapView(el,send,frame){
 const r=new T.WebGLRenderer({antialias:true,alpha:false})
 el.appendChild(r.domElement)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-80,80,45,-45,.1,490)
 const sea=water(),sun=new T.DirectionalLight(0xffebcf,2.14)
 sun.position.set(-57,103,45)
 scene.add(sea,sun,new T.HemisphereLight(0xfffcfc,0xffcfb3,1.72))
 const pieces=regions.map(()=>[]),env=group(scene),pick=[]
 const soldiers=[soldier(0),soldier(1)],flags=[flag(0),flag(1)]
 const shadow=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x503123,transparent:true,opacity:.26,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2
 const place=(o,x,y,h=1.57)=>{o.position.set(x-80,h,Z(y));return o}
 const shade=(p,x,y,s)=>{const m=shadow.clone();place(m,x+.25,y-.1,1.565);m.scale.set(s,s*.8,1);p.add(m)}
 const sands=[0xffda79,0xffdf84,0xffd06a,0xffdb76]
 for(const [ids,shape] of continents){
 const edge=[]
 shape.forEach((a,k)=>{
 const b=shape[(k+1)%shape.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.28)
 edge.push(a)
 for(let m=1;m<n;m++)edge.push([a[0]+(b[0]-a[0])*m/n+(rnd()-.5)*.66,a[1]+(b[1]-a[1])*m/n+(rnd()-.5)*.68])
 })
 for(const [f,h,c] of [[1.098,.035,0x2de1ea],[1.059,.082,0x8dfff6],[1.022,.182,0xfdf9c5],[1,1.29,0xcf8139]]){
 obj(env,slab(expand(edge,f),h),c,0,0,0)
 }
 for(const id of ids){
 let poly=edge
 for(const j of ids)if(j!==id)poly=clip(poly,id,j)
 if(poly.length<3)continue
 const tile=obj(scene,slab(expand(poly,.979),.255),new T.MeshStandardMaterial({flatShading:true,roughness:.87}),0,1.26,0)
 tile.userData.id=id;pieces[id].push(tile);pick.push(tile)
 }
 }
 const decor=[[11,19,2],[21,18,1],[27,17,2],[39,22,1],[19,30,1],[30,28,0],[25,38,4],[49,14,2],[55,14,2],[40,55,3],[50,55,3],[55,60,4],[44,67,2],[44,78,2],[78,20,1],[86,18,2],[79,30,1],[66,48,4],[76,43,4],[85,51,3],[79,62,3],[86,62,1],[96,19,2],[110,17,1],[125,16,2],[133,18,1],[118,27,2],[104,30,4],[126,36,3],[109,41,3],[136,25,1],[131,70,4],[141,74,3],[120,74,4]]
 for(const [x,y,k] of decor){
 const p=place(group(env),x,y)
 if(k===2)mountain(p,0,0,2.04,0)
 else if(k===4){
 for(let j=0;j<3;j++)obj(p,rock,j?0x93c83a:0x74b730,j*.7,.39,j%2*.36,.7,.74+rnd()*.48,.7)
 }else{
 tree(p,0,0,2.1,k===3?4:3);tree(p,1.31,.51,1.26,3)
 }
 shade(scene,x,y,1.5)
 for(let j=0;j<3;j++)obj(p,rock,0xc3914c,-1.05+rnd()*2,.07,1+rnd()*.6,.25+rnd()*.21,.19,.31)
 }
 merge(env)
 const banner=document.createElement('div');banner.className='markers';el.appendChild(banner)
 function tag(cls){
 const a=document.createElement('div');a.className=cls;banner.appendChild(a);return a
 }
 function label(a,x,y){a.style.left=x*.625+'%';a.style.top=y/90*100+'%'}
 const slots=regions.map(([x,y,name],id)=>{
 const a=tag('number')
 label(a,x,y+.68);a.title=name;a.dataset.region=id
 return {a,root:group(scene),side:-1,size:-1}
 })
 const dragLine=document.createElementNS('http://www.w3.org/2000/svg','svg')
 dragLine.setAttribute('viewBox','0 0 160 90')
 dragLine.innerHTML='<path stroke="#183562aa" stroke-width="1.8" fill="none"/><path stroke="white" stroke-dasharray="2 1" stroke-width=".86" fill="none"/><polygon fill="white" points="0,0 -4,-2 -4,2"/>'
 el.appendChild(dragLine)
 const float=tag('number floating'),help=document.getElementById('dragHint')
 const air=new Map()
 let state,me=0,drag=null,over=-1,menu=true,last=0,portrait=false,helpTimer
 let padX=1,padY=1
 function resize(){
 const w=el.clientWidth,h=el.clientHeight
 portrait=innerHeight>innerWidth
 padX=menu?1:Math.max(1,(portrait?innerHeight:innerWidth)/w)
 padY=menu?1:Math.max(1,(portrait?innerWidth:innerHeight)/h)
 Object.assign(r.domElement.style,{width:padX*100+'%',height:padY*100+'%',left:(1-padX)*50+'%',top:(1-padY)*50+'%'})
 r.setPixelRatio(Math.min(2,devicePixelRatio,2050/(w*padX)))
 r.setSize(w*padX,h*padY,false);camera()
 }
 new ResizeObserver(resize).observe(el);resize()
 function camera(){
 const x=menu?-59:0,z=menu?Z(21):0
 const w=menu?42:160
 cam.left=-w/2*padX;cam.right=w/2*padX;cam.top=w*9/32*padY;cam.bottom=-cam.top
 cam.position.set(x,menu?76:165,z+113);cam.lookAt(x,0,z);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function update(g,side,isMenu){
 if(menu!==isMenu||!state){menu=isMenu;resize();stop()}
 state=g;me=side
 }
 function ground(){
 for(let i=0;i<slots.length;i++){
 const slot=slots[i],t=state.tiles[i],side=t.owner,[x,y]=regions[i]
 const {a,root}=slot
 const n=side===2?0:t.units>=22?3:t.units>=10?2:1
 if(side!==slot.side||n!==slot.size){
 if(slot.side!==-1&&slot.side!==side&&!menu){
 a.animate([{scale:'1.65'},{scale:'1'}],{duration:340})
 }
 slot.side=side;slot.size=n;root.clear()
 a.className='number team'+side
 for(const tile of pieces[i])tile.material.color.setHex(side===2?sands[i%4]:side?0xff8161:0x5dbfff)
 if(side<2){
 const s=menu?3.35:2.73
 const f=place(flags[side].clone(),x-3.94,y-2.7)
 f.scale.setScalar(menu?2:1.57);root.add(f);shade(root,x-3.94,y-2.7,.68)
 for(let j=0;j<n;j++){
 const px=x+(j===0?-.09:j===1?2.72:-2.58),py=y-(j?1.23:2.75)
 const man=place(soldiers[side].clone(),px,py)
 man.rotation.y=side?-.58:.54;man.scale.setScalar(s);root.add(man);shade(root,px,py,s*.49)
 }
 }
 }
 if(slot.units!==t.units){slot.units=t.units;a.textContent=t.units}
 }
 }
 function marching(){
 const active=new Set(state.moves.map(marchKey))
 for(const [id,p] of air)if(!active.has(id)){
 scene.remove(p.root);p.a.remove();air.delete(id)
 }
 for(const m of state.moves){
 const key=marchKey(m)
 if(!air.has(key)){
 const root=group(scene),a=tag('march team'+m.side)
 a.textContent=m.num
 a.setAttribute('aria-label',(m.side?'Vermelho':'Azul')+' · '+m.num+' soldados')
 a.style.setProperty('--heading',Math.atan2(regions[m.to][1]-regions[m.from][1],regions[m.to][0]-regions[m.from][0])+'rad')
 const count=Math.min(6,Math.ceil(m.num/4))
 for(let j=0;j<count;j++){
 const o=soldiers[m.side].clone()
 o.scale.setScalar(1.86);root.add(o)
 }
 air.set(key,{root,a})
 }
 const {root,a}=air.get(key),[x,y]=regions[m.from],[u,v]=regions[m.to]
 const fac=Math.max(0,Math.min(1,(state.now-m.depart)/(m.arrive-m.depart)))
 // Separate head-on marches visually without changing their arrival times.
 const bend=Math.sin(fac*Math.PI)*Math.min(2.2,Math.hypot(u-x,v-y)*.07)
 const dir=Math.atan2(v-y,u-x)
 const px=x+(u-x)*fac-Math.sin(dir)*bend,py=y+(v-y)*fac+Math.cos(dir)*bend
 label(a,px,py+(Math.min(y,v)<23?3.15:-5.9))
 const ang=Math.atan2(u-x,(v-y)/ratio)
 place(root,px,py,1.8);root.rotation.y=ang
 root.children.forEach((o,k)=>{
 const bounce=Math.abs(Math.sin(state.now*.016+k*1.3))
 o.position.set((k%2-.5)*1.24,bounce*.54,-Math.floor(k/2)*1.48);o.rotation.z=(bounce-.5)*.21
 })
 }
 }
 function point(e){
 const rect=el.getBoundingClientRect(),a=(e.clientX-rect.left)/rect.width,b=(e.clientY-rect.top)/rect.height
 return portrait?[160*b,90*(1-a)]:[160*a,90*b]
 }
 function hit(x,y){
 let near=-1,d=Infinity
 regions.forEach(([u,v],i)=>{const h=Math.hypot(x-u,y-v);if(h<d){d=h;near=i}})
 if(d<4.65)return near
 const ray=new T.Raycaster()
 ray.setFromCamera({x:(x/80-1)/padX,y:(1-y/45)/padY},cam)
 return ray.intersectObjects(pick,false)[0]?.object.userData.id??(d<6?near:-1)
 }
 function mark(i,on){
 if(i<0)return
 slots[i].a.classList.toggle('lit',on)
 for(const o of pieces[i])o.material.emissive.setHex(on?0x80642a:0)
 }
 function stop(){
 if(drag)mark(drag.from,false)
 mark(over,false);drag=null;over=-1
 float.style.display=dragLine.style.display='none'
 }
 function draw(e){
 const [x,y]=point(e),[u,v]=regions[drag.from],d=hit(x,y)
 if(d!==over){mark(over,false);over=d;mark(drag.from,true);mark(d,true)}
 const angle=Math.atan2(y-v,x-u)*180/Math.PI
 for(const l of dragLine.querySelectorAll('path'))l.setAttribute('d','M'+u+' '+v+' L'+x+' '+y)
 dragLine.lastChild.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')')
 label(float,x,Math.max(5,y-7.6));float.textContent=size(state.tiles[drag.from].units)+'  •  '+(d<0?regions[drag.from][2]:regions[d][2])
 }
 function hint(msg){
 clearTimeout(helpTimer);help.textContent=msg;help.hidden=false
 helpTimer=setTimeout(()=>help.hidden=true,2450)
 }
 el.onpointerdown=e=>{
 if(menu||drag||state.won!==-1||state.now<state.start)return
 const i=hit(...point(e)),t=state.tiles[i]
 if(!t||t.owner!==me)return hint('Arraste a partir de uma região '+(me?'vermelha':'azul'))
 if(t.units<2||state.now<t.ready)return hint('Aguarde os reforços')
 clearTimeout(helpTimer);help.hidden=true
 el.setPointerCapture(e.pointerId)
 drag={from:i,id:e.pointerId};float.style.display=dragLine.style.display='block';draw(e)
 }
 el.onpointermove=e=>{if(drag&&drag.id===e.pointerId)draw(e)}
 el.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const i=drag.from,j=hit(...point(e))
 stop()
 if(j!==i&&j>=0)send(i,j)
 else hint('Arraste até outra região e solte')
 }
 el.onpointercancel=stop;el.onlostpointercapture=stop
 function tick(t){
 requestAnimationFrame(tick)
 if(document.hidden||t-last<24||!state)return
 last=t;frame()
 if(drag&&(state.tiles[drag.from].owner!==me||state.won!==-1))stop()
 sea.material.uniforms.t.value=t*.001
 ground();marching();r.render(scene,cam)
 }
 requestAnimationFrame(tick)
 return {update,hint,stop}
}





