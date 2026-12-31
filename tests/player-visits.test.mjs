import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const factory=Function('return '+html.slice(html.indexOf('function createVisits319('),html.indexOf('const visits319=')))()
function setup(){
 const rows=[]
 let t=0,id=0
 const v=factory({now:()=>t,clock:()=>t,hidden:()=>false,uuid:()=>++id,send:async r=>rows.push(r)})
 return {rows,v,time:n=>t=n,user:{role:'player',token:'fixture',until:100000}}
}
test('only authenticated active players report',()=>{
 const {rows,v,user,time}=setup()
 for(const u of [null,{}, {...user,role:'admin'},{...user,token:''}]){
  v.start(u);v.track(10);v.flush()
 }
 assert.equal(rows.length,0)
 v.start(user);time(user.until);v.track(3);v.stop()
 assert.equal(rows.length,1)
 assert.deepEqual(rows[0].actions,[])
})
test('foreground seconds survive pause and resume',()=>{
 const {rows,v,user,time}=setup()
 v.start(user);time(2500);v.flush(true);time(45000);v.flush(false);time(46700);v.stop()
 assert.deepEqual(rows.map(r=>r.seconds),[0,2,2,4])
 assert.deepEqual(rows.map(r=>r.seq),[1,2,3,4])
})
test('switch account and logout isolate sessions',()=>{
 const {rows,v,user}=setup()
 v.start(user);v.track(22);v.start({...user,token:'second'})
 assert.notEqual(rows[1].sid,rows[2].sid)
 assert.deepEqual(rows[1].actions,[22]);assert.deepEqual(rows[2].actions,[])
 v.stop();v.track(12);v.flush();assert.equal(rows.length,4)
})
test('only 60 recent numeric actions without profile data',()=>{
 const {rows,v,user}=setup()
 v.start({...user,nickname:'sample'});v.track(28)
 for(let i=0;i<60;i++)v.track(i%2)
 for(const i of ['input',-1,29,1.2])v.track(i)
 v.flush()
 assert.deepEqual(rows[1].actions,Array.from({length:60},(_,i)=>i%2))
 assert.ok(!JSON.stringify(rows).includes('sample'))
})
test('owner report excludes legacy rows and renders ordered player actions',()=>{
 const el={querySelector:()=>({})}
 const draw=Function('adminOK','document','$','esc',html.slice(html.indexOf('const labels30='),html.indexOf('function createVisits319'))+html.slice(html.indexOf('function drawStats30'),html.indexOf('function stats30('))+';return drawStats30')(()=>true,{querySelector:()=>el},()=>el,String)
 draw({now:10000,rows:[[1,2,10,1,0],[1,2,5,3,0,'fixture',[19,24]]]})
 assert.match(el.innerHTML,/fixture/);assert.match(el.innerHTML,/連線大廳 → 加入房間/)
 assert.doesNotMatch(el.innerHTML,/10 秒/)
})
