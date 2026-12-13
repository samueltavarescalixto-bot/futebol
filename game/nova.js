import {arena,guns,upgrades,auto,order,step,colors,turn,clamp,terrain,ray,maps} from './arena.js'
import {painter} from './draw.js'
const $=id=>document.getElementById(id)
const url=new URL(location.href),api=(window.CURVA_SERVER||'')+'/api/nova'
$('app').className='nova fps'
$('app').innerHTML=`
<canvas id="field" width="800" height="800"></canvas>
<div id="bar"><button id="exit" aria-label="Sair">×</button><div id="hud0"></div><div id="versus"></div><div id="hud1"></div><button id="music" aria-label="Som">♫</button></div>
<div id="signal"></div><div id="result"></div>
<div id="visor"><div id="scope"></div><div id="cross"><b></b></div><div id="op">◆</div><div id="vignette"></div><div id="feedback"></div><div id="weapon"></div><div id="locator"></div><div id="location"></div><div id="tutorial">Arraste para olhar ao redor</div></div>
<div id="sticks"><button id="ads">MIRA</button><button id="reload">↻</button><div id="walk" class="stick"><b></b><span>MOVER</span></div><button id="shield">ESCUDO</button><div id="fire" class="stick"><b></b><span>ATIRAR</span></div></div>
<div id="overlay"><article id="panel"></article></div>`
const draw=painter($('field'))
let g=arena(),me=0,room=null,panel='',solo=false,paused=false,queued,live=false,snapshot=0,last=performance.now(),epoch=0,ac,muted=false,previousShot=0
let angle=0,pitch=0,walkX=0,walkY=0,seq=0,localRound=-1,hitUntil=0,landed=0,reloadUntil=0
let pad={x:0,y:0,fire:false,shield:false,zoom:false}
let held=new Set()
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
function sound(f,d=.12){
 if(!ac||muted)return
 const o=ac.createOscillator(),v=ac.createGain()
 o.type='triangle';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.21,ac.currentTime+d)
 v.gain.value=.12;v.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d)
 o.connect(v);v.connect(ac.destination);o.start();o.stop(ac.currentTime+d)
}
document.addEventListener('pointerdown',()=>{try{ac??=new AudioContext();ac.resume()}catch{}},{passive:true})
$('music').onclick=()=>{muted=!muted;$('music').textContent=muted?'–':'♫';sound(800)}
function show(name,html){
 panel=name;$('overlay').hidden=!name
 $('panel').innerHTML=html||''
 $('panel').scrollTop=0
 if(name){if(document.pointerLockElement)document.exitPointerLock();clearPad()}
 $('overlay').dataset.screen=name
}
const btn=(id,name,primary='')=>'<button class="'+primary+'" id="'+id+'">'+name+'</button>'
const home=()=>location.assign(location.pathname)
function menu(invite='',message=''){
 show('menu','<div class="small">PRIMEIRA PESSOA  /  1 × 1</div><h1>NOVA <em>DUEL</em></h1><p>'+(message||'Dois mapas. Três classes. Vença três rodadas para conquistar a partida.')+'</p>'+
 (invite?'':btn('create','CRIAR DUELO ONLINE','primary')+btn('solo','TREINAR CONTRA A IA'))+
 '<div class="join"><input aria-label="Código" id="code" placeholder="CÓDIGO" maxlength="6" />'+btn('join','ENTRAR',invite?'primary':'')+'</div><div id="error"></div>'+btn('rules','COMO JOGAR','sub')+btn('back','VOLTAR AOS JOGOS','sub'))
 $('code').value=invite
 $('back').onclick=home
 $('rules').onclick=()=>{
 show('rules','<h2>COMO JOGAR</h2><p>Mova com o controle esquerdo. Arraste a tela para olhar ao redor. MIRA aproxima a visão. Segure ATIRAR e arraste para ajustar a direção.</p><p>Segure o escudo para bloquear disparos. Ele recarrega quando solto. A armadura absorve dano antes da vida.</p><p>No computador use WASD, mouse para olhar, clique esquerdo para disparar, direito para aproximar, R para recarregar e Shift para escudo. Esc libera o mouse.</p><p>Cada rodada dura 60 segundos. Se o tempo acabar, vence quem tiver mais vida e armadura somadas. A primeira pessoa com 3 vitórias ganha.</p>'+btn('return','VOLTAR','primary'))
 $('return').onclick=()=>menu(invite)
 }
 if(!invite){
 $('solo').onclick=()=>{g=arena();me=0;solo=live=true;paused=false;localRound=-1;shop()}
 $('create').onclick=()=>join('create')
 }
 $('join').onclick=()=>join('join')
 $('code').onkeydown=e=>{if(e.key==='Enter')join('join')}
}
async function call(r,act,action){
 const res=await fetch(api,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({code:r.code,key:r.key,act,action}),signal:AbortSignal.timeout(8500)})
 if(!res.ok)throw Error('Sem conexão.')
 const data=await res.json()
 if(data.error)throw Object.assign(Error(data.error),{closed:true})
 return data
}
async function join(act){
 const code=$('code').value.trim().toUpperCase()
 if(act==='join'&&!/^[A-Z2-9]{6}$/.test(code)){$('error').textContent='Confira os seis caracteres.';return}
 let key=uid()
 try{if(act==='join')key=sessionStorage.getItem('nova'+code)||key}catch{}
 const id=++epoch
 $('panel').querySelectorAll('button').forEach(b=>b.disabled=true)
 $('error').textContent='Conectando…'
 try{
 const data=await call({key,code},act)
 if(id!==epoch)return
 room={key,code:data.code};me=data.me
 try{sessionStorage.setItem('nova'+room.code,key)}catch{}
 url.searchParams.set('duelo',room.code);history.replaceState({},'',url)
 show('lobby','<div class="small">NOVA DUEL · SALA</div><h2 class="roomcode">'+room.code+'</h2><p>Convide alguém para a arena.</p>'+btn('share','COMPARTILHAR LINK','primary')+btn('copy','COPIAR LINK')+'<p id="error">Aguardando o rival…</p>'+btn('cancel','CANCELAR','sub'))
 const copy=async()=>{try{await navigator.clipboard.writeText(url.href);if($('copy'))$('copy').textContent='COPIADO!'}catch{if($('error'))$('error').textContent=url.href}}
 $('share').onclick=async()=>{if(!navigator.share)return copy();try{await navigator.share({title:'Nova Duel',url:url.href})}catch(e){if(e.name!=='AbortError')copy()}}
 $('copy').onclick=copy;$('cancel').onclick=()=>stop()
 online(id)
 }catch(e){if($('error')){$('error').textContent=e.message;$('panel').querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
async function online(id){
 while(room&&id===epoch){
 const begin=performance.now()
 try{
 const data=await call(room,'sync',{round:g.round,pad:input(),buy:queued})
 if(id!==epoch)return
 if(data.retry){await sleep(40);continue}
 if(data.joined){
 g=data.state;live=true;paused=!!data.paused;snapshot=performance.now()
 if(g.players[me].ready||g.phase!=='shop')queued=null
 $('signal').textContent=paused?'Rival desconectado · Aguardando retorno…':''
 if(g.phase==='done'){done();return}
 if(g.phase==='shop'){
 if(g.players[me].ready){if(panel!=='waiting')show('waiting','<h2>TUDO PRONTO</h2><p>Aguardando o equipamento do rival…</p>'+btn('cancel','SAIR','sub'));$('cancel').onclick=()=>stop()}
 else if(panel!=='shop'&&panel!=='confirm')shop()
 }else if(panel&&panel!=='confirm')show('')
 }
 }catch(e){
 if(id!==epoch)return
 if(e.closed)return stop(e.message)
 $('signal').textContent='Reconectando…'
 }
 await sleep(Math.max(15,(live&&['play','start'].includes(g.phase)?90:490)-(performance.now()-begin)))
 }
}
function stop(message=''){
 if(room&&!message&&g.phase!=='done')call(room,'leave').catch(()=>{})
 epoch++;room=null;queued=null;localRound=-1;g=arena();solo=live=paused=false
 url.searchParams.delete('duelo');history.replaceState({},'',url);$('signal').textContent=''
 menu('',message)
}
$('exit').onclick=()=>{
 if(!live){if(room)stop();else home();return}
 if(panel){stop();return}
 show('confirm','<h2>SAIR DA ARENA?</h2><p>A partida será encerrada.</p>'+btn('stay','CONTINUAR','primary')+btn('quit','SAIR'))
 $('stay').onclick=()=>show('');$('quit').onclick=()=>stop()
}
function done(){
 live=false
 show('done','<div class="small">FIM DO DUELO</div><h1>'+(g.winner===me?'VITÓRIA!':'DERROTA')+'</h1><h2>'+g.players[me].wins+' × '+g.players[1-me].wins+'</h2>'+btn('again','NOVO DUELO','primary')+btn('back','VOLTAR AOS JOGOS','sub'))
 $('again').onclick=()=>stop();$('back').onclick=home
}
function shop(){
 const p=g.players[me],m=p.mods.slice()
 let gun=p.gun,tab=0,money=p.credits
 function render(){
 show('shop','<div class="small">RODADA '+(g.round+1)+' · '+maps[g.round%2].toUpperCase()+' · '+p.wins+' × '+g.players[1-me].wins+'</div><h2>ARSENAL <em id="credits">◆ '+money+'</em></h2><div class="tabs">'+btn('weapons','ARMAS',tab?'':'chosen')+btn('boost','MELHORIAS',tab?'chosen':'')+'</div><div id="items"></div><p>'+(tab?'Cada nível custa 1 crédito e vale até o fim da partida. Toque em ↺ para desfazer.':'Escolha uma arma grátis e gaste os créditos em melhorias.')+'</p>'+btn('go','PRONTO PARA JOGAR','primary')+btn('cancel','SAIR','sub'))
 $('weapons').onclick=()=>{tab=0;render()};$('boost').onclick=()=>{tab=1;render()}
 $('cancel').onclick=()=>stop()
 $('items').className=tab?'mod-list':'gun-list'
 const list=tab?upgrades:guns
 list.forEach((v,i)=>{
 const b=document.createElement('button');b.className='item'+(!tab&&i===gun?' chosen':'');b.dataset.index=i
 b.innerHTML=tab?'<span>'+v[0]+'<small>'+v[1]+'</small></span><b>'+m[i]+'/3 '+(m[i]>p.mods[i]&&(!money||m[i]===3)?'↺':'+')+'</b>':'<span>'+v.name+'<small>'+v.desc+'</small></span><b>'+v.model+'</b>'
 if(tab)b.disabled=m[i]===p.mods[i]&&(!money||m[i]===3)
 b.onclick=()=>{
 if(!tab)gun=i
 else if(money&&m[i]<3){m[i]++;money--}
 else{money+=m[i]-p.mods[i];m[i]=p.mods[i]}
 sound(520);render()
 }
 $('items').appendChild(b)
 })
 $('go').onclick=()=>{
 const buy={gun,mods:m}
 if(solo){order(g,0,{round:g.round,buy});auto(g);show('')}
 else{queued=buy;$('go').disabled=true;$('go').textContent='CONFIRMANDO…'}
 }
 }
 render()
}


function clearPad(){
 held.clear();walkX=walkY=0;pad={x:0,y:0,shield:false,fire:false,zoom:false}
 $('walk').firstElementChild.style.transform=''
}
function input(){
 if(localRound!==g.round)return {}
 const x=walkX+Number(held.has('KeyD'))-Number(held.has('KeyA')),y=walkY+Number(held.has('KeyW'))-Number(held.has('KeyS'))
 return {...pad,x:y*Math.cos(angle)-x*Math.sin(angle),y:y*Math.sin(angle)+x*Math.cos(angle),a:angle,pitch,seq,reload:performance.now()<reloadUntil}
}
const stick=$('walk')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);dragWalk(e)}
function dragWalk(e){
 if(!stick.hasPointerCapture(e.pointerId))return
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const size=r.width*.34,m=Math.max(size,Math.hypot(x,y))
 stick.firstElementChild.style.transform='translate('+x*size/m+'px,'+y*size/m+'px)'
 walkX=x/m;walkY=-y/m
}
stick.onpointermove=dragWalk
stick.onlostpointercapture=()=>{walkX=walkY=0;stick.firstElementChild.style.transform=''}
$('shield').onpointerdown=e=>{$('shield').setPointerCapture(e.pointerId);pad.shield=true}
$('shield').onlostpointercapture=()=>pad.shield=false
$('ads').onclick=()=>pad.zoom=!pad.zoom
$('reload').onclick=()=>reloadUntil=performance.now()+430
function rotate(dx,dy,mouse=false){
 const factor=(mouse?.0027:2.8/Math.min(innerWidth,innerHeight))/(pad.zoom?guns[g.players[me].gun].zoom:1)
 angle=turn(angle+dx*factor)
 pitch=clamp(pitch-dy*factor*.73,-.95,.95)
}
function trigger(){pad.fire=true;seq++}
function dragLook(el,shoot){
 let finger,start
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
 if(panel)return
 if(e.button===2){pad.zoom=!pad.zoom;return}
 if(e.pointerType==='mouse'&&!shoot){
 if(!document.pointerLockElement&&el.requestPointerLock){try{el.requestPointerLock()?.catch(()=>{})}catch{}}
 trigger()
 }else{
 finger=e.pointerId;start=[e.clientX,e.clientY];el.setPointerCapture(finger)
 if(shoot)trigger()
 }
 }
 el.onpointermove=e=>{
 if(finger!==e.pointerId||panel)return
 rotate(e.clientX-start[0],e.clientY-start[1]);start=[e.clientX,e.clientY]
 }
 el.onlostpointercapture=()=>{finger=null;if(shoot)pad.fire=false}
}
dragLook($('field'),false);dragLook($('fire'),true)
document.addEventListener('mousemove',e=>{
 if(panel)return
 if(document.pointerLockElement||e.buttons===1&&e.target===$('field'))rotate(e.movementX,e.movementY,true)
})
window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')pad.fire=false})
window.onkeydown=window.onkeyup=e=>{
 if(panel)return
 if(e.type==='keydown')held.add(e.code);else held.delete(e.code)
 if(e.code==='Space'){e.preventDefault();if(held.has('Space')){if(!e.repeat)trigger()}else pad.fire=false}
 if(e.key==='Shift')pad.shield=e.shiftKey
 if(e.code==='KeyR'&&e.type==='keydown')$('reload').click()
 if(e.code==='KeyQ'&&!e.repeat&&e.type==='keydown')pad.zoom=!pad.zoom
}
window.onblur=()=>{clearPad();if(document.pointerLockElement)document.exitPointerLock()}
function report(type,other=false){
 if(!ac||muted)return
 const seconds=[.14,.35,.52][type],size=Math.ceil(seconds*ac.sampleRate)
 const buf=ac.createBuffer(1,size,ac.sampleRate),v=buf.getChannelData(0)
 let old=0
 for(let i=0;i<size;i++){const f=i/size;old=old*.65+(Math.random()-.5)*.66;v[i]=(old+Math.sin(470*f)*.14)*Math.exp(-6*f)*(other?.26:.72)}
 const src=ac.createBufferSource();src.buffer=buf;src.connect(ac.destination);src.start()
}
let prevOther=0,lastKey='',lastPanel='',startTime=0
function loop(t){
 requestAnimationFrame(loop)
 const dt=Math.max(0,Math.min(.08,(t-last)/1000));last=t
 if(localRound!==g.round&&['start','play'].includes(g.phase)){
 localRound=g.round;angle=g.phase==='start'?(me?Math.PI:0):g.players[me].a;pitch=0;seq=g.players[me].seq||0
 clearPad();previousShot=landed=prevOther=0;startTime=t
 }
 if(!panel&&g.phase==='play'){
 const p=g.players[me],o=g.players[1-me],target=Math.atan2(o.y-p.y,o.x-p.x)
 // A small touch assist accounts for narrow screens.
 if(navigator.maxTouchPoints&&Math.abs(turn(target-angle))<.089&&Math.abs(pitch)<.13&&Math.hypot(o.x-p.x,o.y-p.y)<=ray(p,target,0,terrain(g.round))){
 angle=turn(angle+turn(target-angle)*Math.min(1,dt*3.2));pitch+=(0-pitch)*Math.min(1,dt*3.2)
 }
 }
 if(solo&&live&&!panel){
 order(g,me,{round:g.round,pad:input()});auto(g);step(g,dt)
 if(g.phase==='shop')shop()
 if(g.phase==='done')done()
 }
 let vis=g
 if(room&&live&&!paused&&g.phase==='play'){
 vis=structuredClone(g);order(vis,me,{round:g.round,pad:input()});step(vis,Math.min(.23,Math.max(0,t-snapshot)/1000))
 }
 const player=vis.players[me],rival=vis.players[1-me],weapon=guns[player.gun]
 if(player.fired>previousShot){report(player.gun);previousShot=player.fired}
 if(rival.fired>prevOther){report(rival.gun,true);prevOther=rival.fired}
 if(g.players[me].landed>landed){hitUntil=t+215;landed=g.players[me].landed;sound(960,.055)}
 const zoom=pad.zoom&&g.phase==='play'&&!player.charge
 $('sticks').hidden=$('visor').hidden=$('bar').hidden=!!panel
 if(!panel||panel!==lastPanel||t<2600){
 draw(vis,me,{a:angle,pitch,zoom});lastPanel=panel
 }
 if(panel)return
 for(const [i,p] of g.players.entries()){
 const html='<div>'+(i===me?'VOCÊ':solo?'IA':'RIVAL')+' <span>'+Math.ceil(p.life)+' ♥</span> · '+Math.ceil(p.armor)+' ◆</div><i style="--size:'+p.life+'%"></i><i style="--size:'+p.shield/(65+20*p.mods[2])*100+'%"></i>'
 if($('hud'+i).dataset.health!==html){$('hud'+i).innerHTML=html;$('hud'+i).dataset.health=html}
 }
 const key=g.players[0].wins+' × '+g.players[1].wins+'<small>'+Math.max(0,Math.ceil(g.time))+' s</small>'
 if(key!==lastKey){$('versus').innerHTML=key;lastKey=key}
 $('result').textContent=g.phase==='start'?Math.ceil(g.time):g.phase==='result'?(g.winner<0?'EMPATE':g.winner===me?'VITÓRIA!':'DERROTA'):''
 $('location').textContent=maps[g.round%2]+'  /  RODADA '+(g.round+1)
 $('tutorial').hidden=t-startTime>4100||g.round!==0||zoom||pad.fire
 $('tutorial').textContent=navigator.maxTouchPoints?'Arraste para olhar ao redor':'WASD para mover · Clique para controlar o mouse'
 $('shield').classList.toggle('on',pad.shield)
 $('scope').hidden=!(zoom&&player.gun===2)
 $('ads').classList.toggle('on',!!zoom)
 $('cross').classList.toggle('hit',t<hitUntil)
 $('cross').classList.toggle('wide',player.gun===1)
 $('vignette').className=player.hit?'hurt':player.active?'guard':''
 $('feedback').textContent=player.charge?'RECARREGANDO':player.active?'ESCUDO ATIVO':t<hitUntil?'ACERTO':''
 $('weapon').innerHTML='<small>'+weapon.model+'</small>'+player.ammo+' <span>/ '+weapon.capacity+'</span>'
 const bearing=turn(Math.atan2(rival.y-player.y,rival.x-player.x)-angle)
 $('locator').style.transform='rotate('+bearing+'rad)'
 $('locator').hidden=Math.abs(bearing)<.38
}
menu(url.searchParams.get('duelo')||'')
requestAnimationFrame(loop)



