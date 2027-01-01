import test from 'node:test'
import assert from 'node:assert/strict'
import {templates,makeCardDraft,thirdMove,pairBatch,printPlan,layoutPosition} from '../modules/card-studio/core.js'
import {drawCard,ready,nameColors,cardTypes} from '../modules/card-studio/render320.js'
import icons from '../modules/card-studio/types320.js'
import {openCardStudio} from '../modules/card-studio/index.js'
const fixture=()=>({...makeCardDraft({id:'648_b',name:'測試',type1:'水',type2:'電',hp:300,smallMove:'小招',smallDamage:0,bigMove:'大招',bigDamage:160,bigCost:3}),art:'image'})
test('six template names and two, two, one, one sample categories',()=>{
 assert.equal(typeof openCardStudio,'function')
 assert.equal(Object.keys(templates).length,6)
 assert.deepEqual(['001','009m','243','381m','382o','f2'].map(id=>makeCardDraft({id}).template),['basic','enhanced','rare','rareEnhanced','origin','original'])
 assert.equal(nameColors.basic,nameColors.enhanced)
 assert.equal(nameColors.rare,nameColors.origin)
 assert.equal(nameColors.rareEnhanced,nameColors.rare)
 assert.notEqual(nameColors.original,nameColors.rare)
})
test('18 local PNG icons and one or two distinct badges',()=>{
 assert.equal(Object.keys(icons).length,18)
 for(const uri of Object.values(icons))assert.equal(Buffer.from(uri.split(',')[1],'base64').toString('ascii',1,4),'PNG')
 assert.deepEqual(cardTypes(fixture()),['水','電'])
 assert.deepEqual(cardTypes({...fixture(),type2:'無'}),['水'])
 assert.throws(()=>cardTypes({...fixture(),type2:'unknown'}))
})
test('batch matches complete IDs and refuses ambiguous files',()=>{
 const records=['648','648_b','009m'].map(id=>({id}))
 const files=['009m.PNG','648_b.webp'].map(name=>({name}))
 assert.deepEqual(pairBatch(records,files).map(x=>x.record.id),['009m','648_b'])
 assert.throws(()=>pairBatch(records,[...files,files[0]]))
 assert.throws(()=>pairBatch(records,[{name:'648_a.jpg'}]))
 assert.throws(()=>pairBatch([...records,records[1]],files))
})
test('two and three move layouts, absent zero third move and incomplete rows',()=>{
 const d=ready({...fixture(),optionalDamage:'0',optionalCost:'0'})
 assert.equal(thirdMove(d),false)
 assert.throws(()=>ready({...d,optionalMove:'第三招'}))
 assert.ok(thirdMove(ready({...d,optionalMove:'第三招',optionalDamage:'200',optionalCost:'4'})))
})
test('same logical drawing at preview and output scales, custom frames replace default',async()=>{
 async function draw(w,border){
  const calls=[]
  const ctx=new Proxy({},{get:(o,k)=>o[k]||((...args)=>{calls.push([k,...args]);return {addColorStop(){}}})})
  const canvas={getContext:()=>ctx}
  await drawCard({...fixture(),border},canvas,w,async url=>({url,width:120,height:170}))
  assert.equal(canvas.height,w*13/9)
  return calls.slice(1)
 }
 const base=await draw(540,'')
 assert.deepEqual(base,await draw(1620,''))
 assert.equal(base.filter(x=>x[0]==='drawImage').length,3)
 const custom=await draw(1080,'frame')
 assert.equal(custom.filter(x=>x[0]==='drawImage').length,4)
 assert.ok(!custom.some(x=>x[0]==='createLinearGradient'||x[0]==='arc'))
 assert.ok(!base.some(x=>x[0]==='fillText'&&['水','電'].includes(x[1])))
})
test('A4 4x4 32 copies and one extra',()=>{
 assert.deepEqual(printPlan([{count:16},{count:17}]).map(p=>p.length),[16,16,1])
 assert.equal(layoutPosition(0).x+layoutPosition(0).width,layoutPosition(1).x)
})
test('local high resolution type import maps Chinese and English names only',async()=>{
 const {iconKey321}=await import('../modules/card-studio/core.js')
 assert.equal(iconKey321('Water.PNG'),'水')
 assert.equal(iconKey321('草.webp'),'草')
 assert.equal(iconKey321('other.png'),undefined)
})
test('all 18 studio icons retain full PNG resolution and transparency',()=>{
 const sources=Object.values(icons)
 assert.equal(new Set(sources).size,18)
 for(const uri of sources){
  const b=Buffer.from(uri.split(',')[1],'base64')
  assert.equal(b.readUInt32BE(16),148)
  assert.equal(b.readUInt32BE(20),148)
  assert.ok([4,6].includes(b[25])||b.includes('tRNS'))
 }
})
test('dual badges keep their size and order, allowing a local override',async()=>{
 const draws=[],ctx=new Proxy({},{get:(o,k)=>o[k]||((...args)=>{
  if(k==='drawImage')draws.push(args)
  return {addColorStop(){}}
 })})
 await drawCard({...fixture(),localTypes:{水:'local'}},{getContext:()=>ctx},1620,async src=>({src,width:148,height:148}))
 assert.deepEqual(draws.slice(-2).map(([img,...pos])=>[img.src===icons.電?'electric':img.src,...pos]),[['local',164,196,42,42],['electric',208,196,42,42]])
})
