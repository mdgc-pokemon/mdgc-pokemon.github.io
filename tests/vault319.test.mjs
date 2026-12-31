import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const api=Function('esc','pic','types','preview3191',html.match(/const key=id=>[^\n]+/)[0]+'\n'+html.slice(html.indexOf('function inventory319'),html.indexOf('function vaultUI309('))+'return {inventory319,findCards319,mountVault319}')(String,()=>'<img>',()=>'',()=>'<img>' )
const dex=[{id:'428m',n:'超級長耳兔',t:'一般',u:'格鬥',h:265},{id:'648_b',n:'美洛耶塔',t:'一般',h:300},{id:'002',n:'隱藏'},{id:'9',pending:true,n:'缺漏'}]
const bag={cards:{'428m':3,'648_b':1,'2':1,'9':2,'10':0}}
const rows=api.inventory319(bag,dex,new Set(['2']),{'428m':['二連踢','','真氣彈']})
test('inventory excludes zero stock and keeps hidden counts private from dex metadata',()=>{
 assert.equal(rows.length,4)
 assert.equal(rows.reduce((a,r)=>a+r.n,0),7)
 assert.doesNotMatch(JSON.stringify(rows),/隱藏|缺漏/)
 assert.deepEqual(bag.cards['428m'],3)
})
test('search uses normalized full IDs, moves and secondary types',()=>{
 for(const term of ['＃４２８Ｍ','長耳','真氣彈'])assert.equal(api.findCards319(rows,term,'格鬥','many')[0].code,'428m')
 assert.equal(api.findCards319(rows,'648_b','','one').length,1)
 assert.equal(api.findCards319(rows,'648_b','','many').length,0)
})
test('numeric ordering and HP and quantity rankings',()=>{
 assert.deepEqual(api.findCards319(rows,'').map(r=>r.code),['2','9','428m','648_b'])
 assert.equal(api.findCards319(rows,'','','','hp')[0].code,'648_b')
 assert.equal(api.findCards319(rows,'','','','qty')[0].code,'428m')
})
test('detail returns to same card on second page, with filters and scroll intact',()=>{
 const nodes={},lookup=id=>nodes[id]??={value:'',querySelector:lookup,querySelectorAll:()=>[],focus(){},showModal(){}}
 const box={querySelector:lookup,scrollTop:0}
 const mons=Array.from({length:51},(_,i)=>({...dex[0],id:String(i+1)}))
 api.mountVault319(box,{cards:Object.fromEntries(mons.map(m=>[m.id,1]))},new Set(),mons,{})
 nodes['#type319'].value='格鬥';nodes['#type319'].onchange()
 nodes['#pages319'].onclick({target:{closest:()=>({dataset:{step:'1'}})}})
 box.scrollTop=535
 const button={dataset:{card319:'15'},focus(){this.focused=true}}
 nodes['#grid319'].onclick({target:{closest:()=>button}})
 assert.match(nodes['#detail319'].innerHTML,/#40/)
 box.scrollTop=0
 nodes['#detail319'].onclose()
 assert.equal(box.scrollTop,535)
 assert.equal(nodes['#type319'].value,'格鬥')
 assert.ok(button.focused)
 assert.match(nodes['#pages319'].innerHTML,/2 \/ 3/)
})
