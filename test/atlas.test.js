import test from 'node:test'
import assert from 'node:assert/strict'
import {act,preview,newMatch,dist,adjacent,owned,income,cpu,defense} from '../game/dominion.js'
const ok=(g,a)=>assert.equal(act(g,a),null)
const move=(from,to,num)=>({kind:'move',from,to,num})

test('Atlas • as rotas são recíprocas e os dois lados têm distâncias simétricas',()=>{
 assert.equal(adjacent.length,30)
 for(const [i,list] of adjacent.entries()){
 for(const j of list)assert.ok(adjacent[j].includes(i))
 for(let j=0;j<30;j++){
 assert.ok(Number.isFinite(dist[i][j]))
 assert.equal(dist[i][j],dist[29-i][29-j])
 }
 }
})
test('Atlas • entrada inválida não altera o tabuleiro nem gasta ações',()=>{
 const g=newMatch(),copy=structuredClone(g)
 for(const bad of [move(29,28,3),move(0,29,4),move(0,1,8),move(0,1,-1),move(0,1,1.3),{kind:'upgrade',branch:4},{kind:'unknown'}]){
 assert.ok(act(g,bad));assert.deepEqual(g,copy)
 }
 for(let n=0;n<4;n++)ok(g,move(n%2?2:0,n%2?0:2,1))
 assert.equal(g.ap,0);assert.ok(act(g,move(0,1,3)))
 ok(g,{kind:'end'});assert.equal(g.ap,4);assert.equal(g.turn,1)
})
test('Atlas • previsão, conquista, mina e bônus de continente',()=>{
 const g=newMatch()
 const q=preview(g,move(0,1,7))
 assert.equal(q.take,true)
 ok(g,move(0,1,7))
 assert.equal(g.tiles[1].units,7-q.lost)
 assert.equal(g.tiles[0].units,1)
 ok(g,move(2,3,5))
 assert.equal(owned(g,0,0),4)
 const gold=income(g,0)
 ok(g,move(1,4,4))
 assert.equal(owned(g,0,0),5);assert.equal(income(g,0),gold+3)
 ok(g,{kind:'recruit',from:2})
 assert.equal(g.tiles[2].units,5)
})
test('Atlas • a frota define a capacidade e a quantidade de travessias',()=>{
 const g=newMatch()
 Object.assign(g.tiles[1],{owner:0,units:20})
 assert.ok(preview(g,move(1,5,8)).error)
 ok(g,move(1,5,7));assert.ok(preview(g,move(1,5,1)).error)
 ok(g,{kind:'upgrade',branch:1})
 ok(g,move(1,5,10));assert.equal(g.voyages,2)
 ok(g,{kind:'end'});assert.equal(g.voyages,0)
})
test('Atlas • foguetes não ocupam regiões e respeitam o limite por turno',()=>{
 const g=newMatch()
 assert.ok(act(g,{kind:'rocket',from:0,to:29}))
 ok(g,{kind:'rocket',from:0,to:1})
 assert.deepEqual(g.tiles[1],{owner:2,units:1,fort:0})
 assert.ok(act(g,{kind:'rocket',from:0,to:3}))
})
test('Atlas • três níveis por tecnologia, fortificação e defesa',()=>{
 const g=newMatch()
 g.players[0].gold=100
 const d=defense(g,0)
 assert.ok(act(g,{kind:'fort',from:0}))
 ok(g,{kind:'upgrade',branch:3});ok(g,{kind:'fort',from:0})
 assert.equal(defense(g,0),d+2)
 ok(g,{kind:'upgrade',branch:3});assert.ok(act(g,{kind:'upgrade',branch:3}))
})
test('Atlas • vitória pela capital, pela expansão ou pelo encerramento de 20 rodadas',()=>{
 let g=newMatch()
 Object.assign(g.tiles[28],{owner:0,units:20})
 ok(g,move(28,29,18));assert.equal(g.won,0);assert.ok(act(g,{kind:'end'}))
 g=newMatch()
 for(let j=2;j<18;j++)g.tiles[j].owner=0
 ok(g,move(0,1,7));assert.equal(g.won,0)
 g=newMatch(1);for(let i=0;i<40;i++)ok(g,{kind:'end'})
 assert.equal(g.won,2);assert.equal(g.round,20)
})
test('Atlas • a IA completa uma partida válida com qualquer lado iniciando',()=>{
 for(const first of [0,1]){
 const g=newMatch(first)
 while(g.won===-1&&g.serial<200){
 ok(g,cpu(g));assert.ok(g.tiles.every(t=>t.units>=1&&t.units<=50))
 }
 assert.notEqual(g.won,-1)
 }
})
