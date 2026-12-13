import {gameView} from './view.js'
import {clamp,setup,stage,names,kind,bot,resolve,computerShot,precision,strike,speed} from './physics.js'
import {icon} from './ui.js'
const $=id=>document.getElementById(id)
const popup=$('popup')
let view
try{view=gameView()}catch(e){$('inner').innerHTML='<h1>Ative o 3D</h1><p>Abra o jogo no Chrome ou Safari com a aceleração gráfica ativada.</p>';popup.showModal();throw e}
let s,round=0,train=[],room=null,shown=0,busy=false,modal='',polling=false,sound=true,ctx,drag=null,attempt=0
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
function audio(){
 if(!sound)return
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch{}
}
function tone(f,d=.1,v=.1,delay=0,end=f,type='sine'){
 if(!ctx||!sound)return
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+d+.03)
}
function feedback(goal){
 if(goal){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 for(let i=0;i<68;i++){
 const a=document.createElement('b'),side=i%2
 a.style.cssText='position:absolute;pointer-events:none;width:7px;height:13px;top:64%;left:'+(side?100:0)+'%;background:'+['#b4ff3c','#fff','#ffcf26','#6afaff','#a578ff'][i%5]
 $('app').appendChild(a)
 const dx=(8+Math.random()*62)*(side?-1:1)
 const tween=a.animate([{transform:'translate(0,0)'},{transform:'translate('+dx*.72+'vw,-'+(14+Math.random()*48)+'vh) rotate('+i*38+'deg)',opacity:1,offset:.46},{transform:'translate('+dx+'vw,28vh) rotate('+i*87+'deg)',opacity:0}],{duration:920+Math.random()*420,easing:'ease-out'})
 tween.onfinish=()=>a.remove()
 }
 }
 ;[523,659,784,1047].forEach((v,i)=>tone(v,.51,.13,i*.085,v,'triangle'))
 if(ctx&&sound){
 const b=ctx.createBuffer(1,ctx.sampleRate*1.2,ctx.sampleRate),arr=b.getChannelData(0)
 for(let i=0;i<arr.length;i++)arr[i]=(Math.random()-.5)*.34*Math.sin(Math.PI*i/arr.length)**2
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();src.buffer=b;filter.type='bandpass';filter.frequency.value=950;src.connect(filter);filter.connect(ctx.destination);src.start()
 }
 }else tone(240,.42,.15,0,80,'triangle')
}
document.addEventListener('pointerdown',audio,{passive:true})
$('audio').onclick=()=>{sound=!sound;$('audio').innerHTML=icon(sound?'sound':'mute');if(sound){audio();tone(760)}}

let mode=0,level=1,seed=0,n=0,phase='aim',def=false,started=0,span=0,sweet=0,frame,modeBefore=0,timeout=0,readyMove
const $app=$('app'),levels=['Leve','Pro','Craque'],url=new URL(location.href)
function modalOpen(name,title,body,lock=false){
 modal=name;$('close').hidden=lock
 $('inner').innerHTML='<h1 id="title">'+title+'</h1>'+body+'<div id="err" role="status"></div>'
 if(!popup.open)popup.showModal()
}
function hide(){modal='';popup.close()}
function close(){
 if(modal==='summary')return reset(modeBefore)
 if(modal==='lobby')return leave()
 if(modal==='retry')return
 if(modal==='connect')attempt++
 hide()
}
popup.oncancel=e=>{e.preventDefault();close()}
$('close').onclick=close
$('help').onclick=()=>{
 modalOpen('help','COMO JOGAR','<h2>ATAQUE</h2><p>Arraste para mirar e ajuste a força. Prepare o lance e toque quando a barra chegar ao verde. Mire nos cantos. A linha laranja indica bloqueio ou chute para fora.</p><h2>FALTAS E PÊNALTIS</h2><p>Use a curva para contornar a barreira ou passar entre as cabeças. No pênalti, a bola sai da marca de 11 metros.</p><h2>CABECEIO</h2><p>Peça o cruzamento e toque para cabecear na hora certa. Se errar o tempo, a bola passa direto.</p><h2>NO GOL</h2><p>Inicie a defesa e toque no canto do gol ou use os seis botões antes da barra acabar. Uma defesa precisa pode segurar a bola.</p><button class="primary" id="back">ENTENDI</button>')
 $('back').onclick=hide
}
function phaseTo(p,msg=''){
 phase=p;drag=null
 busy=p!=='aim'
 $app.classList.toggle('busy',busy)
 $app.classList.toggle('active',['timing','play','react'].includes(p))
 $app.classList.toggle('keeper',def)
 $app.classList.toggle('inroom',!!room)
 $('mode').disabled=!!room||['timing','play','react'].includes(p)
 $('timing').hidden=p!=='timing'
 $('defend').hidden=!['react','ready'].includes(p)
 $('ready').hidden=p!=='ready'
 $('pads').hidden=$('clock').hidden=p!=='react'
 $('wait').textContent=msg
 $('aim').style.pointerEvents=['aim','react'].includes(p)?'auto':'none'
 $('games').hidden=!!room||!['aim','ready'].includes(p)
}
function points(a){return a.filter(m=>m.goal).length}
function score(){
 const mine=room?room.moves.slice(0,shown).filter((_,i)=>i%2===room.me):train
 const opp=room?room.moves.slice(0,shown).filter((_,i)=>i%2!==room.me):[]
 const own=mode===4?mine.length-points(mine):points(mine)
 $('mode').textContent=room?'VOCÊ':levels[level]
 $('dots').innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(mine[i]?(mine[i].goal!==(mode===4)?'yes':'no'):i===mine.length?'now':'')+'"></i>').join('')
 $('score').innerHTML=room?own+' × '+points(opp)+' &nbsp; RIVAL':icon('trophy')+own
 return [own,points(opp)]
}
function sliders(){
 $('power').value=s.p;$('curve').value=Math.round(s.c*100)
 $('pv').textContent=s.p+'%';$('cv').textContent=(s.c>0?'+':'')+Math.round(s.c*100)
 $('curl').style.setProperty('--a',Math.min(50,50+s.c*50)+'%')
 $('curl').style.setProperty('--b',Math.max(50,50+s.c*50)+'%')
 $('force').style.setProperty('--val',(s.p-10)/.9+'%')
}
function setupPlay(index,goalie){
 def=goalie;round=index
 n=stage(mode,index,seed)
 s={x:kind(n)===0?-Math.sign(setup(n).w)*1.72:0,y:1.55,p:70,c:0}
 view.init(n,s,def)
 sliders();score()
 $('role').textContent=room?(def?'DEFENDA':'ATAQUE')+' · '+names[kind(n)]+' · '+(index+1)+'/5':mode===3?'MISTO · '+names[kind(n)]:''
 view.update(s)
 $('kick').innerHTML=icon('ball')+(kind(n)===2?'CRUZAR':'PREPARAR')
 $('curlName').textContent=kind(n)===2?'DESVIO':'CURVA'
 $('notice').innerHTML=''
}
function prepare(){
 setupPlay(train.length,mode===4)
 if(def)ready(computerShot(n,level))
 else phaseTo('aim')
}
function reset(m=mode){
 mode=modeBefore=m;room=null;shown=0;train=[];attempt++;cancelAnimationFrame(frame);clearInterval(timeout)
 seed=Math.floor(Math.random()*5)
 document.querySelectorAll('[data-game]').forEach(b=>b.classList.toggle('selected',+b.dataset.game===mode))
 $('online').innerHTML=icon('users')+'<span>ONLINE</span>'
 url.searchParams.delete('sala');history.replaceState({},'',url)
 hide();prepare()
}
document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>reset(+b.dataset.game))
function choices(labels,id,selected){
 return '<div class="group '+id+'">'+labels.map((text,index)=>'<button data-'+id+'="'+index+'" class="'+(index===selected?'selected':'')+'">'+text.toUpperCase()+'</button>').join('')+'</div>'
}
function select(id,fn){
 const all=document.querySelectorAll('[data-'+id+']')
 all.forEach(b=>b.onclick=()=>{all.forEach(o=>o.classList.toggle('selected',o===b));fn(+b.dataset[id])})
}
$('mode').onclick=()=>{
 let m=mode,l=level
 modalOpen('levels','TREINO','<h2>MODALIDADE</h2>'+choices(names,'types',m)+'<h2>DIFICULDADE</h2>'+choices(levels,'levels',level)+'<p>No nível Craque, o goleiro reage melhor e a faixa de acerto fica menor.</p><button class="primary" id="apply">INICIAR SÉRIE</button>')
 select('levels',i=>l=i);select('types',i=>m=i)
 $('apply').onclick=()=>{level=l;reset(m)}
}
$('power').oninput=$('curve').oninput=()=>{
 if(busy)return
 s.p=+$('power').value;s.c=+$('curve').value/100
 sliders();view.update(s)
}
function aim(e){
 if(!drag||busy)return
 const a=view.fromScreen(e.clientX,e.clientY)
 if(drag.relative){
 const factor=(innerWidth<innerHeight?9:12)/Math.min(innerWidth,innerHeight)
 a.x=clamp(drag.s.x+(e.clientX-drag.x)*factor,-4.85,4.85)
 a.y=clamp(drag.s.y-(e.clientY-drag.y)*factor,.12,3.4)
 }
 Object.assign(s,a);view.update(s)
}
$('aim').onpointerdown=e=>{
 if(phase==='react')return view.block(view.fromScreen(e.clientX,e.clientY))
 if(busy)return
 $('aim').setPointerCapture(e.pointerId)
 drag={relative:e.clientY>innerHeight*.54,x:e.clientX,y:e.clientY,s:{...s}}
 aim(e)
}
$('aim').onpointermove=aim
$('aim').onpointercancel=$('aim').onpointerup=()=>{drag=null}
function start(){
 if(phase!=='aim')return
 audio();phaseTo('timing')
 const head=kind(n)===2,l=room?1:level
 sweet=.48+Math.random()*.19
 span=(head?2220:1870)-l*165-(s.p-60)*3
 $('instruction').textContent=head?'Cabeceie na faixa verde':'Toque na faixa verde'
 $('strike').textContent=head?'CABECEAR':'CHUTAR'
 $('sweet').style.width=precision(n,s.p,l)*200+'%'
 $('sweet').style.left=sweet*100+'%'
 started=performance.now()
 function advance(){
 if(phase!=='timing')return
 const t=(performance.now()-started)/span
 $('needle').style.left=Math.min(100,t*100)+'%'
 if(head)view.wind(Math.min(1,t/sweet))
 if(t>=1)return release(true)
 frame=requestAnimationFrame(advance)
 }
 advance()
}
function release(expired=false){
 if(phase!=='timing')return
 cancelAnimationFrame(frame)
 s.delay=expired?1:clamp(((performance.now()-started)/span-sweet)*2,-1,1)
 tone(450,.065)
 if(room){view.init(n,s);return sendAction('kick',{s:{...s},rev:shown})}
 const move=strike(n,s,level)
 replay(resolve(n,move,bot(n,move,level)),false,true)
}
$('kick').onclick=start
$('strike').onpointerdown=e=>{e.preventDefault();release()}
$('strike').onclick=()=>release()
function ready(move){
 readyMove=move;phaseTo('ready')
 $('message').textContent=names[kind(n)]+' · Toque no canto antes que o tempo acabe'
 clearInterval(timeout)
 if(room){
 const end=Date.now()+room.remaining
 function tick(){
 if(phase!=='ready'){clearInterval(timeout);return}
 $('ready').textContent='DEFENDER · '+Math.max(0,Math.ceil((end-Date.now())/1000))+' s'
 }
 tick();timeout=setInterval(tick,500)
 }else $('ready').textContent='DEFENDER'
}
$('ready').onclick=()=>{if(phase==='ready'){audio();replay(readyMove,true)}}
for(const [i,label] of ['ESQ. ALTO','CENTRO ALTO','DIR. ALTO','ESQ. BAIXO','CENTRO BAIXO','DIR. BAIXO'].entries()){
 const b=document.createElement('button');b.textContent=label
 b.onclick=()=>{if(phase==='react')view.block({x:[2.37,0,-2.37][i%3],y:i<3?1.85:.55})}
 $('pads').appendChild(b)
}
function replay(move,react=false,resume=false){
 phaseTo(react?'react':'play')
 let guard=move.guard,submitted=null,localMove=move
 $('message').textContent='Toque no canto da defesa!'
 $('clock').firstElementChild.style.transform='scaleX(1)'
 view.play(move,{
 resume,level:room?1:level,
 progress:f=>$('clock').firstElementChild.style.transform='scaleX('+(1-f)+')',
 reaction:react?g=>{
 guard=g;phaseTo('play')
 localMove=resolve(n,move,g)
 if(room)submitted=request('save',room,{guard:g,rev:shown}).catch(()=>null)
 }:null,
 onContact:()=>{tone(170,.16,.48,0,38);tone(550,.06,.14,0,62,'triangle')},
 onResult:result=>{
 const goal=result==='GOL!',good=def?!goal:goal
 $('notice').classList.toggle('win',good)
 const detail=def?(guard?.late?'Tempo esgotado':''):(Math.abs(move.delay)<=precision(n,move.p,room?1:level)*2?'No tempo certo':move.delay>0?'Atrasado':'Adiantado')
 $('notice').innerHTML=(def&&goal?'GOL SOFRIDO':result)+'<small>'+[detail,Math.round(speed(n,move.p)*3.6)+' km/h'].filter(Boolean).join(' · ')+'</small>'
 feedback(good)
 if(!room)train.push(localMove)
 else if(!react)shown++
 score()
 },
 onFinish:async()=>{
 $('notice').innerHTML=''
 if(!room){if(train.length===5)summary();else prepare();return}
 if(submitted){
 const current=room
 phaseTo('sync','Conferindo defesa…')
 const data=await submitted
 if(current!==room)return
 if(!data)return sendAction('save',{guard,rev:shown})
 accept(data,true)
 }else sync()
 }
 })
}
window.addEventListener('keydown',e=>{
 if(popup.open||e.target.tagName==='INPUT'||e.repeat)return
 if(e.code==='Space'){e.preventDefault();if(phase==='aim')start();else if(phase==='timing')release();else if(phase==='ready')$('ready').click();return}
 if(phase==='react'&&'789456'.includes(e.key))$('pads').children['789456'.indexOf(e.key)].click()
 if(busy||!e.key.startsWith('Arrow'))return
 e.preventDefault();s.x=clamp(s.x+(e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0),-4.85,4.85)
 s.y=clamp(s.y+(e.key==='ArrowUp'?.11:e.key==='ArrowDown'?-.11:0),.12,3.4);view.update(s)
})
function summary(){
 const [goals,opp]=score()
 phaseTo('done')
 const title=room?(goals===opp?'EMPATE!':goals>opp?'VITÓRIA!':'DERROTA'):goals===5?'PERFEITO!':'FIM DO TREINO'
 const online=!!room
 modalOpen('summary',title,'<div class="code">'+goals+(room?' × '+opp:' / 5')+'</div><p>'+(online?'Você × Rival':names[mode]+' · '+(mode===4?'Gols evitados':'Gols marcados'))+'</p><button class="primary" id="again">'+(online?'NOVO DUELO':'TREINAR DE NOVO')+'</button><button id="other">'+(online?'VOLTAR AO TREINO':'JOGAR ONLINE')+'</button>',true)
 const next=mode
 $('again').onclick=()=>{reset(modeBefore);if(online)lobby('',next)}
 $('other').onclick=()=>{reset(modeBefore);if(!online)lobby()}
}


const API=window.CURVA_SERVER||''
async function request(act,info,extra={}){
 const res=await fetch(API+'/api/duelo',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({act,code:info.code,key:info.key,...extra}),signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error('Falha de conexão.')
 const data=await res.json()
 if(data.error)throw Object.assign(Error(data.error),{roomError:true})
 return data
}
function leave(){
 if(room)request('leave',room).catch(()=>{})
 reset(modeBefore)
}
$('online').onclick=()=>{
 if(!room)return lobby()
 modalOpen('leave','SAIR DO DUELO?','<p>O duelo será encerrado para os dois jogadores.</p><button id="stay" class="primary">CONTINUAR</button><button id="quit">SAIR</button>')
 $('stay').onclick=hide;$('quit').onclick=leave
}
function lobby(code='',selection=mode===4?3:mode){
 const create=code?'':'<p>Escolha o duelo. Cada um ataca e defende cinco vezes.</p>'+choices(names.slice(0,4),'types',selection)+'<button id="create" class="primary">'+icon('users')+' CRIAR SALA</button><p>ou use um código</p>'
 modalOpen('connect',code?'CONVITE DE DUELO':'DUELO ONLINE',create+'<input aria-label="Código da sala" id="code" autocomplete="off" placeholder="CÓDIGO" maxlength="6"/><button class="'+(code?'primary':'')+'" id="join">ENTRAR NA SALA</button>')
 $('code').value=code
 if(!code){select('types',i=>selection=i);$('create').onclick=()=>connect('create',selection)}
 $('join').onclick=()=>connect('join')
 $('code').onkeydown=e=>{if(e.key==='Enter')connect('join')}
}
async function connect(act,selected){
 const code=$('code').value.trim().toUpperCase()
 if(act==='join'&&!/^[A-Z2-9]{6}$/.test(code)){$('err').textContent='Digite os seis caracteres da sala.';return}
 const id=++attempt
 $('err').textContent='Conectando…'
 $('inner').querySelectorAll('button').forEach(b=>b.disabled=true)
 try{
 let key=uid()
 try{if(act==='join')key=sessionStorage.getItem('curva'+code)||key}catch{}
 const data=await request(act,{key,code},{mode:selected})
 if(id!==attempt)return
 room={...data,key}
 try{sessionStorage.setItem('curva'+data.code,key)}catch{}
 mode=room.mode;seed=room.seed;shown=data.moves.length
 $('online').innerHTML=icon('close')+'<span>SAIR</span>'
 url.searchParams.set('sala',room.code);history.replaceState({},'',url)
 hide()
 if(room.ready)sync()
 else{
 phaseTo('lobby')
 modalOpen('lobby','SALA · '+names[mode].toUpperCase(),'<p>Envie o código ou o link para um amigo.</p><div class="code">'+room.code+'</div><button id="share" class="primary">COMPARTILHAR LINK</button><button id="copy">COPIAR LINK</button><p>Aguardando o outro jogador…</p>')
 const href=location.href,copy=async()=>{try{await navigator.clipboard.writeText(href);$('copy').textContent='LINK COPIADO!'}catch{if($('err'))$('err').textContent=href}}
 $('copy').onclick=copy
 $('share').onclick=async()=>{if(navigator.share){try{await navigator.share({title:'Curva FC',text:'Bora jogar? Sala '+room.code,url:href})}catch(e){if(e.name!=='AbortError')copy()}}else copy()}
 }
 }catch(e){if(id===attempt){$('err').textContent=e.roomError?e.message:'Não foi possível conectar. Tente de novo.';$('inner').querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
function sync(){
 hide();score()
 if(shown===10){summary();return}
 const goalie=shown%2!==room.me
 setupPlay(Math.floor(shown/2),goalie)
 if(shown<room.moves.length)return replay(room.moves[shown])
 if(room.pending){
 if(goalie)ready(room.pending.move)
 else phaseTo('waiting','Finalização enviada · Aguardando a defesa')
 }else if(goalie)phaseTo('waiting','Você está no gol · Aguardando o chute')
 else phaseTo('aim')
 tone(740,.15,.09)
}
function accept(data,skip=false){
 if(!room||room.version>data.version)return
 Object.assign(room,data)
 if(skip&&shown<room.moves.length)shown++
 sync()
}
function disconnected(msg){
 reset(modeBefore)
 modalOpen('end','SALA ENCERRADA','<p></p><button class="primary" id="retry">NOVO DUELO</button>')
 $('inner').querySelector('p').textContent=msg;$('retry').onclick=()=>lobby()
}
async function sendAction(act,extra){
 const current=room
 phaseTo('sync','Sincronizando…')
 try{
 const data=await request(act,current,extra)
 if(current===room)accept(data,act==='save')
 }catch(e){
 if(current!==room)return
 if(e.roomError)return disconnected(e.message)
 modalOpen('retry','CONEXÃO INTERROMPIDA','<button class="primary" id="retry">REENVIAR</button><button id="quit">SAIR</button>',true)
 $('retry').onclick=()=>{hide();sendAction(act,extra)};$('quit').onclick=leave
 }
}
async function poll(){
 if(!room||polling||!['lobby','aim','waiting','ready'].includes(phase))return
 const current=room,p=phase
 polling=true
 try{
 const data=await request('poll',current)
 if(room!==current||phase!==p)return
 if(data.version>room.version||(!room.ready&&data.ready))accept(data)
 else if(p==='waiting')$('wait').textContent=room.pending?'Aguardando a defesa · '+Math.ceil(data.remaining/1000)+' s':'Você está no gol · Aguardando o chute'
 }catch(e){
 if(room!==current||p!==phase)return
 if(e.roomError)disconnected(e.message)
 else if(p==='waiting')$('wait').textContent='Reconectando…'
 }finally{polling=false}
}
setInterval(poll,1100)
const invite=url.searchParams.get('sala')
reset()
if(invite){url.searchParams.set('sala',invite);history.replaceState({},'',url);lobby(invite)}
$('games').onclick=()=>location.assign(location.pathname)





