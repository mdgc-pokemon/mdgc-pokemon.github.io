import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const api=new Function('MDGC_CONFIG','localStorage','apiV2',html.slice(html.indexOf('let imageState318='),html.indexOf('function url14('))+';return {accept:accept318,sync:imageSync318,thumb:thumb14,drive:drive318}')
const id='test-card-648_b',art='test-original-648_b',ts=Date.parse('2026-12-31T03:55:39.982Z')
const data=(epoch,time)=>({epoch,files:{[id]:time,[art]:123}})
const start=(fetch,store)=>api({endpoint:true,scope:'test'},store,fetch)
test('same ID and filename, changed Drive time refreshes both image routes only for this card',()=>{
 const a=start()
 a.accept(data(1,ts-1000))
 const urls=()=>[a.thumb(id),a.drive(id,'w640'),a.drive(art,'w560'),a.drive(art,'s700')]
 const old=urls()
 a.accept(data(2,ts))
 const updated=urls()
 for(const i of [0,1]){
  assert.notEqual(old[i],updated[i])
  assert.equal(new URL(updated[i]).searchParams.get('v'),String(ts))
 }
 assert.deepEqual(old.slice(2),updated.slice(2))
 a.accept(data(3,ts))
 assert.deepEqual(urls(),updated)
})
test('late, missing and malformed versions cannot poison image URLs',()=>{
 const a=start()
 assert.equal(a.thumb(id),'https://drive.google.com/thumbnail?id='+id+'&sz=w640')
 a.accept(data(2,ts))
 const src=a.thumb(id)
 for(const bad of [null,data(1,ts-1),data(3,'bad'),data(4,-1)])assert.equal(a.accept(bad),false)
 assert.equal(a.thumb(id),src)
})
test('reuse manifest until Drive scan or public snapshot changes',async()=>{
 let count=0,saved
 const storage={getItem:()=>saved,setItem:(_,v)=>saved=v}
 const load=()=>start(async()=>data(++count,ts),storage)
 await load().sync(1,'A')
 await load().sync(1,'A')
 assert.equal(count,1)
 await load().sync(2,'A')
 await load().sync(2,'B')
 assert.equal(count,3)
})
test('index scan forces a fresh request, even without changes to the pairing table',async()=>{
 const a=start(()=>data(2,ts))
 a.accept(data(1,ts-1))
 assert.equal(await a.sync(),true)
 assert.equal(new URL(a.thumb(id)).searchParams.get('v'),String(ts))
 assert.match(html,/preview318',mode,token\}\),imageSync318\(\)/)
})
test('failed refresh keeps previous manifest available',async()=>{
 const a=start(async()=>{throw Error('offline')})
 a.accept(data(1,ts))
 assert.equal(await a.sync(2),false)
 assert.equal(new URL(a.thumb(id)).searchParams.get('v'),String(ts))
})
