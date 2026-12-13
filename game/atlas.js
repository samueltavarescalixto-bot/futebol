import {mapView} from './atlas-map.js'
import {newMatch,colors,count,defense,adjacent,seas,sea,capitals,names,groupOf,owned,income,continents,tech,price,dist,preview,act,cpu} from './dominion.js'
const $=id=>document.getElementById(id)
const icons={
 flag:'<path d="M5 22V3m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 5-4 5-4-5Z"/>',
 bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
 ship:'<path d="M12 18V2L4 13h16L12 2M2 17h20l-4 5H6Z"/>',
 fort:'<path d="M4 22V12L2 9V3h4v4h4V3h4v4h4V3h4v6l-2 3v10H4Zm6 0v-5a2 2 0 0 1 4 0v5"/>',
 army:'<path d="M3 12a9 9 0 0 1 18 0H3Zm5-9 2 5m6-5-2 5M5 12v5l7 5 7-5v-5M12 13v8"/>',
 rocket:'<path d="M8 11c2-6 7-9 13-9 0 6-3 11-9 13Zm0 0-6 1 4-5 5-1m1 9-1 6 5-4 1-5M7 16l-4 4m5-1-2 3"/><circle cx="16" cy="7" r="1.6"/>',
 tech:'<path d="m4 11 8-8 8 8M4 19l8-8 8 8"/>',
 crown:'<path d="M2 6l6 5 4-8 4 8 6-5-3 12H5ZM6 21h12"/>',
 book:'<path d="M4 3h16v18H4ZM8 3v18m4-13h4m-4 5h4"/>',
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M3 9h18M3 15h18"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 focus:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0q3 3 0 6m3-9q6 6 0 12"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',
 pin:'<path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/>'
}
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+icons[k]+'</svg>'
const button=(id,label,style='',disabled=false)=>'<button id="'+id+'" class="'+style+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const tool=(id,k,label)=>'<button id="'+id+'" title="'+label+'" aria-label="'+label+'">'+ico(k)+'</button>'
const shell=$('app')
shell.className='atlas start'
shell.innerHTML=`<div id="seaMap"></div><div id="atop">${tool('options','menu','Menu da partida')}<div id="stats"></div>${tool('records','book','Histórico e continentes')}</div>
<div id="aTools">${tool('up','plus','Aproximar')}${tool('homeCam','focus','Ver mapa inteiro')}${tool('down','minus','Afastar')}${tool('helpA','globe','Como jogar')}</div>
<div id="aturn"></div><div id="tray"><div id="res"></div><div id="orders"></div></div>
<div id="alerts" aria-live="polite"></div><div id="aCover"><div id="aCard"></div></div>`
let game=newMatch(),mode='menu',me=0,from=-1,to=-1,action='move',num=1,room=null,busy=false,screen='',epoch=0
let aiTimer=0,toastTimer=0,audioCtx,muted=false,polling=false
const url=new URL(location.href),API=(window.CURVA_SERVER||'')+'/api/atlas'
const bind=(id,fn)=>{const el=$(id);if(el)el.onclick=fn}
function beep(freq=480,length=.1){
 if(muted||!audioCtx)return
 const ac=audioCtx,o=ac.createOscillator(),v=ac.createGain()
 o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*1.23,ac.currentTime+length)
 v.gain.value=.12;v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+length)
 o.connect(v);v.connect(ac.destination);o.start();o.stop(ac.currentTime+length)
}
document.addEventListener('pointerdown',()=>{if(!muted){try{audioCtx??=new AudioContext();audioCtx.resume()}catch{}}},{passive:true})
function toast(msg,duration=2400){
 clearTimeout(toastTimer);$('alerts').textContent=msg;toastTimer=setTimeout(()=>$('alerts').textContent='',duration)
}
let map
try{map=mapView($('seaMap'),select)}catch(e){
 $('aCard').innerHTML='<h2>Ative o 3D</h2><p>Abra o jogo em um navegador com WebGL 2.</p><a href="./">Voltar aos jogos</a>'
 throw e
}
function panel(key,html,closable=true){
 screen=key;$('aCover').hidden=false;$('aCover').dataset.page=key
 $('aCard').innerHTML=(closable?tool('dismiss','close','Fechar'):'')+html+'<p id="aError" role="status"></p>'
 $('aCard').scrollTop=0;bind('dismiss',back)
}
function back(){
 if(mode==='menu'){menu();return}
 screen='';$('aCover').hidden=true
}
function title(s){return '<h2>'+s+'</h2>'}
const emblem='<div class="emblem">'+ico('crown')+'</div>'
const localKey='atlas-save-v1'
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
function persist(k,v){try{localStorage.setItem(k,v)}catch{}}
function save(){if(mode==='solo'||mode==='local')persist(localKey,JSON.stringify({mode,game}))}
function menu(){
 epoch++;room=null;clearTimeout(aiTimer);busy=false;mode='menu';from=to=-1;me=0;game=newMatch()
 shell.className='atlas start';map.reset()
 const demo=newMatch()
 for(let i=0;i<30;i++){
 if([1,3,5,8,15,16,17,18,19,21,23].includes(i))demo.tiles[i].owner=0
 if([6,10,11,12,13,14,22,24,25,26,28].includes(i))demo.tiles[i].owner=1
 if([5,8,12,15,19,21,22,26].includes(i))demo.tiles[i].fort=2
 }
 map.update(demo,-1,-1)
 url.searchParams.delete('convite');history.replaceState({},'',url)
 const saved=read(localKey)
 let keep=false
 try{keep=JSON.parse(saved)?.game.won===-1}catch{}
 panel('menu',emblem+'<h1>ATLAS</h1><div class="subtitle">DOMÍNIO DOS MARES</div><p>6 continentes · 30 territórios · 2 impérios</p>'+
 button('onlineA',ico('globe')+' JOGAR ONLINE','gold')+
 (keep?button('resume','CONTINUAR PARTIDA'):'')+
 '<div class="arow">'+button('solo','CONTRA A IA')+button('pass','2 NO CELULAR')+'</div>'+
 '<div class="arow">'+button('guide','COMO JOGAR','text')+button('exitA','OUTROS JOGOS','text')+'</div>',false)
 bind('onlineA',()=>lobby());bind('guide',rules);bind('exitA',()=>location.assign(location.pathname))
 bind('resume',()=>{const v=JSON.parse(saved);begin(v.mode,v.game)})
 function fresh(m){
 if(!keep)return begin(m,newMatch())
 panel('overwrite',title('Nova partida?')+'<p>O novo mapa substituirá a partida local salva neste navegador.</p>'+button('yesNew','INICIAR','gold')+button('noNew','VOLTAR'))
 bind('yesNew',()=>begin(m,newMatch()));bind('noNew',menu)
 }
 bind('solo',()=>fresh('solo'));bind('pass',()=>fresh('local'))
}
function begin(type,state){
 mode=type;game=state;me=type==='online'?room.me:type==='local'?game.turn:0
 from=to=-1;action='move';shell.className='atlas playing'
 back();map.reset();render();save()
 if(game.won!==-1)finish()
 else if(type==='solo'&&game.turn===1)schedule()
}
function rules(){
 panel('rules',title('Como jogar')+`
 <h3>Vitória</h3><p>Conquiste a capital rival, marcada com uma coroa, ou controle 18 territórios. Ao fim de 20 rodadas, vence quem tiver mais territórios. Empates são possíveis.</p>
 <h3>Seu turno</h3><p>Você tem quatro ações. Escolha uma região sua e depois um destino iluminado. Aumente ou reduza os soldados enviados. A última unidade fica de guarda. Para trocar de origem, toque de novo na região selecionada. Cada ordem custa uma ação. O raio mostra as ações restantes, e o barco mostra as travessias.</p>
 <h3>Conquistas</h3><p>O número no mapa indica soldados. Se o ataque superar a defesa, você ocupa a região. Em caso de derrota, perde os soldados enviados e pode enfraquecer a defesa. Confira a previsão antes de decidir.</p>
 <h3>Frota e foguetes</h3><p>Linhas pontilhadas são rotas marítimas. A frota faz uma travessia por nível a cada turno. O foguete custa 5 de ouro, reduz a guarnição e remove um nível de forte. Não conquista sozinho. Use uma vez por turno.</p>
 <h3>Economia</h3><p>A cada turno, receba 4 de ouro, mais 1 para cada três territórios, 1 por mina central e 3 por continente completo. Recrutar custa 3 e traz 3 soldados, ou 4 em uma mina. Fortificar custa 4 e soma 2 de defesa por nível. A capital tem mais 2 de defesa.</p>
 <h3>Mapa</h3><p>Use dois dedos ou os botões para ampliar. Arraste o mapa ampliado para explorar. O livro mostra seu domínio e o histórico.</p>`+button('understood','ENTENDI','gold'))
 bind('understood',back)
}
function mine(){return game.turn===me&&game.won===-1&&!busy}
function clear(){action='move';to=from=-1}
function select(id){
 if(screen||busy||game.won!==-1||!game.ap)return
 const t=game.tiles[id]
 if(!mine())return inspect(id)
 if(id===from){clear();render();return}
 if(from<0){
 if(t.owner!==me)return inspect(id)
 from=id
 }else if(action==='rocket'){
 if(t.owner===me){from=id;to=-1}
 else if(dist[from][id]>game.players[me].level[2]+1)return toast('Alvo fora de alcance')
 else to=id
 }else if(adjacent[from].includes(id)){
 to=id
 num=Math.max(1,Math.min(game.tiles[from].units-1,sea(from,to)?4+3*game.players[me].level[1]:50))
 }else if(t.owner===me){from=id;to=-1}
 else return toast('Escolha uma região vizinha ou uma rota marítima')
 beep();render()
}
function inspect(id){
 const a=game.tiles[id],c=groupOf(id)
 panel('inspect',title(names[id])+'<h3>'+continents[c][0]+' · '+colors[a.owner]+'</h3><p>'+a.units+' soldados · Defesa '+defense(game,id)+' · Forte '+a.fort+'</p>'+
 (id%5===2?'<p>Mina de ouro · +1 por turno</p>':'')+
 '<p>Fronteiras e rotas</p><div class="links">'+adjacent[id].map(b=>button('inspect'+b,ico(sea(b,id)?'ship':'flag')+names[b])).join('')+'</div>'+button('focusA','CENTRALIZAR','gold'))
 bind('focusA',()=>{back();map.focus(id)})
 for(const v of adjacent[id])bind('inspect'+v,()=>inspect(v))
}
function render(){
 const p=game.players[me],on=mine(),owner=game.turn
 $('stats').innerHTML=[0,1].map(i=>'<div class="side side'+i+(owner===i?' active':'')+'">'+ico('flag')+'<b>'+(mode==='local'?colors[i]:i===me?'Você':mode==='solo'?'IA':'Rival')+'</b> '+count(game,i)+'<small>/18</small></div>').join('<div class="round">RODADA <b>'+game.round+'</b></div>')
 $('aturn').textContent=busy?'Enviando ordem…':on?mode==='local'?'Turno '+colors[me]:'Seu turno':mode==='solo'?'IA jogando…':'Turno do rival'
 $('aturn').className='side'+owner
 $('res').innerHTML='<span title="Ouro">'+ico('coin')+p.gold+'<small> +'+income(game,me)+'</small></span><span title="Ações disponíveis">'+ico('bolt')+game.ap+'/4</span><span title="Travessias restantes">'+ico('ship')+Math.max(0,p.level[1]-(on?game.voyages:0))+'</span>'+button('upgrade',ico('tech')+' EVOLUIR','slim')+button('endTurn','FIM DO TURNO','gold slim',!on)
 bind('endTurn',()=>{if(game.ap>0){panel('confirm',title('Encerrar turno?')+'<p>Restam '+game.ap+' ações. O ouro não gasto fica para o próximo turno.</p>'+button('endNow','ENCERRAR','gold')+button('stay','CONTINUAR'));bind('stay',back);bind('endNow',()=>{back();submit({kind:'end'})})}else submit({kind:'end'})})
 bind('upgrade',upgrade)
 let available=[]
 const orders=$('orders')
 if(!on||!game.ap||from<0){
 const hint=busy?'Registrando ordem…':!on?(game.last?game.last.text:'Aguardando o rival…'):!game.ap?'Ações esgotadas. Encerre o turno.':'Toque em um território '+colors[me].toLowerCase()+' para começar.'
 orders.innerHTML='<div class="hintA">'+ico('pin')+hint+'</div>'
 }else{
 const t=game.tiles[from],base=names[from],prefix='<div class="action-line">'
 if(to<0){
 available=action==='rocket'?names.map((_,id)=>id).filter(i=>dist[from][i]<=p.level[2]+1&&game.tiles[i].owner!==me):adjacent[from]
 const heading=base+' · '+t.units+' soldados · Defesa '+defense(game,from)
 const recruit={kind:'recruit',from},fort={kind:'fort',from}
 orders.innerHTML='<div class="action-head"><b>'+heading+'</b>'+tool('clear','close','Cancelar')+'</div>'+prefix+
 (action==='rocket'?'<span>Toque no alvo destacado · 5 de ouro</span>':
 button('units',ico('army')+' Recrutar ③','',!!preview(game,recruit).error)+button('fort',ico('fort')+' Forte ④','',!!preview(game,fort).error)+button('missile',ico('rocket')+' Foguete ⑤','',p.gold<5||game.launched))+'</div><small>'+(action==='rocket'?'Alcance de '+(p.level[2]+1)+' regiões':'Toque em um vizinho para atacar ou transferir')+'</small>'
 bind('units',()=>submit(recruit));bind('fort',()=>submit(fort))
 bind('missile',()=>{action='rocket';render()})
 }else{
 const cmd={kind:action,from,to,num},q=preview(game,cmd),goal=names[to]
 let subtitle=q.error||'',verb='CONFIRMAR'
 if(!q.error){
 if(action==='rocket'){verb='LANÇAR · 5';subtitle='−'+q.amount+' soldados'+(q.damage?' · −1 forte':'')+' em '+goal}
 else if(q.friendly){verb='TRANSFERIR';subtitle='Mover para '+goal}
 else{
 verb=q.take?'CONQUISTAR':'ATACAR'
 subtitle='Ataque '+q.attack+' × '+q.def+' defesa · '+(q.take?'Restam '+(num-q.lost):'Perde '+num+' e remove '+q.casualties)
 }
 }
 orders.innerHTML='<div class="action-head"><b>'+base+' '+(sea(from,to)&&action==='move'?'por mar até':'para')+' '+goal+'</b>'+tool('clear','close','Voltar')+'</div>'+prefix+
 (action==='move'?tool('less','minus','Reduzir')+'<strong>'+num+'</strong>'+tool('more','plus','Aumentar'):'')+button('commit',verb,q.take||q.friendly?'gold':'warn',!!q.error)+'</div><small>'+subtitle+'</small>'
 bind('less',()=>{num=Math.max(1,num-1);render()})
 bind('more',()=>{num=Math.max(1,Math.min(num+1,t.units-1,sea(from,to)?4+3*p.level[1]:50));render()})
 bind('commit',()=>submit(cmd))
 }
 bind('clear',()=>{if(to<0&&action==='move')clear();else{to=-1;action='move'}render()})
 }
 map.update(game,from,to,available)
}
function upgrade(){
 const p=game.players[me]
 panel('upgrade',title('Evolução')+'<p>Você tem '+p.gold+' de ouro. Cada melhoria usa uma ação e vale até o fim da partida.</p>'+tech.map((name,i)=>{
 const n=p.level[i],next=price(n)
 const info=['+'+16*(n-1)+'% ataque · +'+10*(n-1)+'% defesa',n+' travessias · Até '+(4+3*n)+' soldados','Alcance '+(n+1)+' · Dano '+(n+1),'Fortes até o nível '+n]
 return '<div class="techLine">'+ico(['army','ship','rocket','fort'][i])+'<div>'+name+' · Nv. '+n+'<small>'+info[i]+'</small></div>'+button('lv'+i,n===3?'MÁX.':ico('coin')+next,'gold',!mine()||!game.ap||p.gold<next||n===3)+'</div>'
 }).join('')+button('ok','VOLTAR AO MAPA','text'))
 for(let i=0;i<4;i++)bind('lv'+i,()=>{back();submit({kind:'upgrade',branch:i})})
 bind('ok',back)
}
function records(){
 panel('records',title('Domínio')+'<p>Controle 5 regiões para receber +3 de ouro por continente.</p>'+continents.map(([name],i)=>'<div class="recordLine"><b>'+name+'</b><span class="side0">Azul '+owned(game,0,i)+'/5</span><span class="side1">Vermelho '+owned(game,1,i)+'/5</span></div>').join('')+
 '<h3>Histórico</h3>'+game.log.map(v=>'<div class="journal"><b class="side'+v.side+'">'+v.round+' · '+colors[v.side]+'</b> '+v.text+'</div>').join('')+(!game.log.length?'<p>A partida começou.</p>':''))
}
function showEvent(){
 const v=game.last
 if(!v)return
 map.animate(v)
 if(v.kind!=='end'){beep(v.captured?740:v.kind==='rocket'?118:430);toast(colors[v.side]+' · '+v.text,1500)}
}
function finish(){
 const tie=game.won===2
 panel('finish',emblem+title(tie?'Empate':mode==='local'?colors[game.won]+' venceu':me===game.won?'Vitória!':'Derrota')+
 '<h3>'+game.reason+'</h3><p>Azul '+count(game,0)+' × '+count(game,1)+' Vermelho</p>'+
 button('again',game.votes?.[me]?'AGUARDANDO RIVAL':'REVANCHE','gold',game.votes?.[me])+button('homeA','MENU PRINCIPAL','text'),false)
 bind('again',()=>mode==='online'?send('again'):begin(mode,newMatch(mode==='solo'?0:1-game.first)))
 bind('homeA',menu)
}
function submit(a){
 if(!mine())return
 if(mode==='online')return send('play',a)
 const error=act(game,a)
 if(error)return toast(error)
 clear();showEvent();save()
 if(mode==='local')me=game.turn
 render()
 if(game.won!==-1)return finish()
 if(a.kind==='end'&&mode==='local'){
 panel('handover',title('Vez do '+colors[me])+'<p>Passe o aparelho para o outro jogador.</p>'+button('proceed','INICIAR TURNO','gold'),false)
 bind('proceed',back)
 }
 if(mode==='solo'&&game.turn===1)schedule()
}
function schedule(){
 clearTimeout(aiTimer)
 aiTimer=setTimeout(()=>{
 if(mode!=='solo'||game.turn!==1||game.won!==-1)return
 if(screen||document.hidden)return schedule()
 const a=cpu(game);if(act(game,a))act(game,{kind:'end'})
 showEvent();save();render()
 if(game.won!==-1)finish()
 else if(game.turn===1)schedule()
 else toast('Seu turno · +'+income(game,0)+' de ouro',1900)
 },1070)
}
function options(){
 panel('options',title('Atlas')+'<p>'+(mode==='online'?'Sala '+room.code+' · O link reabre a partida neste navegador.':'Progresso salvo neste navegador.')+'</p>'+
 button('returnA','VOLTAR À PARTIDA','gold')+button('rulesA','COMO JOGAR')+button('muteA',ico(muted?'mute':'sound')+(muted?'ATIVAR SOM':'DESATIVAR SOM'))+
 (mode==='online'?button('giveUp','RENDER-SE','warn',!mine()):'')+button('homeA','SAIR PARA O MENU','text'))
 bind('muteA',()=>{muted=!muted;options()});bind('returnA',back);bind('rulesA',rules);bind('homeA',menu)
 bind('giveUp',()=>{panel('confirm',title('Confirmar rendição?')+'<p>Seu rival vencerá a partida.</p>'+button('quitA','CONFIRMAR','warn')+button('stay','VOLTAR'));bind('quitA',()=>{back();submit({kind:'resign'})});bind('stay',back)})
}
bind('options',options);bind('records',records);bind('helpA',rules)
bind('homeCam',()=>map.reset());bind('up',()=>map.scale(1.3));bind('down',()=>map.scale(.77))
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&screen&&$('dismiss'))back()})

function lobby(invite=''){
 const resume=read('atlas-last')
 panel('lobby',title(invite?'Convite de duelo':'Conquista online')+
 (invite?'<p>Entre como segundo comandante ou retome sua partida.</p>':'<p>Crie uma sala e envie o link para um amigo. A partida fica disponível por 24 horas após a última jogada.</p>'+button('create','CRIAR SALA','gold')+'<p>ou entre com um código</p>')+
 '<input id="codeA" placeholder="CÓDIGO" aria-label="Código da sala" maxlength="6" autocomplete="off">'+button('join','ENTRAR NA SALA',invite?'gold':'')+
 (resume&&!invite?button('rejoin','RETOMAR SALA '+resume,'text'):''))
 $('codeA').value=invite
 bind('create',()=>connect('create',''));bind('join',()=>connect('join',$('codeA').value.trim().toUpperCase()))
 bind('rejoin',()=>connect('join',resume))
 $('codeA').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
}
function key(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
async function api(op,info,action){
 const response=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({op,key:info.key,code:info.code,version:info.version,action}),signal:AbortSignal.timeout(10000)})
 if(!response.ok)throw Error('Sem conexão. Tente novamente.')
 const data=await response.json()
 if(data.error)throw Object.assign(Error(data.error),{closed:true})
 return data
}
function waiting(){
 panel('waiting',title('Sua sala')+'<p>Envie o link ou o código ao outro jogador.</p><div class="invite">'+room.code+'</div>'+button('share','COMPARTILHAR LINK','gold')+button('copy','COPIAR LINK')+'<p>Aguardando o rival…</p>'+button('cancelA','CANCELAR SALA','text'),false)
 const link=url.href
 const copy=async()=>{try{await navigator.clipboard.writeText(link);if($('copy'))$('copy').textContent='COPIADO!'}catch{if($('aError'))$('aError').textContent=link}}
 bind('copy',copy);bind('share',async()=>{if(!navigator.share)return copy()
 try{await navigator.share({title:'Atlas',text:'Vamos disputar o mapa?',url:link})}catch(e){if(e.name!=='AbortError')copy()}})
 bind('cancelA',()=>{api('cancel',room).catch(()=>{});persist('atlas-last','');menu()})
}
async function connect(op,code){
 if(busy)return
 if(op==='join'&&!/^[A-Z2-9]{6}$/.test(code)){$('aError').textContent='Confira o código da sala.';return}
 const id=++epoch,token=code?read('atlas-room-'+code)||key():key()
 busy=true;$('aError').textContent='Conectando…'
 try{
 const data=await api(op,{code,key:token})
 if(epoch!==id)return
 busy=false;room={...data,key:token}
 persist('atlas-room-'+room.code,token);persist('atlas-last',room.code)
 url.searchParams.set('convite',room.code);history.replaceState({},'',url)
 if(data.ready)begin('online',data.state)
 else waiting()
 }catch(e){
 if(id===epoch){busy=false;$('aError').textContent=e.closed?e.message:'Falha ao conectar. Tente novamente.'}
 }
}
function sync(data){
 if(!room||data.version<room.version)return
 if(data.unchanged){
 if(screen==='waiting')$('aError').textContent=''
 if(mode==='online'&&$('aturn').textContent==='Reconectando…')render()
 return
 }
 const before=room.version,previous=game.won
 Object.assign(room,data)
 if(!room.ready)return
 if(mode!=='online'||(previous!==-1&&data.state.won===-1))return begin('online',data.state)
 game=data.state
 clear();render()
 if(before!==room.version)showEvent()
 if(game.won!==-1)finish()
 else if(screen==='records')records()
 else if(screen==='upgrade')upgrade()
}
async function send(op,action){
 if(busy||!room)return
 const current=room
 busy=true;render()
 try{
 let data=await api(op,current,action)
 if(op==='again'&&data.state?.won!==-1&&!data.state?.votes?.[me]&&current===room)data=await api(op,{...current,version:data.version},action)
 if(room!==current)return
 busy=false;sync(data)
 }catch(e){
 if(room!==current)return
 busy=false;render()
 toast(e.closed?e.message:'Conexão interrompida. Verificando a partida…')
 }
}
let polls=0
setInterval(async()=>{
 if(!room||busy||polling||document.hidden||room.ready&&game.turn===me&&game.won===-1&&++polls%4)return
 const current=room
 polling=true
 try{const data=await api('poll',current);if(room===current&&!busy)sync(data)}
 catch(e){if(room===current){
 if(e.closed){menu();toast(e.message)}
 else if(screen==='waiting')$('aError').textContent='Reconectando…'
 else $('aturn').textContent='Reconectando…'
 }}finally{polling=false}
},1500)
const invitation=url.searchParams.get('convite')
menu()
if(invitation)lobby(invitation)




