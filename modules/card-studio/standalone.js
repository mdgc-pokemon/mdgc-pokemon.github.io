import {openCardStudio} from './index.js?v=3217'

// Copy only fields used for card composition. No management or recognition APIs.
export function studioRecords(rows=[],moves={},normalize=String){
 return rows.filter(r=>Array.isArray(r)&&String(r[0]??'').trim()).map(row=>{
  const [raw,name,hp,type1,type2,smallDamage,bigDamage,bigCost,optionalDamage,optionalCost]=row
  const id=String(raw).normalize('NFKC').trim()
  const [smallMove,,bigMove,,optionalMove]=moves?.[normalize(id)]||[]
  return {id,name,hp,type1,type2,smallDamage,bigDamage,bigCost,optionalDamage,optionalCost,smallMove,bigMove,optionalMove}
 })
}

export async function launchStudio({scope,storage,records,originalURLs}){
 const dialog=document.createElement('dialog')
 dialog.id='cardStudio3211'
 dialog.setAttribute('aria-labelledby','studioTitle3211')
 dialog.style.cssText='width:min(960px,97vw);max-width:97vw;max-height:96dvh;padding:16px'
 const show=(_,body)=>{
  dialog.innerHTML='<div class="row between"><h2 id="studioTitle3211" style="margin:0">卡片製作與列印</h2><button type="button" class="link" aria-label="關閉卡片製作">✕</button></div>'+body
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  document.body.append(dialog)
  dialog.showModal()
 }
 try{await openCardStudio({scope,storage,records,originalURLs,dialog,show})}
 catch(error){dialog.remove();throw error}
}
