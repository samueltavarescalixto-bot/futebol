// Atlas • simulation shared by offline matches and the authoritative server.
export const continents=[
 ['Boreal','Geada','Bruma','Aurora','Pinho','Fiorde'],
 ['Aurelia','Sol','Jade','Coroa','Vale','Estrela'],
 ['Kazan','Basalto','Cinza','Vulcão','Ônix','Ferro'],
 ['Verdália','Cipó','Dossel','Esmeralda','Lagoa','Delta'],
 ['Dunas','Âmbar','Miragem','Oásis','Cobre','Marfim'],
 ['Safira','Pérola','Azul','Cristal','Enseada','Coral']
]
export const names=continents.flatMap(a=>a.slice(1))
export const colors=['Azul','Vermelho','Neutro']
export const capitals=[0,29]
export const tech=['Soldados','Frota','Foguetes','Engenharia']
export const groupOf=i=>Math.floor(i/5)
export const seas=[[1,5],[4,8],[6,10],[9,13],[16,20],[19,23],[21,25],[24,28],[3,15],[4,16],[8,20],[9,21],[13,25],[14,26]]
export const adjacent=names.map(()=>[])
function link(a,b){adjacent[a].push(b);adjacent[b].push(a)}
for(let i=0;i<30;i+=5){
 for(const [a,b] of [[0,1],[0,3],[1,4],[3,4],[0,2],[1,2],[3,2],[4,2]])link(a+i,b+i)
}
for(const edge of seas)link(...edge)
export const sea=(a,b)=>groupOf(a)!==groupOf(b)
export const dist=names.map((_,a)=>{
 const ds=names.map(()=>Infinity);ds[a]=0
 const queue=[a]
 for(const x of queue)for(const y of adjacent[x])if(ds[y]===Infinity){ds[y]=ds[x]+1;queue.push(y)}
 return ds
})
export const count=(g,i)=>g.tiles.filter(t=>t.owner===i).length
export const owned=(g,i,c)=>g.tiles.slice(5*c,5*c+5).filter(t=>t.owner===i).length
export const income=(g,i)=>4+Math.floor(count(g,i)/3)+g.tiles.filter((t,id)=>t.owner===i&&id%5===2).length+continents.filter((_,c)=>owned(g,i,c)===5).length*3
export function newMatch(start=0){
 return {players:[0,1].map(()=>({gold:10,level:[1,1,1,1]})),tiles:names.map((_,i)=>{
 const owner=[0,2].includes(i)?0:[27,29].includes(i)?1:2
 return {owner,units:capitals.includes(i)?8:owner!==2?6:i%5===2?5:2+(Math.min(i,29-i)%3),fort:capitals.includes(i)?1:0}
 }),turn:start,first:start,round:1,ap:4,voyages:0,launched:false,won:-1,reason:'',log:[],last:null,serial:0}
}
export const price=l=>l===1?7:12
export function defense(g,id){
 const t=g.tiles[id],p=g.players[t.owner]
 return Math.ceil(t.units*(1+.1*((p?.level[0]||1)-1)))+t.fort*2+(capitals.includes(id)?2:0)
}
export function preview(g,a){
 const user=g.players[g.turn],{kind,from,to,num,branch}=a||{},l=user.level
 const x=g.tiles[from],y=g.tiles[to]
 const deny=error=>({error})
 if(g.won!==-1)return deny('Partida encerrada')
 if(kind==='end'||kind==='resign')return {cost:0}
 if(!g.ap)return deny('Encerre o turno')
 let cost=0,plan={}
 if(kind==='upgrade'){
 if(!Number.isInteger(branch)||!l[branch])return deny('Tecnologia inválida')
 if(l[branch]>=3)return deny('Nível máximo')
 cost=price(l[branch])
 }else{
 if(!Number.isInteger(from)||!x||x.owner!==g.turn)return deny('Escolha um território seu')
 if(kind==='recruit'){
 if(x.units>=50)return deny('Guarnição completa')
 cost=3;plan.amount=Math.min(50-x.units,3+Number(from%5===2))
 }else if(kind==='fort'){
 if(x.fort>=l[3])return deny(x.fort===3?'Nível máximo':'Melhore Engenharia')
 cost=4
 }else if(['move','rocket'].includes(kind)){
 if(!Number.isInteger(to)||!y||to===from)return deny('Escolha um destino')
 if(kind==='rocket'){
 if(g.launched)return deny('Um foguete por turno')
 if(y.owner===g.turn)return deny('Escolha um alvo rival ou neutro')
 if(dist[from][to]>1+l[2])return deny('Fora de alcance')
 if(y.units===1&&!y.fort)return deny('A última unidade só sai com uma conquista')
 cost=5;plan.amount=Math.min(y.units-1,1+l[2]);plan.damage=y.fort>0?1:0
 }else{
 if(!adjacent[from].includes(to))return deny('Escolha um território conectado')
 const water=sea(from,to),limit=water?Math.min(x.units-1,4+3*l[1]):x.units-1
 if(water&&g.voyages>=l[1])return deny('Frota ocupada neste turno')
 if(!Number.isInteger(num)||num<1||num>limit)return deny('Envie de 1 a '+limit+' soldados')
 if(y.owner===g.turn&&y.units+num>50)return deny('Excede 50 soldados')
 const value=1+.16*(l[0]-1),bonus=water?l[1]-1:0
 const attack=Math.floor(num*value)+bonus,def=defense(g,to)
 const take=attack>def
 const lost=take?Math.min(num-1,Math.ceil(def/(value*1.5))):num
 const casualties=Math.min(y.units-1,Math.floor(Math.max(0,attack-y.fort*2)*.69))
 plan={water,attack,def,take,lost,casualties,limit,friendly:y.owner===g.turn}
 }
 }else return deny('Ordem desconhecida')
 }
 if(user.gold<cost)return deny('Faltam '+(cost-user.gold)+' de ouro')
 return {...plan,cost}
}
export function act(g,a){
 const q=preview(g,a)
 if(q.error)return q.error
 const i=g.turn,rival=1-i,p=g.players[i],{kind,from,to,num,branch}=a,x=g.tiles[from],y=g.tiles[to]
 let text='',captured=false
 function victory(side,reason){g.won=side;g.reason=reason}
 const round=g.round
 if(kind==='resign'){victory(rival,'Rendição');text='se rendeu'}
 else if(kind==='end'){
 g.turn=rival;g.ap=4;g.voyages=0;g.launched=false
 if(g.turn===g.first){
 if(g.round>=20){
 const delta=count(g,0)-count(g,1)
 victory(delta===0?2:delta>0?0:1,'Limite de rodadas')
 }else g.round++
 }
 if(g.won===-1)g.players[g.turn].gold+=income(g,g.turn)
 text='encerrou o turno'
 }else{
 g.ap--;p.gold-=q.cost
 if(kind==='upgrade'){p.level[branch]++;text=tech[branch]+' no nível '+p.level[branch]}
 if(kind==='recruit'){x.units+=q.amount;text='+'+q.amount+' soldados em '+names[from]}
 if(kind==='fort'){x.fort++;text='Fortaleza '+x.fort+' em '+names[from]}
 if(kind==='rocket'){
 g.launched=true;y.units-=q.amount;y.fort-=q.damage
 text='Foguete em '+names[to]+' · −'+q.amount+' soldados'+(q.damage?' · −1 forte':'')
 }
 if(kind==='move'){
 x.units-=num
 if(q.water)g.voyages++
 if(q.friendly){y.units+=num;text=num+' soldados para '+names[to]}
 else if(q.take){
 captured=true;y.owner=i;y.units=num-q.lost;y.fort=0
 text='Conquistou '+names[to]+' · '+y.units+' sobreviventes'
 if(to===capitals[rival])victory(i,'Capital conquistada')
 else if(count(g,i)>=18)victory(i,'Domínio de 18 territórios')
 }else{
 y.units-=q.casualties;if(y.fort)y.fort--
 text=names[to]+' resistiu · perdas '+num+' × '+q.casualties
 }
 }
 }
 g.last={side:i,kind,from,to:['move','rocket'].includes(kind)?to:undefined,branch,water:!!q.water,captured,text,round}
 g.log.unshift({side:i,text,round});g.log.length=Math.min(60,g.log.length);g.serial++
 return null
}
export function cpu(g){
 const i=g.turn,p=g.players[i],options=[]
 if(!g.ap)return {kind:'end'}
 const offer=(score,a)=>{if(!preview(g,a).error)options.push([score,a])}
 for(let j=0;j<4;j++)offer([53,32,18,24][j]-p.level[j]*4,{kind:'upgrade',branch:j})
 g.tiles.forEach((x,from)=>{
 if(x.owner!==i)return
 const near=adjacent[from].filter(to=>g.tiles[to].owner!==i)
 const front=near.some(id=>g.tiles[id].owner===1-i)
 const home=from===capitals[i],priority=home&&front?22:0
 if(near.length)offer(23+priority+(front?10:0)+(from%5===2?5:0)-x.units,{kind:'recruit',from})
 if(home||front)offer(9+priority+Number(front)*11,{kind:'fort',from})
 for(const to of adjacent[from]){
 const y=g.tiles[to],num=Math.min(x.units-1,sea(from,to)?4+p.level[1]*3:50)
 const a={kind:'move',from,to,num},q=preview(g,a)
 if(q.error)continue
 if(q.friendly){
 if(!near.length&&adjacent[to].some(id=>g.tiles[id].owner!==i)&&num>=2)offer(31+num,a)
 }else if(q.take){
 const target=to===capitals[1-i]?500:y.owner===1-i?48:0
 offer(64+target+owned(g,i,groupOf(to))*4+(to%5===2?7:0)+num-q.def,a)
 }else if(y.units>2)offer(22+Number(y.owner!==2)*10,{kind:'rocket',from,to})
 }
 })
 options.sort((a,b)=>b[0]-a[0])
 return options[0]?.[0]>0?options[0][1]:{kind:'end'}
}

