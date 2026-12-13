import {build} from 'esbuild'
import {cp,readFile,writeFile,mkdir} from 'node:fs/promises'
import {markup} from './game/ui.js'
import {portal} from './game/portal.js'
await mkdir('docs',{recursive:true})
await cp('assets','docs',{recursive:true})
const css=(await readFile('assets/atlas.css','utf8')).replaceAll('url(/','url(./')
const base=(await readFile('assets/globals.css','utf8')).replaceAll('url(/','url(./')
await writeFile('docs/globals.css',base+'\n'+css)
await writeFile('docs/.nojekyll','')
await build({entryPoints:{atlas:'game/atlas.js',play:'game/main.js',nova:'game/nova.js'},outdir:'docs',minify:true,bundle:true})
const server=process.env.PUBLIC_API||'https://curva-fc-arena-3d.zekfifa.chatgpt.site'
await writeFile('docs/index.html',`<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><title>Dupla Play • Atlas, Curva FC e Nova Duel</title>
<meta name="description" content="Estratégia, futebol e duelos 3D. Treine ou chame um amigo pelo link.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#10182d">
<link rel="stylesheet" href="./globals.css?v=6"><link rel="icon" href="./favicon.svg"></head>
<body><main id="app"></main><script>
window.CURVA_SERVER=['localhost','127.0.0.1'].includes(location.hostname)?'':${JSON.stringify(server)};
const q=new URLSearchParams(location.search);
const game=q.has('sala')?'futebol':q.get('jogo');
const app=document.getElementById('app');
if(game==='atlas'||game==='futebol'||game==='nova'){
 app.innerHTML=game==='futebol'?${JSON.stringify(markup)}:'';
 const js=document.createElement('script');
 js.src=game==='atlas'?'./atlas.js?v=6':game==='nova'?'./nova.js?v=3':'./play.js?v=3';document.body.appendChild(js);
}else app.innerHTML=${JSON.stringify(portal)};
</script></body></html>`)






