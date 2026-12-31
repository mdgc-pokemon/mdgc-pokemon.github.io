import {typeColor} from './palette3213.js'
// Original teaching-card layout and exact-size print utilities. Artwork and optional border are user-supplied.
export const PAPER={width:210,height:297},CARD={width:47.625,height:68.792},COLS=4,ROWS=4;
export const templates=Object.freeze({basic:'一般卡',rare:'神獸卡',original:'自創卡',enhanced:'超進化卡',rareEnhanced:'神獸超進化卡',origin:'起源怪獸卡'});
export function printPlan(items){
 const slots=[];for(const item of items){if(!Number.isInteger(item.count)||item.count<1||item.count>99)throw Error('份數需為 1–99');for(let i=0;i<item.count;i++)slots.push(item);}
 if(slots.length>512)throw Error('一次最多 512 張');
 const pages=[];for(let i=0;i<slots.length;i+=16)pages.push(slots.slice(i,i+16));return pages;
}
export function layoutPosition(i){if(!Number.isInteger(i)||i<0||i>=16)throw Error('INVALID_SLOT');return {x:(PAPER.width-COLS*CARD.width)/2+(i%COLS)*CARD.width,y:(PAPER.height-ROWS*CARD.height)/2+Math.floor(i/COLS)*CARD.height,...CARD};}
// A single contiguous 4×4 print grid: distances are in physical mm, not CSS pixels.
export function printGridStyle(){const p=layoutPosition(0);return 'position:absolute;left:'+p.x+'mm;top:'+p.y+'mm;display:grid;grid-template-columns:repeat('+COLS+','+CARD.width+'mm);grid-template-rows:repeat('+ROWS+','+CARD.height+'mm);gap:0;margin:0;padding:0;border:0;width:'+(COLS*CARD.width)+'mm;height:'+(ROWS*CARD.height)+'mm;';}
export function safeFileName(id){return String(id||'card').normalize('NFKC').replace(/[^\w.-]/g,'_').slice(0,64)||'card';}
export function clampTransform(x={}){const num=(v,d,min,max)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):d;return {x:num(x.x,0,-100,100),y:num(x.y,0,-100,100),scale:num(x.scale,1,.2,4),rotation:num(x.rotation,0,-180,180),brightness:num(x.brightness,100,30,200),contrast:num(x.contrast,100,30,200)};}
export function makeCardDraft(record={}){return {id:String(record.id||''),name:String(record.name||''),hp:String(record.hp??''),type1:String(record.type1||''),type2:String(record.type2||''),smallMove:String(record.smallMove||''),smallDamage:String(record.smallDamage??''),bigMove:String(record.bigMove||''),bigDamage:String(record.bigDamage??''),bigCost:String(record.bigCost??''),optionalMove:String(record.optionalMove||''),optionalDamage:String(record.optionalDamage??''),optionalCost:String(record.optionalCost??''),template:guessTemplate(record),colorMode:'auto',color:typeColor(record.type1),transform:clampTransform(),art:'',border:''};}
export function validateCard(d){if(!/^[a-z0-9][a-z0-9_.-]{0,63}$/i.test(d.id)||!d.name.trim()||d.name.length>64)throw Error('請輸入合法編號與名稱');if(!/^#[\da-f]{6}$/i.test(d.color)||!Object.hasOwn(templates,d.template))throw Error('背景或模板無效');if(!/^\d+$/.test(d.hp)||+d.hp<=0||+d.hp>9999)throw Error('HP 無效');for(const k of ['smallDamage','bigDamage','bigCost','optionalDamage','optionalCost'])if(d[k]!==''&&(!/^\d+$/.test(d[k])||+d[k]>(k.endsWith('Cost')?100:9999)))throw Error('數值無效：'+k);return d;}
export function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^(-(c&1)&0xedb88320);}return (c^0xffffffff)>>>0;}
export function zipStore(entries){const enc=new TextEncoder(),parts=[],central=[];let offset=0;for(const {name,bytes} of entries){const n=enc.encode(name),data=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),crc=crc32(data);const h=new Uint8Array(30+n.length),d=new DataView(h.buffer);d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,0x800,true);d.setUint32(14,crc,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,n.length,true);h.set(n,30);parts.push(h,data);const c=new Uint8Array(46+n.length),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);c.set(n,46);central.push(c);offset+=h.length+data.length;}const size=central.reduce((s,c)=>s+c.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});}
export function guessTemplate(r){
 const id=String(r.id||'').toLowerCase()
 if(/^f\d/.test(id))return 'original'
 if(/^(原始|起源)/.test(r.name)||/\do$/.test(id))return 'origin'
 if(/^(380|381)m$/.test(id))return 'rareEnhanced'
 if(/^超級/.test(r.name)||/\dm[x-y]?$/.test(id))return 'enhanced'
 return /^(243|244|245)$/.test(id)?'rare':'basic'
}
export function thirdMove(d){return !!(d.optionalMove?.trim()||+d.optionalDamage||+d.optionalCost)}
export function pairBatch(records,files){
 const norm=x=>String(x).normalize('NFKC').trim().toLowerCase()
 const map=new Map(),seen=new Set()
 for(const r of records){
  const k=norm(r.id)
  map.set(k,map.has(k)?null:r)
 }
 return Array.from(files,file=>{
  const k=norm(file.name.replace(/\.(png|webp|jpe?g)$/i,''))
  if(!map.get(k)||seen.has(k))throw Error('找不到唯一對應的圖鑑編號：'+file.name+'。請保留完整編號及型態。')
  seen.add(k)
  return {file,record:map.get(k)}
 })
}
export function iconKey321(filename){
 const names='一般 火 水 草 電 冰 格鬥 毒 地面 飛行 超能力 蟲 岩石 幽靈 龍 惡 鋼 妖精'.split(' ')
 const en='normal fire water grass electric ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ')
 const key=filename.normalize('NFKC').trim().toLowerCase().replace(/\.(png|webp|jpe?g)$/,'')
 return names.includes(key)?key:names[en.indexOf(key)]
}
