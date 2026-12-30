// Adapter for the existing administrator-only list313/images313/save313 API.
// No new server permission or direct database endpoint is introduced.
import {normalized,exactId,moveName} from './missing-checker.js';
const core=['name','hp','type1','type2','smallDamage','bigDamage','bigCost','optionalDamage','optionalCost'];
const moves=['smallMove','bigMove','optionalMove'],types=['smallType','bigType','optionalType'];
export function catalogFromLegacy(data, aliases, links=new Map()){
 if(!data.rev||!data.stamp||!Array.isArray(data.rows)||!Array.isArray(data.files))throw Error('INVALID_LEGACY_CATALOG');
 const groups=new Map(),fileMap=new Map();
 for(const row of data.rows){if(!Array.isArray(row))continue;const k=aliases(row[0]);groups.set(k,(groups.get(k)||0)+1);}
 for(const f of data.files){if(!fileMap.has(f[0]))fileMap.set(f[0],[]);fileMap.get(f[0]).push(f);}
 const records=data.rows.flatMap((row,index)=>{
  if(!Array.isArray(row)||!exactId(row[0]))return [];
  const id=exactId(row[0]),k=aliases(id),files=fileMap.get(k)||[],f=files[0],link=links.get(k);
  const unique=groups.get(k)===1&&files.length===1&&f[1]&&f[1]!=='dup'&&link?.[4]===f[1]&&exactId(link[0])===id;
  const r={id,legacyKey:k,rowNumber:index+1,cardImageStatus:unique?'unique':files.length?'ambiguous':'missing',cardImageId:unique?f[1]:'',contentVersion:unique?String(f[3]||data.stamp):''};
  core.forEach((field,j)=>r[field]=row[j+1]??'');
  const v=data.moves?.[k]||[];moves.forEach((field,j)=>{r[field]=v[2*j]||'';r[types[j]]=v[2*j+1]||'';});
  r.optionalState=r.optionalMove||+r.optionalDamage||+r.optionalCost?'present':'unknown';
  return r;
 });
 return {revision:data.rev,assetStamp:data.stamp,records};
}
// Keep source row numbers intact. Exclude every occurrence of an ambiguous ID.
export function reviewCatalog(data){
 const counts=new Map(),blocked=new Set();
 for(const {id} of data.records)counts.set(id,(counts.get(id)||0)+1);
 const records=data.records.filter(({id})=>{
  if(counts.get(id)!==1||!id||id in Object.prototype||!/^[a-z0-9][a-z0-9_.-]{0,63}$/i.test(id)){blocked.add(id);return false;}
  return true;
 });
 return {...data,records,blocked};
}
const matches=(r,patch)=>r&&Object.entries(patch).every(([k,v])=>normalized(r[k])===normalized(v));
export function buildLegacyRows(catalog,request,dict){
 if(request.rows.length<1||request.rows.length>30)throw Error('每次最多儲存 30 張，請分批確認。');
 const seen=new Set(), by=new Map(catalog.records.map(r=>[r.id,r]));
 return request.rows.map(({id,patch})=>{
  const r=by.get(id);if(seen.has(id)||!r||r.cardImageStatus!=='unique')throw Error('CARD_CHANGED');seen.add(id);
  for(const [k,v] of Object.entries(patch)){
   if(core.includes(k)||moves.includes(k))continue;
   if(types.includes(k)){const n=moveName(patch[moves[types.indexOf(k)]]||r[moves[types.indexOf(k)]]);if(dict[n]===v)continue;}
   // The deployed backend has no explicit absence column or independent type setter.
   if(k==='optionalState'&&v==='present'&&(patch.optionalMove||r.optionalMove||+(patch.optionalCost||r.optionalCost)))continue;
   throw Error('現行後端不支援直接儲存欄位：'+k);
  }
  return [r.rowNumber,r.legacyKey,core.map(k=>Object.hasOwn(patch,k)?patch[k]:''),moves.map((k,j)=>Object.hasOwn(patch,k)?patch[k]:Object.hasOwn(patch,types[j])?r[k]:'')];
 });
}
export function createLegacyGateway({read,send,recognize,dict,refresh}){
 return {list:read,recognize,async save(req){
  const before=await read();
  if(before.assetStamp!==req.assetStamp)throw Error('圖片索引已更新，停止寫入，請核對草稿。');
  const results=c=>req.rows.map(({id,patch})=>({id,ok:!!matches(c.records.find(r=>r.id===id),patch),code:'UNVERIFIED'}));
  if(before.revision!==req.revision){
   // A lost response may have committed. Verify only; never replay against a newer revision.
   const verified=results(before);
   if(!verified.every(x=>x.ok))throw Error('資料版本已變更，部分內容無法確認；保留原請求，請管理者核對。');
   await refresh?.(before.revision);return {nonce:req.nonce,revision:before.revision,results:verified};
  }
  const rows=buildLegacyRows(before,req,dict);
  const ack=await send({op:'save313',stamp:req.assetStamp,rev:req.revision,rows,nonce:req.nonce,at:req.at});
  const after=await read();
  if(!ack?.rev||(/^[0-9a-f-]{36}$/i.test(req.nonce)&&ack.rev!==req.nonce.replaceAll('-',''))||ack.updated!=null&&ack.updated!==rows.length||ack.rev!==after.revision||after.assetStamp!==req.assetStamp)throw Error('儲存回讀版本不符，請核對，不自動重送。');
  await refresh?.(after.revision);
  return {nonce:req.nonce,revision:after.revision,results:results(after)};
 }};
}

// Mirror saveScan313_ constraints before creating a pending request.
export function validateScanRow(catalog,row,dict){
 const [[,,fields,names]]=buildLegacyRows(catalog,{rows:[row]},dict);
 const r={...catalog.records.find(x=>x.id===row.id),...row.patch};
 const fail=message=>{throw Error('#'+row.id+' '+message)};
 if(names.some(n=>n&&!Object.hasOwn(dict,n)))fail('請核對招式名稱');
 if(!fields.some(x=>x!==''))return;
 if(!r.name||r.name==='待補全'||r.name.length>45||/^[=+@<>]|[\x00-\x1f]/.test(r.name))fail('請核對名稱（最多 45 字）');
 if(!(r.hp>0&&r.bigDamage>0&&r.bigCost>0)||!r.type1||r.type1==='無')fail('請補齊 HP、第一屬性、大招傷害和能量，數值須大於零');
 if(!!+r.optionalDamage!==!!+r.optionalCost)fail('潛能傷害與能量須成對填寫');
 for(const i of [1,4,5,6,7,8])if(fields[i]!==''&&!/^\d{1,4}$/.test(fields[i]))fail('數值最多四位數');
}
