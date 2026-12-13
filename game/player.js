import * as T from 'three'
import {canvas,mesh,group,ell,box,rect,unlit,V} from './world.js'
export function football(p){
 const g=group(p)
 const base=0xfafafa,black=0x101831
 const ico=new T.IcosahedronGeometry(1),verts=[],pos=ico.attributes.position
 for(let i=0;i<pos.count;i++){const v=V().fromBufferAttribute(pos,i);if(!verts.some(q=>q.distanceTo(v)<.001))verts.push(v)}
 mesh(g,new T.SphereGeometry(.14,40,28),base)
 let lines=[]
 for(let a of verts){
 const near=verts.filter(q=>a.distanceTo(q)>0&&a.distanceTo(q)<1.1)
 const right=V().crossVectors(a,near[0]).normalize(),up=V().crossVectors(a,right)
 near.sort((v,w)=>Math.atan2(v.dot(up),v.dot(right))-Math.atan2(w.dot(up),w.dot(right)))
 let points=[]
 for(let j=0;j<5;j++){
 let v=near[j],b=a.clone().lerp(v,.334).normalize(),c=a.clone().lerp(near[(j+1)%5],.334).normalize()
 for(let k=0;k<5;k++)points.push(a.clone().multiplyScalar(.144),b.clone().lerp(c,k/5).normalize().multiplyScalar(.144),b.clone().lerp(c,(k+1)/5).normalize().multiplyScalar(.144))
 for(let k=0;k<5;k++)for(let t of [k,k+1]) lines.push(a.clone().lerp(v,.33+t*.068).normalize().multiplyScalar(.1405))
 }
 mesh(g,new T.BufferGeometry().setFromPoints(points),unlit(black,{side:T.DoubleSide}))
 }
 g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0x495169})))
 return g
}
function shape(p,m,rows,N=18){
 const coords=[],idx=[],uv=[]
 for(let i=0;i<rows.length;i++){
 const [y,w,d=w,x=0,z=0]=rows[i]
 for(let j=0;j<=N;j++){
 const a=(j/N-.5)*2*Math.PI
 coords.push(x+Math.sin(a)*w,y,z+Math.cos(a)*d)
 uv.push(j/N,(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0]))
 let k=coords.length/3-1;if(i&&j)idx.push(k-N-2,k-N-1,k,k-N-2,k,k-1)
 }}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 return mesh(p,geo,m)
}
const yellow=0xffc51a,green=0x027753,blue=0x1646b5,red=0xde183b,night=0x121a35,white=0xfffaff
export function player(p,type,i=0){
 const hero=type===0,gk=type===2,skin=[0xb86540,0xf09d71,0x78412d,0xcf8157][i],hair=[0x201925,0x34212b,0x100e1a,0x382632][i]
 const jersey=hero?yellow:gk?0x09d6e9:red,shorts=hero?blue:night,trim=hero?green:gk?night:white
 const root=group(p),body=group(root,0,.91,0),arms=[],legs=[]
 let fabric=jersey
 if(hero){
 const map=canvas(1024,512,(c,w,h)=>{
 c.fillStyle='#ffc720';c.fillRect(0,0,w,h)
 for(let i=0;i<32;i++){c.fillStyle='#ffdf331f';c.fillRect(i*32,0,15,h)}
 c.textAlign='center';c.fillStyle='#00573f'
 c.font='900 43px Arial';c.fillText('C U R V A',512,111)
 c.save();c.translate(510,0);c.scale(.83,1.13);c.font='900 254px Arial';c.fillText('10',0,330);c.restore()
 c.fillStyle='#008352';c.fillRect(490,12,44,14)
 })
 fabric=new T.MeshStandardMaterial({map})
 }
 shape(body,fabric,[[-.03,.158,.106],[.01,.19,.134],[.055,.183,.126],[.087,.172,.128],[.13,.18,.117],[.18,.167,.118],[.32,.196,.137],[.425,.232,.136],[.487,.235,.117],[.523,.193,.099],[.565,.09,.079]],30)
 shape(body,trim,[[.541,.136,.094],[.56,.11,.091],[.578,.086,.081]])
 ell(body,skin,0,.596,0,.075,.112,.073)
 ell(root,shorts,0,.86,0,.188,.135,.124)
 const head=group(body,0,.70,-.019)
 shape(head,skin,[[-.084,.054,.061,0,-.03],[-.052,.078,.085,0,-.018],[.016,.101,.105],[.10,.104,.115],[.153,.074,.091],[.165,.01,.01]])
 for(let s of [-1,1]){
 ell(head,skin,.098*s,.015,0,.019,.033,.021)
 if(!hero){ell(head,hair,s*.042,.033,-.095,.016,.01,.009);ell(head,skin,0,.006,-.105,.018,.022,.02)}
 }
 ell(head,hair,0,.093,.015,.112,.108,.119)
 if(hero){
 ell(head,hair,0,.044,.056,.095,.081,.069)
 for(let k=0;k<47;k++){
 const a=k*2.4,r=Math.sqrt(k/47)
 ell(head,hair,Math.cos(a)*r*.103,.19-r*r*.05+.006*Math.sin(k),Math.sin(a)*r*.1,.032,.035,.039)
 }
 }
 for(let s of [-1,1]){
 let arm=group(body,s*.206,.434,0),fore=group(arm,0,-.305,0)
 arms.push({arm,fore,s})
 ell(arm,skin,0,-.196,0,.063,.156,.065)
 shape(arm,jersey,[[-.18,.078,.082],[-.08,.081,.087],[.02,.084,.082],[.067,.064,.063],[.087,.016,.024]])
 shape(arm,trim,[[-.186,.079,.083],[-.158,.08,.084]])
 if(hero)shape(arm,blue,[[-.152,.08,.084],[-.142,.08,.084]])
 shape(fore,skin,[[-.25,.036],[-.19,.041],[-.08,.057],[-.04,.054],[.025,.047]])
 if(hero&&s<0)shape(fore,white,[[-.25,.042],[-.185,.045]])
 ell(fore,gk?white:skin,0,-.284,0,gk?.079:.041,gk?.11:.078,.049)
 ell(fore,gk?white:skin,-s*.032,-.268,-.032,.018,.043,.02)
 let leg=group(root,s*.105,.91,0),shin=group(leg,0,-.425,0)
 legs.push({leg,shin,s})
 ell(leg,skin,0,-.298,0,.082,.191,.087)
 shape(leg,shorts,[[-.275,.102,.117],[-.248,.103,.118],[-.13,.098,.124],[.008,.103,.116],[.016,.088,.098]])
 shape(leg,hero?yellow:trim,[[-.276,.103,.118],[-.261,.104,.119]])
 if(hero)box(leg,yellow,s*.1,-.129,0,.006,.25,.023)
 ell(shin,skin,0,-.038,0,.068,.111,.072)
 const sock=hero?white:gk?night:red
 shape(shin,sock,[[-.402,.042,.042],[-.31,.042,.047],[-.21,.059,.067,0,.012],[-.142,.068,.074,0,.01],[-.072,.065,.068]])
 shape(shin,hero?blue:trim,[[-.109,.069,.074,0,.007],[-.084,.068,.073,0,.005]])
 const foot=group(shin,0,-.414,0);foot.rotation.y=-s*.17
 const boot=hero?0xff4a19:night
 ell(foot,boot,0,.006,-.046,.057,.052,.122)
 ell(foot,boot,0,-.012,-.106,.059,.039,.102)
 ell(foot,night,0,-.041,-.076,.061,.018,.139)
 for(let j=0;j<3;j++)box(foot,white,s*.053,.006,-.05-j*.026,.009,.041,.013).rotation.x=-.45
 }
 if(!hero)root.rotation.y=Math.PI
 function pose(run=0,t=0,dive=0,high=1){
 head.rotation.x=0
 let anim=Math.sin(t*2.65+i),swing=Math.sin(run*Math.PI),follow=Math.max(0,(run-1)/.42)
 body.rotation.x=hero?-.088-.19*Math.sin(run*1.9):gk?.17:.03
 body.rotation.z=hero?.035+.23*run:gk?-.24*dive:0
 body.rotation.y=hero?-.085+.24*swing:0
 body.position.y=.91+anim*.005-(gk?.055:0)
 for(const {arm,fore,s} of arms){
 arm.rotation.z=s*(hero?.29+.12*s+.53*run:gk?.97+.47*Math.abs(dive):.16)
 arm.rotation.x=hero?.07+s*(.24+.35*swing)+anim*.04:gk?.3+(high-1)*.52:.16
 fore.rotation.x=hero?.25+.32*run:gk?.4:.58
 fore.rotation.z=hero?-s*.125:gk?s*.32:-s*.88
 }
 for(const {leg,shin,s} of legs){
 leg.rotation.z=s*(hero?.135-.065*run:gk?.39:.15)
 leg.rotation.x=hero?(s===1?-.19-.67*swing+.83*run**3-.78*follow:.24+.66*swing-.29*run):gk?.43:.14
 shin.rotation.x=hero?(s===1?-.14-1.21*swing-.12*run-.9*follow:-.29-.55*swing+.1*run):gk?-.62:-.18
 }
 }
 function header(t,miss=false){
 pose(0,t)
 const power=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.46)/.96)))
 const nod=Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.84)/.5)))
 body.rotation.x=.25*power-.64*nod
 body.rotation.y=0;body.rotation.z=.08*power
 head.rotation.x=-.42*nod
 for(const {arm,fore,s} of arms){
 arm.rotation.z=s*(.33+1.12*power)
 arm.rotation.x=-.31+.48*nod
 fore.rotation.x=.48
 }
 for(const {leg,shin,s} of legs){leg.rotation.x=s*.4*power;shin.rotation.x=-.25-.84*power}
 return power*(miss?.08:.4)
 }
 pose()
 return {root,pose,header,head}
}


