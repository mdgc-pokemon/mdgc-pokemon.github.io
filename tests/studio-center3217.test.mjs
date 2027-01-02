import test from 'node:test'
import assert from 'node:assert/strict'
import {drawCard} from '../modules/card-studio/render320.js'
import {makeCardDraft} from '../modules/card-studio/core.js'

test('basic artwork centers visible pixels within the fill at all output sizes',async t=>{
 const previous=global.document
 t.after(()=>{global.document=previous})
 const data=new Uint8ClampedArray(8*8*4)
 for(let y=4;y<8;y++)for(let x=0;x<4;x++)data[(y*8+x)*4+3]=255
 global.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data})})})}
 const art={width:8,height:8}
 for(const width of [540,1620])for(const [template,optionalMove,y,offset] of [
  ['basic','',123,0],['basic','third',111,0],['basic','',123,10],['rare','',114,0]
 ]){
  let anchor,box
  const ctx=new Proxy({createRadialGradient(){return {addColorStop(){}}},translate(...args){anchor=args},drawImage(img,...args){if(img===art)box=args}}, {get:(o,k)=>o[k]??(()=>{})})
  await drawCard({...makeCardDraft(),template,optionalMove,art:'art',border:'frame',transform:{x:offset,y:offset}},
   {getContext:()=>ctx},width,async src=>src==='art'?art:{})
  assert.deepEqual(anchor,[135+offset*2.7,y+offset*3.9])
  const [x0,y0,w,h]=box
  assert.equal(-x0/w,template==='basic'?.25:.5)
  assert.equal(-y0/h,template==='basic'?.75:.5)
 }
})

test('only automatic Normal Mega uses the deeper gray radial edge',async()=>{
 for(const [template,type1,colorMode,expected] of [
  ['enhanced','一般','auto','#DCDCDC'],['enhanced','一般','custom','#123456'],
  ['enhanced','火','auto','#F8CBAD'],['rare','一般','auto','#F2F2F2']
 ]){
  const stops=[]
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop:(...args)=>stops.push(args)})},{get:(o,k)=>o[k]??(()=>{})})
  const d={...makeCardDraft({type1}),template,colorMode,border:'frame'}
  if(colorMode==='custom')d.color='#123456'
  await drawCard(d,{getContext:()=>ctx},540,async src=>src)
  assert.deepEqual(stops,[[0,'#ffffff'],[.12,'#ffffff'],[1,expected]])
 }
})
