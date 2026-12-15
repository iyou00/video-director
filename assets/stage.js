(() => {
 'use strict'
 const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false})
 const small=document.createElement('canvas'),cache=new Map()
 let p,images
 async function load(src){
  const img=new Image()
  img.src=src
  try{await img.decode()}catch{throw Error('无法读取工程内图片 '+src)}
  return img
 }
 async function frame(id,seconds){
  const clip=p.media[id]
  if(!clip||!Number.isFinite(seconds))throw Error('录屏片段或取帧时间有误 '+id)
  const k=Math.max(0,Math.min(clip.frames-1,Math.round(seconds*clip.fps)))
  const src=clip.folder+'/'+k+'.png'
  if(!cache.has(src)){
   if(cache.size>=6)cache.delete(cache.keys().next().value)
   cache.set(src,await load(src))
  }
  return cache.get(src)
 }
 window.mount=async plan=>{
  p=window.plan=plan
  canvas.width=p.width;canvas.height=p.height
  for(const s of p.shots)if(typeof window.scenes[s.id]!=='function')throw Error('缺少绘制函数 '+s.id)
  images=Object.fromEntries(await Promise.all(Object.entries(p.images||{}).map(async ([id,src])=>[id,await load(src)])))
  await document.fonts.ready
 }
 async function paint(shot,t){
  const local=Math.max(0,t-shot.at)
  const args={g,t,local,shot,images,frame,p,b:p.beats}
  g.save()
  try{
   window.look.background(args)
   await window.scenes[shot.id](args)
  }finally{g.restore()}
 }
 window.snapshot=async ({t,size,type,clean})=>{
  const {width:w,height:h,shots}=p,style=window.look
  g.reset()
  g.imageSmoothingQuality='high'
  const i=shots.findLastIndex(s=>s.at-s.blend/2<=t),shot=shots[i]
  if(t<shot.at+shot.blend/2){
   const u=(t-shot.at)/shot.blend+.5
   await paint(shots[i-1],t)
   g.save()
   const mask=style.transition({g,shot,u,p,t})
   g.clip(mask.path)
   await paint(shot,t)
   g.restore()
   if(mask.edge)mask.edge(g)
  }else await paint(shot,t)
  const cue=!clean&&p.cues.find(([a,b])=>t>=a&&t<b)
  if(cue)style.caption({g,t,p,cue})
  let out=canvas
  if(size!==w){
   small.width=size;small.height=2*Math.round(size*h/w/2)
   const ctx=small.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(canvas,0,0,size,small.height)
   out=small
  }
  return out.toDataURL('image/'+type,.98).split(',')[1]
 }
})()
