import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
const make=Function('card14','goodImage12','pic','matchMedia','esc','fallbackV2',
 part('let imageState318=','async function imageSync318')+
 part('function preview3191','function pic(')+part('async function next14','function raidArt')+
 'return {preview3191,thumb14,next14,accept318}')
const setup=(mobile=true)=>make(m=>m.file,Boolean,()=> 'original',()=>({matches:mobile}),String,el=>el.failed=true)
const m={file:{id:'test-card-648_b'},n:'sample'}
test('compact first four and lazy subsequent cards preserve full detail size',()=>{
 for(const mobile of [true,false]){
  const a=setup(mobile)
  assert.ok(a.preview3191(m,3).includes(mobile?'=w288':'=w400'))
  assert.match(a.preview3191(m,3),/fetchpriority="high"/)
  assert.match(a.preview3191(m,4),/loading="lazy"/)
  assert.match(a.thumb14(m.file.id),/w640$/)
  assert.equal(a.preview3191({},0),'original')
  assert.equal(a.preview3191({...m,img:'custom'},0),'original')
 }
})
test('Drive version update invalidates thumbnail and fallback links together',()=>{
 const a=setup()
 a.accept318({epoch:1,files:{[m.file.id]:12345}})
 assert.equal(a.preview3191(m,0).match(/v=12345/g).length,3)
})
test('retry remaining sources before showing failure',async()=>{
 const a=setup(),el={src:'first',dataset:{rest:'["second","third"]'}}
 for(const url of ['second','third']){
  await a.next14(el);assert.equal(el.src,url);assert.ok(!el.failed)
 }
 await a.next14(el);assert.ok(el.failed)
})
