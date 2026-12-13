import {terrain,colors} from './arena.js'
export function painter(canvas){
 const c=canvas.getContext('2d')
 const rect=(x,y,w,h,color,r=0)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 const ring=(x,y,r,color,line=0)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke()}else{c.fillStyle=color;c.fill()}}
 function robot(x,y,a,i,gun,flash=0,shield=false,scale=1){
 const col=colors[i];c.save();c.translate(x,y);c.scale(scale,scale)
 ring(0,6,31,'#060b22ab')
 if(shield){c.shadowBlur=15;c.shadowColor=col;ring(0,0,44,col+'55');ring(0,0,44,col,3);ring(0,0,38,'white',1)}
 ring(0,0,31,col+'99',2)
 c.rotate(a)
 for(const s of [-1,1]){
 rect(-19,s*18-7,33,14,'#101528',5);rect(-17,s*18-6,28,9,col,4);rect(-12,s*18-5,14,5,'#fff9',2)
 }
 const tubes=gun===1?[-11,0,11]:[0]
 for(let t of tubes){
 const w=gun===3?11:5
 c.save();c.rotate(t*.017);rect(8,t*.55-w,gun===0?37:32,2*w,'#060a20',4)
 rect(11,t*.55-w+2,27,2*w-4,'#97a3cc',3)
 rect(27,t*.55-w,7,w*2,col,2)
 rect(36,t*.55-w,5,w*2,'#e3ebff',2)
 c.restore()
 }
 if(gun===2)ring(40,0,10,col,4)
 ring(0,0,23,'#0b102e');ring(0,0,20,flash?'white':col);ring(-3,0,17,'#e8ecff')
 rect(-4,-16,20,32,'#22284a',9);rect(3,-13,9,26,'#020a20',4)
 c.shadowColor=col;c.shadowBlur=9;rect(6,-10,4,20,col,3)
 c.shadowBlur=0;rect(-15,-8,6,16,col,2);c.restore()
 }
 function map(round){
 const grad=c.createRadialGradient(400,400,40,400,400,550)
 grad.addColorStop(0,'#243363');grad.addColorStop(1,'#0c122b')
 rect(0,0,800,800,grad)
 for(let k=0;k<=800;k+=40){rect(k,0,1,800,'#7183ca35');rect(0,k,800,1,'#7183ca35')}
 for(let i=0;i<2;i++){
 c.save();c.translate(i?800:0,400);c.scale(i?-1:1,1)
 const col=colors[i];ring(0,0,152,col+'12');ring(0,0,152,col+'66',3)
 rect(0,-400,7,800,col)
 for(let y=-384;y<400;y+=32)rect(12,y,7,16,col+'76')
 c.restore()
 }
 rect(398,0,4,800,'#8599dc55');ring(400,400,125,'#94a3ff51',3)
 for(const [x,y,w,h] of terrain(round)){
 const col=x<300?'#3094cd':x>465?'#b23870':'#7444d3'
 rect(x-4,y+5,w+8,h+10,'#080e27a8',13)
 rect(x,y+6,w,h,'#0b1029',10);rect(x,y,w,h,col,9)
 rect(x+2,y+2,w-4,h-6,'#3d4978',8);rect(x+6,y+6,w-12,h-14,'#28345e',5)
 rect(x+10,y+1,w-20,3,'#b9c3ff',2)
 for(let k=0;k<3;k++){c.save();c.translate(x+w/2+(k-1)*9,y+h/2);c.rotate(.46);rect(-2,-9,4,15,'#8390dc99',1);c.restore()}
 }
 }
 return (g,me,art=false)=>{
 map(g.round)
 for(const b of g.balls){
 const col=colors[b.i];c.shadowColor=col;c.shadowBlur=18
 c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.dy,b.dx))
 rect(-b.r*4,-b.r*.6,b.r*4,b.r*1.2,col+'66',3)
 ring(0,0,b.r+2,col);ring(0,0,b.r*.68,'#fff');c.restore()
 }
 c.shadowBlur=0
 g.effects.forEach(e=>{const p=1-e.ttl/.28;ring(e.x,e.y,e.r*p,colors[e.i],Math.max(1,6*(1-p)))})
 for(const [i,p] of g.players.entries()){
 robot(p.x,p.y,p.a,i,p.gun,p.hit>0,p.active,art?2.6:1)
 if(!art){
 rect(p.x-29,p.y-45,58,7,'#03091d',2)
 rect(p.x-28,p.y-44,56*p.life/100,5,colors[i],2)
 if(me===i){c.fillStyle='#fff';c.font='bold 16px Arial';c.textAlign='center';c.fillText('VOCÊ',p.x,p.y-52)}
 }
 }
 }
}
