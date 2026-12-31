import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const code=html.slice(html.indexOf('function dexRows314('),html.indexOf('function filtered314('))
function fixture(){
 const m={id:'428m',n:'sample',h:265,t:'一般',s:19,d:180,c:4}
 const data={rev:'source',moves313:{'428m':['move']}}
 const calls=[],saved=new Set(['other'])
 let rev=1
 const send=async req=>{
  if(req.action){
   assert.equal(req.rev,rev++)
   calls.push(req.rows.length)
   for(const row of req.rows){assert.equal(row.hide,true);saved.add(row.code)}
  }
  return {items:{},hidden:[...saved],rev}
 }
 const api=Function('db','remote21','adminPost21','crypto',`
 const key=String,admin12={token:1},adminOK=()=>true,links23=new Map()
 let rules309={items:{},hidden:[]}
 ${code}
 return {dexRows314,public3192,checkPublish3192,storeHidden3192}
 `)({dex:[m]},data,send,{randomUUID:()=>1})
 return {m,data,calls,saved,...api}
}
test('pending stays private after repair until explicitly published',async()=>{
 const f=fixture()
 const flags=()=>f.dexRows314()[0].flags
 assert.ok(flags().includes('待補資料')&&flags().includes('未公開'))
 assert.ok(!flags().includes('可直接出戰')&&!f.public3192(f.m))
 assert.throws(()=>f.checkPublish3192(['428m']),/不能公開/)
 await f.storeHidden3192(1,['428m'],'source')
 f.data.moves313['428m'].push('','big')
 assert.ok(flags().includes('完整未公開')&&!f.public3192(f.m))
 f.checkPublish3192(['428m'])
 assert.throws(()=>f.checkPublish3192(['428m','unknown']))
})
test('complete public card remains public without artwork, missing third move blocks it',()=>{
 const f=fixture()
 f.data.moves313['428m']=['move','','big']
 assert.ok(f.public3192(f.m))
 f.m.k=3;f.m.o=200
 assert.ok(!f.public3192(f.m))
 f.data.moves313['428m'][4]='special'
 assert.ok(f.public3192(f.m))
 f.m.pending=true
 assert.ok(!f.public3192(f.m))
})
test('migration batches only new hides and checks account and revision',async()=>{
 const f=fixture(),ids=Array.from({length:61},(_,i)=>String(i))
 await f.storeHidden3192(1,[...ids,'other','0'],'source')
 await f.storeHidden3192(1,ids,'source')
 assert.deepEqual(f.calls,[30,30,1])
 assert.ok(f.saved.has('other'))
 await assert.rejects(f.storeHidden3192(2,['new'],'source'))
 await assert.rejects(f.storeHidden3192(1,['new'],'changed'))
})
