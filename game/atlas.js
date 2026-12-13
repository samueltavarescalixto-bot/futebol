import {mapView} from './atlas-map.js'
import {newMatch,advance,dispatch,score,cpu} from './dominion.js'
const $=id=>document.getElementById(id)
const app=$('app')
const svg=(path)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const helmet=svg('M3 14a9 9 0 1 1 18 0M1 14h22M5 14v3a7 5 0 0 0 14 0v-3M10 5v4m4-4v4')
const globe=svg('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2Q4 12 12 22Q20 12 12 2')
app.className='atlas intro'
app.innerHTML='<div id="stage"><div id="world"></div><div id="dash"><button id="homeAtlas" aria-label="Menu">'+svg('M15 5l-7 7 7 7')+'</button><div class="forces team0">'+helmet+'<b id="blue"></b><small id="blueWho"></small></div><div id="versus">×</div><div class="forces team1"><small id="redWho"></small><b id="red"></b>'+helmet+'</div><button id="expand" aria-label="Tela cheia">'+svg('M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6')+'</button></div><div id="countIn"></div><div id="dragHint" hidden></div><div id="offline" hidden>Reconectando…</div></div><div id="overlayA"><div id="cardA"></div></div>'
const url=new URL(location.href),invitation=url.searchParams.get('convite')
const API=(window.CURVA_SERVER||'')+'/api/atlas'
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
const uid=(n=16)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('')
const bind=(id,f)=>{if($(id))$(id).onclick=f}
const btn=(id,msg,c='')=>'<button id="'+id+'" class="'+c+'">'+msg+'</button>'
let view,mode,screen,room,me=0,game,aiDue,offset=0,queue=[],epoch=0,loopId,pending=false,shown=false,leaving=false
try{view=mapView($('world'),move,frame)}catch(e){
 $('cardA').innerHTML='<p>Abra em um navegador com WebGL 2.</p><a href="./">Voltar aos jogos</a>';throw e
}
function card(key,html){
 screen=key;$('overlayA').hidden=false;$('cardA').innerHTML=html+'<div id="errorA"></div>'
}
function hide(){screen='';$('overlayA').hidden=true}
function link(code){
 if(code)url.searchParams.set('convite',code)
 else url.searchParams.delete('convite')
 history.replaceState({},'',url)
}
function menu(){
 clearTimeout(loopId);epoch++;room=null;queue=[];pending=false;mode='menu';leaving=false
 link();app.className='atlas intro';$('offline').hidden=true
 game=newMatch()
 for(const i of [0,3,4,5,6,9,10,11,13,18,19,22,24])game.tiles[i].owner=[0,5,9,10,24].includes(i)?0:1
 game.tiles[1].owner=1;game.tiles[1].units=29
 view.update(game,0,true)
 card('menu','<div class="atlasLogo"><div class="sunA">'+globe+'</div><h1>ATLAS</h1><strong>CONQUISTA MUNDIAL</strong></div><p>Arraste seus soldados e conquiste regiões.<br>Vença eliminando todas as tropas rivais.</p>'+btn('onlineA',globe+' JOGAR ONLINE','gold')+btn('solo','CONTRA A IA')+btn('exitAtlas','OUTROS JOGOS','quiet'))
 bind('onlineA',()=>lobby());bind('solo',()=>start(newMatch(Date.now()+2300),0,'solo'))
 bind('exitAtlas',()=>location.assign(location.pathname))
}
function start(state,side,type){
 game=state;me=side;mode=type;shown=false;leaving=false;aiDue=state.start+1900
 app.className='atlas';hide();view.update(game,me,false)
 $('redWho').textContent=side?'VOCÊ':mode==='solo'?'IA':'RIVAL'
 $('blueWho').textContent=side?'RIVAL':'VOCÊ'
 $('dragHint').hidden=true
 frame()
}
function frame(){
 if(mode==='menu'||!game)return
 const time=Date.now()+(mode==='online'?offset:0)
 advance(game,time)
 if(mode==='solo'&&game.now>=aiDue&&game.won===-1){
 cpu(game);aiDue=game.now+2250+Math.random()*1300
 }
 const totals=score(game)
 const out={blue:totals[0].units,red:totals[1].units,countIn:game.now<game.start?Math.ceil((game.start-game.now)/1000):''}
 for(const k in out)if($(k).textContent!==String(out[k]))$(k).textContent=out[k]
 if(!shown&&game.now>=game.start){
 shown=true;view.hint('Arraste da região '+(me?'vermelha':'azul')+' até outra e solte')
 }
 if(game.won!==-1&&screen!=='result'&&(mode==='solo'||room?.confirmed))finish()
}
function move(from,to){
 if(mode==='solo')dispatch(game,me,from,to)
 else if(mode==='online'&&room&&!leaving&&dispatch(game,me,from,to)){
 queue.push({op:'play',action:{id:uid(8),from,to},round:game.round})
 poll()
 }
}
function finish(){
 const totals=score(game)
 const team=i=>'<div class="endSide team'+i+'">'+helmet+' '+totals[i].units+' · '+totals[i].land+' regiões</div>'
 card('result','<h2>'+(game.won===2?'Empate':game.won===me?'Vitória!':'Derrota')+'</h2><p>'+game.reason+'</p><div class="endStats">'+team(0)+team(1)+'</div>'+btn('again',game.votes[me]?'AGUARDANDO RIVAL':'REVANCHE','gold')+btn('goMenu','MENU','quiet'))
 $('again').disabled=game.votes[me]
 bind('again',()=>{
 if(mode==='solo')return start(newMatch(Date.now()+2300),0,'solo')
 $('again').disabled=true;$('again').textContent='AGUARDANDO RIVAL'
 queue.push({op:'again',round:game.round});poll()
 })
 bind('goMenu',menu)
}
bind('homeAtlas',()=>{
 view.stop()
 card('leave','<h2>Voltar ao menu?</h2><p>'+(mode==='online'?'Se desistir, seu rival vence.':'Você perderá esta partida.')+'</p>'+btn('continueA','CONTINUAR','gold')+btn('goMenu',mode==='online'?'DESISTIR':'SAIR DA PARTIDA','quiet'))
 bind('continueA',hide);bind('goMenu',()=>{if(mode==='solo')return menu();leaving=true;$('goMenu').disabled=true;queue.push({op:'leave',round:game.round});poll()})
})
bind('expand',async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(document.documentElement.requestFullscreen){
 await document.documentElement.requestFullscreen()
 try{await window.screen.orientation.lock('landscape')}catch{}
 }else view.hint('Use o celular deitado para aproveitar a tela')
 }catch{view.hint('Tela cheia indisponível neste navegador')}
})
function lobby(invite=''){
 const last=read('atlas-last5')
 card('lobby','<h2>'+(invite?'Convite 1 × 1':'Online 1 × 1')+'</h2>'+
 (invite?'':btn('create','CRIAR SALA','gold')+'<p>ou digite o código</p>')+
 '<input id="codeA" aria-label="Código da sala" placeholder="CÓDIGO" maxlength="6" autocomplete="off">'+btn('join','ENTRAR NA SALA',invite?'gold':'')+(last&&!invite?btn('resume','RETOMAR '+last,'quiet'):'')+btn('backA','VOLTAR','quiet'))
 $('codeA').value=invite
 bind('create',()=>connect('create',''));bind('join',()=>connect('join',$('codeA').value.toUpperCase().trim()))
 bind('resume',()=>connect('join',last));bind('backA',menu)
 $('codeA').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
}
async function api(body){
 const resp=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(body),signal:AbortSignal.timeout(5500)})
 if(!resp.ok)throw Error()
 const data=await resp.json()
 if(data.error)throw Object.assign(Error(data.error),{closed:true})
 return data
}
function waiting(){
 card('waiting','<h2>Sua sala</h2><div class="roomCode">'+room.code+'</div><p>Compartilhe o convite. O jogo começa assim que o rival entrar.</p>'+btn('share','COMPARTILHAR LINK','gold')+btn('copy','COPIAR LINK')+btn('cancelA','CANCELAR SALA','quiet'))
 const href=url.href
 const copy=async()=>{try{await navigator.clipboard.writeText(href);if($('copy'))$('copy').textContent='COPIADO!'}catch{if($('errorA'))$('errorA').textContent=href}}
 bind('copy',copy);bind('share',async()=>{if(!navigator.share)return copy()
 try{await navigator.share({title:'Atlas',text:'Vamos disputar o mapa?',url:href})}catch(e){if(e.name!=='AbortError')copy()}})
 bind('cancelA',()=>{api({op:'cancel',...room}).catch(()=>{});save('atlas-last5','');menu()})
}
async function connect(op,code){
 if(pending)return
 if(op==='join'&&!/^[A-Z2-9]{6}$/.test(code)){$('errorA').textContent='Confira o código da sala.';return}
 const id=++epoch,key=code?read('atlas5-'+code)||uid():uid()
 pending=true;$('errorA').textContent='Conectando…'
 try{
 const time=Date.now(),data=await api({op,code,key})
 if(epoch!==id)return
 if(data.retry)throw Error()
 pending=false;room={key,code:data.code}
 save('atlas5-'+room.code,key);save('atlas-last5',room.code);link(room.code)
 if(data.ready)receive(data,time)
 else waiting()
 poll()
 }catch(e){
 if(id===epoch){pending=false;$('errorA').textContent=e.closed?e.message:'Falha ao conectar. Tente novamente.'}
 }
}
function receive(data,time){
 const next=data.state
 const delta=data.time-(time+Date.now())/2
 room.confirmed=next.won!==-1
 if(mode!=='online'||game.round!==next.round){
 offset=delta;queue=[];return start(next,data.me,'online')
 }
 offset=.85*offset+.15*delta
 for(const cmd of queue)if(cmd.op==='play'&&!next.ids[me].includes(cmd.action.id))dispatch(next,me,cmd.action.from,cmd.action.to)
 game=next;view.update(game,me,false)
}
async function poll(){
 if(!room||pending)return
 clearTimeout(loopId)
 if(document.hidden){loopId=setTimeout(poll,650);return}
 const id=epoch,cmd=queue[0],time=Date.now()
 pending=true
 let delay=mode==='menu'?950:game.won!==-1?820:330
 try{
 const data=await api({...room,...(cmd||{op:'poll'})})
 if(id!==epoch)return
 $('offline').hidden=true
 if(!data.retry){
 if(cmd)queue.shift()
 if(cmd?.op==='leave')return menu()
 if(data.ready)receive(data,time)
 }
 }catch(e){
 if(id!==epoch)return
 if(e.closed){menu();$('errorA').textContent=e.message;return}
 $('offline').hidden=false;delay=920
 }
 if(id===epoch){
 pending=false
 loopId=setTimeout(poll,queue.length?15:delay)
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)poll()})
menu();if(invitation)lobby(invitation)


