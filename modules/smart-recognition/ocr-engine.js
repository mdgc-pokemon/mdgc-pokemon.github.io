// Engine-neutral OCR cache and image preparation. No third-party model, paid API or live network is called by this module.
import {FIELDS,blank,normalized} from './missing-checker.js';
const allowed=new Set(FIELDS);
function canonical(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('INVALID_OCR_RESULT');const result={};for(const [k,v] of Object.entries(raw)){if(allowed.has(k)&&['string','number'].includes(typeof v)&&!blank(v)&&String(v).length<=128)result[k]=normalized(v);}return result;}
export function createOcrEngine({storage,engineVersion,loadImage,recognize}){
 if(!storage||!engineVersion||typeof loadImage!=='function'||typeof recognize!=='function')throw Error('INVALID_OCR_ENGINE');
 const flight=new Map();
 const keyOf=({cardImageId,assetStamp,contentVersion})=>{if(!cardImageId||!assetStamp||!contentVersion)throw Error('INVALID_ASSET_VERSION');return 'mdgc:ocr:315:'+JSON.stringify([engineVersion,cardImageId,contentVersion,assetStamp]);};
 function cached(key){try{const raw=storage.getItem(key);if(!raw)return null;const item=JSON.parse(raw);if(item.schema!==1||item.engineVersion!==engineVersion||!item.suggestions)return null;return canonical(item.suggestions);}catch{return null;}}
 return {async run(request){const key=keyOf(request);if(!request.force){const hit=cached(key);if(hit)return {id:request.id,assetStamp:request.assetStamp,suggestions:hit,cached:true};}
  if(!flight.has(key)){const task=(async()=>{const result=await loadImage(request);if(!result||result.cardImageId!==request.cardImageId||result.contentVersion!==request.contentVersion)throw Error('STALE_ASSET');const raw=canonical(await recognize(result.image,request));if(!Object.keys(raw).length)throw Error('OCR_EMPTY');try{storage.setItem(key,JSON.stringify({schema:1,engineVersion,suggestions:raw}));}catch{/* OCR remains usable if cache is unavailable */}return raw;})();flight.set(key,task);task.finally(()=>flight.delete(key)).catch(()=>{});}
  return {id:request.id,assetStamp:request.assetStamp,suggestions:structuredClone(await flight.get(key)),cached:false};},cached(request){return cached(keyOf(request));}};
}
// Canvas helper for a decoded image. Preserve aspect ratio and original transparency by compositing a fresh white canvas.
export function prepareWhiteCanvas(image,{maxDimension=1600,minDimension=900,createCanvas=()=>document.createElement('canvas')}={}){
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('INVALID_IMAGE');
 const longest=Math.max(w,h),scale=Math.min(maxDimension/longest,Math.max(1,minDimension/longest));
 const canvas=createCanvas();canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('CANVAS_UNAVAILABLE');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas;
}
