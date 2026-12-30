// Scoped draft store. No auth tokens, API transport, images, secrets, or production writes.
import {exactId,FIELDS,blank} from './missing-checker.js';
const safeFields=new Set(FIELDS);
const clone=x=>JSON.parse(JSON.stringify(x));
function cleanPatch(patch){
 if(!patch||typeof patch!=='object'||Array.isArray(patch)) throw Error('INVALID_PATCH');
 const out={};
 for(const [k,v] of Object.entries(patch)){
  if(!safeFields.has(k)||blank(v)||!['number','string'].includes(typeof v)||String(v).length>128)throw Error('INVALID_PATCH');out[k]=v;
 }
 if(!Object.keys(out).length)throw Error('EMPTY_PATCH');return out;
}
export function createReviewStore({revision,assetStamp,accountScope,storage,uuid=()=>crypto.randomUUID(),now=()=>Date.now()}){
 if(!revision||!assetStamp||!accountScope||!storage)throw Error('INVALID_SCOPE');
 const storageKey='mdgc:recognition:315:'+encodeURIComponent(accountScope);
 let state={schema:1,revision,assetStamp,records:{},pendingRequest:null};
 const raw=storage.getItem(storageKey);
 if(raw){let parsed;try{parsed=JSON.parse(raw)}catch{throw Error('CORRUPT_DRAFT');}
  if(parsed.schema!==1||parsed.revision!==revision||parsed.assetStamp!==assetStamp)throw Error('STALE_DRAFT');
  if(!parsed.records||typeof parsed.records!=='object')throw Error('CORRUPT_DRAFT');state=parsed;
 }
 const persist=next=>{storage.setItem(storageKey,JSON.stringify(next));state=next;};
 const keyFor=id=>{if(typeof id!=='string'||!exactId(id)||exactId(id)!==id||!/^[a-z0-9][a-z0-9_.-]{0,63}$/i.test(id)|| id in Object.prototype)throw Error('INVALID_ID');return id;};
 const update=(id,value)=>{if(state.pendingRequest)throw Error('REQUEST_UNRESOLVED');const k=keyFor(id);const next=clone(state);next.records[k]=value;persist(next);};
 return {
  confirm(id,patch){update(id,{status:'confirmed',patch:cleanPatch(patch)});},
  skip(id){update(id,{status:'skipped'});},
  snapshot(){return clone(state);},
  counts(){const values=Object.values(state.records);return {confirmed:values.filter(x=>x.status==='confirmed').length,skipped:values.filter(x=>x.status==='skipped').length,needsReview:values.filter(x=>x.status==='needs-review').length};},
  beginSubmission(onlyId){if(state.pendingRequest)return clone(state.pendingRequest);const rows=Object.entries(state.records).filter(([id,r])=>r.status==='confirmed'&&(!onlyId||onlyId===id)).map(([id,r])=>({id,patch:r.patch}));if(!rows.length)throw Error('EMPTY_BATCH');const request={revision:state.revision,assetStamp:state.assetStamp,nonce:uuid(),at:now(),rows};persist({...state,pendingRequest:request});return clone(request);},
  // Only acknowledged per-item successes are removed. Ambiguous results keep identical request for retry.
  applyResults({nonce,revision:nextRevision,results}){
   const pending=state.pendingRequest;if(!pending||pending.nonce!==nonce||!nextRevision||!Array.isArray(results))throw Error('INVALID_RECEIPT');
   const sent=new Set(pending.rows.map(x=>x.id)),seen=new Set();
   for(const r of results){if(!sent.has(r.id)||seen.has(r.id)||typeof r.ok!=='boolean')throw Error('INVALID_RECEIPT');seen.add(r.id);}
   if(seen.size!==sent.size)throw Error('INCOMPLETE_RECEIPT');
   const next=clone(state);for(const r of results){if(r.ok)delete next.records[r.id];else {next.records[r.id].status='needs-review';next.records[r.id].error=String(r.code||'FAILED').slice(0,64);}}
   next.revision=nextRevision;next.pendingRequest=null;persist(next);
  }
 };
}
