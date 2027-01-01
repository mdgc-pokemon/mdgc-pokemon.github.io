// Dominant opaque background RGB from one single-type standard card per type.
export const samples=Object.freeze({
 一般:['052','#F2F2F2'],火:['004','#F8CBAD'],水:['007','#BDD7EE'],
 草:['114','#C5E0B4'],電:['025','#FFF2CC'],冰:['361','#B2ECE9'],
 格鬥:['056','#F0904E'],毒:['029','#F9E3FD'],地面:['027','#E09C72'],
 飛行:['821','#B7C3EB'],超能力:['063','#FAB4C5'],蟲:['010','#A8B820'],
 岩石:['185','#E1DFDB'],幽靈:['200','#C7A1E3'],龍:['147','#72AADC'],
 惡:['197','#767171'],鋼:['599','#66B7D0'],妖精:['035','#FBECFE']
})
export const typeColor=t=>Object.hasOwn(samples,t)?samples[t][1]:samples.一般[1]
export function applyPalette(d,mode){
 d.colorMode=mode
 if(mode!=='custom')d.color=typeColor(mode==='auto'?d.type1:mode)
 return d
}
export const radial=t=>['rare','enhanced','rareEnhanced','origin'].includes(t)
