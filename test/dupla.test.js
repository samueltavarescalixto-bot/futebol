import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,stage,shot,curve,strike,precision,resolve} from '../game/physics.js'
import {arena,step,order} from '../game/arena.js'
test('o pênalti parte de 11 metros e o cabeceio começa no alto',()=>{
 assert.equal(setup(11).d,11)
 assert.equal(curve(22,{p:70,x:0,y:1,c:0},0)[1],2.17)
 assert.deepEqual([0,1,2,3,4].map(r=>stage(3,r)),[0,11,22,3,14])
})
test('a bola passa entre cabeças na barreira e para no contato direto',()=>{
 const {w,d,j}=setup(0),t=8.5/d
 const s={x:w/t,y:1,c:0,p:68}
 s.y+=(1.68+j-curve(0,s,t)[1])/t
 assert.equal(shot(0,s).end,1)
 assert.equal(shot(0,{...s,x:(w+.2975)/t}).result,'NA BARREIRA')
})
test('a altura e o lado da defesa influenciam o lance',()=>{
 const s={p:65,x:2.75,y:1.91,c:0,delay:0}
 assert.equal(resolve(10,s,{x:2.75,y:1.84}).result,'AGARROU!')
 assert.ok(resolve(10,s,{x:-2.4,y:.5}).goal)
 assert.ok(resolve(10,s,{x:2.75,y:.45}).goal)
 assert.equal(shot(10,{...s,x:3.65}).result,'NA TRAVE!')
 assert.equal(shot(20,strike(20,{...s,delay:.8})).result,'FUROU!')
 assert.ok(precision(0,100,2)<precision(0,60,1))
})
test('a oficina recusa gastos acima do saldo e soma a blindagem',()=>{
 const g=arena()
 order(g,0,{round:0,buy:{gun:3,mods:[2,2,0,0]}})
 assert.equal(g.players[0].ready,false)
 for(const i of [0,1])order(g,i,{round:0,buy:{gun:i,mods:[0,2,1,0]}})
 assert.equal(g.players[0].armor,75)
 assert.equal(g.players[0].shield,85)
 assert.equal(g.players[0].credits,0)
 step(g,3)
 assert.equal(g.phase,'play')
})
test('escudo intercepta disparos e a terceira vitória encerra o duelo',()=>{
 const g=arena()
 for(let r=0;r<3;r++){
 for(const i of [0,1])order(g,i,{round:r,buy:{gun:0,mods:[0,0,0,0]}})
 step(g,3)
 const [a,b]=g.players
 a.x=270;b.x=505;a.y=b.y=400
 order(g,0,{round:r,pad:{fire:true}})
 order(g,1,{round:r,pad:{shield:true}})
 step(g,.65)
 assert.ok(b.shield<55)
 assert.equal(b.armor,25)
 order(g,1,{round:r,pad:{shield:false}})
 step(g,7)
 assert.equal(a.wins,r+1)
 }
 assert.equal(g.phase,'done')
})

test('faltas colocadas nos cantos podem vencer a barreira e o goleiro em todas as posições', async()=>{
 const {bot}=await import('../game/physics.js')
 for(let n=0;n<5;n++){
 const choices=[-1,1].map(side=>strike(n,{x:side*3.05,c:side*.65,p:78,y:1.8,delay:0},1))
 assert.ok(choices.some(s=>resolve(n,s,bot(n,s,1,()=>.5)).goal))
 }
})
test('um pênalti forte no canto pode vencer o goleiro, um chute central é defensável',async()=>{
 const {bot}=await import('../game/physics.js')
 for(const x of [0,3.2]){
 const kick={x,y:1,p:72,c:0,delay:0}
 assert.equal(resolve(10,kick,bot(10,kick,1,()=>.3)).goal,x!==0)
 }
})
test('visão inicial, munição e bloqueios nos dois mapas',()=>{
 for(const r of [0,1]){
 const g=arena();g.round=r
 for(const i of [0,1])order(g,i,{round:r,buy:{gun:2,mods:[0,0,0,0]}})
 step(g,3)
 const [a,b]=g.players
 assert.equal(b.a,Math.PI)
 order(g,1,{round:r,pad:{fire:true}})
 step(g,.1)
 assert.equal(b.ammo,4);assert.ok(a.life<100)
 const before=a.life
 a.y=b.y=r?150:160
 step(g,1.2)
 assert.equal(a.life,before)
 order(g,1,{round:r,pad:{reload:true}})
 step(g,2.25);assert.equal(b.ammo,5)
 }
})

