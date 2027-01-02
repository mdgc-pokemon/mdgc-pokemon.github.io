import {radial} from './palette3213.js?v=3214'
import icons from './types320.js?v=3215'
import {clampTransform,thirdMove,validateCard} from './core.js?v=3213'
export const typeNames=Object.keys(icons)
export const nameColors={basic:'#ffffff',enhanced:'#ffffff',rare:'#ffff32',rareEnhanced:'#ffff32',origin:'#ffff32',original:'#ff635e'}
export function cardTypes(d){
 const types=[...new Set([d.type1,d.type2].map(t=>t?.trim()).filter(t=>t&&t!=='無'))]
 for(const t of types)if(!Object.hasOwn(icons,t))throw Error('無對應屬性圖示：'+t)
 return types
}
export function ready(d){
 validateCard(d)
 if(!cardTypes(d).length)throw Error('請選擇屬性')
 if(!d.art)throw Error('請先上傳角色圖片')
 if(!d.smallMove.trim()||!d.bigMove.trim()||!d.smallDamage.trim()||!+d.bigDamage||!+d.bigCost)throw Error('請補齊兩招的名稱、傷害與大招能量')
 if(thirdMove(d)&&(!d.optionalMove.trim()||!+d.optionalCost||!+d.optionalDamage))throw Error('請補齊第三招，或清空第三招欄位')
 return d
}
const cache=new Map()
async function decode(src){
 if(!src)return null
 if(!/^data:image\/(png|webp|jpeg);base64,/i.test(src))throw Error('不支援的圖片')
 if(!cache.has(src)){
  const img=new Image()
  img.src=src
  cache.set(src,img.decode().then(()=>img).catch(()=>{cache.delete(src);throw Error('圖片解碼失敗，請更換素材')}))
  if(cache.size>6)cache.delete(cache.keys().next().value)
 }
 return cache.get(src)
}
const centers=new WeakMap()
// Measure once on a small copy. Always draw from the original resolution.
function visibleCenter(art){
 if(centers.has(art))return centers.get(art)
 let center=[.5,.5]
 try{
  const probe=document.createElement('canvas')
  const ratio=Math.min(1,512/Math.max(art.width,art.height))
  const w=probe.width=Math.max(1,Math.round(art.width*ratio))
  const h=probe.height=Math.max(1,Math.round(art.height*ratio))
  const ctx=probe.getContext('2d')
  ctx.drawImage(art,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  let left=w,top=h,right=-1,bottom=-1
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(pixels[(y*w+x)*4+3]<16)continue
   left=Math.min(left,x);right=Math.max(right,x)
   top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(right>=left)center=[(left+right+1)/(2*w),(top+bottom+1)/(2*h)]
 }catch{ /* Restricted preview images use the full image midpoint. */ }
 centers.set(art,center)
 return center
}
function frame(c){
 const g=c.createLinearGradient(0,0,0,390)
 ;['#fff2ba','#ae7836','#f5db95','#95652b','#e7c076'].forEach((v,i)=>g.addColorStop(i/4,v))
 c.fillStyle=g;c.beginPath();c.rect(0,0,270,390);c.rect(6,6,258,329);c.rect(6,339,258,45);c.fill('evenodd')
 c.fillStyle='#34241a';c.beginPath();c.rect(6,6,258,329);c.rect(8,8,254,325);c.fill('evenodd')
 for(const x of [6,264])for(const y of [339,384]){
  c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+(x===6?13:-13),y);c.lineTo(x,y+(y===339?13:-13));c.fill()
 }
}
export async function drawCard(d,canvas,width=540,load=decode,previewArt=null){
 const [decoded,border,...badges]=await Promise.all([d.art,d.border,...cardTypes(d).map(t=>d.localTypes?.[t]||icons[t])].map(src=>src?load(src):null))
 const art=previewArt||decoded
 canvas.width=width;canvas.height=width*13/9
 const c=canvas.getContext('2d'),t=clampTransform(d.transform),three=thirdMove(d)
 const colorHeight=three?222:246
 const mega=radial(d.template)
 c.scale(width/270,width/270);c.imageSmoothingQuality="high"
 c.fillStyle='#fff';c.fillRect(0,0,270,390)
 if(mega){
  const height=d.template==='rare'?390*3/5:390,cy=height/2
  const bg=c.createRadialGradient(135,cy,0,135,cy,Math.hypot(135,cy))
  bg.addColorStop(0,'#ffffff');bg.addColorStop(.12,'#ffffff');bg.addColorStop(1,d.template==='enhanced'&&d.type1==='一般'&&d.colorMode==='auto'?'#DCDCDC':d.color)
  c.fillStyle=bg;c.fillRect(0,0,270,height)
 }else{
  c.fillStyle=d.color;c.fillRect(0,0,270,colorHeight)
 }
 const bottom=three?218:d.template==='rare'?230:238
 if(art){
  c.save();c.beginPath();c.rect(9,9,252,bottom);c.clip()
  const basic=d.template==='basic'
  const [cx,cy]=basic?visibleCenter(art):[.5,.5]
  const anchorY=basic?colorHeight/2:bottom/2-1
  c.translate(135+t.x*2.7,anchorY+t.y*3.9);c.rotate(t.rotation*Math.PI/180)
  c.filter='brightness('+t.brightness+'%) contrast('+t.contrast+'%)'
  const scale=Math.min(235/art.width,(bottom-31)/art.height)*t.scale
  c.drawImage(art,-art.width*scale*cx,-art.height*scale*cy,art.width*scale,art.height*scale);c.restore()
 }
 badges.forEach((img,i)=>c.drawImage(img,252-44*(badges.length-i),bottom-42,42,42))
 c.fillStyle='#11151b';c.font='600 19px "Noto Sans CJK TC", "Microsoft JhengHei", "PingFang TC", sans-serif';c.textAlign='left'
 const lines=[['HP',d.hp],[d.smallMove,d.smallDamage],[d.bigMove,d.bigDamage,d.bigCost]]
 if(three)lines.push([d.optionalMove,d.optionalDamage,d.optionalCost])
 lines.forEach(([label,value,cost],i)=>{
  const y=319-(lines.length-1-i)*24
  c.fillText(label||'',23,y,105);c.fillText(value||'',137,y,48)
  if(+cost){
   c.textAlign='right';c.fillText(cost,229,y,35);c.textAlign='left'
   c.beginPath();for(const [x,dy] of [[247,-19],[234,-6],[240,-6],[236,3],[251,-11],[244,-11]])c.lineTo(x,y+dy)
   c.closePath();c.fill()
  }
 })
 if(!border){
 const band=c.createLinearGradient(0,338,0,385)
 band.addColorStop(0,'#4c2818');band.addColorStop(.55,'#81492d');band.addColorStop(1,'#59331e')
 c.fillStyle=band;c.fillRect(6,339,258,45)
 }
 c.fillStyle=nameColors[d.template];c.textAlign='center';c.textBaseline='middle';c.font='bold 25px "Noto Sans CJK TC", "Microsoft JhengHei", "PingFang TC", sans-serif'
 if(border){c.strokeStyle='#392316';c.lineWidth=2;c.strokeText(d.name,135,362,233)}
 c.fillText(d.name,135,362,233)
 if(border)c.drawImage(border,0,0,270,390)
 else{
  frame(c)
  for(const x of [7,263]){
   c.beginPath();c.arc(x,7,19,0,Math.PI*2);c.strokeStyle='#452d20';c.lineWidth=5;c.stroke()
   c.strokeStyle='#ebc780';c.lineWidth=2;c.stroke()
  }
 }
}
