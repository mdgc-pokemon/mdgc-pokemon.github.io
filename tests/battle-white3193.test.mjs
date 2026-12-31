import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const script=html.split('<script>').find(s=>s.includes('function fitWhite3193')).split('</script>')[0]
function setup(){
 const styles={},events={}
 const img={naturalWidth:600,naturalHeight:900,clientWidth:120,clientHeight:250,style:{setProperty:(k,v)=>styles[k]=parseFloat(v)},matches:s=>s.includes('.card16 img.pic')}
 const dom={addEventListener:(k,f)=>events[k]=f,querySelectorAll:()=>[img]}
 Function('document','window','ResizeObserver',script)(dom,dom,undefined)
 return {img,events,size:()=>[styles['--card-white-w'],styles['--card-white-h']].map(n=>Math.round(n*100)/100)}
}
test('mobile battle backing follows the contained card after rotation without ResizeObserver',()=>{
 const {events,img,size}=setup()
 events.load({target:img})
 assert.deepEqual(size(),[102,153])
 img.clientWidth=240;img.clientHeight=150
 events.resize()
 assert.deepEqual(size(),[85,127.5])
})
test('cached and temporarily hidden images recover on pageshow',()=>{
 const {events,img,size}=setup()
 img.clientHeight=0;events.pageshow()
 img.clientHeight=180;events.pageshow()
 assert.deepEqual(size(),[102,153])
})
test('both battle modes use a centered opaque white backing even before measurement',()=>{
 assert.match(html,/\.arena16 \.actor16 \.card16 img\.pic,[^{}]*#arena30 [^{}]*\.arena303[^{}]*\{\s*background:linear-gradient\(#fff,#fff\) center \/ var\(--card-white-w,85%\) var\(--card-white-h,85%\) no-repeat!important/)
})
