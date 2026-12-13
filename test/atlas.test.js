import test from 'node:test'
import assert from 'node:assert/strict'
import {regions,newMatch,dispatch,advance,period,score,cpu} from '../game/dominion.js'
import {marchKey} from '../game/atlas-map.js'
const match=()=>{const g=newMatch();advance(g,0);return g}
test('Atlas • mapa e forças iniciais equilibradas',()=>{
 const g=match()
 assert.equal(regions.length,26)
 assert.deepEqual(score(g),[{units:56,land:2},{units:56,land:2}])
})
test('Atlas • ambas as equipes podem mover ao mesmo tempo e a marcha conta no placar',()=>{
 const g=match()
 assert.ok(dispatch(g,0,2,0))
 assert.ok(dispatch(g,1,21,22))
 assert.deepEqual(score(g),[{units:56,land:2},{units:56,land:2}])
 assert.equal(g.tiles[2].units,11)
 advance(g,2100)
 assert.equal(g.tiles[0].owner,0);assert.equal(g.tiles[22].owner,1)
 assert.equal(g.tiles[0].units,15)
})
test('Atlas • reforços aliados preservam o total',()=>{
 const g=match()
 assert.ok(dispatch(g,0,2,1));advance(g,2000)
 assert.equal(g.tiles[1].units,45)
 assert.equal(score(g)[0].units,56)
})
test('Atlas • não permite mover tropas do outro lado ou repetir um envio no mesmo instante',()=>{
 const g=newMatch()
 assert.equal(dispatch(g,0,2,1),false)
 advance(g,0)
 for(const [a,b] of [[1,1],[0,1],[21,1],[1,-1],[1,30],[1,null],[1,1.2]])assert.equal(dispatch(g,0,a,b),false)
 assert.ok(dispatch(g,0,2,0));assert.equal(dispatch(g,0,2,3),false)
})
test('Atlas • sem limite de tempo nem vitória automática por vantagem',()=>{
 const g=match()
 dispatch(g,0,2,0);advance(g,period*1000000)
 assert.equal(g.won,-1);assert.equal(g.tiles[0].units,99)
 assert.ok(dispatch(g,0,0,18))
})
test('Atlas • última coluna em marcha ainda pode reconquistar território',()=>{
 const g=match()
 g.tiles[17].owner=2;g.tiles[21].units=11;g.tiles[2].units=80
 dispatch(g,1,21,0);dispatch(g,0,2,21)
 advance(g,g.moves[0].arrive)
 assert.equal(score(g)[1].land,0);assert.equal(g.won,-1)
 advance(g,g.moves[0].arrive)
 assert.equal(g.tiles[0].owner,1);assert.equal(g.won,-1)
})
test('Atlas • vitória quando não resta nenhum soldado adversário',()=>{
 const g=match()
 g.tiles[17].owner=2;g.tiles[21].units=1
 dispatch(g,0,2,21)
 advance(g,6000)
 assert.equal(g.won,0)
 assert.equal(dispatch(g,0,1,5),false)
})
test('Atlas • a IA consegue vencer uma equipe inativa',()=>{
 const g=match()
 for(let i=1;i<=300&&g.won===-1;i++){advance(g,i*3000);cpu(g)}
 assert.equal(g.won,1)
})


test('Atlas • marchas simultâneas preservam a cor e o número após a sincronização',()=>{
 const blue=match(),red=match(),server=match()
 dispatch(blue,0,2,21)
 dispatch(red,1,17,1)
 // The local predictions both start at sequence 1.
 const a=blue.moves[0],b=red.moves[0]
 assert.equal(a.id,b.id)
 assert.notEqual(marchKey(a),marchKey(b))
 for(const first of [0,1]){
 const g=structuredClone(server)
 const send=side=>side===0?dispatch(g,0,2,21):dispatch(g,1,17,1)
 send(first);send(1-first)
 for(const prediction of [a,b]){
 const visuals=new Map([[marchKey(prediction),prediction]])
 for(const order of g.moves){
 const shown=visuals.get(marchKey(order))??order
 assert.equal(shown.side,order.side)
 assert.equal(shown.num,order.num)
 }
 }
 }
 assert.notEqual(marchKey(a),marchKey({...a,side:1}))
 assert.notEqual(marchKey(a),marchKey({...a,num:a.num+1}))
})
