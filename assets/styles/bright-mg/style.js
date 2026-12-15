(() => {
 'use strict'
 const C={paper:'#F4F8FF',ink:'#101E42',blue:'#2462F2',key:'#164BD0',ice:'#E6EFFF',
  orange:'#FF742D',gold:'#FFD04C',mint:'#0BBF95',white:'#FFFFFF'}
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x))
 const pop=x=>{const u=clamp(x)-1;return 1+2.28*u**3+1.28*u**2}
 const font=size=>'bold '+size+'px "Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
 function dot(g,x,y,r,c){
  if(r<=0)return
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()
 }
 function label(g,text,x,y,size,c=C.ink,align='center'){
  g.font=font(size);g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(text,x,y)
 }
 function face(g,id,x,y,r,t,joy=0,talking=0,fill=C.ice){
  if(r<=0)return
  g.save();g.translate(x,y);g.scale(r/100,r/100)
  dot(g,0,0,100,fill);g.clip()
  window.portrait(g,id,t,joy,talking)
  g.restore()
 }
 // 先选出想看的矩形，再等比适配画框。返回同一套投影供光标或高亮使用。
 function screen(g,img,[x,y,w,h],src=[0,0,img.naturalWidth,img.naturalHeight],radius=20){
  const [sx,sy,sw,sh]=src
  if(sw<=0||sh<=0||sx<0||sy<0||sx+sw>img.naturalWidth+.01||sy+sh>img.naturalHeight+.01)throw Error('录屏取景越界')
  const scale=Math.min(w/sw,h/sh),dx=x+(w-sw*scale)/2,dy=y+(h-sh*scale)/2
  g.save();g.beginPath();g.roundRect(dx,dy,sw*scale,sh*scale,radius);g.clip()
  g.drawImage(img,sx,sy,sw,sh,dx,dy,sw*scale,sh*scale);g.restore()
  return (a,b)=>[dx+(a-sx)*scale,dy+(b-sy)*scale]
 }
 function background({g,t,p,shot}){
  const {width:w,height:h}=p
  g.fillStyle=shot.paper||C.paper;g.fillRect(0,0,w,h)
  if(!shot.paper){
   dot(g,w*.058,h*.03+Math.sin(t*.53)*10,h*.34,C.ice)
   dot(g,w*.99,h*.92+Math.cos(t*.58)*14,h*.4,C.ice)
  }
 }
 function transition({shot,u,p}){
  const {width:w,height:h}=p, z=ease(u), path=new Path2D()
  const [x,y]=shot.origin||[w*.5,h*.45]
  if(shot.transition==='iris'){
   const r=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))
   path.arc(x,y,z*(r+42),0,2*Math.PI)
  }else if(shot.transition==='sweep'){
   const left=-w*.24+z*w*1.32
   path.moveTo(-w,-h);path.lineTo(left+w*.32,-h);path.lineTo(left-w*.16,h*2);path.lineTo(-w,h*2);path.closePath()
  }else throw Error('不支持的转场 '+shot.transition)
  return {path,edge(g){
   g.save()
   const color=g.createLinearGradient(0,h*875/1080,0,h*946/1080)
   const tint=shot.tint||C.blue
   color.addColorStop(0,tint);color.addColorStop(1,tint+'00')
   g.globalAlpha=clamp(u*10)*clamp((1-u)*10)
   g.strokeStyle=color;g.lineWidth=h/75;g.stroke(path)
   g.restore()
  }}
 }
 function caption({g,p,cue}){
  const [,,line,word]=cue,size=Math.round(p.width/1920*62)
  g.font=font(size)
  const width=g.measureText(line).width
  if(width>p.width*.88)throw Error('拆分过长字幕 '+line)
  const i=word?line.indexOf(word):-1
  if(word&&i<0)throw Error('关键词与字幕不符 '+word)
  const parts=i<0?[line]:[line.slice(0,i),word,line.slice(i+word.length)]
  let x=(p.width-width)/2
  parts.forEach((part,k)=>{
   label(g,part,x,p.height*987/1080,size,k===1?C.key:C.ink,'left')
   x+=g.measureText(part).width
  })
 }
 window.look={background,transition,caption,C,dot,label,face,screen,ease,pop,clamp}
})()
