// Loaded only from the owner menu. OCR runs in a worker behind an opaque sandbox.
const labels=['名稱','HP','屬性一','屬性二','小招傷害','大招傷害','大招需能','潛能傷害','潛能需能','小招式','大招式','潛能招式']
const clean=s=>String(s??'').normalize('NFKC').replace(/[*＊\s]/g,'')
const wait=t=>new Promise(r=>setTimeout(r,t))
function engine(){
 const frame=document.createElement('iframe')
 frame.hidden=true;frame.sandbox='allow-scripts';frame.referrerPolicy='no-referrer'
 frame.srcdoc=`<script src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"></script><script>
 let worker
 onmessage=async e=>{
  if(e.source!==parent)return
  try{
   worker=worker||await Tesseract.createWorker('chi_tra',1,{cacheMethod:'none'})
   await worker.setParameters({tessedit_pageseg_mode:'6'})
   const out=[]
   for(const img of e.data)out.push((await worker.recognize(img)).data.text)
   e.ports[0].postMessage(out)
  }catch{e.ports[0].postMessage(null)}
 }
 </script>`
 const ready=new Promise(r=>frame.onload=r)
 document.body.append(frame)
 return {close:()=>frame.remove(),run:async imgs=>{
  await ready
  return new Promise((resolve,reject)=>{
   const channel=new MessageChannel(),timer=setTimeout(()=>reject(Error('OCR 載入逾時，進度已保留')),60000)
   channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();e.data?resolve(e.data):reject(Error('OCR 無法載入，請檢查網路或手動輸入'))}
   frame.contentWindow.postMessage(imgs,'*',[channel.port2])
  })
 }}
}
async function decode(uri,worker){
 const im=new Image();im.src=uri;await im.decode()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 canvas.width=600;canvas.height=Math.max(1,Math.round(600*im.naturalHeight/im.naturalWidth));ctx.fillStyle='white';ctx.fillRect(0,0,600,canvas.height);ctx.drawImage(im,0,0,600,canvas.height);const sy=canvas.height/900
 function crop(x,y,w,h,invert=false){
  const c=document.createElement('canvas');c.width=w;c.height=Math.max(1,Math.round(h*sy))
  const g=c.getContext('2d');g.filter=invert?'grayscale(1) invert(1) contrast(300%)':'grayscale(1) contrast(240%)'
  g.drawImage(canvas,x,y*sy,w,h*sy,0,0,c.width,c.height)
  return c.toDataURL()
 }
 const [body,title]=await worker.run([crop(38,534,520,229),crop(44,783,512,84,true)])
 const lines=body.normalize('NFKC').split('\n').map(clean).filter(Boolean)
 const i=lines.findIndex(x=>/^HP/i.test(x)),v=Array(12).fill('')
 v[0]=clean(title).replace(/[^一-鿿a-zA-Z0-9()·・]/g,'')
 if(i<0)return v
 v[1]=lines[i].match(/\d+/)?.[0]||''
 for(let j=0;j<3;j++){
  const m=(lines[i+1+j]||'').match(/^([一-鿿]+)(\d{1,3})(?:[^0-9]+(\d+))?/)
  if(!m)continue
  v[9+j]=clean(m[1]);v[[4,5,7][j]]=m[2]
  if(j&&m[3])v[j===1?6:8]=m[3]
 }
 const reference=document.createElement('canvas');reference.width=600;reference.height=900;const iconCtx=reference.getContext('2d',{willReadFrequently:true});iconCtx.drawImage(canvas,0,0,600,900);const types=await iconTypes(iconCtx,lines.length-i>=4?545:592)
 v[2]=types[0]||'';v[3]=types[1]||''
 return v
}
let atlas
async function iconTypes(ctx,y){
 if(!atlas)atlas=await fetch(new URL('icons313.json',import.meta.url)).then(r=>r.json())
 const scores=[382,498].map(cx=>{
  const data=ctx.getImageData(cx-99,y-165,198,176).data
  let best=1e9,type=''
  for(const [name,icon] of Object.entries(atlas)){
   for(let dx=-22;dx<=22;dx+=6)for(let dy=-21;dy<=21;dy+=6){
    let total=0,count=0
    for(let i=0;i<256;i++){
     if(icon[4*i+3]<156)continue
     const pos=4*((44+dy+Math.floor(i/16)*6)*198+54+dx+(i%16)*6)
     for(let j=0;j<3;j++){total+=(data[pos+j]-icon[4*i+j])**2;count++}
    }
    if(total/count<best){best=total/count;type=name}
   }
  }
  return best<900?type:''
 })
 return scores.filter(Boolean)
}
export async function openScan313(requested){
 const token=admin12.token,api=async(op,extra={})=>{
  const payload={op,token,nonce:crypto.randomUUID(),at:Date.now(),...extra}
  for(let n=0;;n++)try{return await adminPost21(payload)}catch(e){if(e.permanent||n===3||op==='ai313')throw e;await wait(1000*2**n)}
 }
 pop('智慧辨識中心','<div id="scan313">正在核對版本及卡圖索引…</div>')
 const root=dlg.querySelector('#scan313'),data=await api('list313',{known:remote21.rev})
 if(!data.rows){
  if(data.rev!==remote21.rev)throw Error('版本已更新，請重新讀取')
  data.rows=remote21.rows.寶可夢圖鑑;data.moves=remote21.moves313||{}
 }
 if(data.rev!==remote21.rev){root.textContent='版本已更新，請先關閉視窗並重新讀取圖鑑。';return}
 if(!root.isConnected||!dlg.open)return
 const entries=new Map(data.rows.map((r,i)=>[key(r[0]),[i+1,r]])),files=new Map(data.files.map(r=>[r[0],r]))
 const list=data.files.filter(([k,id])=>id!=='dup'&&entries.has(k)),cacheKey=f=>'ocr313:'+f[1]+':'+f[3]
 const cache=new Map(list.map(f=>[f[0],JSON.parse(localStorage.getItem(cacheKey(f))||'null')]))
 const get=f=>cache.get(f[0])
 const original=k=>{const row=entries.get(k)[1];return [...Array.from({length:9},(_,i)=>row[i+1]??''),...[0,2,4].map(i=>data.moves[k]?.[i]||'')]}
 let resume=null,worker,busy=false,stop=false,active=null
 const pending=new Map(),pictures=new Map(),el=id=>root.querySelector('#'+id)
 root.innerHTML=`<style>#scan313{max-height:74vh;overflow:auto;padding:10px}#scan313 .bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#fields313 label{display:grid;align-items:center;grid-template-columns:1fr 1fr 1.2fr;gap:6px;margin:5px 0}#fields313 input{min-width:0;width:100%}#fields313 small{overflow-wrap:anywhere}#fields313 .diff{color:#b65309}#scan313 progress{width:100%}</style>
 <b>卡圖 ${list.length} 張 · 重複或未配對 ${data.files.length-list.length} 張</b>
 <div class="bar"><select id="state314" aria-label="辨識狀態"></select><input id="find313" placeholder="編號或名稱"><select id="pick313" style="max-width:100%"></select></div>
 <div class="bar"><button data-a="one">辨識目前卡牌</button><button data-a="all">辨識新增及變更卡牌</button><button data-a="missing">補齊缺少資料</button><button data-a="stop">暫停</button><button data-a="resume" hidden>繼續辨識</button>${data.ai?'<button data-a="ai">Gemini 複核</button>':''}</div>
 <progress id="progress313" value="0"></progress><p role="status" id="note313">辨識只建立建議，請比對圖片後加入更新清單。空白保留原值。</p>
 <div style="display:flex;gap:14px;flex-wrap:wrap"><img id="pic313" alt="卡圖預覽" style="background:white;width:min(222px,90%);object-fit:contain;align-self:start"><div id="fields313" style="flex:1;min-width:min(290px,100%)"></div></div>
 <div class="bar"><button data-a="add">確認並下一張</button><button data-a="skip">略過</button><button data-a="batch">批次加入可核對的缺漏招式</button><button data-a="save" class="primary">儲存至圖鑑（0）</button></div>
 <details><summary>更多操作及備份</summary><div class="bar"><button data-a="remove">移出待更新清單</button><button data-a="export">匯出比對紀錄</button><button data-a="restore">載入上次更新前資料</button></div></details>`
 const pick=el('pick313'),say=s=>el('note313').textContent=s
 const state=el('state314')
 const missing=(old,j)=>old[j]===''||old[j]==null||j===0&&old[j]==='待補全'||j===2&&old[j]==='無'
 const need=old=>[0,1,2,4,5,6,9,10,...(+old[8]?[7,11]:[])].some(j=>missing(old,j))
 function status(f){
  const k=f[0],v=get(f),old=original(k)
  if(pending.has(k))return '待儲存'
  if(!v)return '尚未辨識'
  if(!v[0]||!v[1]||!v[9]||!v[10]||v.slice(9).some(n=>n&&!Object.hasOwn(data.dict,n)))return '需人工核對'
  if(v.some((x,j)=>x&&!missing(old,j)&&String(old[j])!==x))return '資料有差異'
  if([0,1,2,4,5,6].some(j=>!v[j]||String(old[j])!==v[j]))return '需人工核對'
  return '素質相符'
 }
 function filter(q){
  const last=state.value||'全部',counts={全部:list.length,尚未辨識:0,素質相符:0,資料有差異:0,需人工核對:0,待儲存:0}
  for(const f of list)counts[status(f)]++
  state.replaceChildren(...Object.entries(counts).map(([n,c])=>new Option(n+' ('+c+')',n)))
  state.value=last
  q=key(q)
  pick.replaceChildren(...list.filter(f=>(last==='全部'||status(f)===last)&&(!q||f[0].includes(q)||key(entries.get(f[0])[1][1]).includes(q))).map(f=>new Option((get(f)?'✓ ':'')+f[0]+' '+(entries.get(f[0])[1][1]||'待補全'),f[0])))
  if([...pick.options].some(o=>o.value===q))pick.value=q
 }
 const preview=async f=>{
  if(!pictures.has(f[0])){
   if(pictures.size>=4)pictures.clear()
   pictures.set(f[0],(await api('images313',{stamp:data.stamp,ids:[f[0]]}))[0])
  }
  return pictures.get(f[0])
 }
 async function draw(){
  const k=pick.value,f=files.get(k);active=k;el('fields313').replaceChildren();el('pic313').removeAttribute('src')
  if(!f)return say('沒有符合的卡牌')
  const old=original(k),v=pending.get(k)||get(f)||[]
  el('fields313').innerHTML='<label><b>欄位</b><b>原有資料</b><b>建議值（可修改）</b></label>'+labels.map((n,i)=>'<label>'+n+'<small>'+esc(old[i]??'—')+'</small><input class="'+(v[i]&&String(v[i])!==String(old[i])?'diff':'')+'" value="'+esc(v[i]??'')+'" placeholder="保留"></label>').join('')
  const uri=await preview(f);if(active===k)el('pic313').src=uri
 }
 const fail=e=>say(e.message)
 state.onchange=()=>{filter(el('find313').value);draw().catch(fail)}
 el('pic313').onerror=()=>{console.warn('缺圖',active);el('pic313').removeAttribute('src')}
 pick.onchange=()=>draw().catch(fail)
 el('find313').oninput=e=>filter(e.target.value)
 el('find313').onchange=()=>draw().catch(fail)
 const end=()=>{stop=true;worker?.close()};dlg.addEventListener('close',end,{once:true})
 function count(){
  const b=root.querySelector('[data-a=save]');b.textContent='儲存至圖鑑（'+pending.size+'）'
  b.disabled=!pending.size
 }
 function advance(){
  const next=pick.options[pick.selectedIndex+1]?.value
  filter(el('find313').value)
  if(next&&[...pick.options].some(o=>o.value===next))pick.value=next
  else if([...pick.options].some(o=>o.value===active))pick.value=active
  return draw()
 }
 count()
 root.onclick=async ev=>{
  const act=ev.target.dataset.a
  if(!act)return
  if(act==='stop'){stop=true;return}
  if(busy)return
  busy=true;ev.target.disabled=true
  try{
   const k=active,f=files.get(k)
   if(act==='skip'){
    if(pick.selectedIndex+1===pick.options.length)return say('已是最後一張')
    return await advance()
   }
   if(act==='remove'){pending.delete(k);count();say('已移出清單');return await advance()}
   if(act==='batch'){
    let added=0
    for(const file of list){
     if(status(file)!=='素質相符')continue
     const id=file[0],old=original(id),raw=get(file),v=Array(12).fill('')
     for(const j of [9,10])if(!old[j]&&raw[j]&&Object.hasOwn(data.dict,raw[j]))v[j]=raw[j]
     if(v.some(Boolean)){pending.set(id,v);added++}
    }
    count();state.value='全部';say('加入 '+added+' 張，只補空白的小招與大招名稱。請核對後再儲存。');return await advance()
   }
   if(act==='export'){
    const a=document.createElement('a');a.download='MDGC-313.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(list.map(f=>[f[0],original(f[0]),get(f)]))]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return
   }
   if(act==='restore'){
    const old=JSON.parse(localStorage.getItem('before313')||'[]')
    for(const [id,v] of old)if(entries.has(id))pending.set(id,v)
    count();filter(el('find313').value);say('已載入可還原的非空欄位，請先核對');return await draw()
   }
   if(act==='save'){
    if(!pending.size||!confirm('確認更新 '+pending.size+' 張卡牌？'))return
    localStorage.setItem('before313',JSON.stringify([...pending.keys()].map(id=>[id,original(id)])))
    const rows=[...pending].map(([id,v])=>[entries.get(id)[0],id,v.slice(0,9),v.slice(9)])
    const r=await api('save313',{stamp:data.stamp,rev:data.rev,rows})
    const fresh=await rpc21('read21',token)
    if(fresh.rev!==r.rev)throw Error('版號已變動，請重新讀取')
    load21(fresh);dlg.close();if(page===2)dex();else enter21(2);return
   }
   if(['add','one','ai'].includes(act)&&(!f||pick.value!==k))throw Error('請先選擇卡牌')
   if(act==='add'){
    const v=Array.from(root.querySelectorAll('#fields313 input'),x=>clean(x.value))
    const unknown=v.slice(9).filter(m=>m&&!Object.hasOwn(data.dict,m))
    if(unknown.length)throw Error('招式待核對，請修正或留白：'+unknown.join('、'))
    pending.set(k,v);count();say('已加入 #'+k);return await advance()
   }
   stop=false
   const mode=act==='resume'?resume:act
   const todo=['one','ai'].includes(mode)?[f]:list.filter(a=>!get(a)&&(mode==='all'||need(original(a[0]))))
   const progress=el('progress313');progress.max=todo.length||1;progress.value=0
   for(let i=0;i<todo.length&&!stop&&root.isConnected;i+=3){
    const batch=todo.slice(i,i+3)
    const uris=act==='ai'?[]:await api('images313',{stamp:data.stamp,ids:batch.map(a=>a[0])})
    for(const [j,file] of batch.entries()){
     if(stop||!root.isConnected)break
     say('辨識中 '+(i+j+1)+' / '+todo.length+' · #'+file[0])
     const values=act==='ai'?JSON.parse((await api('ai313',{stamp:data.stamp,ids:[file[0]]}))[0]):await decode(uris[j],worker||(worker=engine()))
     const raw=values.map(clean)
     if(mode==='missing'){const old=original(file[0]);raw.forEach((x,j)=>{if(!missing(old,j))raw[j]=''})}
     localStorage.setItem(cacheKey(file),JSON.stringify(raw));cache.set(file[0],raw);progress.value++
    }
   }
   resume=mode;root.querySelector('[data-a=resume]').hidden=!stop||!['all','missing'].includes(mode)
   filter(el('find313').value)
   if([...pick.options].some(o=>o.value===k))pick.value=k
   say((stop?'已暫停':'辨識完成')+' · '+progress.value+' 張，請逐張核對');await draw()
  }catch(e){fail(e)}finally{busy=false;ev.target.disabled=false}
 }
 if(requested==='!unscanned'){
  filter('');state.value='尚未辨識';requested=''
 }
 filter(requested)
 if(requested&&pick.value!==key(requested)){pick.selectedIndex=-1;say('沒有唯一配對的卡圖，請先檢查圖片管理。');return}
 await draw()
}

// Existing OCR worker and icon dictionary, reused by the new review interface.
export function createLegacyRecognizer(){
 let worker;
 return {async recognize(uri){return decode(uri,worker||(worker=engine()));},close(){worker?.close();worker=null;}};
}
