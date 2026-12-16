'use strict'
const fs = require('node:fs'), path = require('node:path')
const {spawnSync} = require('node:child_process')
const ff = process.env.FFMPEG_PATH || 'ffmpeg'
const fp = process.env.FFPROBE_PATH || 'ffprobe'
function requireValue(ok, msg) { if (!ok) throw Error(msg) }
function exec(file, args, input) {
  const r=spawnSync(file,args,{input,windowsHide:true,maxBuffer:512*1024*1024})
  if (r.error || r.status!==0) throw Error(String(r.error||r.stderr).slice(-2200))
  return r
}
const ffmpeg = (args, input)=>exec(ff,['-nostdin','-hide_banner','-nostats',...args],input)
const probe = file=>JSON.parse(exec(fp,['-v','error','-show_entries',
 'stream=codec_type,width,height,r_frame_rate,avg_frame_rate,codec_name,duration,nb_frames,sample_rate,channels,color_space:format=duration,size','-of','json',file]).stdout)
function fileName(name) {
  requireValue(typeof name==='string' && /^[a-zA-Z0-9_-]+$/.test(name),'名称限英文、数字、- 和 _')
  return name
}
function readPlan() {
 const p=JSON.parse(fs.readFileSync('plan.json','utf8').replace(/^\uFEFF/,''))
 const {width:w,height:h,fps,duration:d,beats,shots,cues=[],audio={},clips=[]}=p
 requireValue([w,h].every(x=>Number.isInteger(x)&&x>=240&&x%2===0)&&Number.isInteger(fps)&&fps>0&&fps<=120&&Number.isFinite(d)&&d>0,'检查画幅（偶数）、帧率、时长')
 p.frames=Math.round(fps*d)
 requireValue(p.frames>0 && Math.abs(p.frames-fps*d)<1e-5,'片长必须落在整帧，调整 duration 或 fps')
 const valid=t=>Number.isFinite(t)&&t>=0&&t<d
 for(const [key,t] of Object.entries(beats))requireValue(valid(t),'事件超出时间线 '+key)
 const when=k=>typeof k==='string'?beats[k]:k
 requireValue(shots.length && when(shots[0].at)===0,'第一镜从 0 开始')
 for(let i=0;i<shots.length;i++) {
  let s=shots[i]; fileName(s.id)
  s.at=when(s.at)
  s.end=when(shots[i+1]?.at??d)
  s.blend=i&&s.transition?Number(s.blend??.48):0
  requireValue(valid(s.at)&&s.end>s.at&&s.blend>=0&&s.blend/2<s.end-s.at &&
   (!i||s.blend/2+shots[i-1].blend/2<s.at-shots[i-1].at),'镜头切点或转场过密 '+s.id)
 }
 let end=0
 for (const row of cues) {
  const [a,b,line]=row
  requireValue(valid(a)&&a>=end&&Number.isFinite(b)&&b>a&&b<=d&&typeof line==='string'&&line.trim()&&!/[\r\n]/.test(line),'字幕时段重复、越界或文本有误 '+JSON.stringify(row))
  end=b
 }
 for(const [key] of Object.entries(audio.effects||{}))requireValue(valid(beats[key]),'音效缺少事件 '+key)
 requireValue(new Set(clips.map(x=>fileName(x.id))).size===clips.length,'录屏片段重名')
 p.clips=clips; p.cues=cues; p.audio=audio
 return p
}
function subtitleText(p) {
 const clock=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
 return p.cues.map(([a,b,line],i)=>[i+1,clock(a)+' --> '+clock(b),line].join('\n')).join('\n\n')
}
function writeSubs(p) {
 fs.writeFileSync('build/captions.srt',subtitleText(p))
}
function loud(args,input) {
 const r=ffmpeg([...args,'-vn','-af','loudnorm=I=-16:TP=-2:LRA=10:print_format=json','-f','null','-'], input)
 const s=r.stderr.toString()
 const x=JSON.parse(s.slice(s.lastIndexOf('{'),s.lastIndexOf('}')+1))
 return {lufs:+x.input_i,peak:+x.input_tp}
}
module.exports={fs,path,ff,fp,ffmpeg,exec,probe,fileName,requireValue,readPlan,writeSubs,subtitleText,loud}
