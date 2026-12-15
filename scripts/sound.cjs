'use strict'
const studio=require('./instruments.cjs'), effects=require('./effects.cjs')
const {fs,path,ffmpeg,requireValue:expect,loud}=require('./common.cjs')
const {rate,smooth}=studio, pcm=['-f','f32le','-ar',String(rate),'-ac','2']
const bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength)
function mix(p){
 const {duration:d,audio:a,beats}=p,n=Math.round(d*rate)
 const decode=file=>{
  const b=ffmpeg(['-v','error','-i',path.resolve(file),'-vn','-t',String(d),...pcm,'pipe:1']).stdout
  return new Float32Array(b.buffer,b.byteOffset,b.length/4)
 }
 const save=(name,track)=>ffmpeg(['-v','error','-y',...pcm,'-i','pipe:0','-c:a','pcm_s24le','build/'+name+'.wav'],bytes(track))
 const seed=a.seed??239
 const voice=a.voice?decode(a.voice):null
 const from=a.voiceFrom??0, to=a.voiceTo??d
 expect(from>=0&&to>from&&to<=d,'旁白入出点应在片长内')
 const fx=effects(d,seed+1)
 const sfx={click:()=>fx.click(when,497,.13,pan),paper:()=>fx.stamp(when,.113),
  pop:()=>fx.bubble(when,74,.094,pan),ding:()=>{fx.ping(when,74,.072,pan);fx.ping(when+.124,81,.05,pan)},
  sweep:()=>fx.air(when-.19,.38,.13,pan),cheer:()=>fx.flecks(when,.12,pan)}
 let when,pan
 for(const [id,value] of Object.entries(a.effects||{})){
  when=beats[id];pan=Array.isArray(value)?value[1]??0:0
  const type=Array.isArray(value)?value[0]:value
  expect(Object.hasOwn(sfx,type)&&Math.abs(pan)<=1,'检查音效名和声像 '+id)
  sfx[type]()
 }
 const sounds=fx.room(.39)
 let music
 if(a.music)music=decode(a.music)
 else if(a.compose){
  const instruments=studio(seed,d)
  require(path.resolve('score.cjs'))(instruments,p)
  music=instruments.room(.4)
 }
 const result=new Float32Array(n*2)
 const gain=db=>Math.pow(10,db/20)
 const quiet=a.quietAt?beats[a.quietAt]:d
 expect(Number.isFinite(quiet),'quietAt 应为已定义事件')
 let envelope=0,volume=0
 for(let i=0;i<n;i++){
  const t=i/rate
  const fade=smooth((t-from)/(a.fadeIn??.012))*smooth((to-t)/(a.fadeOut??.04))
  const x=((voice?.[i*2+2880])||0)*fade
  volume+=.001*(x*x-volume)
  const desired=smooth(30*Math.sqrt(volume))
  envelope+=(desired-envelope)*(desired>envelope?.0007:.000085)
  const mGain=gain((a.musicDb??(voice?-18:-6))+(a.duckDb??-3)*envelope)*smooth(t/.09)*smooth((d-t)/Math.min(.97,d*.23))
  const fGain=gain(a.fxDb??0)*smooth((quiet-t)/.18)
  for(const k of [2*i,2*i+1]){
   const v=(voice?.[k]??0)*fade*gain(a.voiceDb??0)
   result[k]=v+(music?.[k]??0)*mGain+sounds[k]*fGain
  }
 }
 const level=loud([...pcm,'-i','pipe:0'],bytes(result))
 expect(Number.isFinite(level.lufs),'没有可用声音，请检查音频配置；有意无声时设置 silent')
 const boost=gain((a.target??-16)-level.lufs)
 const roof=gain(-2.3), soft=roof*.87
 for(let i=0;i<result.length;i++){
  const x=result[i]*boost,m=Math.abs(x)
  result[i]=m<=soft?x:Math.sign(x)*(soft+(roof-soft)*Math.tanh((m-soft)/(roof-soft)))
 }
 save('mix',result)
 console.log('build/mix.wav',loud(['-i','build/mix.wav']))
}
module.exports=mix
