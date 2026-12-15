'use strict';
const studio = require('./instruments.cjs');
const {rate, hz, tau, sin, exp, smooth} = studio;
module.exports = (duration, seed) => {
 const {play,room,rnd,air:noiseSweep,brush,pluck} = studio(seed,duration);
  const air=(at,len,gain,...options)=>noiseSweep(at,len,.68*gain,...options);
  function click(at, freq, gain, pan, release = true) {
    let a=0;
    play(at,.066,gain,pan,.14,t=>{
      a+=(rnd()-a)*.64;
      const x=tau*freq*t;
      return a*exp(-t*297)+(.51*sin(x)+.38*sin(x*1.79)+.23*sin(x*4.7))*exp(-t*145);
    },.00023);
    if(release) click(at+.059,freq*1.6,gain*.33,pan,false);
  }
  function bubble(at,m,gain,pan=.0) {
    const f = hz(m);
    play(at,.13,gain,pan,.16,t=>{
      const x=tau*f*(t-.01*(1-exp(-t*44)));
      return (sin(x)+.12*sin(x*2.02))*exp(-t*31);
    },.0021);
  }
  function ping(at,m,gain,pan,tail=.68){
    const freq=tau*hz(m);
    play(at,tail,gain,pan,.48,(t,p)=>{
      const x=freq*t;
      return (.71*sin(x)+.29*sin(x*.997))*exp(-5.9*p)
        +.18*sin(1.998*x)*exp(-13.6*p)+.122*sin(3.16*x)*exp(-29*p);
    },.0036);
  }
  function flecks(at,power,stereo=0) {
    for(let i=0;i<34;i++) {
      const phase=(i/33)**1.72;
      brush(at+phase*.46,power*(1-.82*phase)*(.76+.22*rnd()),Math.min(1,Math.max(-1,rnd()*.58+stereo)),.014+rnd()*.007);
    }
  }
  function stamp(at,gain) {
    let lp=0;
    play(at,.21,gain,.025,.18,t=>{
      lp+=(rnd()-lp)*.32;
      const x=tau*146*t+1.3*(1-exp(-t*75));
      return (.68*sin(x)+.31*sin(x*1.69)+.21*sin(x*3.13))*exp(-t*34)+lp*1.55*exp(-t*65);
    });
    click(at+.016,349,gain*.71,.055,false);
    click(at+.072,506,gain*.32,-.03,false);
  }
  return {air,click,bubble,ping,flecks,stamp,room,pluck}
}
