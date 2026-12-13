import * as T from 'three'
import {V,ell,shadow,world,unlit} from './world.js'
import {football,player} from './player.js'
import {setup,curve,shot,clamp,kind,lift} from './physics.js'
export function gameView(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.06,120),renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 const $=k=>document.getElementById(k)
 $('pitch').append(renderer.domElement)
 const setEnd=world(scene)
 const ball=football(scene),hero=player(scene,0),keeper=player(scene,2,1),wall=[0,1,2,3].map(i=>player(scene,1,i))
 const bs=shadow(scene,0,0,1.02,.9,1),hs=shadow(scene,0,0,2.95,2.05),ks=shadow(scene,0,0,2.4,1.82)
 const ws=wall.map(()=>shadow(scene,0,0,1.64,1.4))
 keeper.root.rotation.order="ZYX"
 const trail=Array.from({length:12},(_,i)=>ell(scene,unlit(0xf1ff9d,{transparent:true,opacity:.56*(1-i/12),depthWrite:false}),0,0,0,.09*(1-i/14)))
 const dots=Array.from({length:24},(_,i)=>ell(scene,unlit(i>18?0xd6ff61:0xffffff,{transparent:true,opacity:.93}),0,0,0,.043))
 const feet=[shadow(scene,0,0,.54,.69),shadow(scene,0,0,.54,.69)]
 let def=false,wind=0,ghost=false
 function translucent(v){if(v===ghost)return;ghost=v;hero.root.traverse(o=>{if(!o.isMesh)return;if(!o.userData.own){o.material=o.material.clone();o.userData.own=true}o.material.transparent=v;o.material.opacity=v?.19:1;o.material.depthWrite=!v;o.material.needsUpdate=true})}
 let n=0,s={x:2.8,y:1.81,p:70,c:0},anim=null,finish=null,time=0,camX=0,camZ=0,fx=0,horizon=0,hx=0,hy=0,hz=0,dirty=true
 function init(i,aim,defense=false){
 def=defense;wind=0;anim=null;setEnd(def);layout(i,aim)
 }
 function layout(i,aim){
 n=i;s=aim;const {d,w,k,b}=setup(n)
 const W=innerWidth,H=innerHeight,port=H>W,short=H<620&&!port
 const head=kind(n)===2
 const f=Math.min(H*(head?1.45:port?2.12:1.94),W*[2.39,1.68,1.45][kind(n)])
 fx=f; horizon=H*(port?.357:short?.39:.384)
 const back=head?6.3:port?Math.min(6.7,Math.max(4.8,W/H*10.25)):6.45
 const eye=.14+((port?.646:short?.692:.712)*H-horizon)*back/f
 camX=b*(1+back/d);camZ=d+back
 hx=b-(port?Math.min(.96,1.44*(back-.7)*W/f*.18):1.14)+b*.69/d;hz=d+.69;hy=eye
 if(port)hx=b+b*.69/d-.279*W*(back-.69)/f
 const scale=Math.min(1,port?W*(back-.69)/f*.47:1)
 hero.root.scale.setScalar(def||head?1:scale)
 if(head){horizon=H*(port?.445:.41);hx=b-.98;hz=d+.26;hy=port?2.05:1.46}
 wall.forEach(({root},j)=>{
 let x=w+b*(1-8.5/d)+(j-1.5)*.595
 root.position.set(x,0,d-8.5);ws[j].position.set(x-.08,.012,d-8.38)
 })
 keeper.root.position.set(k,0,.35)
 ks.position.set(k,.012,.44)
 ball.position.set(b,.14,d)
 ball.rotation.set(.2,.65,.25)
 scene.background.repeat.set(Math.min(1,W/H*.55),1);scene.background.offset.x=(1-scene.background.repeat.x)*(port?.60:.5)
 if(dirty){
 renderer.setPixelRatio(Math.min(2,devicePixelRatio,1900/Math.max(W,H)))
 renderer.setSize(W,H)
 dirty=false
 }
 positionCam(0);update(s)
 }
 function positionCam(q){
 const {b,d}=setup(n),W=innerWidth,H=innerHeight
 cam.position.set(camX*(1-q*.82),hy*(1-q)+q*(H>W?2.74:1.71),camZ*(1-q)+q*10)
 cam.rotation.y=Math.atan2(cam.position.x,cam.position.z)
 let f=fx*(1-q)+q*Math.min(W*1.035,H*1.29)
 if(def){cam.position.set(0,3.55,-7.55);cam.rotation.y=Math.PI;f=Math.min(W*.934,H*1.16)}
 cam.fov=2*Math.atan(H*.5/f)*180/Math.PI
 cam.setViewOffset(W,H,0,H*.5-(def?H*(H>W?.32:.218):horizon*(1-q)+H*.43*q),W,H)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 const project=a=>{let v=V(...a).project(cam);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]}
 function update(aim){
 s=aim
 const at=curve(n,s,1);at[1]=Math.max(.1,at[1])
 const [x,y]=project(at)
 const {result}=shot(n,s)
 const wallHit=result==='NA BARREIRA', warning=wallHit||['PRA FORA','NA TRAVE!','SEM FORÇA'].includes(result)
 $('hint').textContent=wallHit?'Barreira · Ajuste a curva':warning?'Fora do alvo · Ajuste a mira':setup(n).d+' m · Arraste para mirar'
 $('hint').style.color=warning?'#ffca80':'white'
 $('reticle').style.borderColor=warning?'#ff922a':''
 dots.forEach((m,i)=>m.material.color.set(warning?0xff982d:i>18?0xd6ff61:0xffffff))
 translucent(!def&&!anim&&(kind(n)===2?x<innerWidth*.31:x<innerWidth*.4&&innerHeight>innerWidth&&y>innerHeight*.23))
 $('reticle').style.left=x+'px';$('reticle').style.top=y+'px'
 for(let i=0;i<dots.length;i++){
 let u=(i+1)/26,t=u*(camZ-setup(n).d)/(camZ-u*setup(n).d)
 const a=curve(n,s,t)
 dots[i].position.set(...a)
 dots[i].scale.setScalar((.014+t*.029)*Math.max(.85,Math.min(1.6,1420/fx)))
 }
 }
 function fromScreen(x,y){
 const ray=V(x*2/innerWidth-1,1-y*2/innerHeight,.5).unproject(cam).sub(cam.position).normalize()
 const point=cam.position.clone().addScaledVector(ray,-cam.position.z/ray.z)
 if(def)return {x:clamp(point.x,-3.35,3.35),y:clamp(point.y,.35,2.05)}
 return {x:clamp(point.x,-4.85,4.85),y:clamp(point.y-lift(n,s.p),.12,3.4)}
 }
 function play(move,options){
 const {reaction,level=1}=options
 const ct=def?(kind(n)===2?1.24:.93):kind(n)===2?1.04:.6
 const skip=options.resume?Math.min(.99,wind):0
 s=move;translucent(false)
 const outcome=shot(n,move)
 const duration=def?clamp(outcome.time*1.24+.84-level*.16,.84,1.94):outcome.time*1.29
 anim={start:performance.now()-skip*ct*1000,...outcome,...options,ct,duration,locked:!reaction}
 finish=options.onFinish
 }
 function block(guard){
 if(!anim||anim.locked)return
 anim.locked=true
 Object.assign(anim,shot(n,s,guard))
 anim.guard=guard
 anim.reaction(guard)
 }
 function tick(ms){
 requestAnimationFrame(tick)
 const {d,w,k,b,j}=setup(n)
 time=ms*.001
 let run=wind,fly=0,q=0,dive=0,h=1,jump=0
 if(anim){
 let a=anim,elapsed=(ms-a.start)*.001,ct=a.ct
 run=Math.min(1.42,elapsed/ct)
 fly=Math.max(0,(elapsed-ct)/a.duration)
 if(elapsed>ct&&a.onContact){a.onContact();a.onContact=null}
 const t=Math.min(fly,a.end),after=Math.max(0,fly-a.end)
 if(!a.locked&&(fly>=Math.min(.71,a.end)||s.whiff&&fly>0))block({x:k,y:1,late:true})
 if(a.progress&&!a.locked)a.progress(clamp(elapsed/(a.ct+a.duration*.71),0,1))
 q=clamp(fly*.985,0,1);q=q*q*(3-2*q);if(a.end<1)q=Math.min(.32,q)
 positionCam(q)
 const [x,y,z]=curve(n,s,t),goal=a.result==='GOL!',out=a.result==='PRA FORA',weak=a.result==='SEM FORÇA'
 let bx=x,by=y,bz=z
 if(after>0){
 if(goal){
 bz=-Math.min(1.42,after*d)+Math.min(.66,Math.max(0,after-.1)*1.35);bx+=Math.sign(x)*Math.min(after,.13);by=y-6*after*after
 }else if(out){bz=-after*d;bx+=s.x*after;by+=after*(y-2)-after*after*4}
 else if(a.result==='AGARROU!'){bx=k+a.dive*.75;by=clamp(a.high-after,.45,1.48);bz=.74}
 else {bz+=after*(weak?-.5:6);by+=after*(weak?0:1.3)-after*after*6;bx+=(x>0?-1:1)*after*1.45}
 if(a.onResult){a.onResult(a.result);a.onResult=null}
 }
 ball.scale.setScalar(def?1.36:1);ball.position.set(bx,Math.max(.14,by),bz);ball.rotation.x=-fly*32;ball.rotation.z=fly*s.c*18
 jump=Math.sin(clamp((fly-8.5/d+.27)/.54,0,1)*Math.PI)*j
 let progress=clamp((fly-.25)/.73,0,1)
 if(a.guard)progress=clamp((fly-(a.decision??=Math.min(fly,.71)))/Math.max(.22,.99-a.decision),0,1)
 dive=a.end<1?0:a.dive*progress;h=a.high
 keeper.root.position.set(k+dive*.72,Math.max(0,(h-.85)*.49*Math.sin(progress*1.65)-after*1.7)+Math.abs(dive)*.11,.35)
 keeper.root.rotation.z=-clamp(dive*.49,-1.34,1.34)
 ks.position.x=k+dive*.72
 if(elapsed>ct+a.end*a.duration+1.2){anim=null;wind=0;const f=finish;finish=null;f();return}
 }else{keeper.root.rotation.z=0;keeper.root.position.y=0}
 let step=Math.min(run,1),rest=Math.max(0,run-1)
 feet.forEach((o,i)=>{o.visible=!anim&&!def&&kind(n)!==2;o.position.set(hx+(i===0?-.23:.24)*hero.root.scale.x,.016,hz+(i===0?-.11:.17)*hero.root.scale.x)})
 hero.root.position.set(hx*(1-step)+(b-.125)*step+.22*rest,-.019+.035*Math.sin(step*3.14),hz*(1-step)+(d+.15)*step-.86*rest)
 hero.root.visible=def||cam.position.z-hero.root.position.z>2.85;hero.root.rotation.y=.24-step*.3
 if(kind(n)===2){
 const height=hero.header(run,!!s.whiff)
 hero.root.position.set(hx*(1-step)+b*step,height,d+.23+.02*step)
 hero.root.rotation.y=(n%2?1:-1)*.71*(1-step)
 if(!anim||run<=1||s.whiff){
 const f=(1-step)-(s.whiff?fly:0)
 ball.position.set(b+(n%2?1:-1)*f*(def?6:1.83),Math.max(.15,2.17+f*.83-f*f*1.48),d-f*1.35)
 ball.rotation.x=run*8
 }
 }else hero.pose(run,time)
 keeper.pose(0,time,dive,h)
 hs.position.set(hero.root.position.x-.2,.012,hero.root.position.z+.13)
 bs.position.set(ball.position.x,.013,ball.position.z);bs.material.opacity=.94/(1+ball.position.y*.6)
 wall.forEach((o,i)=>{o.root.visible=kind(n)===0&&(def||cam.position.z-o.root.position.z>4.6);ws[i].visible=o.root.visible;o.root.position.y=jump;o.pose(0,time)})
 trail.forEach((o,i)=>{const t=fly-(i+1)*.009;o.visible=!!anim&&!s.whiff&&t>.015&&fly<=anim.end;if(o.visible)o.position.set(...curve(n,s,t))})
 dots.forEach(o=>o.visible=!def&&!anim&&!$('app').classList.contains('busy'))
 renderer.render(scene,cam)
 }
 window.addEventListener('resize',()=>{dirty=true;layout(n,s)})
 requestAnimationFrame(tick)
 return {init,play,block,update,fromScreen,wind:t=>{wind=t;translucent(false)}}
}








