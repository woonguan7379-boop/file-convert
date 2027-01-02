// 声音：CC0 的真实录音叠出来的（来源写在 CREDITS.md，做法在 tools/sfx.py）
const BUF={},NAMES=[...['big','mid'].flatMap(k=>[0,1,2,3,4].map(i=>k+i)),...[0,1,2,3].map(i=>'low'+i),...['rim','dash'].flatMap(k=>[0,1,2].map(i=>k+i)),...'ko boom vent ult wall crack pin guard pop drum go win gift warn crown'.split(' ')];
const raw=Object.fromEntries(NAMES.map(n=>[n,fetch('./sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]));
let ac=null,out=null,nz=null,on=1,hum=null,last={};
export const snd={
 get ready(){return !!ac&&ac.state==='running'},get on(){return on},
 unlock(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();const c=ac.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=5;c.attack.value=.004;c.release.value=.12;out=ac.createGain();out.gain.value=on?.8:0;out.connect(c);c.connect(ac.destination);nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;hum=ac.createGain();hum.gain.value=0;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=210;f.Q.value=3;const s=ac.createBufferSource();s.buffer=nz;s.loop=true;s.connect(f);f.connect(hum);hum.connect(out);s.start();for(const n of NAMES)raw[n].then(b=>b&&new Promise((ok,no)=>{const p=ac.decodeAudioData(b.slice(0),ok,no);p&&p.catch&&p.catch(()=>{})})).then(b=>{if(b)BUF[n]=b}).catch(()=>{})}if(ac.state!=='running')ac.resume().catch(()=>{})},
 set(v){on=v;if(out)out.gain.value=v?.8:0},
 hum(v){if(hum)hum.gain.setTargetAtTime(v*.07,ac.currentTime,.2)},
 gate(k,ms){const n=performance.now();if(n-(last[k]||-9e9)<ms)return 0;last[k]=n;return 1},
 // 真实录音：同一种声音有好几个版本，每次音高、大小都有一点不同，听起来才不会假
 play(k,n,v,rate=1,low=0){if(!ac||!on)return;let i=0;if(n>1){do i=Math.random()*n|0;while(i===last['v'+k]);last['v'+k]=i}const b=BUF[n>1?k+i:k];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate*(.94+Math.random()*.12);g.gain.value=v;if(low){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=low;s.connect(f);f.connect(g)}else s.connect(g);g.connect(out);s.start()},
 // 撞击分三级：轻碰、结实、砰！重击的时候底噪会让开
 hit(v){const k=Math.min(1,v/10);if(k>.62){if(this.gate('b',70)){this.play('big',5,.75+k*.55,1.08-k*.16);hum&&(hum.gain.setValueAtTime(0,ac.currentTime))}}else if(k>.3){if(this.gate('m',60))this.play('mid',5,.35+k*.6)}else if(this.gate('l',90))this.play('low',4,.16+k*.7)},
 rim(v){if(this.gate('r',90))this.play('rim',3,Math.min(.8,.2+v*.07))},
 dash(){if(this.gate('d',120))this.play('dash',3,.4)},
 guard(){this.play('guard',1,.5)},pop(){this.play('pop',1,.8)},ult(){this.play('ult',1,.85)},boom(){this.play('boom',1,1.25)},out(){this.play('ko',1,1.1)},
 gift(){if(this.gate('g',140))this.play('gift',1,.6)},tick(){this.play('drum',1,.8)},seat(){if(this.gate('s',90))this.play('drum',1,.4,1.35)},go(){this.play('go',1,.95)},wall(){this.play('wall',1,.95)},win(){this.play('win',1,1)},
 pin(){if(this.gate('p',60))this.play('pin',1,.85)},vent(){this.play('vent',1,1.1)},warn(){this.play('warn',1,.45)},crack(){this.play('crack',1,1.05)},crown(){this.play('crown',1,.55)},bolt(){this.play('mid',5,.8,1.25)},
 // 喊名字（用手机或电脑自带的声音）。一句没讲完就不插队，免得吵
 speak(t,big){const S=window.speechSynthesis;if(!on||!ac||!S)return;if(S.speaking&&!big||!this.gate('sp',big?900:3200))return;try{if(big)S.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=1.25;u.pitch=big?1.1:1;const v=S.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v)u.voice=v;S.speak(u)}catch{}}};
