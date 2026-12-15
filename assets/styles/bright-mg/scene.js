// 两镜技术样例。新片按文案重新设计事件、场景和音乐。
(() => {
 'use strict'
 const {C,dot,ease,clamp,pop,face}=window.look
 function burst(g,x,y,progress){
  const u=clamp(progress)
  for(let j=0;j<12;j++){
   g.save();g.translate(x,y);g.rotate(j*Math.PI/6+u*.26)
   g.translate(185+155*(1-(1-u)**3),0)
   g.scale(Math.sin(Math.PI*u),Math.sin(Math.PI*u))
   g.fillStyle=[C.orange,C.blue,C.gold,C.mint][j%4]
   g.beginPath();g.roundRect(-25,-10,52,20,9);g.fill();g.restore()
  }
 }
 window.scenes={
  flight({g,t,b}){
   const u=ease((t-b.lift)/(b.land-b.lift))
   for(let j=0;j<17;j++){
    const v=j/16
    dot(g,525+655*v,531-225*Math.sin(v*Math.PI),8,u>v?C.blue:'#C5D8FF')
   }
   dot(g,1180,531,122,C.white);dot(g,1180,531,95,C.blue)
   dot(g,525+655*u,531-225*Math.sin(u*Math.PI),63+38*pop((t-b.land)/.3),C.orange)
  },
  arrival({g,t,b}){
   const x=1180-220*ease((t-b.wipe+.14)/.58),y=531-74*ease((t-b.wipe+.14)/.58)
   const r=102+96*pop((t-b.wipe+.19)/.56)
   dot(g,x,y,r+18,C.white)
   face(g,0,x,y,r,t,ease((t-b.smile+.14)/.24),0,C.gold)
   burst(g,x,y,(t-b.smile)/.84)
  }
 }
})()
