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
 canvas.width=600;canvas.height=900;ctx.fillStyle='white';ctx.fillRect(0,0,600,900);ctx.drawImage(im,0,0,600,900)
 function crop(x,y,w,h,invert=false){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d');g.filter=invert?'grayscale(1) invert(1) contrast(300%)':'grayscale(1) contrast(240%)'
  g.drawImage(canvas,x,y,w,h,0,0,w,h)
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
 const types=await iconTypes(ctx,lines.length-i>=4?545:592)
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
 pop('智慧圖鑑','<div id="scan313">正在核對版本及卡圖索引…</div>')
 const root=dlg.querySelector('#scan313'),data=await api('list313')
 if(!root.isConnected)return
 const entries=new Map(data.rows.map((r,i)=>[key(r[0]),[i+1,r]])),files=new Map(data.files.map(r=>[r[0],r]))
 const list=data.files.filter(([k,id])=>id!=='dup'&&entries.has(k)),cacheKey=f=>'ocr313:'+f[1]+':'+f[3]
 const get=f=>JSON.parse(localStorage.getItem(cacheKey(f))||'null')
 const original=k=>{const row=entries.get(k)[1];return [...Array.from({length:9},(_,i)=>row[i+1]??''),...[0,2,4].map(i=>data.moves[k]?.[i]||'')]}
 let worker,busy=false,stop=false,active=null
 const pending=new Map(),pictures=new Map(),el=id=>root.querySelector('#'+id)
 root.innerHTML=`<style>#scan313{max-height:74vh;overflow:auto;padding:10px}#scan313 .bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#fields313 label{display:grid;align-items:center;grid-template-columns:1fr 1fr 1.2fr;gap:6px;margin:5px 0}#fields313 input{min-width:0;width:100%}#fields313 small{overflow-wrap:anywhere}#fields313 .diff{color:#b65309}#scan313 progress{width:100%}</style>
 <b>卡圖 ${list.length} 張 · 重複或未配對 ${data.files.length-list.length} 張</b>
 <div class="bar"><input id="find313" placeholder="編號或名稱"><select id="pick313" style="max-width:100%"></select></div>
 <div class="bar"><button data-a="one">辨識這張</button><button data-a="all">全庫增量辨識</button><button data-a="missing">補缺漏</button><button data-a="stop">暫停</button>${data.ai?'<button data-a="ai">Gemini 複核</button>':''}</div>
 <progress id="progress313" value="0"></progress><p role="status" id="note313">辨識只建立建議，請比對圖片後加入更新清單。空白保留原值。</p>
 <div style="display:flex;gap:14px;flex-wrap:wrap"><img id="pic313" alt="卡圖預覽" style="background:white;width:min(222px,90%);object-fit:contain;align-self:start"><div id="fields313" style="flex:1;min-width:min(290px,100%)"></div></div>
 <div class="bar"><button data-a="add">核對並加入</button><button data-a="save" class="primary">更新 0 張</button><button data-a="export">匯出比對紀錄</button><button data-a="restore">載入上次更新前資料</button></div>`
 const pick=el('pick313'),say=s=>el('note313').textContent=s
 function filter(q){
  q=key(q)
  pick.replaceChildren(...list.filter(([k])=>!q||k.includes(q)||String(entries.get(k)[1][1]).includes(q)).map(f=>new Option((get(f)?'✓ ':'')+f[0]+' '+(entries.get(f[0])[1][1]||'待補全'),f[0])))
  if(files.has(q)&&entries.has(q))pick.value=q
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
  if(!f)return
  const old=original(k),v=pending.get(k)||get(f)||[]
  el('fields313').innerHTML=labels.map((n,i)=>'<label>'+n+'<small>'+esc(old[i]||'—')+'</small><input class="'+(v[i]&&String(v[i])!==String(old[i])?'diff':'')+'" value="'+esc(v[i]??'')+'" placeholder="保留"></label>').join('')
  const uri=await preview(f);if(active===k)el('pic313').src=uri
 }
 const fail=e=>say(e.message)
 pick.onchange=()=>draw().catch(fail)
 el('find313').oninput=e=>filter(e.target.value)
 el('find313').onchange=()=>draw().catch(fail)
 const end=()=>{stop=true;worker?.close()};dlg.addEventListener('close',end,{once:true})
 function count(){root.querySelector('[data-a=save]').textContent='更新 '+pending.size+' 張'}
 root.onclick=async ev=>{
  const act=ev.target.dataset.a
  if(!act)return
  if(act==='stop'){stop=true;return}
  if(busy)return
  busy=true;ev.target.disabled=true
  try{
   const k=active,f=files.get(k)
   if(act==='export'){
    const a=document.createElement('a');a.download='MDGC-313.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(list.map(f=>[f[0],original(f[0]),get(f)]))]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return
   }
   if(act==='restore'){
    const old=JSON.parse(localStorage.getItem('before313')||'[]')
    for(const [id,v] of old)if(entries.has(id))pending.set(id,v)
    count();say('已載入可還原的非空欄位，請先核對');return await draw()
   }
   if(act==='save'){
    if(!pending.size||!confirm('確認更新 '+pending.size+' 張卡牌？'))return
    localStorage.setItem('before313',JSON.stringify([...pending.keys()].map(id=>[id,original(id)])))
    const rows=[...pending].map(([id,v])=>[entries.get(id)[0],id,v.slice(0,9),v.slice(9)])
    const r=await api('save313',{stamp:data.stamp,rev:data.rev,rows})
    const fresh=await api('read21')
    if(fresh.rev!==r.rev)throw Error('版號已變動，請重新讀取')
    load21(fresh);dlg.close();enter21(2);return
   }
   if(!f||pick.value!==k)throw Error('請先選擇卡牌')
   if(act==='add'){
    const v=Array.from(root.querySelectorAll('#fields313 input'),x=>clean(x.value))
    const unknown=v.slice(9).filter(m=>m&&!Object.hasOwn(data.dict,m))
    if(unknown.length)throw Error('招式待核對，請修正或留白：'+unknown.join('、'))
    pending.set(k,v);count();say('已加入 #'+k);return
   }
   stop=false
   const todo=['one','ai'].includes(act)?[f]:list.filter(a=>!get(a)&&(act==='all'||!entries.get(a[0])[1][2]))
   const progress=el('progress313');progress.max=todo.length||1;progress.value=0
   for(let i=0;i<todo.length&&!stop&&root.isConnected;i+=3){
    const batch=todo.slice(i,i+3)
    const uris=act==='ai'?[]:await api('images313',{stamp:data.stamp,ids:batch.map(a=>a[0])})
    for(const [j,file] of batch.entries()){
     if(stop||!root.isConnected)break
     say('辨識中 '+(i+j+1)+' / '+todo.length+' · #'+file[0])
     const values=act==='ai'?JSON.parse((await api('ai313',{stamp:data.stamp,ids:[file[0]]}))[0]):await decode(uris[j],worker||(worker=engine()))
     localStorage.setItem(cacheKey(file),JSON.stringify(values.map(clean)));progress.value++
    }
   }
   say((stop?'已暫停':'辨識完成')+' · '+progress.value+' 張，請逐張核對');await draw()
  }catch(e){fail(e)}finally{busy=false;ev.target.disabled=false}
 }
 filter(requested);await draw()
}
