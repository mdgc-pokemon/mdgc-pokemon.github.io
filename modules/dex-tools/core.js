import {exactId,normalized,inspectRecord,FIELDS,makePatch,moveName} from '../smart-recognition/missing-checker.js';
export function healthReport(records,config,alias=exactId){
 const ids=new Map(),aliases=new Map(),images=new Map();
 for(const r of records){for(const [map,key] of [[ids,r.id],[aliases,alias(r.id)],[images,r.cardImageId]]){if(!key)continue;map.set(key,[...(map.get(key)||[]),r.id]);}}
 return records.map(r=>{const check=inspectRecord(r,config),flags=[];if(ids.get(r.id)?.length>1)flags.push('重複編號');if(aliases.get(alias(r.id))?.length>1)flags.push('別名衝突');if(images.get(r.cardImageId)?.length>1)flags.push('重複卡圖');if(!check.hasCardImage)flags.push('缺圖或配對異常');if(!check.complete)flags.push('欄位待核對');return {id:r.id,name:r.name,flags,issues:check.issues};});
}
export function filterRecords(records,{query='',type='',minHp='',maxHp='',variant='',issuesOnly=false}={},health=[]){
 const q=normalized(query).toLowerCase(),bad=new Set(health.filter(r=>r.flags.length).map(r=>r.id));
 return records.filter(r=>(!q||[r.id,r.name,r.type1,r.type2,r.smallMove,r.bigMove,r.optionalMove].some(v=>normalized(v).toLowerCase().includes(q)))&&(!type||[r.type1,r.type2].includes(type))&&(minHp===''||normalized(r.hp)!==''&&Number(r.hp)>=Number(minHp))&&(maxHp===''||normalized(r.hp)!==''&&Number(r.hp)<=Number(maxHp))&&(!variant||(variant==='numeric'?/^\d+$/.test(r.id):!/^\d+$/.test(r.id)))&&(!issuesOnly||bad.has(r.id)));
}
export const exportFields=['id',...FIELDS];
export function exportRows(records){return records.map(r=>Object.fromEntries(exportFields.map(k=>[k,r[k]??''])));}
const csvCell=v=>{let s=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
export function toCsv(records){return '\ufeff'+[exportFields.join(','),...exportRows(records).map(r=>exportFields.map(k=>csvCell(r[k])).join(','))].join('\r\n');}
export function parseCsv(text){const rows=[];let row=[],v='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}else if(!quoted&&(c===','||c==='\n')){row.push(v.replace(/\r$/,''));v='';if(c==='\n'){rows.push(row);row=[];}}else v+=c;}if(quoted)throw Error('CSV 引號不完整');if(v||row.length)rows.push([...row,v]);const header=rows.shift()?.map((s,i)=>i===0?s.replace(/^\ufeff/,''):s)||[];if(!header.includes('id')||new Set(header).size!==header.length||header.some(k=>!exportFields.includes(k)))throw Error('CSV 欄位無效');return rows.filter(r=>r.some(Boolean)).map(r=>{if(r.length!==header.length)throw Error('CSV 欄數不符');return Object.fromEntries(header.map((k,i)=>[k,r[i]]));});}
export function planChanges(records,edits,config,{max=30}={}){
 if(!Array.isArray(edits)||!edits.length||edits.length>max)throw Error('一次請選 1–'+max+' 筆');
 const map=new Map(records.map(r=>[r.id,r])),seen=new Set(),plan=[];
 for(const e of edits){const id=exactId(e.id);if(!id||seen.has(id)||!map.has(id))throw Error('重複或找不到編號：'+id);seen.add(id);const original=map.get(id);const incoming={...e};delete incoming.id;delete incoming.optionalState;for(const k of Object.keys(incoming))if(!FIELDS.includes(k))throw Error('不支援欄位：'+k);
  for(const p of ['small','big','optional']){const k=p+'Move',t=p+'Type';if(incoming[k]&&config.dictionary[moveName(incoming[k])])incoming[t]=config.dictionary[moveName(incoming[k])];}
  const {patch}=makePatch(original,incoming,{mode:'single',confirmChanged:FIELDS});if(!Object.keys(patch).length)continue;
  const before=inspectRecord(original,config),after=inspectRecord({...original,...patch},config);
  for(const [k,v] of Object.entries(after.issues))if(Object.hasOwn(patch,k)||before.issues[k]!==v)throw Error(id+' 欄位無效：'+k);
  plan.push({id,patch,before:Object.fromEntries(Object.keys(patch).map(k=>[k,original[k]??'']))});
 }
 return plan;
}
export function restorePlan(history,records){const by=new Map(records.map(r=>[r.id,r]));return history.rows.filter(r=>r.ok).map(r=>{const current=by.get(r.id);if(!current||Object.entries(r.patch).some(([k,v])=>normalized(current[k])!==normalized(v)))throw Error(r.id+' 已被其他操作修改，禁止覆蓋');if(Object.values(r.before).some(v=>normalized(v)===''))throw Error(r.id+' 的原值含空白，現行 API 無法安全清空');return {id:r.id,...r.before};});}
