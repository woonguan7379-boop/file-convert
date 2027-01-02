// 声音：CC0 的真实录音叠出来的（来源写在 CREDITS.md，做法在 tools/sfx.py）
const BUF={},NAMES=[...['big','mid'].flatMap(k=>[0,1,2,3,4].map(i=>k+i)),...'ko boom vent ult wall crack pin pop drum go win gift crown'.split(' ')];
const raw=Object.fromEntries(NAMES.map(n=>[n,window.__SFX?Promise.resolve(Uint8Array.from(atob(window.__SFX[n]),c=>c.charCodeAt(0)).buffer):fetch('./sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]));
let ac=null,out=null,on=1,last={},lastHit=-9e9,quiet=0,hold=0;const VOL=[0,.4,.85];
export const snd={
 get ready(){return !!ac&&ac.state==='running'},get on(){return on},
 unlock(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();const c=ac.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=5;c.attack.value=.004;c.release.value=.12;out=ac.createGain();out.gain.value=VOL[on];out.connect(c);c.connect(ac.destination);for(const n of NAMES)raw[n].then(b=>b&&new Promise((ok,no)=>{const p=ac.decodeAudioData(b.slice(0),ok,no);p&&p.catch&&p.catch(()=>{})})).then(b=>{if(b)BUF[n]=b}).catch(()=>{})}if(ac.state!=='running')ac.resume().catch(()=>{})},
 set(v){on=v;if(out)out.gain.value=VOL[v];if(!v&&window.speechSynthesis)speechSynthesis.cancel()},
 gate(k,ms){const n=performance.now();if(n-(last[k]||-9e9)<ms)return 0;last[k]=n;return 1},
 // 真实录音：同一种声音有好几个版本，每次音高、大小都有一点不同，听起来才不会假
 play(k,n,v,rate=1,low=0){if(!ac||!on)return;let i=0;if(n>1){do i=Math.random()*n|0;while(i===last['v'+k]);last['v'+k]=i}const b=BUF[n>1?k+i:k];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate*(.94+Math.random()*.12);g.gain.value=v;if(low){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=low;s.connect(f);f.connect(g)}else s.connect(g);g.connect(out);s.start()},
 // 全场声音总管：碰撞每秒最多两下，重要的声音出来时碰撞就让开。小碰小擦一律不出声
 hit(v){const k=Math.min(1,v/10),n=performance.now();if(k<.5||n<quiet)return;if(k>.78){if(n-lastHit<480)return;lastHit=n;this.play('big',5,.3+(k-.78)*1.1,1,0)}else{if(n-lastHit<1000)return;lastHit=n;this.play('mid',5,.22,1,0)}},
 big(k,v,ms=450){const n=performance.now();if(n<hold&&k!=='win'&&k!=='ko')return;hold=n+180;quiet=n+ms;this.play(k,1,v)},
 out(){this.big('ko',.62,600)},boom(){this.big('boom',.55,600)},vent(){this.big('vent',.4)},ult(){if(this.gate('u',900))this.big('ult',.34,350)},go(){this.big('go',.55,700)},win(){this.big('win',.7,2500)},wall(){this.big('wall',.45)},crack(){this.big('crack',.45)},pin(){if(this.gate('p',500))this.play('pin',1,.28)},
 tick(){this.play('drum',1,.45)},seat(){if(this.gate('s',250))this.play('drum',1,.2,1.3)},gift(){if(this.gate('g',900))this.play('gift',1,.3)},crown(){if(this.gate('c',2500))this.play('crown',1,.25)},pop(){if(this.gate('o',700))this.play('pop',1,.25)},
 // 喊名字（用手机或电脑自带的声音）。一句没讲完就不插队，免得吵
 speak(t,big){const S=window.speechSynthesis;if(!on||!ac||!S)return;if(S.speaking&&!big||!this.gate('sp',big?900:5000))return;try{if(big)S.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=1.15;u.volume=on>1?.9:.55;u.pitch=big?1.1:1;const v=S.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v)u.voice=v;S.speak(u)}catch{}}};
