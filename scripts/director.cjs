#!/usr/bin/env node
'use strict'
const {fs,path,ff,fp,exec,ffmpeg,readPlan,fileName,writeSubs,probe,requireValue:expect}=require('./common.cjs')
const {extract,sheet,verify}=require('./media.cjs')
const mix=require('./sound.cjs')
const {spawn}=require('node:child_process'), os=require('node:os')
const styleRoot=path.join(__dirname,'..','assets','styles')
function browserTools(){
 const app=[process.env.CHROME_PATH,...[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean).flatMap(root=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(sub=>path.join(root,sub))),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(x=>x&&fs.existsSync(x))
 expect(app,'未找到 Chrome/Edge，指定 CHROME_PATH')
 const local=path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright-core')
 const deps=[process.env.PLAYWRIGHT_CORE_PATH,'playwright-core','playwright',local].filter(Boolean)
 let pkg
 for(const id of deps){try{pkg=require.resolve(id);break}catch{}}
 expect(pkg,'缺少 playwright-core，设置 PLAYWRIGHT_CORE_PATH 指向模块目录，或在技能目录安装 playwright-core')
 return {app,pkg}
}
function init(folder,style='bright-mg'){
 const src=path.join(styleRoot,fileName(style))
 expect(fs.existsSync(src)&&folder&&!fs.existsSync(folder),'确认风格存在且新工程目录未被占用')
 fs.cpSync(src,folder,{recursive:true,errorOnExist:true,force:false})
 fs.copyFileSync(path.join(__dirname,'../assets/stage.js'),path.join(folder,'stage.js'))
 fs.mkdirSync(path.join(folder,'media'))
 fs.writeFileSync(path.join(folder,'index.html'),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>视频导演</title><style>*{margin:0}</style><canvas></canvas>'+['stage','cast','style','scene'].map(x=>'<script src="'+x+'.js"></script>').join('')+'</html>')
 console.log('新工程',path.resolve(folder),'已包含技术样例。按本片内容改写 plan.json、scene.js 和 score.cjs。')
}
function parseTimes(times,p) {
 return times?.split(',').map(Number)??p.shots.map(s=>(s.at+s.end)/2)
}
async function stage(p,fn){
 const {app,pkg}=browserTools()
 const browser=await require(pkg).chromium.launch({executablePath:app,headless:true,args:['--disable-gpu','--disable-extensions','--no-first-run']})
 try{
  const page=await browser.newPage()
  let fault
  page.on('pageerror',err=>fault=err)
  const root=fs.realpathSync(process.cwd())+path.sep
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if(url.origin!=='http://studio.invalid')return route.abort()
   try {
    const file=fs.realpathSync(path.resolve('.'+decodeURIComponent(url.pathname)))
    if(!file.startsWith(root))return route.abort()
    return await route.fulfill({path:file})
   } catch {return route.abort()}
  })
  await page.goto('http://studio.invalid/index.html')
  if(fault)throw fault
  await page.evaluate(p=>window.mount(p),p)
  const frame=async(t,size=p.width,type='jpeg',clean=process.argv.includes('--clean'))=>{
   expect(Number.isFinite(t)&&t>=0&&t<p.duration,'时间超出范围 '+t)
   const data=await page.evaluate(async x=>window.snapshot(x),{t,size,type,clean})
   if(fault)throw fault
   return Buffer.from(data,'base64')
  }
  await fn(frame)
 }finally{await browser.close()}
}
async function encode(p,frame,from,to,sample,output,clean) {
 const fps=sample?Math.min(15,p.fps):p.fps
 const span=to-from,frames=Math.round(span*fps)
 expect(frames>0&&from>=0&&to<=p.duration,'取样范围有误')
 const tmp=output+'.partial.mp4'
 expect(!fs.existsSync(output),'目标已存在，换用新的输出名 '+output)
 const audio=p.silent||clean?[]:['-ss',String(from),'-i','build/mix.wav','-c:a','aac','-ar','48000','-b:a','256k']
 const cmd=['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',...audio,
  '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-crf',sample?'18':'14','-preset',sample?'veryfast':'fast','-movflags','+faststart','-t',String(span),tmp]
 const child=spawn(ff,cmd,{windowsHide:true,stdio:['pipe','ignore','inherit']})
 let error
 child.stdin.on('error',err=>error=err)
 const closed=new Promise(resolve=>{child.on('error',e=>{error=e;resolve(-1)});child.on('close',resolve)})
 try{
  for(let i=0;i<frames;i++){
   const buf=await frame(from+i/fps,sample?Math.min(960,p.width):p.width,'jpeg',clean)
   if(error)throw error
   await new Promise((resolve,reject)=>child.stdin.write(buf,err=>err?reject(err):resolve()))
   if(i%(fps*5)===0)console.log(i+'/'+frames)
  }
  child.stdin.end()
  expect(await closed===0&&!error&&fs.statSync(tmp).size>0,'编码失败 '+(error||''))
  fs.renameSync(tmp,output)
  console.log(output)
 }finally{if(child.exitCode===null)child.kill()}
}
async function main(){
 const args=process.argv.slice(2),clean=args.includes('--clean'),fullOnly=args.includes('--full-only')
 const [cmd,folder,...params]=args.filter(x=>x!=='--clean'&&x!=='--full-only')
 expect(!fullOnly||cmd==='render'&&!clean,'--full-only 仅用于单独导出完整版，不能与 --clean 同用')
 const a=params[0],b=params[1]
 if(cmd==='doctor'){
  console.log('Node',process.version, browserTools())
  for(const exe of [ff,fp])console.log(exec(exe,['-version']).stdout.toString().split('\n')[0])
  expect(exec(ff,['-hide_banner','-encoders']).stdout.toString().includes('libx264'),'FFmpeg 需要 libx264')
  return
 }
 if(cmd==='init')return init(folder,a)
 if(cmd==='inspect'){
  console.log(JSON.stringify(probe(folder),null,2))
  if(a){expect(!fs.existsSync(a),'预览图已存在');sheet(path.resolve(folder),path.resolve(a))}
  return
 }
 if(!['prepare','mix','board','check','preview','render','verify'].includes(cmd))throw Error('命令 doctor / init / inspect / prepare / mix / board / check / preview / render / verify')
 process.chdir(folder)
 const p=readPlan()
 fs.mkdirSync('build',{recursive:true})
 if(cmd==='verify')return verify(path.resolve(a||(clean?'build/master-clean.mp4':'build/master.mp4')),p,clean)
 const outputs=[]
 if(cmd==='render'){
  const base='build/'+fileName(a??'master')
  if(!clean)outputs.push({file:base+'.mp4',clean:false})
  if(!fullOnly)outputs.push({file:base+'-clean.mp4',clean:true})
  for(const out of outputs){
   expect(!fs.existsSync(out.file),'目标已存在，换用新的输出名 '+out.file)
   if(out.clean){
    out.subs=out.file.replace(/\.mp4$/,'.srt')
    expect(!fs.existsSync(out.subs),'保留已有字幕，请换用新的输出名 '+out.subs)
   }
  }
 }
 writeSubs(p)
 if(cmd==='mix'){expect(!p.silent,'已设置静音');return mix(p)}
 p.media=extract(p)
 if(cmd==='prepare'){console.log(p.media);return}
 if(!p.silent&&!clean&&['render','preview'].includes(cmd))mix(p)
 await stage(p,async frame=>{
  if(cmd==='board'||cmd==='check'){
   const times=parseTimes(a,p)
   if(cmd==='board'){
    const dir='build/board'+(clean?'-clean':'')
    fs.mkdirSync(dir,{recursive:true})
    for(const t of times)fs.writeFileSync(dir+'/'+t+'.png',await frame(t,p.width,'png'))
    console.log(dir,times)
   }else{
    for(const t of times){
     const first=await frame(t,p.width,'png')
     await frame((t+p.duration*.43)%p.duration)
     expect(first.equals(await frame(t,p.width,'png')),'乱序跳帧不一致 '+t)
    }
    console.log('跳帧检查通过',times)
   }
  }else if(cmd==='preview'){
   await encode(p,frame,Number(a??0),Number(b??p.duration),true,'build/preview-'+(a??0)+(clean?'-clean':'')+'.mp4',clean)
  }else{
   for(const out of outputs){
    await encode(p,frame,0,p.duration,false,out.file,out.clean)
    if(out.clean&&p.cues.length){
     fs.copyFileSync('build/captions.srt',out.subs,fs.constants.COPYFILE_EXCL)
     console.log(out.subs)
    }else if(out.clean)console.log('无口播字幕，未生成空白外挂字幕')
    verify(out.file,p,out.clean)
   }
  }
 })
}
main().catch(error=>{console.error(error.stack);process.exitCode=1})
