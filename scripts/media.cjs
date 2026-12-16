'use strict'
const {fs,path,ffmpeg,probe,requireValue:expect,loud,subtitleText}=require('./common.cjs')
const hash=require('node:crypto').createHash
function extract(p) {
 const manifest={}
 for (const clip of p.clips) {
  const {id,file,from=0,duration,fps=p.fps,crop,masks=[]}=clip
  const source=path.resolve(file), stat=fs.statSync(source)
  const {streams,format}=probe(source), v=streams.find(s=>s.codec_type==='video')
  expect(v&&Number.isFinite(from)&&from>=0&&Number.isFinite(duration)&&duration>0&&Number.isInteger(fps)&&fps>0&&fps<=120,'检查录屏起止和帧率 '+id)
  expect(from+duration<=Number(format.duration)+1/fps,'录屏不足 '+id)
  function rect(a,w,h) {
   expect(a.length===4 && a.every(Number.isInteger)&&a[0]>=0&&a[1]>=0&&a[2]>0&&a[3]>0&&a[0]+a[2]<=w&&a[1]+a[3]<=h,'矩形超出像素边界 '+id+' '+a)
  }
  const xywh=crop||[0,0,v.width,v.height]
  rect(xywh,v.width,v.height)
  const [x,y,w,h]=xywh
  const filters=['fps='+fps,'format=rgb24','crop='+[w,h,x,y].join(':')]
  for(const m of masks) {
    rect(m,w,h)
    filters.push('drawbox='+m.join(':')+':color=0xdce5f0:t=fill')
  }
  const frames=Math.max(1,Math.round(fps*duration))
  const key=hash('sha256').update(JSON.stringify([clip,source,stat.size,stat.mtimeMs,fps])).digest('hex').slice(0,14)
  const folder='build/frames/'+id+'-'+key
  fs.mkdirSync(folder,{recursive:true})
  const intact=()=>Array.from({length:frames},(_,i)=>folder+'/'+i+'.png').every(f=>fs.existsSync(f)&&fs.statSync(f).size>0)
  if(!intact()) ffmpeg(['-v','error','-y','-ss',String(from),'-i',source,'-an','-vf',filters.join(','),'-frames:v',String(frames),'-compression_level','2','-start_number','0',folder+'/%d.png'])
  expect(intact(),'未得到全部帧，请检查录屏末尾的时长 '+id)
  manifest[id]={folder,frames,fps,w,h}
 }
 return manifest
}
function sheet(file,name,count=12,columns=3,width=480) {
 const {format}=probe(file)
 const rate=count/Number(format.duration)
 const filter='fps='+rate+',scale='+width+':-2:flags=lanczos,tile='+columns+'x'+Math.ceil(count/columns)+':padding=4:color=0xcbd5e1'
 ffmpeg(['-v','error','-y','-i',file,'-vf',filter,'-frames:v','1','-q:v','2',name])
}
function matchVoice(file,p) {
 const a=p.audio
 const sr=12000
 const samples=source=>{
  const raw=ffmpeg(['-v','error','-i',path.resolve(source),'-vn','-ac','1','-ar',String(sr),'-t',String(p.duration),'-f','f32le','pipe:1']).stdout
  return new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
 }
 const ref=samples(a.voice), mix=samples(file)
 return p.cues.map(([from,to,text])=>{
  const lo=Math.round(Math.max(a.voiceFrom??0,from)*sr)
  const hi=Math.min(Math.round(Math.min(a.voiceTo??p.duration,to)*sr),ref.length,mix.length)
  if(hi-lo<sr*.1)return {text,skip:true}
  let best=-1,lag=null
  for(let j=-36;j<=36;j++){
   let both=0,left=0,right=0
   for(let i=lo;i<hi;i+=2){
    const x=ref[i],y=mix[i+j]||0
    both+=x*y;left+=x*x;right+=y*y
   }
   const score=both/Math.sqrt(left*right||1)
   if(score>best){best=score;lag=j}
  }
  return {text,offsetMs:Math.round(10000*lag/sr)/10,correlation:+best.toFixed(3),review:best<.7||Math.abs(lag)>6}
 })
}
function verify(file,p,clean=false) {
 const info=probe(file)
 const v=info.streams.find(x=>x.codec_type==='video')
 const a=info.streams.find(x=>x.codec_type==='audio')
 const tag='build/'+path.basename(file,path.extname(file))
 const warnings=[],errors=[]
 const filters='scale=192:108,blackdetect=d=0.03:pix_th=0.07,freezedetect=n=-54dB:d=0.65,format=gray'
 const r=ffmpeg(['-xerror','-i',file,'-map','0:v:0','-vf',filters,'-f','rawvideo','pipe:1',...(a?['-map','0:a:0','-f','null','-']:[])])
 const alerts=r.stderr.toString().split(/\r?\n/).filter(x=>/freeze_|black_start:/.test(x))
 const pixels=192*108, frames=r.stdout.length/pixels,blank=[],cuts=[]
 let stuck=0,run=0
 for(let k=0;k<frames;k++){
  let light=0,diff=0
  for(let i=k*pixels;i<(k+1)*pixels;i++){
   const n=r.stdout[i];light+=n
   if(k)diff+=Math.abs(n-r.stdout[i-pixels])
  }
  if(light/pixels>253.5||light/pixels<1.5)blank.push(k)
  if(diff/pixels>36)cuts.push(k)
  run=k&&diff===0?run+1:0;stuck=Math.max(run,stuck)
 }
 if(alerts.length||blank.length||stuck>=Math.ceil(p.fps*.4))warnings.push('复看静止、纯色帧和其上下文')
 if(v.width!==p.width||v.height!==p.height||frames!==p.frames||v.codec_name!=='h264'||v.avg_frame_rate!==p.fps+'/1')errors.push('画幅、编码、帧率或总帧数异常')
 if(clean){
  if(info.streams.length!==1||a)errors.push('纯视频应只有一条视频流')
  if(Math.abs(Number(v.duration)-p.duration)>1/p.fps)errors.push('纯视频时长异常')
  if(p.cues.length){
   const subs=file.slice(0,-path.extname(file).length)+'.srt'
   if(!fs.existsSync(subs))errors.push('缺少同名外挂字幕 '+subs)
   else if(fs.readFileSync(subs,'utf8').replace(/\r\n/g,'\n').trim()!==subtitleText(p).trim())errors.push('外挂字幕与时间线不一致')
  }
 }
 if(!clean&&!p.silent&&(!a||a.codec_name!=='aac'||a.channels!==2||Number(a.sample_rate)!==48000||Math.abs(+a.duration-p.duration)>1/p.fps))errors.push('检查声道、编码和时长')
 const level=a?loud(['-i',file]):null
 if(level&&(!Number.isFinite(level.lufs)||!Number.isFinite(level.peak)))errors.push('空音轨')
 if(level&&(Math.abs(level.lufs-(p.audio.target??-16))>1.2||level.peak> -1))warnings.push('复听并检查响度、峰值')
 const matching=a&&p.audio.voice&&p.cues.length?matchVoice(file,p):[]
 if(matching.some(x=>x.review))warnings.push('复听相关度偏低或有偏移的口播')
 const facts={info,frames,level,alerts,blank,stuck,cuts,matching,warnings,errors,clean}
 fs.writeFileSync(tag+'.qa.json',JSON.stringify(facts,null,2))
 sheet(file,tag+'.jpg',Math.min(48,Math.max(4,Math.ceil(p.duration))),4,384)
 console.log({frames,level,warnings,errors,review:tag+'.qa.json'})
 expect(!errors.length,errors.join(' / '))
}
module.exports={extract,sheet,verify}
