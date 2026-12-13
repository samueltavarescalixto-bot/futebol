import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,stage,shot,curve,strike,precision,resolve} from '../game/physics.js'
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
