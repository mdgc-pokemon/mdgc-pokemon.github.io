import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan,verify,suggestions} from '../modules/dex-management.mjs'
const key=v=>String(v??'').toLowerCase().replace(/^0+(?=\d)/,'')
const data={rows:{寶可夢圖鑑:[['428','A'],[],['428m','B']],圖鑑_圖片索引:[['428m','B','','','','','orig'],['428','A']]},moves313:{}}
const entry=(source,id)=>({source,fields:[id,'B',265,'一般','格鬥',19,180,4,0,0],names:['二連踢','真氣彈','']})
const build=e=>plan(data,[e],key)
test('unchanged ID preserves sheet position, original and both move names',()=>{
 const e=entry('428m','428m'),{changes:c}=build(e)
 assert.deepEqual(c.寶可夢圖鑑,[[3,e.fields]])
 assert.equal(c.圖鑑_圖片索引[0][1][6],'orig')
 assert.deepEqual(c.moves314,[[3,'428m',e.names]])
})
test('new ID appends, rename reuses the source row',()=>{
 assert.equal(build(entry('','999')).changes.寶可夢圖鑑[0][0],4)
 assert.equal(build(entry('428m','999')).changes.寶可夢圖鑑[0][0],3)
})
test('overwriting requires confirmation and clears only the previous row',()=>{
 const e=entry('428','0428M')
 assert.throws(()=>build(e),/確認/)
 const {changes:c,overwrite}=build({...e,confirmed:true})
 assert.ok(overwrite);assert.deepEqual(c.寶可夢圖鑑,[[1,[]],[3,e.fields]])
 assert.deepEqual(c.圖鑑_圖片索引[0],[2,[]])
 assert.equal(c.圖鑑_圖片索引[1][1][6],'orig')
})
test('batch rejects duplicate keys and ID changes',()=>{
 const e=entry('428','428')
 assert.throws(()=>plan(data,[e,e],key))
 assert.throws(()=>plan(data,[e,entry('428m','428a')],key))
 assert.equal(plan(data,[e,entry('428m','428m')],key).changes.moves314.length,2)
})
test('reject wrong readback including a missing move',()=>{
 const e=entry('428m','428m'),d=structuredClone(data)
 d.rows.寶可夢圖鑑[2]=e.fields.map(String)
 assert.throws(()=>verify(d,[e],key))
 d.moves313['428m']=['二連踢','格鬥','真氣彈','格鬥']
 verify(d,[e],key)
 d.rows.寶可夢圖鑑[2][2]='266'
 assert.throws(()=>verify(d,[e],key))
})
test('OCR ignores empty and invalid fields, preserves zero damage and never changes ID',()=>{
 const values=suggestions(['','265','火','bad','0','?','4','','','招式'],['火'])
 assert.deepEqual(values.map(x=>x.field),['h','t','s','c',undefined])
})
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
test('inline scripts compile as a single page',()=>{
 new Function([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n;'))
})
test('missing artwork is independent from missing stats or moves',()=>{
 const rows=new Function('db','key','remote21','links23','rules309',html.slice(html.indexOf('function dexRows314('),html.indexOf('function filtered314('))+';return dexRows314()')
 const run=(m,v)=>rows({dex:[{id:'648_a',n:'A',t:'一般',h:300,c:3,d:160,s:0,...m}]},key,{moves313:{'648_a':v}},new Map(),{items:{},hidden:[]})[0].flags
 const a=run({},['小','','大'])
 assert.ok(a.includes('缺原圖')&&a.includes('缺卡牌')&&a.includes('資料完整')&&!a.includes('待補資料'))
 assert.ok(run({},['小']).includes('待補資料'))
 assert.ok(run({o:200,k:4},['小','','大']).includes('待補資料'))
})
test('database write requires an exact receipt and a separate read of the same revision',async()=>{
 const run=new Function('adminPost21','check318','crypto',html.slice(html.indexOf('async function read318('),html.indexOf('function index318('))+';return commit318')
 const nonce='abcd-1234',rev='abcd1234',calls=[]
 const submit=handler=>run(handler,()=>{},{randomUUID:()=>nonce})('test',{op:'sync21'})
 const d=await submit(async req=>{calls.push(req.op);return req.op==='sync21'?{direct304:true,nonce}:{rev,signature:'s',rows:{寶可夢圖鑑:[]}}})
 assert.equal(d.rev,rev);assert.deepEqual(calls,['sync21','read318'])
 await assert.rejects(submit(()=>({nonce,direct304:false})),/未收到/)
 await assert.rejects(submit(()=>({nonce,direct304:true,rev:'stale',signature:'s',rows:{寶可夢圖鑑:[]}})),/版本/)
})
test('admin navigation and filters no longer load the local recognition queue',()=>{
 assert.doesNotMatch(html,/launchScan313|openRecognition315|舊草稿與核對|尚未辨識（本機）|!unscanned|smart-recognition\/index\.js/)
 assert.match(html,/btn\('管理','edit\(/)
 assert.match(html,/btn\('逐張補資料','batch318\(\)'\)/)
 assert.match(html,/id="read314">智慧辨識/)
 assert.match(html,/scan318\(f,original\|\|m,moves/)
 assert.match(html,/save318\(f,\[\.\.\.batch\.queue\.values\(\)\]/)
 assert.match(html,/save318\(f,\[entry\],token,rev\)/)
})
