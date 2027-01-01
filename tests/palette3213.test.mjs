import test from 'node:test'
import assert from 'node:assert/strict'
import {samples,applyPalette,radial} from '../modules/card-studio/palette3213.js'
import {makeCardDraft} from '../modules/card-studio/core.js'
import {typeNames,drawCard} from '../modules/card-studio/render320.js'
test('all 18 primary type samples map to distinct single type references',()=>{
 assert.deepEqual(Object.keys(samples).sort(),[...typeNames].sort())
 assert.equal(new Set(Object.values(samples).map(v=>v[0])).size,18)
 for(const [type1,[,hex]] of Object.entries(samples)){
  assert.match(hex,/^#[A-F0-9]{6}$/)
  assert.equal(makeCardDraft({type1,type2:'火'}).color,hex)
 }
})
test('automatic batch uses each card, manual and legacy colors stay fixed',()=>{
 const d=makeCardDraft({type1:'草'})
 assert.equal(d.color,'#C5E0B4')
 d.type1='水';assert.equal(applyPalette(d,'auto').color,'#BDD7EE')
 assert.equal(applyPalette(d,'火').color,'#F8CBAD')
 d.color='#abcdef';assert.equal(applyPalette(d,'custom').color,'#abcdef')
})
test('white underlay then fill then frame, with centered gradient only on special templates',async()=>{
 for(const template of ['basic','original','rare','enhanced','rareEnhanced','origin']){
  const calls=[],gradients=[]
  const ctx=new Proxy({},{get:(o,k)=>o[k]||((...args)=>{
   if(k==='createRadialGradient'){gradients.push(args);return {addColorStop(){}}}
   if(k==='fillRect'||k==='drawImage')calls.push([k,o.fillStyle,...args])
  })})
  await drawCard({...makeCardDraft({type1:'火'}),template,border:'frame'}, {getContext:()=>ctx},540,async src=>src)
  assert.deepEqual(calls[0],['fillRect','#fff',0,0,270,390])
  assert.equal(calls[1][0],'fillRect')
  assert.equal(calls.at(-1)[2],'frame')
  assert.equal(radial(template),['rare','enhanced','rareEnhanced','origin'].includes(template))
  if(radial(template)){
   const h=template==='rare'?234:390
   assert.deepEqual(calls[1].slice(2),[0,0,270,h])
   assert.deepEqual(gradients[0],[135,h/2,0,135,h/2,Math.hypot(135,h/2)])
  }
  else{assert.equal(gradients.length,0);assert.equal(calls[1][1],'#F8CBAD');assert.equal(calls[1].at(-1),246)}
 }
})
