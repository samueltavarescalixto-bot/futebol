// All coordinates are in a 160 × 90 playfield. Both clients and the server
// resolve the same arrivals and reinforcements on the same timeline.
export const regions=[
 [16,20,'Alasca'],[34,20,'Canadá'],[26,32,'Estados Unidos'],[32,42,'México'],[53,16,'Groenlândia'],
 [42,51,'Amazônia'],[54,57,'Brasil'],[42,62,'Andes'],[46,75,'Patagônia'],
 [81,18,'Escandinávia'],[73,30,'Europa Ocidental'],[87,29,'Europa Oriental'],
 [70,45,'Saara'],[85,45,'Nilo'],[81,57,'Congo'],[84,69,'África Austral'],
 [101,20,'Urais'],[120,18,'Sibéria'],[139,21,'Extremo Oriente'],
 [99,40,'Arábia'],[111,46,'Índia'],[122,33,'China'],[130,47,'Indochina'],
 [135,58,'Indonésia'],[126,70,'Austrália Ocidental'],[142,70,'Austrália Oriental']
]
export const period=2400
export function newMatch(start=0,round=1){
 return {edition:5,round,start,now:start-3000,next:start+period,won:-1,reason:'',seq:0,
  tiles:regions.map((_,i)=>({owner:[1,2].includes(i)?0:[17,21].includes(i)?1:2,
   units:[2,21].includes(i)?32:[1,17].includes(i)?24:[0,3,18,22].includes(i)?6:[4,5,16,20].includes(i)?9:[6,9,10,14,19,23].includes(i)?7:11,ready:0})),
  moves:[],votes:[false,false],ids:[[],[]]}
}
export function score(g){
 const totals=[{units:0,land:0},{units:0,land:0}]
 for(const t of g.tiles)if(t.owner<2){totals[t.owner].land++;totals[t.owner].units+=t.units}
 for(const m of g.moves)totals[m.side].units+=m.num
 return totals
}
const distance=(i,j)=>Math.hypot(regions[i][0]-regions[j][0],regions[i][1]-regions[j][1])
export const size=n=>Math.min(n-1,Math.ceil(n*.65))
function result(g){
 const [a,b]=score(g)
 if(!a.units||!b.units){
 g.won=!a.units&&!b.units?2:a.units?0:1;g.reason='Domínio total'
 }
}
export function advance(g,time){
 if(g.won!==-1||time<=g.now)return
 function produce(until){
 if(g.next>until)return
 const amount=1+Math.floor((until-g.next)/period)
 for(const t of g.tiles)if(t.owner<2&&t.units<99)t.units=Math.min(99,t.units+amount)
 g.next+=period*amount
 }
 while(g.moves.length&&g.moves[0].arrive<=time){
 const at=g.moves[0].arrive
 produce(at);g.now=at
 while(g.moves.length&&g.moves[0].arrive===at){
 const m=g.moves.shift(),dest=g.tiles[m.to]
 if(dest.owner===m.side)dest.units+=m.num
 else if(dest.units>m.num)dest.units-=m.num
 else{
 dest.units=m.num-dest.units
 dest.owner=dest.units?m.side:2
 dest.ready=0
 }
 }
 result(g)
 if(g.won!==-1)return
 }
 produce(time);g.now=time
}
export function dispatch(g,side,from,to){
 if(g.won!==-1||g.now<g.start||!Number.isInteger(from)||!Number.isInteger(to)||from===to||!g.tiles[to])return false
 const t=g.tiles[from]
 if(!t||t.owner!==side||side>1||t.units<2||g.now<t.ready||g.moves.length>=64)return false
 const num=size(t.units)
 t.units-=num;t.ready=g.now+520
 g.moves.push({from,to,num,side,id:++g.seq,depart:g.now,arrive:g.now+Math.round(680+distance(from,to)*47)})
 g.moves.sort((a,b)=>a.arrive-b.arrive||a.id-b.id)
 return true
}
export function cpu(g){
 let best=-Infinity,cmd
 g.tiles.forEach((src,i)=>{
 if(src.owner!==1||src.units<6||src.ready>g.now)return
 g.tiles.forEach((t,j)=>{
 if(t.owner===1||g.moves.some(m=>m.side===1&&m.to===j))return
 const lead=size(src.units)-t.units
 const weight=lead>=1?32:lead>-4&&t.owner===0?4:-50
 const v=weight+Math.min(lead,6)+Number(t.owner===0)*8-distance(i,j)*.41
 if(v>best){best=v;cmd=[i,j]}
 })
 })
 if(cmd&&best>-15)dispatch(g,1,...cmd)
 else if(cmd){
 // Concentrate reinforcements when no single group can take a region.
 const [from,to]=cmd
 const backup=g.tiles.map((t,i)=>({t,i})).filter(({t,i})=>i!==from&&t.owner===1&&t.units>5)
 backup.sort((a,b)=>b.t.units-a.t.units)
 if(backup.length)dispatch(g,1,backup[0].i,from)
 else if(g.tiles[from].units>=75)dispatch(g,1,from,to)
 }
}



