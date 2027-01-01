// Only the original-art column is eligible. Never use a finished card as its own artwork.
export async function resolveOriginal(id,links,key,lookup){
 const row=links.get(key(id))
 const linked=row&&key(row[0])===key(id)?row[6]:null
 const file=linked||(await lookup(id))?.orig?.[0]
 if(file==='dup')throw Error('原圖編號重複，請先在圖鑑管理確認關聯。')
 if(!file||!/^[-\w]{12,}$/.test(file))throw Error('此編號尚未配對原圖，可先上傳角色圖片。')
 return file
}
export async function readOriginal(urls,signal){
 for(const url of urls){
  if(signal.aborted)throw Error('已取消')
  const request=new AbortController(),cancel=()=>request.abort()
  signal.addEventListener('abort',cancel,{once:true})
  const timer=setTimeout(cancel,7000)
  try{
   const response=await fetch(url,{signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!response.ok)continue
   const blob=await response.blob()
   if(!/^image\/(png|jpeg|webp)$/i.test(blob.type)||blob.size>8388608)continue
   const uri=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)
   })
   const img=new Image();img.src=uri;await img.decode()
   return {uri}
  }catch{}finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
 }
 // A cross-origin image can still be displayed, but never pass it to an export canvas.
 for(const url of urls){
  if(signal.aborted)throw Error('已取消')
  const image=new Image()
  image.referrerPolicy='no-referrer'
  const cancel=()=>image.removeAttribute('src')
  const timer=setTimeout(cancel,7000)
  signal.addEventListener('abort',cancel,{once:true})
  try{image.src=url;await image.decode();return {image}}
  catch{}finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
 }
 throw Error('原圖讀取失敗，請重試、檢查 Drive 權限或自行上傳。')
}
