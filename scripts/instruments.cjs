'use strict';
// 每次重算都保持相同的触键、音准与空间反射。所有声音从振荡器和噪声生成。
const rate = 48000;
const pi = Math.PI, tau = pi * 2, sin = Math.sin, exp = Math.exp;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const smooth = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);

module.exports = function studio(seed, duration) {
  const n = Math.round(rate * duration);
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  const dry = new Float32Array(n*2), wet = new Float32Array(n*2);
  function play(start, seconds, gain, pan, send, sound, attack=.00055, release=.018) {
    const j0 = Math.round(rate * start), len = Math.min(n-j0, Math.round(rate * seconds));
    const l = gain*Math.sqrt(1-pan), r = gain*Math.sqrt(1+pan);
    const a = 1/(rate*attack), b = 1/(rate*release);
    for (let i=Math.max(0,-j0); i<len; i++) {
      const f = sound(i/rate,i/len) * Math.min(1,i*a,(len-i-1)*b);
      const j = (j0+i)*2;
      dry[j] += f*l; dry[j+1] += f*r;
      if (send) { wet[j] += f*l*send; wet[j+1] += f*r*send }
    }
  }
  function room(amount) {
    const lengths = [1493,1789,2053,2417,2671,2971,3137,3391];
    const memory = lengths.map(len => new Float64Array(len)), phase = new Int32Array(8);
    const filtered = new Float64Array(8);
    for (let i=0; i<dry.length; i+=2) {
      let total=0;
      for (let j=0; j<8; j++) {
        const d = memory[j][phase[j]];
        filtered[j] += .43*(d-filtered[j]);
        total += filtered[j];
      }
      for (let j=0; j<8; j++) {
        memory[j][phase[j]] = (j<4 ? 1 : -1) * wet[i+j%2] + .745*(.25*total-filtered[j]);
        if (++phase[j] === lengths[j]) phase[j]=0;
      }
      dry[i]   += amount*(filtered[0]+filtered[2]+filtered[5]-filtered[7])*.51;
      dry[i+1] += amount*(filtered[1]+filtered[3]+filtered[6]-filtered[4])*.51;
    }
    return dry;
  }
  // 电钢琴琴槌、簧片、音板。高频随触键强度变化，松键衰减和余音分开。
  function keys(at,m,held,gain,pan=.0,soft=.0) {
    const w=tau*hz(m+rnd()*.014), k=2**((m-61)/36), chime=(1-soft)*.35;
    const detune=1.0024 + rnd()*.0006, release = .21+soft*.32;
    let noise=0;
    play(at,held+release,gain,pan,.39+soft*.24,t=>{
      const x=w*t;
      noise+=(rnd()-noise)*.32;
      const tine = exp(-t*10)*chime;
      const pedal = t>held ? exp(-5*(t-held)/release) : 1;
      return pedal*(
        (.82*sin(x+tine*sin(2.002*x))+.18*sin(x*detune))*exp(-1.83*k*t)
        +(.18*sin(2.001*x)+.075*sin(3.006*x))*exp(-3.4*k*t)
        +tine*.4*sin(5.046*x)+noise*.064*exp(-160*t)
      );
    },.0024+soft*.013);
  }
  function pluck(at,m,held,gain,pan,send=.54) {
    const w=tau*hz(m+rnd()*.035), ratio = 1.0017 + rnd()*.0007;
    let noise=0;
    play(at,held+.14,gain,pan,send,t=>{
      const x=w*t+.10*(1-exp(-t*103));
      noise+=(rnd()-noise)*.45;
      return ((.78*sin(x)+.22*sin(x*ratio))*exp(-t*4.6)
        +(.27*sin(2.003*x)+.165*sin(3.001*x))*exp(-t*10)
        +(.18*sin(5.008*x)+.10*sin(6.012*x)+noise*.13)*exp(-t*45))
        *(t>held ? exp((held-t)*40) : 1);
    },.0018);
  }
  function pad(at,m,length,gain,pan) {
    const w=tau*hz(m), vibrato=rnd()*3.1;
    play(at-.23,length+.81,gain,pan,.58,(t,p)=>{
      const x=w*t+.28*sin(4*t+vibrato);
      return (.58*sin(.997*x)+.42*sin(1.005*x)+.12*sin(2*x+vibrato))*
        smooth(t/.52)*smooth((1-p)*(length+.81)/.69);
    });
  }
  function bass(at,m,length,gain) {
    const w=tau*hz(m);
    play(at,length+.085,gain,0,.016,t=>{
      const x=w*t+.33*(1-exp(-t*70));
      return (.82*sin(x)+.37*sin(x*2)*exp(-t*1.4)+.19*sin(x*3)*exp(-t*4)+.18*sin(x*4)*exp(-t*32))
        *exp(-t*1.31)*(t>length?exp((length-t)*48):1);
    },.006);
  }
  function kick(at,gain) {
    let f=0;
    play(at,.38,gain,0,0,t=>{
      f+=(rnd()-f)*.34;
      return (sin(tau*53*t+12.2*(1-exp(-t*49)))*exp(-t*15)
        +.22*f*exp(-t*115)+.076*sin(tau*148*t)*exp(-t*50));
    },.0014);
  }
  function brush(at,gain,pan,d=.094) {
    let a=0,b=0;
    play(at,d,gain,pan,.11,(t,p)=>{
      const v=rnd();a+=(v-a)*.54;b+=(v-b)*.88;
      return (b-a)*exp(-p*3.5);
    },.006,.011);
  }
  function snap(at,gain) {
    let a=0, b=0;
    play(at,.15,gain,.17,.58,t=>{
      const v=rnd();a+=(v-a)*.55;b+=(v-b)*.15;
      const splash=exp(-t*33)+.52*exp(-Math.abs(t-.012)*180)+.38*exp(-Math.abs(t-.026)*138);
      return ((a-b)*splash*.72+(.38*sin(tau*370*t)+.21*sin(tau*520*t))*exp(-t*82)
        +.072*sin(tau*195*t)*exp(-t*43));
    });
    brush(at-.016,gain*.49,-.28,.075);
  }
  function air(at,length,gain,pan=0,high=.162) {
    let lp=0, hp=0;
    play(at,length,gain,pan,.25,(t,p)=>{
      const rise=sin(pi*p)**2;
      lp+=(rnd()-lp)*(.017+high*rise);
      hp+=(lp-hp)*(.011+.026*rise);
      return (lp-hp)*rise*rise;
    });
  }
  return {play,room,rnd,keys,pluck,pad,bass,kick,brush,snap,air,dry};
};
Object.assign(module.exports,{rate,pi,tau,sin,exp,hz,smooth});
