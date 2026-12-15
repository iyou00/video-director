'use strict'
// 每条片子按剧情重编和声、动机、弱拍及收束，音色来自独立合成器。
module.exports=({keys,pad,bass,pluck,brush,kick,snap}, {beats,audio,duration})=>{
 const beat=60/(audio.bpm??110)
 if(!Number.isFinite(beat)||beat<.18||beat>2)throw Error('检查 bpm')
 const chords=[[38,54,57,61,64],[35,54,57,62,66],[31,55,59,62,69],[33,52,57,62,64]]
 const quiet=(audio.soft||[]).map(([x,y])=>[beats[x],beats[y]])
 for(let i=0;i*4*beat<duration;i++){
  const t=i*beat*4+.035, tail=t>=duration-beat*4.2
  const calm=tail||quiet.some(([lo,hi])=>t>=lo&&t<hi)
  const [low,...notes]=chords[tail?0:i%4]
  notes.forEach((m,j)=>{
   keys(t+j*(tail?.046:.014),m,beat*(calm?2.86:1.38),.145,-.4+j*.24,calm?.74:.34)
   if(j!==2)pad(t,m,beat*3.6,calm?.07:.042,.37-j*.23)
   if(!calm&&j%2)keys(t+beat*1.57,m,beat*.74,.082,.12)
  })
  bass(t,low,beat*(calm?2.9:1.4),.28)
  if(!calm){
   for(let j=0;j<8;j++)brush(t+beat*j/2,j%2?.18:.085,j%2?.27:-.31)
   kick(t,.31);snap(t+beat,.16);kick(t+beat*2.52,.2)
   bass(t+beat*2.57,low+12,.37,.19)
   ;(i%2?[3,2,0]:[1,3,2]).forEach((v,j)=>pluck(t+[.16,1.78,2.68][j]*beat,notes[v]+12,.34,.079,j*.21-.21))
  } else keys(t+beat*.82,notes[1]+12,beat*1.4,.09,.1,.6)
 }
}
