import {createRecognitionWorkflow} from './workflow.js?fix=317d';
import {catalogFromLegacy,createLegacyGateway,reviewCatalog,validateScanRow} from './legacy-gateway.js?fix=317c';
import {createOcrEngine} from './ocr-engine.js';
import {createLegacyRecognizer} from '../dex-recognition.js';
import {FIELDS,normalized} from './missing-checker.js';
const fields=['名稱','HP','屬性一','屬性二','小招傷害','大招傷害','大招能量','潛能傷害','潛能能量','小招名稱','大招名稱','潛能名稱','小招屬性','大招屬性','潛能屬性','潛能狀態'];
export async function openRecognition315(host,requested=''){
 host.show('智慧辨識中心','<section id="recognition315"><p role="status">讀取圖鑑與圖片索引…</p></section>');
 const root=host.dialog.querySelector('#recognition315'),status=()=>root.querySelector('[role=status]'),say=s=>{if(root.isConnected)status().textContent=s;};
 const first=await host.readLegacy();
 if(!root.isConnected||!host.dialog.open)return;
 const adapt=data=>reviewCatalog(catalogFromLegacy(data,host.alias,host.links()));
 let catalog=adapt(first),initial=true;
 const target=requested==='!unscanned'?'':normalized(requested);
 function showIssue(id,record){
  const link=host.links().get(host.alias(id));
  const missing=!record||record.cardImageStatus==='missing';
  const name=record?.name||(normalized(link?.[0])===id?link?.[1]:'');
  const text=catalog.blocked.has(id)?'圖鑑編號重複或格式無效，請核對該編號。':
   missing&&normalized(link?.[0])===id&&!link[4]&&link[6]?'目前只有角色原圖，請先在圖片管理配對相同編號的卡牌圖，再進行辨識。':
   !record?'找不到完全相符的圖鑑編號，請核對圖鑑及圖片配對。':
   missing?'尚未找到卡牌圖，請至圖片管理核對。':'卡圖配對不唯一或與索引不符，請至圖片管理核對。';
  say('#'+id+' '+(name||'')+' · '+text);
 }
 const requestedRow=target&&catalog.records.find(r=>r.id===target);
 if(target&&(!requestedRow||requestedRow.cardImageStatus!=='unique')){
  showIssue(target,requestedRow);
  if(host.openImages){const b=document.createElement('button');b.textContent='開啟圖片管理';b.onclick=host.openImages;root.append(b);}
  return;
 }
 const dict=first.dict||await host.dictionary();
 const worker=createLegacyRecognizer();let closed=false;
 const close=()=>{closed=true;worker.close();};host.dialog.addEventListener('close',close,{once:true});
 const read=async()=>adapt(await host.readLegacy());
 const getCard=id=>catalog.records.find(r=>r.id===id);
 const pictures=new Map();
 const image=async id=>{const rec=getCard(id);if(!rec||rec.cardImageStatus!=='unique')throw Error('沒有唯一配對卡圖');const k=JSON.stringify([catalog.assetStamp,rec.cardImageId,rec.contentVersion]);if(!pictures.has(k)){if(pictures.size>=2)pictures.delete(pictures.keys().next().value);const pending=host.send({op:'images313',stamp:catalog.assetStamp,ids:[rec.legacyKey]}).then(out=>{if(typeof out?.[0]!=='string'||!/^data:image\//.test(out[0]))throw Error('無法取得卡圖');return out[0];});pictures.set(k,pending);pending.catch(()=>pictures.delete(k));}return pictures.get(k);};
 const ocr=createOcrEngine({storage:host.storage,engineVersion:'legacy313-aspect-v2:'+host.scope,loadImage:async req=>({cardImageId:req.cardImageId,contentVersion:req.contentVersion,image:await image(req.id)}),recognize:async uri=>{const v=await worker.recognize(uri);return Object.fromEntries(FIELDS.slice(0,12).map((k,i)=>[k,v[i]]));}});
 const gateway=createLegacyGateway({read:async()=>{if(initial){initial=false;return catalog;}return catalog=await read();},send:host.send,dict,recognize:req=>ocr.run({...req,contentVersion:getCard(req.id)?.contentVersion}),refresh:host.refresh});
 gateway.validate=row=>validateScanRow(catalog,row,dict);
 const w=createRecognitionWorkflow({gateway,storage:host.storage,accountScope:host.scope,config:{allowedTypes:host.types,dictionary:dict}});
 try{await w.init();}catch(e){
  if(!root.isConnected)return;
  if(!['STALE_DRAFT','CORRUPT_DRAFT'].includes(e.message)&&!(e instanceof SyntaxError)){say('圖鑑載入失敗，請重新讀取圖鑑。原有草稿已保留。');return;}
  const keys=['single','batch'].map(m=>'mdgc:recognition:315:'+encodeURIComponent(host.scope+':'+m));
  const drafts=keys.map(k=>[k,host.storage.getItem(k)]).filter(([,v])=>v);
  say('無法載入草稿：'+e.message+'。可匯出原始草稿；未完成寫入不得直接清除。');
  const exportButton=document.createElement('button');exportButton.textContent='匯出草稿';exportButton.onclick=()=>{const a=document.createElement('a');a.download='MDGC-recognition-draft.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(drafts)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);};root.append(exportButton);
  if(drafts.every(([,v])=>{try{return !JSON.parse(v).pendingRequest;}catch{return false;}})){const clear=document.createElement('button');clear.textContent='放棄舊草稿';clear.onclick=()=>{if(confirm('確定放棄尚未儲存的舊草稿？')){keys.forEach(k=>host.storage.removeItem(k));host.dialog.close();}};root.append(clear);}return;
 }if(closed||!root.isConnected)return;
 root.innerHTML='<style>dialog:has(#recognition315){width:min(980px,96vw)!important;max-width:96vw!important;max-height:94dvh!important;overflow:auto}#recognition315 [hidden]{display:none!important}#recognition315 .rgrid>*{min-width:0}#recognition315 input[type=checkbox]{width:auto}#recognition315 img:not([src]){display:none}#recognition315 .rgrid{display:grid;grid-template-columns:minmax(150px,1fr) minmax(0,2fr);gap:14px}#recognition315 img{width:100%;max-height:420px;object-fit:contain;background:white}#recognition315 .rfield{display:grid;grid-template-columns:minmax(70px,1fr) minmax(60px,1fr) minmax(0,1.4fr) 32px;gap:5px;align-items:center;margin:6px 0}#recognition315 input,#recognition315 select{min-width:0;width:100%}#recognition315 .rfield small{overflow-wrap:anywhere}@media(max-width:640px){#recognition315 .rgrid{grid-template-columns:1fr}}</style><div class="row wrap"><button data-mode="single">單卡辨識</button><button data-mode="batch">缺漏辨識複驗</button></div><p id="rstats"></p><input id="rquery" placeholder="搜尋完整編號或名稱"><label><input type="checkbox" id="runscanned">尚未辨識（本機）</label><select id="rlist" aria-label="卡牌"></select><p role="status">確認建議值後才儲存。現行後端尚無獨立潛能狀態欄位。</p><strong id="rtitle"></strong><div class="rgrid"><div><img id="rpic" alt="原卡預覽"><button id="rocr">開始辨識</button></div><div id="rfields"></div></div><div class="row wrap"><button id="rprev">上一張</button><button id="rskip">略過</button><button id="rnext">下一張</button><button id="rconfirm" class="primary">儲存至圖鑑</button><button id="rone" class="primary">只儲存這張至資料庫</button><button id="rsave">儲存已確認項目至資料庫</button><button id="rretry">核對未完成儲存</button></div>';
 const $=id=>root.querySelector('#'+id);let mode='single',active=null,busy=false,epoch=0;
 function entries(){return w.list(mode,$('rquery').value).filter(r=>{const c=getCard(r.id);return !$('runscanned').checked||c.cardImageStatus==='unique'&&!ocr.cached({cardImageId:c.cardImageId,assetStamp:catalog.assetStamp,contentVersion:c.contentVersion});})} function list(){const entriesList=entries(),state=w.status();$('rlist').replaceChildren(...entriesList.map(r=>new Option(r.id+' '+r.name+' · '+({confirmed:'已確認',skipped:'已略過','needs-review':'待重審'}[r.status]||'待處理'),r.id)));if(active&&entriesList.some(r=>r.id===active.id))$('rlist').value=active.id;else $('rlist').selectedIndex=-1;$('rstats').textContent=entriesList.length+' 張 · 已確認 '+state[mode].confirmed+' · 略過 '+state[mode].skipped+' · 待重審 '+state[mode].needsReview;for(const b of root.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));$('rone').hidden=$('rsave').hidden=mode!=='batch';$('rsave').textContent='儲存已確認的 '+state.batch.confirmed+' 張至資料庫';$('rretry').hidden=!state.pending;for(const id of ['rprev','rnext','rskip'])$(id).hidden=mode!=='batch';$('rconfirm').textContent=mode==='single'?'儲存至資料庫':'暫存並下一張';lock();}
 function lock(){const pending=!!w.status().pending,blocked=busy||pending;for(const el of root.querySelectorAll('button,input,select'))el.disabled=busy;$('rskip').disabled=blocked||!active;$('rretry').disabled=busy||!pending;$('rsave').disabled=blocked||!w.status().batch.confirmed;$('rone').disabled=$('rconfirm').disabled=blocked||!active?.check.hasCardImage;$('rocr').disabled=busy||!active?.check.hasCardImage;}
 function editor(){const v=active;$('rtitle').textContent=v?'#'+v.id+' · '+v.record.name:'';$('rfields').replaceChildren();if(!v)return;for(const [i,k] of FIELDS.entries()){const row=document.createElement('label');row.className='rfield';const label=document.createElement('span');label.textContent=fields[i];const old=document.createElement('small');old.textContent=normalized(v.record[k])||'—';const input=document.createElement('input');input.dataset.field=k;input.value=v.staged?.[k]??v.raw?.[k]??'';input.placeholder='留白保留';if(k==='optionalState'||k.endsWith('Type')&&!['type1','type2'].includes(k)){input.readOnly=true;input.title='由既有招式資料庫或正式資料結構決定';}const check=document.createElement('input');check.type='checkbox';check.dataset.approve=k;check.setAttribute('aria-label','確認取代'+fields[i]);row.append(label,old,input,check);$('rfields').append(row);}lock();}
 async function select(id){const n=++epoch;active=w.select(mode,id);editor();list();$('rpic').removeAttribute('src');if(active.check.hasCardImage){try{const uri=await image(id);if(n===epoch&&root.isConnected)$('rpic').src=uri;}catch(e){say(e.message);}}else showIssue(id,active.record);}
 async function work(fn){if(busy)return;busy=true;lock();try{await (globalThis.mdgcWait||((_,task)=>task()))('正在處理辨識資料',fn);}catch(e){say((w.status().pending?'尚未確認資料庫寫入，請核對未完成儲存。':'')+(({CONFIRM_DIFFERENCES:'請勾選確認取代的欄位。',OTHER_MODE_HAS_DRAFT:'另一模式尚有草稿，請先完成。',INVALID_FIELDS:'欄位無效，請修正。',EMPTY_PATCH:'沒有變更。'})[e.message]||e.message));}finally{busy=false;if(root.isConnected){list();lock();}}}
 async function next(delta){const items=entries(),i=items.findIndex(r=>r.id===active?.id),target=items[i+delta];if(target)await select(target.id);else say('已到清單邊界。');}
 async function submit(m,id){
  const current=active?.id,items=entries(),pos=items.findIndex(x=>x.id===current);
  say('正在寫入 Google 試算表並回讀核對…');
  const receipt=await w.submit(m,id);
  const failed=receipt.results.filter(r=>!r.ok),ok=receipt.results.length-failed.length;
  active=null;editor();$('rpic').removeAttribute('src');
  if(m==='batch'){
   const nextId=failed[0]?.id||items.slice(pos+1).find(x=>x.status==='pending')?.id;
   if(nextId&&w.list(m).some(x=>x.id===nextId))await select(nextId);
  }
  say('資料庫回讀確認 '+ok+' 張。'+(failed.length?'未確認，請重審：'+failed.map(r=>r.id).join('、'):''));
 }
 root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;active=null;++epoch;editor();$('rpic').removeAttribute('src');$('rquery').value='';list();});
 $('rlist').onchange=()=>work(()=>select($('rlist').value));$('rquery').oninput=list;$('runscanned').onchange=list;
 $('rocr').onclick=()=>work(async()=>{say('辨識中…');active=await w.recognize({force:!!active.raw});editor();say('請核對辨識建議，留白保留原有資料。');});
 const review=direct=>work(async()=>{const edits={},approve=[];for(const e of root.querySelectorAll('[data-field]'))if(!e.readOnly)edits[e.dataset.field]=e.value;for(const e of root.querySelectorAll('[data-approve]:checked'))approve.push(e.dataset.approve);for(const p of ['small','big','optional'])if(edits[p+'Move']&&dict[edits[p+'Move']])edits[p+'Type']=dict[edits[p+'Move']];if(mode==='batch'&&w.status().batch.confirmed>=30&&w.list('batch').find(r=>r.id===active?.id)?.status!=='confirmed')throw Error('請先儲存目前 30 張。');w.confirm(edits,approve);if(mode==='single'||direct)await submit(mode,active.id);else{await next(1);say('已暫存，尚未寫入圖鑑。');}});
 $('rconfirm').onclick=()=>review(false);$('rone').onclick=()=>review(true);
 $('rskip').onclick=()=>work(async()=>{w.skip();await next(1);});$('rprev').onclick=()=>work(()=>next(-1));$('rnext').onclick=()=>work(()=>next(1));$('rsave').onclick=()=>work(()=>submit('batch'));$('rretry').onclick=()=>work(async()=>{
  const results=await w.reconcile();
  say(results?.every(r=>r.ok)?'已核對雲端資料，沒有重送。':'未寫入的項目已保留為待重審，請確認後再儲存。');
 });
 if(requested==='!unscanned')$('runscanned').checked=true;list();if(target)await work(()=>select(target));
 if(w.status().pending){
  try{const results=await w.reconcile();list();say(results.every(r=>r.ok)?'已核對上次儲存。':'未寫入的修改已保留，請重新核對。');}
  catch(e){say(e.message+' 仍可預覽與辨識。');}
 }else if(!target&&catalog.blocked.size)say('已略過 '+catalog.blocked.size+' 個重複或格式無效的編號，請至進階圖鑑管理核對。');
}
