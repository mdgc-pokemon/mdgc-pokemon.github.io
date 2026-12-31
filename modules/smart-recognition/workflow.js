// Transport-neutral admin workflow. The host supplies an authenticated gateway; this module never uses fetch.
import {exactId, inspectRecord, makePatch, blank, moveName, FIELDS, normalized} from './missing-checker.js';
import {createReviewStore} from './review-store.js?fix=317c';
const copy=value=>structuredClone(value);
const own=(o,k)=>Object.hasOwn(o,k);
export function createRecognitionWorkflow({gateway, storage, accountScope, config, uuid=()=>crypto.randomUUID(), now=()=>Date.now()}){
 if(!gateway||!storage||!accountScope||!config)throw Error('INVALID_SCOPE');
 let catalog,records=new Map(),single,batch,active=null,epoch=0,writing=false;
 const scopes={single:accountScope+':single',batch:accountScope+':batch'};
 const openStore=(mode,rev=catalog.revision,stamp=catalog.assetStamp)=>createReviewStore({revision:rev,assetStamp:stamp,accountScope:scopes[mode],storage,uuid,now});
 const setCatalog=data=>{
  if(!data?.revision||!data?.assetStamp||!Array.isArray(data.records))throw Error('INVALID_CATALOG');
  const map=new Map();for(const rec of data.records){const id=exactId(rec.id);if(typeof rec.id!=='string'||rec.id!==id||!id||map.has(id)||id in Object.prototype)throw Error('DUPLICATE_OR_INVALID_ID');map.set(id,copy(rec));}
  catalog={revision:data.revision,assetStamp:data.assetStamp};records=map;
 };
 const getStore=mode=>mode==='single'?single:batch;
 const other=mode=>mode==='single'?batch:single;
 const checkMode=mode=>{if(!['single','batch'].includes(mode))throw Error('INVALID_MODE');};
 const unresolved=()=>single.snapshot().pendingRequest||batch.snapshot().pendingRequest;
 const requireReady=()=>{if(!catalog||!single||!batch)throw Error('NOT_READY');};
 // Reopening a session after a successful write whose receipt was lost must keep the old request.
 // Drafts are opened with their persisted revision only when a pending request exists; other stale drafts fail closed.
 const initialize=mode=>{
  const raw=storage.getItem('mdgc:recognition:315:'+encodeURIComponent(scopes[mode]));
  if(raw){let prior;try{prior=JSON.parse(raw);}catch{throw Error('CORRUPT_DRAFT');}
   if(prior.schema===1&&!prior.pendingRequest&&prior.records&&!Object.keys(prior.records).length&&(prior.assetStamp!==catalog.assetStamp||prior.revision!==catalog.revision))storage.removeItem('mdgc:recognition:315:'+encodeURIComponent(scopes[mode]));
   if(prior.pendingRequest&&prior.assetStamp===catalog.assetStamp)return openStore(mode,prior.revision,prior.assetStamp);
  }return openStore(mode);
 };
 function list(mode='single',query=''){
  requireReady();checkMode(mode);const q=normalized(query).toLowerCase();const state=getStore(mode).snapshot().records;
  return [...records.values()].filter(r=>(mode==='single'||inspectRecord(r,config).eligibleForReview||own(state,r.id))&&(!q||r.id.toLowerCase().includes(q)||normalized(r.name).toLowerCase().includes(q))).map(r=>({id:r.id,name:r.name,check:inspectRecord(r,config),status:state[r.id]?.status||'pending',error:state[r.id]?.error||''}));
 }
 function select(mode,id){
  requireReady();checkMode(mode);if(writing)throw Error('REQUEST_UNRESOLVED');
  id=exactId(id);const r=records.get(id);if(!r)throw Error('NOT_FOUND');const check=inspectRecord(r,config);
  if(mode==='batch'&&!check.eligibleForReview&&!own(batch.snapshot().records,id))throw Error('NOT_REVIEWABLE');
  ++epoch;active={mode,id,record:copy(r),check,raw:null,loading:false,error:''};return view();
 }
 function view(){if(!active)return null;return copy({...active,staged:getStore(active.mode).snapshot().records[active.id]?.patch||null});}
 async function recognize({force=false}={}){
  requireReady();if(writing)throw Error('REQUEST_UNRESOLVED');if(!active?.check.hasCardImage)throw Error('NO_UNIQUE_CARD_IMAGE');
  const tag=++epoch, {id,record}=active;active.loading=true;active.error='';
  try{
   const result=await gateway.recognize({id,cardImageId:record.cardImageId,assetStamp:catalog.assetStamp,force});
   if(tag!==epoch)return {discarded:true};
   if(!result||result.id!==id||result.assetStamp!==catalog.assetStamp||!result.suggestions||typeof result.suggestions!=='object'||Array.isArray(result.suggestions))throw Error('INVALID_RECOGNITION');
   // Raw suggestions only; never coerce missing values to zero or infer move type from the card type.
   const raw={};for(const k of FIELDS)if(['string','number'].includes(typeof result.suggestions[k])&&!blank(result.suggestions[k]))raw[k]=result.suggestions[k];
   for(const p of ['small','big','optional']){const n=moveName(raw[p+'Move']);if(n){const type=config.dictionary instanceof Map?config.dictionary.get(n):config.dictionary[n];if(type)raw[p+'Type']=type;else delete raw[p+'Type'];}}
   active.raw=raw;active.loading=false;return view();
  }catch(e){if(tag!==epoch)return {discarded:true};active.loading=false;active.error=e.message||'RECOGNITION_FAILED';throw e;}
 }
 function validateEdit(edits,confirmChanged){
  if(!active||active.loading)throw Error('NOT_READY');if(unresolved()||writing)throw Error('REQUEST_UNRESOLVED');
  if(!active.check.hasCardImage)throw Error('NO_UNIQUE_CARD_IMAGE');
  const {patch,conflicts}=makePatch(active.record,edits,{mode:active.mode==='batch'?'missing':'single',confirmChanged});
  if(conflicts.length)throw Object.assign(Error('CONFIRM_DIFFERENCES'),{fields:conflicts});
  if(!Object.keys(patch).length)throw Error('EMPTY_PATCH');
  const merged={...active.record,...patch};const check=inspectRecord(merged,config);
  // Incomplete cards may be incrementally repaired, but never persist newly invalid fields.
  const prior=active.check.issues;
  for(const [field,issue] of Object.entries(check.issues))if(own(patch,field)||prior[field]!==issue)throw Object.assign(Error('INVALID_FIELDS'),{fields:Object.keys(check.issues)});
  return {patch,check};
 }
 function confirm(edits,confirmChanged=[]){
  const {patch,check}=validateEdit(edits,confirmChanged);const mode=active.mode;const o=other(mode).snapshot();
  if(mode==='single'&&Object.entries(single.snapshot().records).some(([id,r])=>id!==active.id&&r.status!=='skipped'))throw Error('SINGLE_DRAFT_EXISTS');
  if(o.pendingRequest||Object.values(o.records).some(r=>r.status!=='skipped'))throw Error('OTHER_MODE_HAS_DRAFT');
  gateway.validate?.({id:active.id,patch});getStore(mode).confirm(active.id,patch);return {check,view:view()};
 }
 function skip(){if(active?.mode!=='batch'||writing||unresolved())throw Error('NOT_REVIEWABLE');batch.skip(active.id);return view();}
 // Never hide failed/ambiguous writes. Verify returned values against a fresh catalog before clearing the receipt.
 async function submit(mode,onlyId){
  requireReady();checkMode(mode);if(writing)throw Error('WRITE_IN_PROGRESS');
  const s=getStore(mode),o=other(mode);if(o.snapshot().pendingRequest)throw Error('OTHER_REQUEST_UNRESOLVED');
  // Cross-mode drafts share a revision. Block a write if the other mode has confirmed/failed rows rather than silently rebasing them.
  if(Object.values(o.snapshot().records).some(r=>r.status!=='skipped'))throw Error('OTHER_MODE_HAS_DRAFT');
  if(mode==='single'&&s.counts().confirmed>1)throw Error('SINGLE_CARD_ONLY');const req=s.beginSubmission(onlyId);
  writing=true;try{
   const receipt=await gateway.save(copy(req));
   if(receipt?.nonce!==req.nonce||!receipt.revision||!Array.isArray(receipt.results))throw Error('INVALID_RECEIPT');
   const fresh=await gateway.list();if(fresh.revision!==receipt.revision||fresh.assetStamp!==catalog.assetStamp)throw Error('READBACK_VERSION_MISMATCH');
   const returned=new Map(fresh.records.map(r=>[r.id,r]));
   for(const res of receipt.results){if(!res.ok)continue;const row=req.rows.find(r=>r.id===res.id),actual=returned.get(res.id);if(!row||!actual||Object.entries(row.patch).some(([k,v])=>normalized(actual[k])!==normalized(v)))throw Error('READBACK_MISMATCH');}
   s.applyResults(receipt);setCatalog(fresh);
   // The other store contains only skips or no data; rebuild it for the new catalog revision.
   const otherMode=mode==='single'?'batch':'single';const skips=Object.entries(o.snapshot().records).filter(([,r])=>r.status==='skipped').map(([id])=>id);
   storage.removeItem('mdgc:recognition:315:'+encodeURIComponent(scopes[otherMode]));const replacement=openStore(otherMode);for(const id of skips)replacement.skip(id);if(otherMode==='single')single=replacement;else batch=replacement;
   ++epoch;active=null;return copy(receipt);
  }finally{writing=false;}
 }
 // Check the cloud snapshot without sending the old write again.
 async function reconcile(){
  const req=unresolved();if(!req||writing)return;
  const store=single.snapshot().pendingRequest?single:batch;
  const fresh=await gateway.list();
  if(fresh.assetStamp!==req.assetStamp)throw Error('圖片索引有變更，原請求已保留。');
  const by=new Map(fresh.records.map(r=>[r.id,r]));
  const results=req.rows.map(({id,patch})=>({id,ok:by.has(id)&&Object.entries(patch).every(([k,v])=>normalized(by.get(id)[k])===normalized(v)),code:'RECHECK'}));
  if(fresh.revision!==catalog.revision)throw Error('圖鑑版本已變更，請重新開啟以核對。');
  if(results.some(r=>!r.ok)&&fresh.revision!==req.revision)throw Error('雲端已有其他變更，請先核對原請求。');
  if(results.some(r=>!r.ok)&&now()-req.at<120000)throw Error('上次請求仍可能處理中，請稍後再核對。');
  store.applyResults({nonce:req.nonce,revision:fresh.revision,results});
  return results;
 }
 return {async init(){setCatalog(await gateway.list());
  // If an earlier commit advanced the revision but its receipt was lost, reopen the pending store.
  const previous=Object.fromEntries(Object.entries(scopes).map(([m,scope])=>{const raw=storage.getItem('mdgc:recognition:315:'+encodeURIComponent(scope));return [m,raw?JSON.parse(raw):null];}));
  const recover=Object.keys(previous).find(m=>previous[m]?.pendingRequest&&previous[m].assetStamp===catalog.assetStamp);
  if(recover){const opposite=recover==='single'?'batch':'single',prior=previous[opposite];if(prior&&prior.revision!==catalog.revision&&Object.values(prior.records||{}).every(r=>r.status==='skipped')){storage.removeItem('mdgc:recognition:315:'+encodeURIComponent(scopes[opposite]));const replacement=openStore(opposite);for(const id of Object.keys(prior.records))replacement.skip(id);}}
  single=initialize('single');batch=initialize('batch');return this.status();},list,select,view,recognize,confirm,skip,submit,reconcile,status(){requireReady();return {revision:catalog.revision,assetStamp:catalog.assetStamp,writing,pending:unresolved()?{mode:single.snapshot().pendingRequest?'single':'batch'}:null,single:single.counts(),batch:batch.counts()};}};
}
