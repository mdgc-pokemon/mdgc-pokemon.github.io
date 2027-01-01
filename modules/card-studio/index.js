import {readOriginal} from './art3216.js'
import {applyPalette,radial,samples} from './palette3213.js?v=3214'
import {templates,pairBatch,makeCardDraft,iconKey321,clampTransform,printPlan,printGridStyle,safeFileName,zipStore} from './core.js?v=3213';
import {drawCard,ready,typeNames,cardTypes} from './render320.js?v=3216';
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);}
const blobOf=(canvas,type)=>new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('輸出失敗')),type,.96));
async function readFile(file){if(!file||!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>8*1024*1024)throw Error('請選 PNG、WebP 或 JPEG，最多 8 MB');return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});}
export async function openCardStudio(host){
 host.show('卡牌製作與列印中心','<section id="studio316"></section>');const root=host.dialog.querySelector('#studio316');const $=id=>root.querySelector('#'+id);let draft=makeCardDraft(),queue=[],renderEpoch=0;
 root.innerHTML='<style>dialog:has(#studio316){width:min(960px,97vw)!important;max-width:97vw;padding:16px}#studio316{padding:2px 7px}#studio316 #sfields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}#studio316 #sfields input,#studio316 #sfields select{width:100%;min-height:36px}#studio316 #sfields input[type=color]{padding:2px}#studio316 details{padding:14px;background:#edf5fa;margin:14px 0;border-radius:12px}#studio316 summary{font-weight:700;cursor:pointer}#studio316 #squeue>div{padding:8px;border-bottom:1px solid #dbe4ea}#studio316 #squeue input{width:70px}#studio316 [role=status]{position:sticky;bottom:0;color:white;background:#173653;padding:8px;border-radius:8px}#studio316 [role=status]:empty{display:none}#studio316 .studio-grid>*{min-width:0}@media(min-width:651px){#studio316 .studio-grid>div:first-child{position:sticky;top:0;align-self:start}}#studio316{max-height:73dvh;overflow:auto}#studio316 .studio-grid{display:grid;grid-template-columns:minmax(180px,1fr) minmax(230px,1fr);gap:12px}#studio316 canvas{width:min(100%,330px);height:auto;touch-action:pan-y pinch-zoom;cursor:grab;display:block;margin:auto}#studio316 label{display:block;margin:5px 0}#studio316 input,#studio316 select{max-width:100%}@media(max-width:650px){#studio316 .studio-grid{grid-template-columns:1fr}}#cardStudio3211[open]{display:flex;flex-direction:column;overflow:hidden;max-height:96vh;max-height:96dvh}#cardStudio3211>.row{flex:none}#cardStudio3211 #studio316{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;overflow-x:hidden;overscroll-behavior-y:contain;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px));overflow-wrap:anywhere}#studio316 #sposition{display:block;min-height:44px;margin:6px auto}#studio316 #sposition[aria-pressed=true]{background:#184d86;color:white}#studio316 #sposition[aria-pressed=true]+canvas{touch-action:none;cursor:move;outline:2px solid #184d86}@media(max-width:650px),(max-height:600px),(pointer:coarse){#studio316 .studio-grid>div:first-child{position:static}#studio316 canvas{width:min(100%,330px,37vh);width:min(100%,330px,37dvh)}#studio316 input,#studio316 select{font-size:16px}#studio316 [role=status]{position:static}#cardStudio3211[open]{padding:10px!important}#studioTitle3211{font-size:18px}}@media(max-width:360px){#studio316 #sfields{grid-template-columns:1fr}}#studio316 #sfields{display:flex;flex-direction:column;gap:12px}#studio316 fieldset{min-width:0;margin:0;padding:10px;border:1px solid #cedde9;border-radius:14px;background:#f7fafc}#studio316 legend{font-weight:bold;color:#17456c;padding:0 6px}#studio316 .fields3216{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}#studio316 .fields3216 label{min-width:0;font-size:14px;color:#38546d}#studio316 .fields3216 input,#studio316 .fields3216 select{display:block;margin-top:3px;padding:7px}#studio316 .moves3216{grid-template-columns:minmax(0,1.7fr) minmax(0,1fr) minmax(0,1fr)}#studio316 .moves3216 label:nth-child(2){grid-column:span 2}#studio316 #sartinfo{display:block;margin:8px 0;color:#245880}#studio316 .outputs3216{margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}#studio316 .outputs3216 select{width:auto}@media(max-width:420px){#studio316 .moves3216{grid-template-columns:repeat(2,minmax(0,1fr))}#studio316 .moves3216 label:nth-child(3),#studio316 .moves3216 label:nth-child(6){grid-column:1/-1}#studio316 .moves3216 label:nth-child(2){grid-column:auto}#studio316 .outputs3216 button{flex:1 1 42%}}</style><label>從圖鑑帶入<select id="srecord"><option value="">選擇卡牌</option></select></label><div class="studio-grid"><div><button type="button" id="sposition" aria-pressed="false" aria-controls="scanvas" disabled>調整圖片位置</button><canvas id="scanvas" aria-label="卡牌預覽"></canvas><small id="sartinfo" aria-live="polite">選取圖鑑編號後自動帶入原圖</small><button id="sretry" type="button" hidden>重新載入原圖</button><p>在預覽上滑動可捲動頁面。有圖後可按「調整圖片位置」拖曳，按「完成調整」恢復滑動。上傳卡框後會完全移除預設框，建議使用 9:13 透明 PNG。</p><fieldset><legend>圖片與卡框</legend><label>替換角色圖片 <input id="sart" type="file" accept="image/png,image/webp,image/jpeg"></label><label>自有邊框 <input id="sborder" type="file" accept="image/png,image/webp,image/jpeg"></label><button id="sremove">移除自訂框</button></fieldset><details><summary>替換屬性圖示</summary><p>預設使用 148 × 148 透明 PNG 原圖。可多選中文或英文屬性檔名，例如「草.png」「Water.png」。只套用至目前編輯的卡和接下來新增的卡，已加入清單的卡需另行更新。圖示不會上傳。</p><input id="slocal" type="file" multiple accept="image/png,image/webp,image/jpeg"><button id="sdefault">恢復預設圖示</button></details></div><div id="sfields"></div></div><fieldset class="outputs3216"><legend>草稿與單張輸出</legend><label>輸出解析度 <select id="sres"><option value="270">270 × 390</option><option value="540">540 × 780</option><option value="1080" selected>1080 × 1560</option><option value="1620">1620 × 2340</option></select></label><button id="sdraft">儲存草稿</button><button id="srestore">讀取草稿</button><button id="spng">PNG</button><button id="swebp">WebP</button><button id="supdate" hidden>更新清單中的卡牌</button><button id="sadd">加入列印清單</button></fieldset><details><summary>批次製作 · 依完整編號配圖</summary><p>選取多張以完整圖鑑編號命名的角色圖，例如 428m.png、648_b.webp。自動模式依各卡第一屬性配色，指定色則整批共用。沿用目前的卡框與圖片調整。加入後可逐張編輯。</p><label>批次版型<select id="sbtemplate"><option value="">依編號或名稱初選，請逐張核對</option></select></label><input type="file" multiple id="sbfiles" accept="image/png,image/webp,image/jpeg"><button id="sbadd">批次加入清單</button></details><h3>A4 列印清單（4×4，卡片間距 0 mm）</h3><p id="stotal"></p><div id="squeue"></div><fieldset class="outputs3216"><legend>批次下載與列印</legend><label><input id="scut" type="checkbox">裁切線（不增加間距）</label><select aria-label="批次圖片格式" id="sformat"><option value="png">PNG</option><option value="webp">WebP</option></select><button id="szip">批次 ZIP</button><button id="sprint" class="primary">列印／另存 PDF</button></fieldset><p role="status"></p>';
 const say=s=>root.querySelector('[role=status]').textContent=s;
 for(const r of host.records)$('srecord').append(new Option(r.id+' '+r.name,r.id));
 const names={id:'編號',name:'名稱',hp:'HP',type1:'屬性一',type2:'屬性二',smallMove:'小招',smallDamage:'小招傷害',bigMove:'大招',bigDamage:'大招傷害',bigCost:'大招能量',optionalMove:'潛能',optionalDamage:'潛能傷害',optionalCost:'潛能能量'};
 let pendingArt=null,previewArt=null
 const controls=()=>{
 const area=$('sfields');area.replaceChildren()
 function group(title,cls=''){
  const panel=document.createElement('fieldset'),legend=document.createElement('legend'),body=document.createElement('div')
  legend.textContent=title;body.className='fields3216 '+cls
  panel.append(legend,body);area.append(panel);return body
 }
 const basic=group('基本資料'),design=group('版型與配色'),moves=group('招式與能量','moves3216'),transform=group('圖片位置與效果')
 for(const [k,label] of Object.entries(names)){const l=document.createElement('label'),i=document.createElement(k.startsWith('type')?'select':'input');l.textContent=label+' ';if(k==='hp'||/Damage|Cost/.test(k))i.inputMode='numeric'
 if(k==='id')i.onchange=()=>{if($('srecord').value&&draft.id.trim()!==$('srecord').value){cancelArt();$('srecord').value='';if(autoArt){draft.art='';setMoving(false);preview()}$('sartinfo').textContent='編號已變更，可從上方重新選取圖鑑或上傳角色圖片。'}}
 if(k.startsWith('type')){for(const t of ['無',...typeNames])i.append(new Option(t,t));i.value=draft[k]||'無'}else i.value=draft[k];i.oninput=()=>{draft[k]=i.value;if(k==='type1'&&draft.colorMode==='auto')pick('auto');else preview();};l.append(i);const target=/^(small|big|optional)/.test(k)?moves:basic
 if(k==='id'||k==='name')l.style.gridColumn='span 2'
 target.append(l)}
 for(const [k,label,min,max,step] of [['x','左右',-100,100,1],['y','上下',-100,100,1],['scale','縮放',.2,4,.05],['rotation','旋轉',-180,180,1],['brightness','亮度',30,200,1],['contrast','對比',30,200,1]]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=label+' ';i.type='range';i.dataset.transform=k;i.min=min;i.max=max;i.step=step;i.value=draft.transform[k];i.oninput=()=>{draft.transform[k]=+i.value;preview();};l.append(i);transform.append(l);}const sel=document.createElement('select');for(const [v,n] of Object.entries(templates))sel.append(new Option(n,v));sel.value=draft.template;const color=document.createElement('input');color.type='color'
 const hex=document.createElement('input');hex.type='text';hex.maxLength=7;hex.setAttribute('aria-label','自訂色號')
 const caption=document.createElement('small')
 const palette=document.createElement('select')
 palette.append(new Option('依第一屬性','auto'))
 for(const [type,[id,value]] of Object.entries(samples))palette.append(new Option(type+' · '+value+' · #'+id,type))
 palette.append(new Option('自訂色號','custom'))
 function sync(){
  color.value=draft.color;hex.value=draft.color.toUpperCase();palette.value=draft.colorMode||'custom'
  caption.textContent=draft.template==='rare'?'上方 60% 由中心向外漸層，下方白底':radial(draft.template)?'中心白色，向外漸層至所選色':'角色區純色，招式區白底'
 }
 function pick(mode){applyPalette(draft,mode);sync();preview()}
 palette.onchange=()=>pick(palette.value)
 sel.onchange=()=>{draft.template=sel.value;sync();preview()}
 color.oninput=()=>{draft.color=color.value;pick('custom')}
 hex.onchange=()=>{
  const value=hex.value.trim().replace(/^#/,'')
  if(!/^[0-9a-f]{6}$/i.test(value)){sync();say('請輸入六位十六進位色號');return}
  draft.color='#'+value.toUpperCase();pick('custom')
 }
 function label(title,control){const l=document.createElement('label');l.textContent=title+' ';l.append(control);return l}
 caption.style.gridColumn='1/-1'
 design.prepend(label('版型',sel),label('背景配色',palette),label('微調顏色',color),label('色號',hex),caption)
 sync()
 };
 async function preview(){const e=++renderEpoch;try{const c=document.createElement('canvas');await drawCard(structuredClone(draft),c,540,undefined,previewArt);if(e!==renderEpoch||!root.isConnected)return;const out=$('scanvas');out.setAttribute('aria-label',draft.name+' '+templates[draft.template]+' '+cardTypes(draft).join('、'));out.width=c.width;out.height=c.height;out.getContext('2d').drawImage(c,0,0);}catch(err){if(e===renderEpoch)say(err.message);}}
 const snapshot=()=>{
  if(pendingArt)throw Error('正在讀取原圖，請稍候。')
  if(previewArt)throw Error('此原圖僅供預覽，請上傳角色圖片再輸出。')
  return structuredClone(ready(draft))
 };let busy=false,editing=null
 const op=fn=>async()=>{if(busy)return;busy=true;try{await (globalThis.mdgcWait||((_,task)=>task()))('正在處理卡牌與列印資料',fn);}catch(e){say(e.message);}finally{busy=false}};
 let autoArt=false
 function cancelArt(){
  pendingArt?.abort();pendingArt=null;previewArt=null
  $('sretry').hidden=true
 }
 async function loadArt(){
  const target=draft,id=target.id
  cancelArt()
  const task=pendingArt=new AbortController()
  const active=()=>pendingArt===task&&draft===target&&root.isConnected
  const note=$('sartinfo')
  note.textContent='正在讀取 #'+id+' 原圖…'
  try{
   const urls=await host.originalURLs(id)
   if(!active())return
   const result=await readOriginal(urls,task.signal)
   if(!active()||draft.id!==id)return
   previewArt=result.image||null
   draft.art=result.uri||'';autoArt=true
   note.textContent=previewArt?'原圖僅供預覽。請上傳角色圖片以便匯出。':'已帶入 #'+id+' 原圖'
   setMoving(false);await preview()
  }catch(e){
   if(active()){note.textContent=e.message;$('sretry').hidden=false}
  }finally{if(pendingArt===task)pendingArt=null}
 }
 $('sretry').onclick=loadArt
 host.dialog.addEventListener?.('close',cancelArt,{once:true})
 function loadDraft(d,item=null){
  cancelArt();autoArt=false;$('sartinfo').textContent=d.art?'已帶入儲存的角色圖片':'可上傳角色圖片'

  draft=d;setMoving(false);editing=item;$('supdate').hidden=!item
  $('sart').value=$('sborder').value=''
  $('srecord').value=d.id
  controls();preview()
 }
 $('slocal').onchange=op(async()=>{
  const target=draft,overrides={...draft.localTypes},seen=new Set()
  for(const f of $('slocal').files){
   const key=iconKey321(f.name)
   if(!key||seen.has(key))throw Error('無法配對或重複的屬性圖示：'+f.name)
   if(f.size>1024*1024)throw Error('每張屬性圖示限 1 MB')
   seen.add(key)
   const uri=await readFile(f),img=new Image();img.src=uri;await img.decode()
   overrides[key]=uri
  }
  if(draft!==target)return
  draft.localTypes=overrides;$('slocal').value='';await preview();say('已套用 '+Object.keys(overrides).length+' 種本機圖示')
 })
 $('sdefault').onclick=()=>{delete draft.localTypes;$('slocal').value='';preview();say('已恢復預設圖示')}
 $('sremove').onclick=()=>{draft.border='';$('sborder').value='';preview()}
 for(const [v,n] of Object.entries(templates))$('sbtemplate').append(new Option(n,v))
 $('sbadd').onclick=op(async()=>{
  const files=Array.from($('sbfiles').files),base=structuredClone(draft),template=$('sbtemplate').value
  if(!files.length)throw Error('請先選取角色圖片')
  if(files.reduce((n,f)=>n+f.size,0)>64*1024*1024)throw Error('圖片合計超過 64 MB，請分批加入')
  const pairs=pairBatch(host.records,files),pending=[]
  for(const {file,record} of pairs){
   say('正在配對 '+(pending.length+1)+' / '+pairs.length)
   const d=makeCardDraft(record)
   d.template=template||d.template
   d.localTypes=base.localTypes;d.color=base.color;applyPalette(d,base.colorMode||'custom');d.border=base.border;d.transform={...base.transform}
   try{
    d.art=await readFile(file);ready(d)
    await drawCard(d,document.createElement('canvas'),270)
   }catch(err){throw Error(file.name+' · '+err.message+'。本批尚未加入。')}
   pending.push({draft:d,count:1})
  }
  printPlan([...queue,...pending]);queue.push(...pending);showQueue()
  $('sbfiles').value='';say('已加入 '+pending.length+' 張，請核對版型。')
 })
 $('supdate').onclick=op(()=>{
  if(!queue.includes(editing))throw Error('清單項目已移除')
  editing.draft=snapshot();showQueue();say('清單已更新')
 })

 $('srecord').onchange=()=>{
  const r=host.records.find(x=>x.id===$('srecord').value)
  if(!r){loadDraft({...makeCardDraft(),localTypes:draft.localTypes});$('sartinfo').textContent='請選擇卡牌';return}
  loadDraft({...makeCardDraft(r),localTypes:draft.localTypes});say('')
  if(host.originalURLs)return loadArt()
 }
 for(const k of ['art','border'])$('s'+k).onchange=op(async()=>{
  const target=draft,file=$('s'+k).files[0]
  if(!file)return
  if(k==='art'){cancelArt();autoArt=false;$('sartinfo').textContent='正在讀取上傳圖片…'}
  try{
   const uri=await readFile(file)
   if(target!==draft)return
   target[k]=uri
   if(k==='art'){setMoving(false);$('sartinfo').textContent='已使用自行上傳的角色圖片'}
   await preview()
  }catch(e){if(k==='art'&&target===draft)$('sartinfo').textContent='請重新選取圖片';throw e}
 })
 $('sdraft').onclick=op(()=>{if(pendingArt||previewArt)throw Error('請等待原圖載入完成，或上傳可儲存的角色圖片。');host.storage.setItem(host.scope+':studio316',JSON.stringify(draft));say('草稿已儲存於本機。');});
 $('srestore').onclick=op(()=>{const raw=host.storage.getItem(host.scope+':studio316');if(!raw)throw Error('沒有草稿');loadDraft(JSON.parse(raw));});
 for(const type of ['png','webp'])$('s'+type).onclick=op(async()=>{const d=snapshot(),c=document.createElement('canvas');await drawCard(d,c,+$('sres').value);const b=await blobOf(c,'image/'+type);if(b.type!=='image/'+type)throw Error('瀏覽器不支援此輸出格式');download(b,safeFileName(d.id)+'.'+type);});
 function total(){
  try{const pages=printPlan(queue);$('stotal').textContent=queue.length+' 筆 · '+pages.flat().length+' 張 · '+pages.length+' 頁'}
  catch(e){$('stotal').textContent=e.message}
 }
 function showQueue(){total();$('squeue').replaceChildren();queue.forEach((item,i)=>{const row=document.createElement('div');row.className='row wrap';row.draggable=true;row.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';};row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(from)&&from>=0&&from<queue.length&&from!==i){queue.splice(i,0,queue.splice(from,1)[0]);showQueue();}};const text=document.createElement('span');text.textContent=item.draft.id+' '+item.draft.name+' · '+templates[item.draft.template];const count=document.createElement('input');count.type='number';count.min=1;count.max=99;count.value=item.count;count.setAttribute('aria-label','份數');count.oninput=()=>{item.count=+count.value;total()};const thumb=document.createElement('img');thumb.width=48;thumb.height=55;thumb.loading='lazy';thumb.style.objectFit='contain';thumb.alt='';thumb.src=item.draft.art;row.append(thumb);const edit=document.createElement('button');edit.textContent='預覽與編輯';edit.onclick=()=>{loadDraft(structuredClone(item.draft),item);root.scrollTop=0;say('修改後按「更新清單中的卡牌」')};row.append(text,count,edit);for(const [label,delta] of [['↑',-1],['↓',1],['移除',0]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{if(!delta){if(editing===item){editing=null;$('supdate').hidden=true}queue.splice(i,1);}else if(queue[i+delta])[queue[i],queue[i+delta]]=[queue[i+delta],queue[i]];showQueue();};row.append(b);}$('squeue').append(row);});}
 $('sadd').onclick=op(()=>{const item={draft:snapshot(),count:1};printPlan([...queue,item]);queue.push(item);showQueue();say('已加入列印清單。');});
 $('szip').onclick=op(async()=>{
  if(!queue.length)throw Error('列印清單為空')
  const items=printPlan(structuredClone(queue)).flat(),entries=[],res=+$('sres').value,format=$('sformat').value
  let last,bytes,size=0
  const c=document.createElement('canvas')
  for(const [i,item] of items.entries()){
   say('正在輸出 '+(i+1)+' / '+items.length)
   if(last!==item){
    await drawCard(item.draft,c,res)
    const blob=await blobOf(c,'image/'+format)
    if(blob.type!=='image/'+format)throw Error('瀏覽器不支援此輸出格式')
    bytes=new Uint8Array(await blob.arrayBuffer());last=item
   }
   size+=bytes.length
   if(size>180*1024*1024)throw Error('壓縮檔過大，請分批下載')
   entries.push({name:String(i+1).padStart(3,'0')+'-'+safeFileName(item.draft.id)+'.'+format,bytes})
  }
  download(zipStore(entries),'MDGC-cards.zip');say('已產生 '+entries.length+' 張圖片')
 });
 $('sprint').onclick=op(async()=>{if(!queue.length)throw Error('列印清單為空');const pages=printPlan(structuredClone(queue)),resolution=+$('sres').value,cut=$('scut').checked,win=window.open('','_blank');if(!win)throw Error('請允許列印視窗');try{
 const doc=win.document;doc.title='MDGC A4 卡牌';const style=doc.createElement('style');style.textContent='@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0}.sheet{width:210mm;height:297mm;position:relative;break-after:page;break-inside:avoid;background:white}.sheet:last-child{break-after:auto}.slot{display:block;width:100%;height:100%;min-width:0;min-height:0;box-sizing:border-box;margin:0;padding:0;border:0;object-fit:fill}.cuts .slot{outline:.1mm dashed #888;outline-offset:-.1mm}@media print{button{display:none}}';doc.head.append(style);
 const b=doc.createElement('button');b.textContent='正在準備列印…';b.disabled=true;b.onclick=()=>win.print();doc.body.append(b);
 let last,src;const c=document.createElement('canvas');
 for(const page of pages){const sheet=doc.createElement('section');sheet.className='sheet';const grid=doc.createElement('div');grid.className=cut?'print-grid cuts':'print-grid';grid.style.cssText=printGridStyle();sheet.append(grid);doc.body.append(sheet);
  for(const item of page){
   if(last!==item){await drawCard(item.draft,c,resolution);src=win.URL.createObjectURL(await blobOf(c,'image/png'));last=item}
   const img=doc.createElement('img');img.className='slot';img.src=src;grid.append(img);await img.decode()
  }
 }
 b.textContent='列印／另存 PDF（100%）';b.disabled=false;
 }catch(e){win.close();throw e;}});

 const canvas=$('scanvas'),toggle=$('sposition')
 let drag=null,moving=false
 function setMoving(next){
  drag=null
  moving=!!(draft.art||previewArt)&&next
  toggle.disabled=!(draft.art||previewArt)
  toggle.setAttribute('aria-pressed',String(moving))
  toggle.textContent=moving?'完成調整':'調整圖片位置'
 }
 toggle.onclick=()=>setMoving(!moving)
 setMoving(false)
 canvas.onpointerdown=e=>{if(!(draft.art||previewArt)||busy||drag||e.isPrimary===false||(e.pointerType!=='mouse'&&!moving))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,baseX:draft.transform.x,baseY:draft.transform.y};canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId||busy)return;const rect=canvas.getBoundingClientRect();draft.transform=clampTransform({...draft.transform,x:drag.baseX+(e.clientX-drag.x)/rect.width*100,y:drag.baseY+(e.clientY-drag.y)/rect.height*100});for(const k of ['x','y']){const input=root.querySelector('[data-transform="'+k+'"]');if(input)input.value=draft.transform[k];}preview();};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
 showQueue();controls();await preview();
}
