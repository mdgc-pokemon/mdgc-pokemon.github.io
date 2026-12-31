import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {studioRecords,launchStudio} from '../modules/card-studio/standalone.js'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
test('direct owner menu entry, independent from dex tools',()=>{
 const menu=part('function groups38(','function status38(')
 assert.match(menu,/group\('卡片製作',.*launchStudio316/)
 assert.doesNotMatch(part('function dex(){','function syncLine314('),/launchStudio316/)
 const launch=part('async function launchStudio316','function launchDex317')
 assert.match(launch,/if\(!adminOK\(\)/)
 assert.match(launch,/session!==admin12/)
 assert.doesNotMatch(launch,/adminHost315|smart-recognition|readLegacy|\.dex\(|adminPost21/)
})
test('studio copies exact IDs and moves without private fields or writes',()=>{
 const rows=[['009m','名稱',290,'水','無',20,160,4,0,0,'private'],['648_b','B'],[]]
 const result=studioRecords(rows,{'9m':['小招','水','大招','水','第三招']},id=>id.replace(/^0+/,''))
 assert.deepEqual(result.map(r=>r.id),['009m','648_b'])
 assert.equal(result[0].bigMove,'大招')
 assert.equal(result[0].optionalMove,'第三招')
 assert.equal(result[0].bigCost,4)
 assert.ok(!JSON.stringify(result).includes('private'))
 result[0].name='更名'
 assert.equal(rows[0][1],'名稱')
 assert.deepEqual(studioRecords(),[])
 assert.equal(typeof launchStudio,'function')
})
