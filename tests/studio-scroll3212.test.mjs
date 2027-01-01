import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../modules/card-studio/index.js',import.meta.url),'utf8')
const build=Function('$','draft','busy','root','clampTransform','preview','previewArt',src.slice(src.indexOf(" const canvas=$('scanvas')"),src.indexOf(' showQueue();controls();await preview()'))+';return setMoving')
test('preview scrolls by default, touch drag is opt-in and resets on card change',()=>{
 const draft={art:'sample',transform:{x:0,y:0}},toggle={setAttribute(){}}
 const canvas={setPointerCapture(){},getBoundingClientRect:()=>({width:100,height:200})}
 const reset=build(id=>id==='scanvas'?canvas:toggle,draft,false,{querySelector:()=>null},x=>x,()=>{})
 function swipe(pointerType){
  const e={pointerType,pointerId:1,clientX:0,clientY:0}
  canvas.onpointerdown(e);canvas.onpointermove({...e,clientY:50});canvas.onpointercancel(e)
 }
 swipe('touch');assert.equal(draft.transform.y,0)
 toggle.onclick();swipe('touch');assert.equal(draft.transform.y,25)
 toggle.onclick();swipe('touch');assert.equal(draft.transform.y,25)
 swipe('mouse');assert.equal(draft.transform.y,50)
 toggle.onclick();reset(false);swipe('touch');assert.equal(draft.transform.y,50)
 draft.art='';reset(false);assert.equal(toggle.disabled,true)
})
test('only active adjustment disables native scroll, dialog has one scrolling body',()=>{
 assert.match(src,/touch-action:pan-y pinch-zoom/)
 assert.match(src,/\[aria-pressed=true\]\+canvas\{touch-action:none/)
 assert.match(src,/#cardStudio3211 #studio316\{[^}]*min-height:0;[^}]*overflow-y:auto/)
})
