// 四个通用人物形象。圆形背景和取景由场景控制。
(() => {
  'use strict';
  const ink = '#101F45', white = '#FFFFFF', blue = '#2563EB', sun = '#FFBE35';
  const ways = [1, -1, 1, -1];
  const paints = [
    ['#FFD2AE','#F29A77','#142852','#304D8C','#2963EE','#1342AE'],
    ['#FBC08D','#EB8E60','#253052','#485581','#FF8024','#DC4A1B'],
    ['#F5AC78','#D97250','#0C2141','#2B4762','#16C39C','#008471'],
    ['#FFD2AB','#EE9571','#532940','#954459','#FF635B','#CD3853']
  ];
  const shapes = new Map();
  function fixed(path) {
    if (!shapes.has(path)) shapes.set(path, new Path2D(path));
    return shapes.get(path);
  }
  window.portrait = (ctx, id, t, joy=0, talking=0) => {
    const [skin, shade, hair, highlight, coat, fold] = paints[id];
    const advisor = id === 0, dad = id === 1, boy = id === 2, lady = id === 3;
    const woman = advisor || lady, phase = t*2.6 + id*1.3;
    const p = (color,d) => {ctx.fillStyle=color;ctx.fill(fixed(d))};
    const line = (c,w,d) => {ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke(fixed(d))};
    const oval = (x,y,w,h,c,a=0) => {
      ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,Math.PI*2);ctx.fill();
    };
    const dot = (x,y,r,c) => oval(x,y,r,r,c);
    const blinkCycle = 3.62+id*.23;
    const blink = Math.max(0, 1-Math.abs((t+id*1.31+.11)%blinkCycle-2.24)/.083);
    const speech = talking * (.53 + .31*Math.sin(25*t) + .16*Math.sin(40*t+1));
    const smile = Math.min(1,joy);
    const breath = 1.1*Math.sin(phase*.77);
    ctx.save();
    ctx.lineCap='round'; ctx.lineJoin='round';
    ctx.scale(ways[id],1);
    ctx.translate(0,breath);
    if (advisor) {
      p(hair,'M-54 -42 C-67 -14 -53 16 -70 40 Q-73 48 -79 50 Q-72 63 -50 58 Q-53 64 -64 68 Q-10 90 39 63 Q66 51 68 34 C47 27 65 -13 50 -52Z');
      p(highlight,'M-53 -26 Q-54 37 -72 49 Q-50 45 -49 10Z');
    } else if (lady) {
      p(hair,'M-61 -20 Q-73 21 -55 50 Q-37 60 -13 56 L29 55 Q61 48 64 33 L55 -23Z');
      p(highlight,'M-60 8 Q-61 35 -49 43 Q-56 26 -60 8');
    }
    // 领型和肩线
    p(coat,'M-91 115 Q-86 78 -63 67 C-53 61 -33 58 -22 54 H21 C38 60 57 60 66 69 Q86 81 89 115Z');
    p(fold,'M-90 114 Q-83 72 -52 65 Q-64 82 -60 90 L-50 76 L-56 114Z');
    p(fold,'M49 116 Q55 91 50 79 Q62 91 64 116Z');
    if (advisor) {
      p(white,'M-28 55 L25 52 L11 104Z');
      p(fold,'M-21 47 L-44 61 L-32 74 L-38 79 L10 110Z M21 48 L42 61 L33 73 L39 79 L10 110Z');
      p('#6193FF','M-21 48 L-37 61 L-29 74 L9 105Z M21 47 L36 61 L31 72 L12 103Z');
    }
    if (dad || boy) {
      oval(2,57,31,21,fold);
      oval(2,55,27,18,dad?'#FFD572':'#B4FFE4');
    }
    if (lady) {
      p(white,'M-23 50 Q-42 55 -34 70 Q-24 81 4 61 Q23 82 33 67 Q39 54 21 49Z');
      dot(5,79,2.8,white); dot(5,93,2.8,white);
    }
    p(skin,'M-17 27 L-17 55 C-16 72 18 72 19 55 V27Z');
    p(shade,'M-17 29 V55 Q-9 62 19 56 V27Z');
    // 头部以颈椎为轴轻点，讲话时跟随呼吸
    ctx.translate(0,38 + breath*.7 + speech*1.6 + smile*(1.5*Math.sin(phase*1.72)-1));
    ctx.rotate(.018*Math.sin(phase) - smile*.052 + (lady?-.045:.018));
    ctx.translate(0,-38);
    if (advisor) {
      p(hair,'M-57 5 C-67 -41 -45 -76 -8 -77 C16 -82 48 -68 54 -38 Q60 -18 49 4Z');
    } else if (dad) {
      p(hair,'M-53 7 Q-60 -17 -55 -37 Q-49 -59 -33 -60 C-20 -83 9 -73 21 -70 Q37 -65 46 -71 C61 -55 62 -42 51 -31 Q58 -20 49 7Z');
    } else if (boy) {
      p(hair,'M-57 6 Q-67 -13 -57 -34 Q-64 -53 -44 -58 Q-42 -73 -25 -72 Q-14 -88 3 -78 Q20 -84 30 -69 Q50 -71 51 -54 Q68 -42 54 -27 Q57 -15 48 6Z');
    } else {
      oval(-6,-25,57,51,hair);
      oval(-26,-61,24,20,hair,-.3);
      p(highlight,'M-45 -65 Q-37 -79 -18 -76 Q-31 -74 -45 -65');
      line(sun,5,'M-42 -59 Q-36 -64 -23 -66');
    }
    oval(47,5,10,12,shade,.25);
    const face = woman?'M-43 -31 C-22 -63 25 -62 42 -39 Q53 -22 50 6 C48 34 26 50 11 50 C-12 50 -35 37 -41 11Z':
      'M-43 -30 Q-34 -66 40 -47 Q51 -33 50 -3 L48 23 Q45 48 19 51 Q-20 54 -39 23Z';
    p(skin,face);
    ctx.save();ctx.clip(fixed(face));
    p(shade,'M-50 -57 H58 L52 -22 Q42 -34 34 -42 Q13 -28 -18 -26 L-34 3 Q-30 42 10 51 Q-31 51 -46 26Z');
    if (dad) {
      p('#EFA275','M-31 17 Q-15 40 0 34 Q20 45 46 28 Q40 59 8 59 Q-20 56 -31 17');
      line('#CA6F53',1.9,'M-12 37 l-1 2 M-7 40 l-1 2 M-2 42 l-1 2 M30 42 l-1 2 M35 39 l-1 2');
    }
    ctx.restore();
    oval(-40,7,13,14,skin,-.4);
    line(shade,3.5,'M-46 3 Q-41 -1 -37 8 Q-43 6 -40 12');
    if (advisor) {
      p(hair,'M-55 -5 C-59 -55 -39 -78 2 -75 Q59 -69 52 -12 Q36 -21 27 -48 Q14 -27 -22 -26 Q-15 -29 -12 -38 Q-31 -29 -33 7 L-40 -6Z');
      p(highlight,'M-39 -34 Q-27 -67 9 -63 Q-10 -58 -18 -45 L-14 -54 Q-28 -50 -39 -34');
    } else if (dad) {
      p(hair,'M-51 -11 Q-54 -41 -34 -51 L7 -63 L48 -60 Q57 -24 4 -37 Q-23 -47 -29 -31 L-33 3 L-40 -6Z');
      p(highlight,'M-26 -56 C-4 -75 20 -53 43 -61 Q34 -51 14 -54 Q-10 -61 -26 -56');
      p('#7C859C','M-44 -12 L-37 -26 L-37 -11Z');
    } else if (boy) {
      p(hair,'M-53 -12 L-48 -46 L13 -64 L46 -50 L48 -40 Q44 -24 28 -34 Q14 -22 4 -34 Q-7 -24 -19 -37 Q-25 -22 -32 -25 L-33 3 L-39 -8Z');
      p(highlight,'M-42 -49 Q-41 -64 -24 -61 Q-17 -77 4 -67 Q-14 -66 -15 -53 Q-28 -59 -42 -49');
      line(highlight,4,'M22 -56 Q30 -60 34 -51');
    } else {
      p(hair,'M-55 -4 C-58 -60 -8 -78 20 -65 Q60 -53 54 2 Q35 -11 28 -48 Q21 -22 -18 -23 Q-8 -28 -5 -36 Q-32 -29 -36 4 L-40 -7Z');
      p(highlight,'M-39 -28 Q-31 -53 5 -59 Q-8 -55 -12 -43 L-12 -49 Q-26 -40 -39 -28');
      line(sun,4,'M-45 -29 l8 6 M-48 -20 l8 5');
      dot(-42,20,5.5,sun);dot(-43,18,2,white);
    }
    // 眉眼、腮红和发音
    const close = Math.max(blink, Math.min(1, Math.max(0, smile*2-1)));
    [-8,32].forEach((x,i)=>{
      const y = 0.7;
      ctx.save();ctx.translate(x,y);
      ctx.save();ctx.translate(0,-smile*2-speech*1.35);
      line(hair, woman?3.3:4.5,i?'M-7 -15 Q1 -19 8 -14':'M-10 -14 Q-4 -19 7 -16');
      ctx.restore();
      oval(i?6:-8,14,i?8:10,4.7,woman?'#FF9882':shade,-.05);
      if (close<.96) {
        ctx.save();ctx.translate(1.2,0);ctx.scale(1,1-close);
        oval(0,0,4.7,6.5,ink);
        dot(1.3,-2.4,1.5,white);
        if (woman) line(ink,2.3,i?'M2 -4 l4 -2':'M-2 -4 l-5 -2');
        ctx.restore();
      }
      if (close>.04){
        ctx.save();ctx.globalAlpha*=close;line(ink,3.6,'M-6 1 Q0 -6 6 1');ctx.restore();
      }
      ctx.restore();
    });
    p(shade,'M15 1 Q18 9 21 11 Q24 16 14 15 Z');
    if (dad) {
      line(ink,3.6,'M-37 -5 L-25 -2 M9 -2 Q12 -5 17 -2 M-24 -7 Q-9 -12 8 -8 L8 2 Q7 15 -8 14 Q-24 14 -24 -1Z M17 -8 Q31 -12 47 -8 L47 0 Q46 13 32 13 Q17 13 17 1Z');
      line(white,2,'M-17 -4 l-3 4 M24 -4 l-3 4');
    }
    ctx.save();ctx.translate(13,25);
    const open = Math.min(1,smile*.95+speech);
    ctx.scale(.76+.24*smile,1);
    if(open>.08){
      ctx.scale(1,.33 + .78*open);
      p('#802F39','M-16 -3 Q0 2 16 -3 Q12 13 0 13 Q-12 13 -16 -3');
      p(white,'M-13 -2 Q0 1 13 -2 L11 2 Q2 5 -11 2Z');
      p('#FD7869','M-8 10 Q0 4 8 10 Q1 16 -8 10');
    } else line('#A04439',3.55,'M-13 -2 Q-1 9 12 -2');
    ctx.restore();
    if (advisor) {
      line(ink,10,'M-57 4 C-62 -33 -39 -80 -2 -76');
      line('#7EB2FF',5,'M-59 -3 C-60 -37 -38 -73 -8 -77');
      line(ink,4,'M-48 11 Q-49 37 -12 33');
      oval(-10,33,8,4.5,ink);
      oval(-50,4,16,22,ink,-.19);oval(-53,4,12,18,blue,-.19);
      oval(-55,4,7.8,12,'#74B5FF',-.19);
      line(white,2.4,'M-57 -2 L-56 5');
    }
    ctx.restore();
  };
})();
