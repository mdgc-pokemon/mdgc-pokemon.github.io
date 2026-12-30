// Minimal DOM harness exercises real preview event handlers without network or Chromium.
// It is not a rendering/layout test; recognition-browser-smoke.cjs is optional for that.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.textContent='';this.id='';}
 append(...els){this.children.push(...els);}
 replaceChildren(...els){this.children=[...els];}
 setAttribute(k,v){this.attrs[k]=String(v);}
 querySelectorAll(selector){const names=selector.split(',').map(s=>s.trim().toUpperCase()),all=[];for(const child of this.children){if(names.includes(child.tagName))all.push(child);if(child.querySelectorAll)all.push(...child.querySelectorAll(selector));}return all;}
}
function doc(){const html=fs.readFileSync(new URL('./recognition-preview.html',import.meta.url),'utf8'),roots=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],Object.assign(new El(),{id:m[1]})]));function walk(el,id){if(el.id===id)return el;for(const c of el.children||[]){const found=walk(c,id);if(found)return found;}return null;}return {getElementById(id){if(roots.has(id))return roots.get(id);for(const v of roots.values()){const x=walk(v,id);if(x)return x;}return null;},createElement:tag=>new El(tag),createTextNode:text=>Object.assign(new El('#text'),{textContent:text})};}
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
const storage=memory();let iteration=0;
async function boot(){globalThis.document=doc();globalThis.localStorage=storage;globalThis.Option=class extends El{constructor(text,value){super('option');this.textContent=text;this.value=value}};await import('./recognition-preview.js?test='+ ++iteration);return document;}
const $=id=>document.getElementById(id), card=id=>$('cards').children.find(c=>c.dataset.id===id),click=async el=>{assert.ok(el);assert.equal(el.disabled,false);await el.onclick();};
test('actual isolated preview event handlers: save, batch draft recovery, overwrite confirmation, no image',async()=>{
 await boot();assert.equal($('total').textContent,4);await click(card('001'));await click($('recognize'));assert.equal($('field-hp').value,'120');assert.equal($('field-smallType').value,'一般');assert.equal($('field-hp').disabled,false);assert.equal($('writes').textContent,0);
 await click($('confirm'));assert.match($('status').textContent,/已儲存並回讀/);assert.equal($('writes').textContent,1);
 await click($('batch'));assert.equal($('total').textContent,1);await click(card('001_alt'));await click($('recognize'));assert.equal($('field-bigMove').value,'測試水招');await click($('confirm'));assert.equal($('confirmed').textContent,1);assert.equal($('writes').textContent,1);
 await boot();await click($('batch'));assert.equal($('confirmed').textContent,1);await click($('save-batch'));assert.equal($('writes').textContent,2);assert.equal($('total').textContent,0);
 await click($('single'));await click(card('003'));await click($('recognize'));await click($('confirm'));assert.match($('status').textContent,/勾選/);assert.equal($('writes').textContent,2);$('approve-hp').checked=true;await click($('confirm'));assert.equal($('writes').textContent,3);await click(card('004'));assert.equal($('recognize').disabled,true);assert.equal($('confirm').disabled,true);
});
