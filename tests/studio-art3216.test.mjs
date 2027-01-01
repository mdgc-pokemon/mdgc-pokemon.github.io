import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveOriginal,readOriginal} from '../modules/card-studio/art3216.js'

test('original lookup preserves form suffixes and uses only artwork column', async()=>{
 const links=new Map(['428m','648','648_b'].map(id=>[id,[id,'','','','finished_card','','original_file_'+id]]))
 for(const id of links.keys())assert.equal(await resolveOriginal(id,links,String,assert.fail),'original_file_'+id)
 assert.equal(await resolveOriginal('001',links,String,async id=>({orig:['original_file_'+id]})),'original_file_001')
})
test('missing and ambiguous matches never substitute another card',async()=>{
 for(const [file,message] of [['dup',/重複/],['',/尚未配對/]]){
  await assert.rejects(resolveOriginal('428',new Map(),String,async()=>({orig:[file]})),message)
 }
})
test('invalid response falls back to second image, restricted images stay preview-only',async t=>{
 const saved=[global.fetch,global.Image,global.FileReader]
 t.after(()=>{[global.fetch,global.Image,global.FileReader]=saved})
 global.Image=class{async decode(){if(this.src==='broken')throw Error()}}
 global.FileReader=class{readAsDataURL(blob){this.result=blob.uri;this.onload()}}
 global.fetch=async url=>({ok:true,blob:async()=>({type:url==='ok'?'image/png':'text/html',uri:url})})
 const task=new AbortController()
 assert.deepEqual(await readOriginal(['invalid','ok'],task.signal),{uri:'ok'})
 global.fetch=async()=>{throw Error()}
 const result=await readOriginal(['restricted'],task.signal)
 assert.equal(result.image.src,'restricted')
 assert.equal(result.uri,undefined)
 await assert.rejects(readOriginal(['broken'],task.signal),/讀取失敗/)
 task.abort()
 await assert.rejects(readOriginal(['ok'],task.signal),/取消/)
})
