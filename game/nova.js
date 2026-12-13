import {arena,guns,upgrades,auto,order,step,colors} from './arena.js'
import {painter} from './draw.js'
const $=id=>document.getElementById(id)
const url=new URL(location.href),api=(window.CURVA_SERVER||'')+'/api/nova'
$('app').className='nova'
$('app').innerHTML=`
<canvas id="field" width="800" height="800"></canvas>
<div id="bar"><button id="exit" aria-label="Sair">×</button><div id="hud0"></div><div id="versus"></div><div id="hud1"></div><button id="music" aria-label="Som">♫</button></div>
<div id="signal"></div><div id="result"></div>
<div id="sticks"><div id="walk" class="stick"><b></b><span>MOVER</span></div><button id="shield">ESCUDO</button><div id="fire" class="stick"><b></b><span>ATIRAR</span></div></div>
<div id="overlay"><article id="panel"></article></div>`
const draw=painter($('field'))
let g=arena(),me=0,room=null,panel='',solo=false,paused=false,queued,live=false,snapshot=0,last=performance.now(),epoch=0,ac,muted=false,previousShot=0
let pad={x:0,y:0,ax:0,ay:0,fire:false,shield:false}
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
 if(name)pad={x:0,y:0,ax:0,ay:0,fire:false,shield:false}
}
const btn=(id,name,primary='')=>'<button class="'+primary+'" id="'+id+'">'+name+'</button>'
const home=()=>location.assign(location.pathname)
function menu(invite='',message=''){
 show('menu','<div class="small">ARENA DE TIRO · 1 × 1</div><h1>NOVA <em>DUEL</em></h1><p>'+(message||'Vença três rodadas. Equipe seu robô e use o escudo para resistir aos disparos.')+'</p>'+
 (invite?'':btn('create','CRIAR DUELO ONLINE','primary')+btn('solo','TREINAR CONTRA ROBÔ'))+
 '<div class="join"><input aria-label="Código" id="code" placeholder="CÓDIGO" maxlength="6" />'+btn('join','ENTRAR',invite?'primary':'')+'</div><div id="error"></div>'+btn('rules','COMO JOGAR','sub')+btn('back','VOLTAR AOS JOGOS','sub'))
 $('code').value=invite
 $('back').onclick=home
 $('rules').onclick=()=>{
 show('rules','<h2>COMO JOGAR</h2><p>Mova pelo controle esquerdo. Segure o direito para mirar automaticamente ou arraste para escolher a direção.</p><p>Segure o escudo para bloquear disparos. Ele recarrega quando solto. A armadura absorve dano antes da vida.</p><p>No computador use WASD, mouse para mirar e disparar, espaço para tiro automático e Shift para escudo.</p><p>Cada rodada dura 48 segundos. Se o tempo acabar, vence quem tiver mais vida e armadura somadas. A primeira pessoa com 3 vitórias ganha.</p>'+btn('return','VOLTAR','primary'))
 $('return').onclick=()=>menu(invite)
 }
 if(!invite){
 $('solo').onclick=()=>{g=arena();me=0;solo=live=true;paused=false;shop()}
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
 const data=await call(room,'sync',{round:g.round,pad,buy:queued})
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
 await sleep(Math.max(15,(live&&['play','start'].includes(g.phase)?128:650)-(performance.now()-begin)))
 }
}
function stop(message=''){
 if(room&&!message&&g.phase!=='done')call(room,'leave').catch(()=>{})
 epoch++;room=null;queued=null;g=arena();solo=live=paused=false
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
 show('shop','<div class="small">RODADA '+(g.round+1)+' · '+(me?'ROSA':'AZUL')+' · '+p.wins+' × '+g.players[1-me].wins+'</div><h2>OFICINA <em id="credits">◆ '+money+'</em></h2><div class="tabs">'+btn('weapons','ARMAS',tab?'':'chosen')+btn('boost','MELHORIAS',tab?'chosen':'')+'</div><div id="items"></div><p>'+(tab?'Cada nível custa 1 crédito e vale até o fim da partida. Toque em ↺ para desfazer.':'Escolha uma arma grátis e gaste os créditos em melhorias.')+'</p>'+btn('go','PRONTO PARA JOGAR','primary')+btn('cancel','SAIR','sub'))
 $('weapons').onclick=()=>{tab=0;render()};$('boost').onclick=()=>{tab=1;render()}
 $('cancel').onclick=()=>stop()
 const list=tab?upgrades:guns
 list.forEach((v,i)=>{
 const b=document.createElement('button');b.className='item'+(!tab&&i===gun?' chosen':'');b.dataset.index=i
 b.innerHTML=tab?'<span>'+v[0]+'<small>'+v[1]+'</small></span><b>'+m[i]+'/3 '+(m[i]>p.mods[i]&&(!money||m[i]===3)?'↺':'+')+'</b>':'<span>'+v.name+'<small>'+v.desc+'</small></span><b>'+['◉','✦','◎','✹'][i]+'</b>'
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
function stick(id,attack){
 const el=$(id);let pointer
 function move(e){
 if(e.pointerId!==pointer)return
 const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const size=r.width*.34,m=Math.max(size,Math.hypot(x,y))
 el.firstElementChild.style.transform='translate('+x*size/m+'px,'+y*size/m+'px)'
 if(attack){pad.fire=true;pad.ax=x/m;pad.ay=y/m}else{pad.x=x/m;pad.y=y/m}
 }
 el.onpointerdown=e=>{pointer=e.pointerId;el.setPointerCapture(pointer);move(e)}
 el.onpointermove=move
 el.onlostpointercapture=()=>{pointer=null;el.firstElementChild.style.transform='';if(attack){pad.fire=false;pad.ax=pad.ay=0}else{pad.x=pad.y=0}}
}
stick('walk',false);stick('fire',true)
$('shield').onpointerdown=e=>{$('shield').setPointerCapture(e.pointerId);pad.shield=true}
$('shield').onlostpointercapture=()=>pad.shield=false
function point(e){
 const b=$('field').getBoundingClientRect(),p=g.players[me],dx=(e.clientX-b.left)*800/b.width-p.x,dy=(e.clientY-b.top)*800/b.height-p.y
 const len=Math.hypot(dx,dy)||1;pad.ax=dx/len;pad.ay=dy/len
}
$('field').onpointerdown=e=>{$('field').setPointerCapture(e.pointerId);point(e);pad.fire=true}
$('field').onpointermove=e=>{if($('field').hasPointerCapture(e.pointerId))point(e)}
$('field').onlostpointercapture=()=>{pad.fire=false;pad.ax=pad.ay=0}
let held=new Set()
window.onkeydown=window.onkeyup=e=>{
 if(panel)return
 if(e.type==='keydown')held.add(e.code);else held.delete(e.code)
 pad.x=+held.has('KeyD')-held.has('KeyA');pad.y=+held.has('KeyS')-held.has('KeyW')
 if(e.code==='Space'){e.preventDefault();pad.fire=held.has('Space')}
 if(e.key==='Shift')pad.shield=e.shiftKey
}
window.onblur=()=>{held.clear();pad={x:0,y:0,ax:0,ay:0,fire:false,shield:false}}
function loop(t){
 const dt=Math.min(.06,(t-last)/1000);last=t
 if(solo&&live&&!panel){
 order(g,me,{round:g.round,pad});auto(g);step(g,dt)
 if(g.phase==='shop')shop()
 if(g.phase==='done')done()
 }
 let vis=g
 if(room&&live&&!paused&&g.phase==='play'){
 vis=structuredClone(g);order(vis,me,{round:g.round,pad});step(vis,Math.min(.26,Math.max(0,t-snapshot)/1000))
 }
 if(vis.serial>previousShot)sound(260+vis.serial%3*110)
 previousShot=vis.serial
 draw(vis,me)
 for(const [i,p] of g.players.entries()){
 const html='<div>'+(i===me?'VOCÊ':solo?'ROBÔ':'RIVAL')+' <span>'+Math.ceil(p.life)+' ♥</span> · '+Math.ceil(p.armor)+' ◆</div><i style="--size:'+p.life+'%"></i><i style="--size:'+p.shield/(65+20*p.mods[2])*100+'%"></i>'
 if($('hud'+i).dataset.health!==html){$('hud'+i).innerHTML=html;$('hud'+i).dataset.health=html}
 }
 $('versus').innerHTML=g.players[0].wins+' × '+g.players[1].wins+'<small>'+Math.max(0,Math.ceil(g.time))+' s</small>'
 $('result').textContent=g.phase==='start'?Math.ceil(g.time):g.phase==='result'?(g.winner<0?'EMPATE':g.winner===me?'VITÓRIA!':'DERROTA'):''
 $('shield').classList.toggle('on',pad.shield)
 $('sticks').hidden=!!panel
 requestAnimationFrame(loop)
}
menu(url.searchParams.get('duelo')||'')
requestAnimationFrame(loop)

