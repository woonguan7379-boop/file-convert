// 全部声音当场合成，没有用别人的音档。打击声先算成波形，手机小喇叭也听得到（重点放在 200–3000 赫兹）
let C,sfx,mus,amb,duck,buf={},mode=0,el,timer,next=0,bar=0;
const SR=44100,rs=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),nz=()=>rs()*2-1;
const mk=(d,f)=>{const n=Math.round(d*SR),a=new Float32Array(n);f(a,n);let m=0;for(const v of a)m=Math.max(m,Math.abs(v));const k=.96/(m||1);for(let i=0;i<n;i++)a[i]*=k*Math.min(1,(n-i)/300);return a};
const E=(t,a,d)=>t<0?0:t<a?t/a:Math.exp(-(t-a)/d);
// 小零件：带通噪音、下滑的鼓身、金属泛音
const noise=(a,t0,at,dec,f0,f1,q,v)=>{let lo=0,bp=0;const s=Math.round(t0*SR);for(let i=Math.max(0,s);i<a.length;i++){const t=(i-s)/SR,e=E(t,at,dec);if(t>at+dec*8)break;const f=f1+(f0-f1)*Math.exp(-t/dec),w=2*Math.sin(Math.PI*Math.min(.24,f/SR)),x=nz();lo+=w*bp;const hp=x-lo-bp/q;bp+=w*hp;a[i]+=bp*e*v}};
const body=(a,t0,f0,f1,sw,dec,v,dr=2)=>{let p=0;const s=Math.round(t0*SR);for(let i=s;i<a.length;i++){const t=(i-s)/SR;p+=6.2832*(f1+(f0-f1)*Math.exp(-t/sw))/SR;a[i]+=Math.tanh(Math.sin(p)*dr+Math.sin(p*2)*.35*dr)*E(t,.001,dec)*v}};
const metal=(a,t0,b,dec,v,P=[1,1.51,2.32,2.76,3.9,5.4,6.8,8.9])=>{const s=Math.round(t0*SR);P.forEach((m,k)=>{const f=b*m*(1+nz()*.006),d=dec/(1+k*.45),ph=rs()*6;if(f>16000)return;for(let i=s;i<a.length;i++){const t=(i-s)/SR;a[i]+=Math.sin(6.2832*f*t+ph)*E(t,.0008,d)*v/(1+k*.35)}})};
const crush=(a,t0,len,n,v)=>{for(let k=0;k<n;k++){const u=rs();noise(a,t0+u*u*len,.0005,.006+rs()*.012,900+rs()*2600,500,2,v*(1-u*.6))}};
const sat=(a,d)=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));d/=Math.max(1,m*.6);for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*d)};
const MAKE={
 // 剑：清脆的“唰—嚓”，后面带一点金属尾音
 // 斧：闷、重、骨头碎
 block0:()=>mk(.5,a=>{noise(a,0,.0004,.01,5600,3000,.9,1.4);metal(a,0,1640,.045,.4,[1,1.37,1.83,2.41,3.17]);body(a,0,430,210,.02,.05,.8);sat(a,2)}),
 block1:()=>mk(.8,a=>{noise(a,0,.0004,.016,5000,2200,.8,1.8);metal(a,0,1130,.07,.45,[1,1.41,1.93,2.57,3.3]);body(a,0,380,130,.03,.12,1.4,3);sat(a,1.3)}),
 // 拼刀：短、硬、刮的感觉。没有长长的单音，才不会像敲钟
 clang:()=>mk(.62,a=>{noise(a,0,.0004,.008,5600,3200,.95,1.1);noise(a,.004,.0006,.045,5200,2300,.9,1.3);for(const[t,f,v]of[[0,1730,.55],[.011,2290,.5],[.026,1410,.45]])metal(a,t,f,.085,v,[1,1.37,1.83,2.41,3.17,4.23,5.09]);body(a,0,300,92,.018,.07,.7,2);noise(a,.03,.02,.10,5200,2400,2,.8);crush(a,.05,.24,12,.4);soft(a,7)}),
 thud:()=>mk(.5,a=>{body(a,0,300,84,.04,.13,1.6,3);noise(a,0,.002,.09,900,260,.8,1.5);noise(a,.03,.01,.12,2600,900,.8,.5)}),
 splash:()=>mk(.5,a=>{noise(a,0,.004,.12,2600,700,.7,1.2);for(let k=0;k<7;k++)noise(a,.04+rs()*.2,.002,.014,1600+rs()*2200,1200,5,.5)}),
 step:()=>mk(.14,a=>{noise(a,0,.002,.03,1500,500,.8,1.2);noise(a,.015,.003,.03,3600,1800,1.2,.5)}),
 wsword:()=>mk(.22,a=>noise(a,0,.05,.045,1500,4600,1.6,1)),wswordH:()=>mk(.36,a=>{noise(a,0,.08,.07,900,4200,1.5,1);noise(a,0,.07,.08,500,1500,1.2,.6)}),
 waxe:()=>mk(.36,a=>{noise(a,0,.09,.075,420,1300,1.4,1);noise(a,0,.1,.06,1100,2300,1.3,.4)}),waxeH:()=>mk(.55,a=>{noise(a,0,.15,.11,300,1100,1.3,1);noise(a,0,.15,.09,900,2200,1.2,.45)}),
 power:()=>mk(1.1,a=>{const n=a.length;let p=0,lo=0;for(let i=0;i<n;i++){const u=i/n;p+=6.2832*(110+330*u*u)/SR;lo+=.25*(nz()-lo);a[i]=(Math.tanh(Math.sin(p)*2)*.5+lo*.9*u)*Math.pow(u,1.2)*(u>.9?(1-u)*10:1)}metal(a,0,1560,.5,.3)}),
 spec:()=>mk(.5,a=>{metal(a,0,1980,.2,.3);noise(a,0,.05,.12,900,3800,1.4,.9)}),
 // 配乐用：太鼓、边击、拨弦
 taiko:()=>mk(.9,a=>{body(a,0,210,78,.05,.26,1.7,2.4);noise(a,0,.001,.035,1100,320,.8,1.3);sat(a,1.2)}),taikoL:()=>mk(1.5,a=>{body(a,0,150,56,.07,.5,2,3);noise(a,0,.002,.06,700,220,.8,1.4);sat(a,1.2)}),
 rim:()=>mk(.12,a=>{noise(a,0,.0005,.013,2700,1700,3,1.4);body(a,0,860,620,.01,.018,.6)}),bell:()=>mk(3,a=>metal(a,0,392,1.1,.4,[1,2.02,2.74,4.1,5.3]))};
// ---------- 打击声：一层一层错开放，每种做 3 个版本轮流播，才不会像机器 ----------
// 房间的回音：几条短延迟，让声音像在空旷的地方，不是贴在耳边
const room=(a,v,sec)=>{const n=a.length,o=new Float32Array(n);for(const[ms,g]of[[23.1,.62],[31.7,.58],[41.3,.54],[53.9,.5]]){const D=Math.round(ms*SR/1000),b=new Float32Array(D);let k=0,lp=0;const fb=Math.pow(.001,ms/1000/sec);for(let i=0;i<n;i++){const y=b[k];lp+=.32*(y-lp);b[k]=a[i]+lp*fb;k=(k+1)%D;o[i]+=y*g}}for(let i=0;i<n;i++)a[i]+=o[i]*v*.4};
// 刀切进去：很短的沙声，频率往下滑
const slice=(a,t,len,f0,f1,v)=>{noise(a,t,.002,len*.35,f0,f1,1.1,v);noise(a,t+.004,.004,len*.5,f0*.55,f1*.6,1.4,v*.6)};
// 肉和衣服：闷，没有音高
const meat=(a,t,len,f,v)=>{noise(a,t,.0012,len*.4,f*2.2,f*.7,.75,v);noise(a,t+.012,.003,len*.6,f*1.1,f*.45,.9,v*.8);body(a,t,f*.62,f*.24,.022,len*.7,v*.55,1.1)};
// 湿的声音：很多小气泡
const wet=(a,t,len,n,v)=>{for(let k=0;k<n;k++){const u=rs();noise(a,t+u*len,.003,.007+rs()*.012,500+rs()*1500,300+rs()*500,3.5,v*(1-u*.55)*(.5+rs()*.5))}};
// 钢：很多不成比例的泛音，高音先消失
const steel=(a,t,f,dec,v)=>{const P=[];let m=1;for(let k=0;k<13;k++){P.push(m);m*=1.13+rs()*.24}const s0=Math.round(t*SR);P.forEach((m,k)=>{const q=f*m;if(q>13000)return;const d=dec/(1+m*.55),p=rs()*6.28,g=v*(.35+rs()*.65)/(1+k*.12);for(let i=s0;i<a.length;i++){const x=(i-s0)/SR;if(x>d*8)break;a[i]+=Math.sin(6.2832*q*x+p)*E(x,.0015,d)*g*.35}})};
const crack=(a,t,v)=>{noise(a,t,.0003,.004,4200,2600,.7,v);noise(a,t+.007,.0003,.006,2500,1300,1.2,v*.7);noise(a,t+.016,.0004,.008,1700,900,1.6,v*.45)};
const soft=(a,d)=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));for(let i=0;i<a.length;i++){const x=a[i]/m*d;a[i]=x/(1+Math.abs(x)*.55)}};
// k：0 轻 1 重 2 打倒；w：剑比较高、快，斧头比较低、慢
const HIT={
 a:(w,k)=>mk([.32,.6,1.5][k],a=>{const x=w==='axe',f=x?330:520,L=x?1.35:1;if(!x)slice(a,0,.07+k*.03,5200,1800,.9);crack(a,0,x?.55:.3+k*.2);meat(a,.003,(.1+k*.07)*L,f,1.5);if(k)meat(a,.034,.13*L,f*.62,1.1);wet(a,.03,.07+k*.09,7+k*11,.75);if(x)crush(a,.012,.06+k*.09,5+k*10,.7);soft(a,1.5);if(k)room(a,k>1?.8:.28,k>1?.9:.3)}),
 b:(w,k)=>mk([.42,.95,2][k],a=>{const x=w==='axe';slice(a,0,(x?.07:.1)+k*.05,x?4200:7800,x?1300:2700,1.3);steel(a,.003,x?620:1450,[.09,.28,.7][k],x?.34:.42);meat(a,.006,.08+k*.06,x?360:600,.95);if(k)crack(a,.002,.6);if(k)noise(a,.03,.02,.09+k*.05,6200,3600,1.6,.32);soft(a,1.4);if(k)room(a,k>1?.8:.34,k>1?1.1:.42)}),
 c:(w,k)=>mk([.36,.85,2.2][k],a=>{const x=w==='axe',f=x?240:330;crack(a,0,1.1);body(a,.001,f*2.1,f*.72,.03,[.07,.15,.3][k],1.6,1.6);noise(a,.002,.0008,[.03,.07,.16][k],x?1700:2300,420,.7,1.7);if(k){body(a,.016,f*1.2,f*.45,.05,.2,.55,1.5);noise(a,.02,.006,.14,900,300,.8,.6);crush(a,.03,.16+k*.1,12+k*8,.4)}soft(a,2.1);if(k)room(a,k>1?.55:.3,k>1?1.3:.5)})};
const CUT={a:()=>mk(.24,a=>{slice(a,0,.08,6000,2000,1);meat(a,.002,.06,560,1.2);wet(a,.02,.06,6,.6);soft(a,1.5)}),b:()=>mk(.34,a=>{slice(a,0,.1,8500,3000,1.3);steel(a,.002,1900,.1,.4);meat(a,.004,.05,640,.7);soft(a,1.4)}),c:()=>mk(.26,a=>{crack(a,0,1);body(a,0,760,260,.02,.05,1.2,1.5);noise(a,.001,.0008,.03,3000,700,.7,1.4);soft(a,2)})};
export const SETS=[['r','真实录制','刀砍、斧劈的真实音效'],['a','砍肉','闷、湿，像真的砍到身体'],['b','钢刀','清脆，刀锋带金属尾音'],['c','重拳','爆、厚，像动画里的重击']];
let set='r',PCM={},hb={};try{const v=localStorage.getItem('hitset2');if(v==='r'||HIT[v])set=v}catch{}
const pcm=(k,f)=>PCM[k]||(PCM[k]=f());
// 载入画面时就先算好，第一次打中才不会顿
const jobs=()=>{const q=[];for(const[z]of SETS.filter(q=>q[0]!=='r').sort((p,r)=>(r[0]===set)-(p[0]===set)))for(let v=0;v<3;v++){for(const w of['sword','axe'])for(const k of[0,1])q.push([z+w+k+v,()=>HIT[z](w,k)]);q.push([z+'cut'+v,CUT[z]]);if(!v)for(const w of['sword','axe'])q.push([z+w+2+v,()=>HIT[z](w,2)])}return q};
export const prep=()=>{fetchAll();const q=jobs();const go=()=>{const j=q.shift();if(!j)return;pcm(...j);setTimeout(go,15)};setTimeout(go,300)};
const hbuf=(z,n,f)=>{const k=z+n;if(!hb[k]){const p=pcm(k,f),b=C.createBuffer(1,p.length,SR);b.copyToChannel(p,0);hb[k]=b}return hb[k]};
let rr=0,wsG=null;
const hush=()=>{if(wsG&&C){const t=C.currentTime;wsG.gain.cancelScheduledValues(t);wsG.gain.setTargetAtTime(0,t,.008);wsG=null}};
const HJ=(n,f,v,r=.05,z=set)=>{if(!C||C.state!=='running')return;hush();const s=C.createBufferSource(),g=C.createGain();s.buffer=hbuf(z,n,f);s.playbackRate.value=1+(Math.random()*2-1)*r;g.gain.value=v*(.93+Math.random()*.07);s.connect(g);g.connect(sfx);s.start();cnt[z+n]=(cnt[z+n]||0)+1};
export const getSet=()=>set;export const setSet=z=>{set=z;try{localStorage.setItem('hitset2',z)}catch{}};
export const HITS=HIT;
// ---------- 录好的声音（sfx/ 里的档案）：读得到就用，读不到就用上面合成的 ----------
const NAMES='sL0 sL1 sL2 sH0 sH1 sH2 aL0 aL1 aL2 aH0 aH1 aH2 bl0 bl1 bl2 cl2 ws0 ws1 ws2 wa0 wa2 dr0 fa0 fa1 fa2 fi0 fi1 fi2 qu0 qu1 qu2 vs0 vs1 vs2 vs3 vs4 vs5 vs6 vs7 vs8 va0 va1 va2 va3 va4 va5 va6 va7 va8 vr0 vr1 vr2 vr3 vr4 '.trim().split(' ').concat(['ga','gb','gc','vx'].flatMap(p=>[0,1,2,3,4,5,6,7,8].map(i=>p+i)));
const raw={},smp={};let got=0;
const fetchAll=()=>{if(got)return;got=1;for(const n of NAMES)fetch('./sfx/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{raw[n]=b;decode()}).catch(()=>{})};
const decode=()=>{if(!C)return;for(const n in raw){const b=raw[n];delete raw[n];C.decodeAudioData(b,o=>{smp[n]=o},()=>{})}};
export const loaded=()=>Object.keys(smp).length;
// n 名字，v 音量，at 几秒后，off 从哪里开始，len 最长放多久（后面淡掉）
const SM=(n,v=1,{r=.04,at:t0=0,off=0,len=0,rate=1,out=sfx}={})=>{const b=smp[n];if(!b||!C||mode>1||C.state!=='running')return null;const s=C.createBufferSource(),g=C.createGain(),t=C.currentTime+t0;s.buffer=b;s.playbackRate.value=rate*(1+(Math.random()*2-1)*r);g.gain.value=v;if(len){g.gain.setValueAtTime(v,t+len*.55);g.gain.exponentialRampToValueAtTime(.001,t+len)}s.connect(g);g.connect(out);s.start(t,off);if(len)s.stop(t+len+.02);cnt[n]=(cnt[n]||0)+1;return{s,g}};
const pick=(a,n)=>a+(rr++%n);
// 人声：每个人同时只说一句，重要的盖掉不重要的
const say={};
export const voice=(ch,n,pri=1,o={})=>{if(!C||mode>1)return;const t=C.currentTime,p=say[ch];if(p&&p.end>t&&p.pri>pri)return;const b=smp[n];if(!b)return;if(p&&p.end>t){p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.02)}const x=SM(n,o.v||.62,{r:o.r??.015,...o});if(x){say[ch]={g:x.g,s:x.s,pri,end:t+(o.at||0)+b.duration};if(b.duration>.8)dip(.55,b.duration)}};
export const hushAll=()=>{if(!C)return;for(const k in say){say[k].g.gain.setTargetAtTime(0,C.currentTime,.03);say[k].end=0}for(const x of later)try{x.s.stop()}catch{}later.length=0};
const later=[];const LT=(...a)=>{const x=SM(...a);if(x)later.push(x)};
// 大招动画的声音：拔刀、冲、出刀、火
export const cine=first=>{later.length=0;if(first){LT('dr0',.7,{off:.17,at:.12});LT('ws1',.8,{at:.98,rate:.8});LT('sH0',.8,{at:1.86});LT('fi0',.95,{at:1.72});LT('fi2',.8,{at:2.5})}else{LT('sH0',.8,{at:.02});LT('fi1',.95,{at:0});LT('fi2',.8,{at:.62})}dip(.3,first?2.8:1)};
const NT=[146.83,155.56,196,220,233.08,293.66,311.13,392,440,466.16,587.33];// D 调都节音阶
const pluck=f=>mk(1.6,(a,n)=>{const N=Math.round(SR/f),r=new Float32Array(N);for(let i=0;i<N;i++)r[i]=nz();let k=0,l=0;for(let i=0;i<n;i++){const v=r[k],m=r[(k+1)%N];r[k]=(v*.5+m*.5)*.9945;k=(k+1)%N;l+=.6*(v-l);a[i]=l*.8+v*.3}noise(a,0,.0005,.012,3200,1800,2,.5)});
export function build(ctx){const B={};for(const k in MAKE)B[k]=MAKE[k]();NT.forEach((f,i)=>B['p'+i]=pluck(f));const o={};for(const k in B){const b=ctx.createBuffer(1,B[k].length,SR);b.copyToChannel(B[k],0);o[k]=b}return o}
const at=(ctx,b,out,t,v,r=1)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.value=v;s.connect(g);g.connect(out);s.start(t);return s};
// 原创配乐：太鼓打底，拨弦走旋律，尺八拉长音。8 小节一轮，AB 两段
export const BPM=104,BAR=240/BPM;
const DR=['T..kT.k.T..kT.kk','T..kT.k.TT.kT.TT'],PL=[[0,,3,,4,,3,,2,,3,,1,,0,],[5,,4,,3,,,3,4,,3,,2,,1,],[0,,3,,5,,6,,5,,4,,3,,,3],[2,,3,,1,,0,,,,0,1,2,,1,],[5,,8,,9,,8,,7,,8,,6,,5,],[8,,7,,6,,5,,4,,5,,3,,,],[5,,6,,8,,6,,5,,4,,3,,4,],[3,,2,,1,,0,,0,,,,,,,]];
const FL=[[2,5,.9],[4,8,.75],[6,7,.5],[6.5,6,.9]];
export function music(ctx,out,b,t0,n){const s=BAR/16,sec=Math.floor(n/8)%2,i=n%8,full=n>=2;
 const d=DR[i%4===3?1:0];if(full)for(let k=0;k<16;k++){const c=d[k];if(c==='T')at(ctx,b.taiko,out,t0+k*s,k%4?.42:.6,k%8===6?1.12:1);if(c==='k')at(ctx,b.rim,out,t0+k*s,.2)}
 if(full&&i%2===0)at(ctx,b.taikoL,out,t0,.72);else if(!full)at(ctx,b.taikoL,out,t0,.6);if(i===7)for(let k=8;k<16;k++)at(ctx,b.taiko,out,t0+k*s,.22+k*.022,1+k*.012);if(n%8===0)at(ctx,b.bell,out,t0,.24);
 (PL[(i+(sec?4:0))%8]).forEach((q,k)=>{if(q===undefined)return;at(ctx,b['p'+q],out,t0+k*s,k%4?.4:.56);if(sec&&k%4===0&&q>=5)at(ctx,b['p'+(q-5)],out,t0+k*s+.012,.3)});
 // 低音长线
 for(const[f,v]of[[73.42*2,.1],[110*2,.05]]){const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=f*(i===3||i===7?.9438*1.0:1);l.type='lowpass';l.frequency.value=420;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+.3);g.gain.setValueAtTime(v,t0+BAR-.25);g.gain.linearRampToValueAtTime(0,t0+BAR+.05);o.connect(l);l.connect(g);g.connect(out);o.start(t0);o.stop(t0+BAR+.1)}
 // 尺八
 if(n>=4)for(const[x,q,len]of FL)if(Math.floor(x)===i){const t=t0+(x%1)*BAR,D=len*BAR*1.05,o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),vb=ctx.createOscillator(),vg=ctx.createGain(),f=NT[q]*(sec?1:1);o.type='sine';o2.type='triangle';for(const z of[o,o2]){z.frequency.setValueAtTime(f*.955,t);z.frequency.exponentialRampToValueAtTime(f,t+.14)}vb.frequency.value=5.2;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.014,t+D*.7);vb.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);const g2=ctx.createGain();g2.gain.value=.3;o2.connect(g2);g2.connect(g);o.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.17,t+.12);g.gain.linearRampToValueAtTime(.12,t+D*.6);g.gain.linearRampToValueAtTime(0,t+D);g.connect(out);const ns=at(ctx,b.wsword,g,t,.25,.35);for(const z of[o,o2,vb]){z.start(t);z.stop(t+D+.05)}}}
// iPhone：手指“放开”那一刻才准开声音；而且静音键会把网页声音关掉，所以同时放一条无声的音乐，让系统当成在播音乐
function silent(){const n=4410,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,s)=>{for(let i=0;i<s.length;i++)b[o+i]=s.charCodeAt(i)};w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8820,true);v.setUint32(28,8820,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);let s='';for(const x of b)s+=String.fromCharCode(x);return'data:audio/wav;base64,'+btoa(s)}
export function unlock(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 if(!C){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();const co=C.createDynamicsCompressor();co.threshold.value=-9;co.ratio.value=8;co.attack.value=.002;co.release.value=.09;co.connect(C.destination);sfx=C.createGain();sfx.connect(co);duck=C.createGain();duck.connect(co);mus=C.createGain();mus.connect(duck);amb=C.createGain();amb.connect(duck);buf=build(C);decode();
  const L=SR*2,rb=C.createBuffer(1,L,SR),d=rb.getChannelData(0);for(let i=0;i<L;i++)d[i]=Math.random()*2-1;for(const[f,q,v]of[[420,.5,.05],[2600,.4,.018]]){const s=C.createBufferSource(),b=C.createBiquadFilter(),g=C.createGain();s.buffer=rb;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=v;s.connect(b);b.connect(g);g.connect(amb);s.start()}
  setMode(mode);next=0;timer=setInterval(sched,120)}
 if(C.state!=='running')C.resume().catch(()=>{});if(!el){el=new Audio(silent());el.loop=true;el.setAttribute('playsinline','')}if(el.paused)el.play().catch(()=>{})}
function sched(){if(!C||C.state!=='running'||document.hidden)return;const t=C.currentTime;if(next<t){next=t+.12;bar=bar&&0}while(next<t+.7){music(C,mus,buf,next,bar);bar++;next+=BAR}}
export const MODES=['声音：全开','只有打击声','声音：关'];
export function setMode(m){mode=m;if(!C)return;const t=C.currentTime;sfx.gain.setTargetAtTime(m<2?1:0,t,.02);mus.gain.setTargetAtTime(m<1?.42:0,t,.05);amb.gain.setTargetAtTime(m<2?1:0,t,.05)}
const J=(n,v=1,r=.05)=>{if(!C||mode>1||C.state!=='running')return;at(C,buf[n],sfx,C.currentTime,v,1+(Math.random()*2-1)*r);cnt[n]=(cnt[n]||0)+1};
export const cnt={};export const info=()=>({state:C&&C.state,playing:el&&!el.paused,bar});
const dip=(v,d)=>{if(!C)return;const t=C.currentTime;duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(v,t);duck.gain.linearRampToValueAtTime(1,t+d)};
export const hit=(w,p)=>{if(mode>1)return;const k=(w==='axe'?'a':'s')+(p?'H':'L');if(set==='r'&&smp[k+0]){hush();const i=rr++%3;SM(k+i,[1,1,1.05][p],{rate:p>1?.88:1});HJ(w+Math.min(p,1)+i,()=>HIT.a(w,Math.min(p,1)),[.42,.4,.5][p],.05,'a');if(w==='axe'&&p)SM(pick('qu',3),.5);if(p>1)SM('fa0',.6,{at:.03,rate:.9})}else{const z=set==='r'?'a':set,v=p>1?0:rr++%3;HJ(w+p+v,()=>HIT[z](w,p),[.85,1,1.05][p],p>1?.02:.05,z)}dip([.7,.35,.15][p],[.12,.35,1][p])};
export const cut=()=>{if(mode>1)return;if(set==='r'&&smp.sL0){SM(pick('sL',3),1,{r:.08});HJ('cut'+rr%3,CUT.a,.5,.08,'a')}else{const z=set==='r'?'a':set;HJ('cut'+rr++%3,CUT[z],.95,.08,z)}dip(.4,.15)};
export const preview=(z,w,p)=>{if(!C)return;const go=()=>{at(C,buf['w'+w+(p?'H':'')],sfx,C.currentTime,.4);setTimeout(()=>{if(z==='r'){const o=set;set='r';hit(w,p);set=o}else HJ(w+p+rr++%3,()=>HIT[z](w,p),1,.04,z)},p?170:110)};C.state==='running'?go():C.resume().then(go)};
export const whoosh=(w,big)=>{if(!C||mode>1||C.state!=='running')return;if(set==='r'&&smp.ws0&&smp.wa0){const i=rr++%2,x=w==='axe'?SM(i?'wa2':'wa0',big?.62:.48,{off:i?.15:.08}):SM('ws'+rr%3,big?.6:.46,{rate:big?.84:1});wsG=x&&x.g;return}const s=C.createBufferSource(),g=C.createGain();s.buffer=buf['w'+w+(big?'H':'')];s.playbackRate.value=1+(Math.random()*2-1)*.1;g.gain.value=big?.5:.36;s.connect(g);g.connect(sfx);s.start();wsG=g};
export const block=(w,p)=>{if(set==='r'&&smp.bl0){SM(p?'bl1':pick('bl',3),p?.95:.75,{len:p?.3:.2,rate:w==='axe'?.88:1});J('block'+(p?1:0),.3)}else J('block'+(p?1:0),.8)};
// 拼刀：录音只留前面最硬的 0.24 秒，不留长尾音，才不会像敲钟
export const clang=()=>{if(set==='r'&&smp.cl2){SM('cl2',.85,{len:.24,r:.02});J('clang',.5,.02)}else J('clang',1,.02);dip(.3,.6)};
// 开山落地：两层地震、火、最低的一下闷响
export const slam=()=>{SM('qu0',1.1,{rate:.72,r:0});SM('qu2',.9,{at:.05,rate:.85,r:0});SM('aH1',.9,{rate:.75,r:0});SM('fi0',.95,{at:.03,rate:.8,r:0});SM('fi2',.75,{at:.3,rate:.85,r:0});SM('fa0',1,{rate:.6,r:0});J('thud',1.2,0);dip(.12,1.6)};export const erupt=i=>{SM('fi'+i%3,.5,{r:.12,rate:.95});SM('qu'+i%3,.4,{r:.12,rate:1.15})};export const hush2=()=>dip(.06,.5);
export const quake=()=>{SM(pick('qu',3),.95)||thud(1)};export const fire=(v=.8)=>SM(pick('fi',3),v);
export const thud=(v=1)=>{SM(pick('fa',3),.8*v)?J('thud',.25*v):J('thud',.75*v)};export const step=(v=1)=>J('step',.16*v,.15);export const splash=(v=1)=>J('splash',.4*v,.15);
export const power=()=>{J('power',.8,0);dip(.25,.9)};export const spec=()=>J('spec',.5,.02);
