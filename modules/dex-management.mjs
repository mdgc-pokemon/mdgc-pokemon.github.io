// Sheet row offsets include empty rows. Never derive a write position from the filtered view.
export function locate(rows,k,key){
 const hits=rows.flatMap((r,i)=>k&&key(r[0])===k?[i+1]:[])
 if(hits.length>1)throw Error('編號重複，請先核對試算表 #'+k)
 return hits[0]||0
}
export function plan(data,entries,key){
 const {寶可夢圖鑑:rows,圖鑑_圖片索引:links}=data.rows
 const changes={寶可夢圖鑑:[],圖鑑_圖片索引:[],moves314:[]}
 const used=new Set()
 let n=rows.length,m=links.length,overwrite=false
 for(const {source,fields,names,pair,confirmed} of entries){
  const id=fields[0],k=key(id),old=key(source)
  if(!k||used.has(k)||old&&used.has(old)||entries.length>1&&k!==old)throw Error('請單獨處理編號異動')
  used.add(k)
  const from=locate(rows,old,key),to=locate(rows,k,key),a=locate(links,old,key),b=locate(links,k,key)
  if(old&&!from)throw Error('原編號已不存在，請重新讀取')
  if(to&&to!==from){
   if(!confirmed)throw Error('必須確認覆蓋 #'+id)
   overwrite=true
   if(from){changes.寶可夢圖鑑.push([from,[]]);changes.moves314.push([from,old,['','','']])}
  }
  const at=to||from||++n
  changes.寶可夢圖鑑.push([at,fields])
  changes.moves314.push([at,to?k:old,names])
  if(a&&b&&a!==b)changes.圖鑑_圖片索引.push([a,[]])
  const row=Array.from({length:8},(_,i)=>(pair||links[(b||a)-1])?.[i]??'')
  row[0]=id;row[1]=fields[1]
  changes.圖鑑_圖片索引.push([b||a||++m,row])
 }
 return {changes,overwrite}
}
export function verify(data,entries,key){
 for(const {source,fields,names} of entries){
  const k=key(fields[0]),rows=data.rows.寶可夢圖鑑,r=rows[locate(rows,k,key)-1]
  if(!r||fields.some((v,i)=>String(v)!==String(r[i]??''))||
    names.some((v,i)=>v!==(data.moves313?.[k]?.[2*i]||''))||
    key(source)!==k&&locate(rows,key(source),key))throw Error('資料庫回讀不符，請先重新核對 #'+k)
 }
}
export function suggestions(values,types){
 const labels=['名稱','HP','主屬性','副屬性','小招傷害','大招傷害','大招需能','潛能傷害','潛能需能','小招','大招','潛能']
 return values.flatMap((value,i)=>{
  const text=String(value??'').trim(),field='nhtusdcok'[i]
  if(!text||i>=12)return []
  if([2,3].includes(i)&&!types.includes(text))return []
  if([1,4,5,6,7,8].includes(i)&&!/^\d{1,4}$/.test(text))return []
  return [{i,field,label:labels[i],text}]
 })
}
