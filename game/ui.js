const paths={
 ball:'<circle cx="12" cy="12" r="10"/><path d="M12 7 17 10.5 15 16H9L7 10.5Z" fill="currentColor"/><path d="M12 7V3M17 10.5 21 9M15 16 18 20M9 16 6 20M7 10.5 3 9"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3 3 0 0 1 0 6M18 14q4 1 4 6"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 6q6 6 0 12"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3ZM17 10l5 5m0-5-5 5"/>',
 aim:'<circle cx="12" cy="12" r="8"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1"/>',
 curve:'<path d="M2 20C27 16 24 4 7 5m4-3L6 5l4 4"/><circle cx="4" cy="19" r="2" fill="currentColor"/>',
 power:'<path d="m14 2-11 12h8l-1 8 11-13h-8Z" fill="currentColor"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 trophy:'<path d="M6 3h12v5c0 10-12 10-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10"/>',
 pin:'<path d="M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12Z"/><circle cx="12" cy="10" r="3"/>'
}
export const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>'
export const markup=`
<button id="games" aria-label="Voltar aos jogos">▦ JOGOS</button><div id="pitch"></div><div id="shade"></div>
<header>
 <div id="logo"><b><i></i>${icon("ball")}</b>CURVA<span>FC</span></div>
 <section id="board"><button id="mode">TREINO</button><div id="dots"></div><div id="score"></div></section>
 <nav><button id="online">${icon('users')}<span>ONLINE</span></button><button id="audio" aria-label="Som">${icon('sound')}</button><button id="help" aria-label="Como jogar">${icon('help')}</button></nav>
</header>
<div id="aim"></div>
<div id="modes"><button data-game="0">FALTAS</button><button data-game="1">PÊNALTIS</button><button data-game="2">CABECEIOS</button><button data-game="4">GOLEIRO</button></div>
<div id="role"></div>
<section id="timing" hidden><div id="meter"><span id="instruction">Toque na faixa verde</span><div class="scale"><b id="sweet"></b><i id="needle"></i></div></div><button class="primary" id="strike">CHUTAR</button></section>
<section id="defend" hidden><div id="message"></div><div id="clock"><i></i></div><div id="pads"></div><button class="primary" id="ready">PREPARAR DEFESA</button></section><div id="reticle"></div>
<div id="notice" aria-live="polite"></div>
<div id="hint">${icon("aim")} Arraste para mirar</div>
<div id="dock">
 <label id="curl"><span>${icon('curve')} <b id="curlName">CURVA</b> <strong id="cv">0</strong></span><div class="track"><div></div><input id="curve" type="range" aria-label="Curva" min="-100" max="100" value="0"/></div></label>
 <label id="force"><span>${icon('power')} FORÇA <strong id="pv">70%</strong></span><div class="track"><div></div><input id="power" type="range" aria-label="Força" min="10" max="100" value="70"/></div></label>
 <button id="kick">${icon("ball")} CHUTAR</button>
</div>
<div id="wait"></div>
<dialog id="popup" aria-labelledby="title"><button id="close" aria-label="Fechar">${icon('close')}</button><div id="inner"></div></dialog>
`


