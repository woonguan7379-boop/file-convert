// 声音全部即时合成，没有用外来素材
let ac=null,out=null,nz=null,on=1,hum=null,last={};
export const snd={
 get ready(){return !!ac&&ac.state==='running'},get on(){return on},
 unlock(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();const c=ac.createDynamicsCompressor();c.threshold.value=-14;out=ac.createGain();out.gain.value=on?.8:0;out.connect(c);c.connect(ac.destination);nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;hum=ac.createGain();hum.gain.value=0;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=210;f.Q.value=3;const s=ac.createBufferSource();s.buffer=nz;s.loop=true;s.connect(f);f.connect(hum);hum.connect(out);s.start()}if(ac.state!=='running')ac.resume().catch(()=>{})},
 set(v){on=v;if(out)out.gain.value=v?.8:0},
 hum(v){if(hum)hum.gain.setTargetAtTime(v*.16,ac.currentTime,.2)},
 tone(f,t,v,type='sine',f2,at=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0005,n+t);o.connect(g);g.connect(out);o.start(n);o.stop(n+t+.02)},
 noise(t,v,f,q=1,f2,type='bandpass',at=0){if(!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime+at;s.buffer=nz;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,n);if(f2)b.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0005,n+t);s.connect(b);b.connect(g);g.connect(out);s.start(n,Math.random()*.5);s.stop(n+t+.02)},
 gate(k,ms){const n=performance.now();if(n-(last[k]||-9e9)<ms)return 0;last[k]=n;return 1},
 // 撞击：金属泛音 + 尖锐的一下 + 低音，力道越大低音越重
 hit(v){if(!this.gate('h',40))return;const k=Math.min(1,v/10),b=900+Math.random()*700;for(const[m,a,d]of[[1,.2,.5],[1.51,.15,.38],[2.27,.13,.3],[3.19,.1,.22],[4.43,.07,.16]])this.tone(b*m*(1+Math.random()*.02),d*(.3+.7*k),a*(.3+.9*k),'sine');this.noise(.035,.4+.5*k,5200,.6);this.noise(.1,.2*k,1700,.8);if(k>.45){this.tone(165,.26,.75*k,'sine',42);this.noise(.16,.5*k,420,.5,90,'lowpass')}if(k>.8)this.tone(58,.5,.6,'sine',30,.02)},
 pin(){this.tone(1040,.16,.2,'square',1560);this.tone(210,.2,.5,'sine',80);this.noise(.05,.3,2600)},
 vent(){this.noise(.8,.9,500,.5,90,'lowpass');this.tone(80,.7,.8,'sine',28)},
 warn(){this.tone(660,.1,.12,'square');this.tone(660,.1,.12,'square',0,.16)},
 crack(){for(let i=0;i<5;i++)this.noise(.09,.5,2200+Math.random()*2600,1.5,0,'bandpass',i*.05+Math.random()*.03);this.noise(.8,.4,300,1,80,'lowpass')},
 crown(){[1047,1319,1568,2093].forEach((f,i)=>this.tone(f,.4,.12,'sine',0,i*.06))},
 // 喊名字（用手机或电脑自带的声音）。一句没讲完就不插队，免得吵
 speak(t,big){const S=window.speechSynthesis;if(!on||!ac||!S)return;if(S.speaking&&!big||!this.gate('sp',big?900:3200))return;try{if(big)S.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=1.25;u.pitch=big?1.1:1;const v=S.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v)u.voice=v;S.speak(u)}catch{}},
 rim(v){if(this.gate('r',90)){this.tone(260,.14,.2,'triangle',140);this.noise(.06,.18,1400)}},
 dash(){if(this.gate('d',110))this.noise(.22,.16,700,1.2,2600)},
 guard(){this.tone(620,.3,.12,'sine',930);this.tone(930,.35,.08,'sine',1240,.05)},
 pop(){this.noise(.16,.3,5200,.6);this.tone(1800,.2,.12,'triangle',700)},
 ult(){this.tone(90,.7,.42,'sawtooth',260);this.noise(.7,.25,300,1,3400)},
 boom(){this.tone(110,.8,.9,'sine',32);this.noise(.7,.7,900,.5,120,'lowpass')},
 out(){this.tone(520,.6,.22,'triangle',90);this.noise(.35,.25,1800,.8,300)},
 gift(){[784,988,1319].forEach((f,i)=>this.tone(f,.28,.13,'triangle',0,i*.07))},
 tick(){this.tone(880,.09,.2,'square')},
 go(){this.tone(220,.9,.3,'sawtooth',440);this.tone(1320,.8,.2,'triangle');this.noise(.8,.3,600,1,4000)},
 wall(){this.noise(.6,.4,260,1,90,'lowpass');this.tone(70,.5,.45)},
 win(){[523,659,784,1047,1319].forEach((f,i)=>{this.tone(f,.6,.18,'triangle',0,i*.11);this.tone(f/2,.6,.1,'sawtooth',0,i*.11)})}};
