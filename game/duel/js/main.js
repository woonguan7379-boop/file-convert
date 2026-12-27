import './dmath.js';
import * as T from 'three';
import {IX} from './fighter.js';
import {stage,STAGES,RAND,roll} from './stage.js';
import {Net,open as openRoom,site} from './net.js';
import {FX} from './fx.js';
import {P,Game,CDT} from './game.js';
import {STOP,KIT,MOVELIST} from './kit.js';
import * as S from './sound.js';
import {rigReady,ensure,isReady,trim} from './rig.js';
import {CAST,IDS} from './cast.js';
import {player} from './play.js';
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});ren.toneMapping=T.NoToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,160),st=stage(scene,ren),fx=new FX(scene,cam);
const E={shake:0,zoom:0,zv:0,cp:new T.Vector3(0,1,0),combo:0,ct:0,q:2};const sh=new T.Vector3(),shp=new T.Vector3();
let g,my='bai';let shot=null;const hv=q=>!!q.K.heavy,sw=q=>q.K.heavy||q.w==='scythe'?'axe':'sword';
const show=(i,a)=>{const f=pl[i].f;f.root.visible=a;for(const s of f.sc)s.m.visible=a};
const all=Object.fromEntries(IDS.map(k=>[k,[]]));let pl,me=0,net=null,scr='fight',wins=[0,0],over=0,sel={a:'bai',b:'tie',st:'rand'};
// 日语人声：0 剑客 1 斧手的档名；同一个人同时只说一句
const vo=(q,n,pri,o={})=>S.voice('p'+q.i,CAST[q.c].v+n,pri,{rate:(CAST[q.c].vr||1)*(q.i&&pl[0].c===pl[1].c?.93:1),...o}),ref=(n,at=0)=>S.voice('ref','vr'+n,5,{at,v:.7});
// 白笠大招的动画：第一次放全部（3 秒），之后只放出刀那一段。点一下可以跳过（联机时两边要同步，不能跳）
const cv=$('cv');let cvOn=0;const cvOK=()=>cv.readyState>=3&&!cv.error;
const prime=()=>{if(prime.d)return;prime.d=1;cv.load();const p=cv.play();if(p)p.then(()=>{if(!cvOn){cv.pause();cv.currentTime=0}}).catch(()=>{prime.d=0})};
function cineEnd(){if(!cvOn)return;cvOn=0;cv.pause();$('cine').hidden=true;if(scr==='fight'&&!calm)st.flash(0xffe2b0,.9)}
function cast(w,e){my=w;e=e||(w==='bai'?'tie':'bai');for(const k in all)for(const q of all[k])if(q){q.f.root.visible=false;for(const s of q.f.sc)s.m.visible=false}
 trim([w,e]);pl=[w,e].map((k,i)=>{const q=all[k][i]||(all[k][i]=new P(scene,k,i));q.f.root.visible=true;for(const s of q.f.sc)s.m.visible=true;q.f.alt(i&&w===e?1:0);q.reset();return q});const mode=g?g.mode:'fight';g=new Game(pl[0],pl[1],ev);g.mode=mode;for(const q of pl){q.pw=1;q.df=1;q.rg=0;q.hr=0}cineEnd();wins=[0,0];over=0;
 pl.forEach((q,i)=>{$('n'+i).textContent=q.K.name;$('f'+i).src='./art/fc_'+q.c+'.jpg';$('h'+i).style.setProperty('--c','#'+q.K.col.toString(16).padStart(6,'0'))});fx.cut(0);fx.cut(1);E.combo=0;$('cmb').innerHTML='';hud()}
const mx=v=>calm?0:v;
function note(s,ms=900){const e=$('note');e.textContent=s;e.className='';void e.offsetWidth;e.className='on';clearTimeout(note.t);note.t=setTimeout(()=>e.className='',ms)}
function cine(q,o){cvOn=1;$('cine').hidden=false;$('cine').className=cvOK()?'':'no';S.cine(o.first);if(o.first)vo(q,6,6,{at:1.05});const t=o.first?0:1.86;try{cv.currentTime=t}catch{}const p=cv.play();if(p)p.catch(()=>{$('cine').className='no';if(!net&&g.cine>0)g.cine=1})}
$('cine').addEventListener('pointerdown',e=>{e.preventDefault();if(net||g.cine<=1)return;g.cine=1;S.hushAll()});
function ev(k,q,o){const f=q&&q.f;
 if(k==='trail'){const d0=q.atk&&q.atk.d,fire=q.st==='pass'||d0&&(d0.p>0||d0.sp)?1:0,c=new T.Color(fire?q.K.col:q.c==='bai'?0xffd27a:q.K.col2),p0=f.prev,x0=f.px,l0=f.pl;for(let s=1;s<=6;s++){const u=s/6,p=p0.map((v,j)=>v+(f.pose[j]-v)*u),b=f.blade(p,x0+(f.x-x0)*u,l0+(f.lift-l0)*u);fx.trail(q.i,b[0],b[1],c,fire)}
  const tip=f.blade(f.pose,f.x,f.lift)[1];if(fire&&tip.y<.14&&q.atk&&!q.atk.gr){q.atk.gr=1;fx.rocks(new T.Vector3(tip.x,0,0),9,.6);fx.dust(tip.x,7,.6);S.splash(.7);E.shake=Math.max(E.shake,mx(.5))}if(fire&&!calm)fx.embers(tip,2,1,f.face*.5);else if(!calm&&g.tk%2===0)fx.embers(tip,1,.7);if(tip.y<.16&&g.tk%2===0)fx.water(tip.x,4,.9,tip.z)}
 else if(k==='cut')fx.cut(q.i);
 else if(k==='swing'){const d=o,m=q.atk&&q.atk.m;if(d.sup){if(q.c!=='bai'||!g.cineOn)vo(q,6,6)}else if(d.sp)vo(q,m==='S2'?2:1,3);else if(m==='H'||m==='jH'||m==='cH')vo(q,2,2);else if(m==='L'&&q.atk.n===q.K.L.length-1)vo(q,1,1);else if(Math.random()<.45)vo(q,0,1)}
 else if(k==='whoosh')S.whoosh(sw(q),o);
 else if(k==='step'){S.step(hv(q)?1.5:.7);fx.water(f.x,hv(q)?4:2,.45)}
 else if(k==='jump'){S.step(1.4);fx.water(f.x,7,.7)}
 else if(k==='dash'){S.step(1.6);fx.water(f.x,8,.7)}
 else if(k==='land'){S.splash(hv(q)?1:.6);fx.water(f.x,hv(q)?16:10,.8);if(hv(q))E.shake=Math.max(E.shake,mx(.22))}
 else if(k==='fall'){S.thud(o);S.splash(o);fx.water(f.x,o>.5?26:10,1.1);fx.dust(f.x,8,o);E.shake=Math.max(E.shake,mx(.5*o))}
 else if(k==='quake'&&q.atk&&q.atk.d.sup){const x=f.x+(f.blade(f.pose,f.x,0)[1].x-f.x)*.66,P=new T.Vector3(x,.1,0),c=q.K.col,D=f.face;S.slam();fx.rocks(P,40,1.9);fx.lava(x,0,5.2,150);fx.spikes(x,-.3,7,1.25,0,1);fx.spikes(x,.35,5,.62,0,1.1);fx.pillar(x,-.75,1.7,3.7,46);fx.pillar(x-D*.75,-.95,1.1,2.4,36);fx.pillar(x+D*.75,-.95,1.2,2.8,40);fx.show('ringG',34,new T.Vector3(x,.03,0),1,1,0,0xffb060,1,7);fx.show('ringG2',44,new T.Vector3(x,.04,0),.7,.7,0,c,.8,8);fx.show('ringF',22,new T.Vector3(x,.5,0),.8,.8,0,0xffe0b0,.7,5);fx.show('rays',20,new T.Vector3(x,.6,0),3.6,3.6,.4,0xffc070,.9,1.5);fx.dust(x,20,2);fx.embers(new T.Vector3(x,.3,0),50,2.2);fx.sparks(P,1,24,1.7,0xffe0a0,0xff6a10);fx.sparks(P,-1,24,1.7,0xffe0a0,0xff6a10);fx.glow(new T.Vector3(x,.7,.3),34,0xff7a20);E.cp.set((x+f.x)/2,1,0);st.flash(0xffe6c0,calm?.3:1);E.im=calm?0:7;E.shake=Math.max(E.shake,mx(2.6));E.zv+=mx(.2)}
 else if(k==='quake'){const x=f.blade(f.pose,f.x,0)[1].x;fx.water(x,30,1.5);fx.rocks(new T.Vector3(x,0,0),12,.85);fx.show('ringG',26,new T.Vector3(x,.03,0),.7,.7,0,q.K.col,.6,3.8);S.quake();S.splash(1);E.shake=Math.max(E.shake,mx(1.1))}
 else if(k==='hit'){const{P,d,dir,ko,ctr}=o,p=ko?2:d.p,c=q.K.col,c2=q.K.col2,a=dir>0?d.ang:180-d.ang;E.cp.copy(P);S.hit(sw(q),p);if(ko)KO(q,o.o);else if(p||Math.random()<.4)vo(o.o,p?4:3,p?4:3);
  const ax=hv(q);fx.blood(P,dir,[9,22,40][p],d.ang);fx.sparks(P,dir,[12,22,36][p],1+p*.3,c2,c);fx.show('star',9+p*4,P,.5+p*.3,.5+p*.3,.2,0xffffff,.95,1.35);fx.show('slash',10+p*5,P,2+p*1,.2+p*.14,a*Math.PI/180,c,1,1.25);
  if(p){fx.show('rays',12+p*3,P,1.8+p*.6,1.8+p*.6,Math.random()*6,c2,.85,1.45);st.flash(c,calm?.25:p>1?1:.72);fx.show('ringG',22+p*4,new T.Vector3(P.x,.03,0),.7,.7,0,c,.5,3.6);fx.water(P.x,14*p,1)}
  fx.glow(P,6+p*9,c);if(!calm)fx.embers(P,[4,14,26][p],1.6,dir*.6);E.shake=Math.max(E.shake,mx([ax?.45:.3,ax?1.3:.8,1.6][p]));E.zv+=mx([.018,ax?.075:.06,.15][p]);
  if(q.i===me){E.combo=o.o.taken;E.ct=70;if(E.combo>1)$('cmb').innerHTML=`<b>${E.combo}</b>连`}if(!ko&&ctr&&q.i===me)note('破招');hud()}
 else if(k==='armor'){const{P,d,dir}=o;S.block(sw(q),1);fx.sparks(P,-dir,16,1,0xffffff,0xdcc8ff);fx.show('ringF',14,P,.4,.4,0,0xdcc8ff,.8,2.6);fx.glow(P,8,0x9a6cff);E.shake=Math.max(E.shake,mx(.35));if(q.i===me)note('砍不断！',650);hud()}
 else if(k==='block'){const{P,d,dir}=o;E.cp.copy(P);S.block(sw(q),d.p);P.x-=dir*.12;fx.sparks(P,-dir,d.p?20:11,.9,0xffffff,0xaab0b6);hud();fx.show('star',9,P,.42+d.p*.25,.42+d.p*.25,.2,0xffffff,.8,1.3);fx.glow(P,4+d.p*5,0xffffff);E.shake=Math.max(E.shake,mx(d.p?.5:.18))}
 else if(k==='special'){const d=o,c=q.K.col;note(d.name.replace(/（.*/,''),d.sup?1100:700);if(d.sup){S.power();E.cp.set(f.x,1.1,0);E.zv+=mx(.13);E.cl=c;st.dark(20);fx.show('rays',30,new T.Vector3(f.x,1.1,0),2.6,2.6,.4,c,1,.5);fx.show('ringG',40,new T.Vector3(f.x,.03,0),2.6,2.6,0,c,.8,.35);fx.glow(new T.Vector3(f.x,1.1,.4),16,c);hud()}else{S.spec();fx.show('ringG',18,new T.Vector3(f.x,.03,0),.6,.6,0,c,.55,2.6);fx.glow(new T.Vector3(f.x,.9,.4),6,c)}}
 else if(k==='wave'&&o.d.id==='开山波'){const w=o,x=w.x;if(w.t%3===1){const i=w.t/3|0,h=.75+.5*Math.min(1,w.t/14);fx.spikes(x,-.1,4,h,w.dir,.34);fx.spikes(x,.4,2,h*.5,w.dir,.3);fx.pillar(x,-.7,.95,1.6+h,30);fx.rocks(new T.Vector3(x,0,0),0,0);fx.embers(new T.Vector3(x,.2,0),9,1.7);fx.glow(new T.Vector3(x,.5,.2),18,0xff7a20);S.erupt(i);E.shake=Math.max(E.shake,mx(1.1));if(i%2===0)fx.show('ringG2',18,new T.Vector3(x,.03,0),.5,.5,0,0xff8a30,.8,3)}}
 else if(k==='wave'){const w=o,x=w.x,c=q.K.col;if(w.t%2===0){fx.water(x,5,1.1);fx.sparks(new T.Vector3(x,.06,0),w.dir,2,.7,q.K.col2,c)}if(w.t%5===1){fx.show(w.t%2?'ringG':'ringG2',16,new T.Vector3(x,.03,0),.45,.45,0,c,.75,2.4);fx.glow(new T.Vector3(x,.3,.2),7,c);S.splash(.6)}if(w.t%7===1)fx.rocks(new T.Vector3(x,0,0),3,.55)}
 else if(k==='blink'){fx.show('ringF',16,new T.Vector3(f.x,.9,0),.5,.5,0,q.K.col,.9,3);fx.glow(new T.Vector3(f.x,1,.3),16,q.K.col);fx.dust(f.x,12,1.1);fx.embers(new T.Vector3(f.x,1,0),18,1.4);S.whoosh('sword',0)}
 else if(k==='ward'){const{P}=o;E.cp.copy(P);S.clang();fx.sparks(P,1,26,1.3,q.K.col2,q.K.col);fx.sparks(P,-1,26,1.3,q.K.col2,q.K.col);fx.show('rays',18,P,2.4,2.4,1,q.K.col2,.9,1.5);fx.show('flare',16,P,3.8,.13,0,0xffffff,.9,1.2);st.flash(q.K.col,calm?.15:.7);E.zv+=mx(.12);note('见切！',800)}
 else if(k==='cut2'){const{P,last,ko}=o,c=q.K.col,a=Math.random()*3.14;E.cp.copy(P);if(last){S.hit(sw(q),2);S.fire();if(!ko)vo(o.o,4,4);st.flash(c,calm?.25:1);fx.blood(P,q.f.face*-1,40,40);fx.show('rays',18,P,2.6,2.6,1,q.K.col2,.9,1.5)}else S.cut();fx.show('slash',last?18:9,P,last?4.4:2.7,last?.34:.16,a,c,1,1.2);fx.show('flare',last?18:8,P,last?4:2.2,.1,a+1.1,0xffffff,.9,1.2);fx.sparks(P,1,10,1,q.K.col2,c);fx.sparks(P,-1,10,1,q.K.col2,c);fx.glow(P,last?20:9,c);E.shake=Math.max(E.shake,mx(last?1.6:.4));if(q.i===me){E.combo=o.o.taken;E.ct=70;$('cmb').innerHTML=`<b>${E.combo}</b>连`}if(ko)KO(q,o.o);hud()}
 else if(k==='cd'){if(q.i===me){const b=$('bK');b.classList.remove('no');void b.offsetWidth;b.classList.add('no')}}
 else if(k==='nomp'){if(q.i===me){note('气不够',600)}}
 else if(k==='stage'){E.zv+=mx(.06);E.shake=Math.max(E.shake,mx(1));st.flash(E.cl||0xffffff,calm?.2:.8)}
 else if(k==='clash'){const P=o;E.cp.copy(P);S.clang();for(const s of[1,-1]){const c=pl[s>0?0:1].K;fx.sparks(P,s,30,1.4,c.col2,c.col)}fx.show('star',15,P,1.1,1.1,.2,0xffffff,1,1.4);fx.show('rays',17,P,2.4,2.4,1,0xffffff,.9,1.5);fx.show('flare',16,P,3.6,.13,0,0xffffff,.8,1.2);fx.show('ringF',18,P,.5,.5,0,0xffffff,.6,4);fx.glow(P,18,0xffffff);st.flash(0xffffff,calm?.15:.55);E.shake=Math.max(E.shake,mx(.9));E.zv+=mx(.12);note('兵器对撞')}
 else if(k==='round'){if(scr==='fight'&&g.mode==='fight'){wins[1-q.i]++;if(PL.on)PL.round();if(wins[1-q.i]>=PL.need){over=1;setTimeout(()=>finish(1-q.i),700)}else{const n=wins[0]+wins[1]+1;ref(n===2?2:3);if(!PL.on)note(n===2?'二本目':'最後の勝負',1300)}}hud()}
 else if(k==='cine')cine(q,o)}
// 受伤：画面边缘闪红；血越少越红，剩三成以下会一下一下地跳
// 打倒：对手惨叫，裁判喊“一本！”；最后一局喊“勝負あり！”
function KO(q,o){const fin=scr==='fight'&&g.mode==='fight'&&wins[q.i]>=PL.need-1;vo(o,7,7,{at:.08});ref(fin?4:1,.75);note(fin?'勝負あり':'一本！',1700)}
let lh=100;function hurt(){const h=pl[me].hp,e=$('hurt');e.style.setProperty('--r',Math.max(0,Math.min(1,(60-h)/60)).toFixed(2));e.classList.toggle('low',h>0&&h<=30);if(h<lh&&!calm)e.firstElementChild.animate([{opacity:Math.min(.85,.35+(lh-h)*.018)},{opacity:0}],{duration:420,easing:'ease-out'});lh=h}
function hud(){hurt();pl.forEach((q,i)=>{const h=$('h'+i);h.querySelector('i').style.width=h.querySelector('u').style.width=q.hp+'%';h.classList.toggle('low',q.hp<=30);const m=$('m'+i);m.firstElementChild.style.width=q.mp+'%';m.classList.toggle('full',q.mp>=100)});pl.forEach((q,i)=>[...$('w'+i).children].forEach((e,k)=>e.classList.toggle('on',wins[i]>k)));{const f=pl[me].mp>=100;const k=$('bK');if(f&&!k.classList.contains('full')){k.classList.add('pop');setTimeout(()=>k.classList.remove('pop'),500)}k.classList.toggle('full',f);k.style.setProperty('--m',pl[me].mp/100);k.lastElementChild.textContent=f?'大招':'技能'}}
// 四个键，一个键一件事。攻击按着不放会自动接重击，技能在气满时变成大招
const HOLD=12;
function btns(){const[a,k,g,d]=BT;for(const b of BT)b.n=b.id!==null||b.kb?b.n+1:0;
 if(a.dn)In.l=1;if(a.n===HOLD)In.h=1;In.K=a.n>=HOLD?1:0;
 if(k.dn){if(pl[me].mp>=100&&In.y>=0&&In.x*pl[me].f.face>=0)In.u=1;else In.s=1}
 In.g=g.n>0||g.dn?1:0;if(d.dn)In.d=1;for(const b of BT)b.dn=b.up=0}
// 铁山大招：蓄力时碎石浮起来、画面变暗；跳起来时斧头拖着火；落地前声音先收掉
function ultFx(){for(const q of pl){const a=q.atk;if(!hv(q)||!a||!a.d.sup||g.stop)continue;const f=q.f;if(g.sup&&g.sup.q===q){const n=40-g.sup.n;st.dark(26);E.cp.set(f.x,1.15,0);if(n<30)E.zv+=mx(.0035);E.shake=Math.max(E.shake,mx(.1+n*.012));if(n%4===1)fx.lift(f.x,3);if(n%3===0&&!calm)fx.embers(new T.Vector3(f.x+(Math.random()-.5)*1.6,.05,(Math.random()-.5)*.6),3,1);if(n===8||n===24)fx.show('ringG',22,new T.Vector3(f.x,.03,0),3.2,3.2,0,0xffa050,.9,.25);if(n%6===2)fx.glow(new T.Vector3(f.x,.8,.4),9+n*.4,0xff7a20)}
 else if(!a.hit&&f.t<a.d.hit){st.dark(20);const u=f.blade(f.pose,f.x,f.lift),P=u[0].clone().lerp(u[1],.55+Math.random()*.45);if(!calm)fx.embers(P,f.t>a.d.hit-9?7:3,.9);fx.glow(P,10,0xff7a20);E.cp.set(f.x,Math.max(1,f.lift*.7+.9),0);if(f.t===12){fx.dust(f.x,14,1.4);fx.rocks(new T.Vector3(f.x,0,0),10,1);E.shake=Math.max(E.shake,mx(.9));S.step(1.6)}if(f.t===a.d.hit-8)S.hush2()}}}
function tick(){if(net&&net.live&&!over&&!net.can())return net.frame({x:0,y:0});btns();const inp={x:In.x,y:In.y,L:In.L||In.l?1:0,H:In.H||In.h?1:0,G:In.G||In.g?1:0,D:In.D||In.d?1:0,S:In.S||In.s?1:0,U:In.U||In.u?1:0,K:In.K?1:0};In.l=In.h=In.d=In.s=In.u=0;
 if(over||scr!=='fight'&&!window.__stop){for(const q of pl)q.inp={x:0,y:0,L:0,H:0,G:0,D:0,S:0,U:0,K:0}}
 else if(net&&net.live){const a=net.frame(menu?{x:0,y:0}:inp);if(!a)return;pl[0].inp=a[0];pl[1].inp=a[1];if(net.t%30===0)net.mark(pl.map(q=>[q.f.x,q.f.lift,q.hp,q.mp].map(v=>Math.round(v*1e5).toString(36)).join()+q.st).join('|'))}
 else{if(menu)return;pl[0].inp=inp}
 g.cineOn=!!(net&&net.live)||cvOK();shp.copy(sh);PL.tick();const k=g.tick();if(cvOn&&!(g.cine>0))cineEnd();
 if(g.cl&&--g.cl<=0){const[a,b]=pl.map(q=>{const u=q.f.blade(q.f.pose,q.f.x,0);return u[0].clone().lerp(u[1],.6)});g.gap=a.distanceTo(b);const P=a.add(b).multiplyScalar(.5);g.stop=STOP.clash;g.log.push({kind:'clash',gap:g.gap,stop:g.stop,tk:g.tk});for(const q of pl){q.vx=-q.f.face*.075;q.shk=1}ev('clash',null,P)}
 for(const q of pl)face(q);ultFx();st.step(k);fx.step(k<1?.2:1);if(E.im>0){E.im--;ren.domElement.className=E.im>4?'imp':E.im>2?'imp2':''}
 if(E.ct>0&&--E.ct===0){E.combo=0;$('cmb').innerHTML=''}
 E.shake*=.885;if(E.shake<.01)E.shake=0;const m=E.shake*.07;sh.set((Math.random()*2-1)*m,(Math.random()*2-1)*m,(Math.random()*2-1)*m*.3);E.pz=E.zoom;E.zv-=E.zoom*.045;E.zv*=.8;E.zoom+=E.zv;E.kk=k}
// 表情：眨眼、出招咬牙、挨打、说话张嘴；铁伞的开合也在这里
let talk=null;
function face(q){const f=q.f,a=q.atk,d=a&&a.d;if(q.w==='umb')f.open=q.st==='block'||q.guard&&q.st==='free'||d&&d.open&&(!(g.sup&&g.sup.q===q))&&f.t>=d.open[0]&&f.t<=d.open[1]?(d&&d.spinU?2:1):0;
 if(!f.rig||!f.rig.emote)return;q.bk=(q.bk??60+Math.random()*120)-1;if(q.bk<-6)q.bk=80+Math.random()*200;const hurt=q.st==='hit'||q.st==='fly'||q.st==='lie',m=talk&&talk.q===q&&talk.on;q.md=m||q.md;
 f.rig.emote({blink:q.bk<0||q.st==='lie'&&q.hp<=0?1:0,open:m?.15+.55*Math.abs(Math.sin(g.tk*.31)*Math.sin(g.tk*.13+1)):d&&f.t>d.hit-9&&f.t<d.hit+8&&(d.p||d.sp)?.8:0,angry:hurt?0:q.em==='angry'||d?1:q.em==='sad'?0:.35,pain:hurt||q.em==='sad'?1:0})}
// 镜头
let W=0,H=0,pb=0,wide=false,cx=0,cs=4.2;const look=new T.Vector3();
let rot=0,VW=0;// 直着拿手机时，整个画面转 90 度，永远是横的
function size(){VW=innerWidth;const VH=innerHeight;rot=VH>VW?1:0;W=rot?VH:VW;H=rot?VW:VH;wide=true;const b=document.body;b.className='wide'+(rot?' rot':'');b.style.cssText=rot?`width:${W}px;height:${H}px;transform:translateX(${VW}px) rotate(90deg)`:`width:${W}px;height:${H}px`;ren.setPixelRatio(Math.min(devicePixelRatio||1,E.q));ren.setSize(W,H,false);st.spl.material.uniforms.px.value=ren.getPixelRatio()*H/700;st.wide(true);pb=0;cam.aspect=W/H}
const XY=(x,y)=>rot?[y,VW-x]:[x,y];
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,250));
let ct=0;const SC={p:new T.Vector3(),l:new T.Vector3(),on:0};
// 气满或放技能时，剑会着火
const FIRE=new T.Color(0xff4a08),COLD=new T.Color(0x9aa6b8);
function heat(q,t){const f=q.f,m=f.ws[f.w].children[0].material,on=(q.mp>=100&&!q.ko||q.atk&&q.atk.d.sp||q.st==='pass')?1:0;f.ht=(f.ht||0)+(on-(f.ht||0))*.12;m.emissive.copy(COLD).lerp(q.c==='bai'||q.c==='tie'?FIRE:q.hc||(q.hc=new T.Color(q.K.col)),f.ht);m.emissiveIntensity=.35+f.ht*(1.5+.45*Math.sin(t*9));if(f.wl){const l=f.wl.children[0].material;l.emissive.copy(m.emissive);l.emissiveIntensity=m.emissiveIntensity}if(on&&!calm&&scr==='fight'&&!over&&g.tk%5===0&&f.lt!==g.tk){f.lt=g.tk;const b=f.blade(f.pose,f.x,f.lift);fx.embers(b[0].lerp(b[1],Math.random()),1,.55)}}
// 技能键的倒数：看摇杆现在指着哪一招，就显示哪一招的
let cdS='';function cdUI(){const q=pl[me],s2=In.y<0||In.x*q.f.face<0,c=!s2&&q.mp>=100?0:q.cd[s2?'S2':'S1'],s=c>0?Math.ceil(c/60)+'|'+(c/CDT).toFixed(2):'';if(s===cdS)return;cdS=s;const e=$('cdn');e.hidden=!s;if(s){const[a,b]=s.split('|');e.textContent=a;e.style.setProperty('--d',b*360+'deg')}}
function draw(al){cdUI();const t=st.t;for(const q of pl){q.f.draw(al,t);heat(q,t)}const k=E.kk<1?.25:1;for(const q of pl)q.f.cloth(k,t);st.draw(cx);
 const a=pl[0].f,b=pl[1].f,ax=a.root.position.x,bx=b.root.position.x,mid=(ax+bx)/2,hi=Math.max(a.root.position.y,b.root.position.y,0),span=Math.max(wide?3.1:1.9,Math.abs(ax-bx))+(wide?2.5:1.15);cx+=(mid-cx)*.12;cs+=(span-cs)*(span>cs?.2:.07);const mn=Math.abs(ax-bx)+(wide?1.9:1.05);if(cs<mn)cs=mn;cx=Math.max(Math.max(ax,bx)+.5-cs/2,Math.min(Math.min(ax,bx)-.5+cs/2,cx));ct+=(hi-ct)*.12;
 pl.forEach((q,i)=>{const u=st.gr.material.uniforms.sh.value[i],l=Math.max(0,q.f.root.position.y);u.set(q.f.root.position.x,.02,.62*q.f.k,.62/(1+l*1.6))});
 const top=wide?0:122,fh=Math.max(140,H-pb-top),z=(E.pz||0)+(E.zoom-(E.pz||0))*al,tv=Math.tan(15*Math.PI/180),U2=pl.some(q=>hv(q)&&q.atk&&q.atk.d.sup)?1:0,need=Math.max(cs/2/(tv*W/H),((wide?2.6:2.25)+U2*Math.max(0,ct)*1.5)/2/(tv*fh/H)),d=need*(1-Math.min(.3,z*.36));
 const s=shp.clone().lerp(sh,al);look.set(cx,(wide?1.16:.98)+ct*(U2?.8:.42),0).lerp(E.cp,Math.max(0,Math.min(.5,z*.6)));cam.position.set(look.x+Math.sin(cx*-.03)*d,Math.max(.32,look.y-.22+d*.03),Math.cos(cx*-.03)*d);cam.lookAt(look);cam.position.add(s);cam.rotateZ(s.x*.3);
 const sx=shot&&shot(t,al);if(sx){SC.p.lerp(sx.p,SC.on?sx.k??.09:1);SC.l.lerp(sx.l,SC.on?sx.k??.09:1);SC.on=1;cam.position.copy(SC.p);cam.lookAt(SC.l);cam.clearViewOffset();cam.setViewOffset(W,H,(sx.ox||0)*W,(sx.oy||0)*H,W,H)}else{SC.on=0;cam.setViewOffset(W,H,wide?34:0,(pb-top)/2,W,H)}
 cam.updateProjectionMatrix();cam.updateMatrixWorld();st.mirror(cam);ren.render(scene,cam)}
// 操作：左手摇杆，右手轻重
let menu=false;const In={x:0,y:0,L:0,H:0,G:0,D:0,S:0,U:0,l:0,h:0,d:0,s:0,u:0,g:0},key={};
const pad=$('stick'),nub=$('nub'),base=$('base'),R=50;let sid=null,ox=0,oy=0,bx=0,by=0;
// 摇杆：手指按哪里就在哪里出现，拉太远它会跟着手指走
const put=()=>base.style.transform=`translate(${ox-bx}px,${oy-by}px)`;
const mvS=(X,Y)=>{let dx=X-ox,dy=Y-oy;const l=Math.hypot(dx,dy);if(l>R){const k=1-R/l;ox+=dx*k;oy+=dy*k;dx-=dx*k;dy-=dy*k;put()}nub.style.transform=`translate(${dx}px,${dy}px)`;In.x=Math.abs(dx)>14?Math.sign(dx):0;In.y=dy<-26?1:dy>23?-1:0};
const dnS=(id,X,Y)=>{S.unlock();sid=id;base.style.transform='';const r=base.getBoundingClientRect();[bx,by]=XY(r.left+r.width/2,r.top+r.height/2);ox=X;oy=Y;put();base.classList.add('on');mvS(X,Y)};
const upS=()=>{sid=null;In.x=In.y=0;nub.style.transform='';base.style.transform='';base.classList.remove('on')};
const BT=['bA','bK','bG','bD'].map(i=>({e:$(i),id:null,n:0,dn:0,up:0,kb:0,last:0,w:0}));
const dnB=(b,id)=>{S.unlock();b.id=id;b.dn=1;b.n=0;b.e.classList.add('dn')},upB=b=>{if(b.id!==null)b.up=1;b.id=null;b.e.classList.remove('dn')};
const letGo=()=>{upS();BT.forEach(upB)};
// 手指：以屏幕上真的还在的手指为准。系统吃掉“放开”的讯号，下一次碰屏幕就会归位；新手指按下去一定接手
const NP={passive:false};
pad.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0];dnS(t.identifier,...XY(t.clientX,t.clientY))},NP);
for(const b of BT)b.e.addEventListener('touchstart',e=>{e.preventDefault();dnB(b,e.changedTouches[0].identifier)},NP);
addEventListener('touchmove',e=>{for(const t of e.touches)if(t.identifier===sid)mvS(...XY(t.clientX,t.clientY))},{passive:true});
const sync=e=>{const on=new Set([...e.touches].map(t=>t.identifier));if(typeof sid==='number'&&!on.has(sid))upS();for(const b of BT)if(typeof b.id==='number'&&!on.has(b.id))upB(b)};
for(const k of['touchstart','touchend','touchcancel'])addEventListener(k,sync,{capture:true,passive:true});
// 滑鼠
pad.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')dnS('m',...XY(e.clientX,e.clientY))});addEventListener('pointermove',e=>{if(sid==='m')e.buttons?mvS(...XY(e.clientX,e.clientY)):upS()});
for(const b of BT){b.e.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')dnB(b,'m')});b.e.addEventListener('click',e=>{if(e.detail===0){b.dn=1;b.up=1;b.last=1}})}
for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{if(e.pointerType==='touch')return;if(sid==='m')upS();for(const b of BT)if(b.id==='m')upB(b)});
// 截图、切 app、转屏幕时全部放开
for(const k of['blur','pagehide','orientationchange'])addEventListener(k,letGo);document.addEventListener('visibilitychange',letGo);
const keys=()=>{In.x=(key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0);In.y=key.w||key.arrowup||key[' ']?1:key.s||key.arrowdown?-1:0;['j','k','l','i'].forEach((c,i)=>{const b=BT[i];if(key[c]&&!b.kb){b.dn=1;b.n=0}if(!key[c]&&b.kb)b.up=1;b.kb=key[c]?1:0})};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!'a d w s j k l i arrowleft arrowright arrowup arrowdown'.split(' ').includes(k)&&!(k===' '&&e.target===document.body))return;if(k.startsWith('arrow')||k===' ')e.preventDefault();S.unlock();if(e.repeat)return;key[k]=1;keys()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(key[k]){key[k]=0;keys()}});addEventListener('blur',()=>{for(const k in key)key[k]=0;keys()});
const MODE=[['fight','普通',0],['fight','强',1],['fight','鬼',2],['block','只会挡',1],['stand','站着',1]];let lvl=1;
$('mode').onclick=()=>{S.unlock();lvl=(lvl+1)%MODE.length;g.mode=MODE[lvl][0];g.hard=MODE[lvl][2];$('mode').firstChild.textContent='对手：'+MODE[lvl][1]};
const go=n=>{scr=n;if(g&&n!=='fight')g.mode='stand';if(n!=='pick'&&n!=='scene')shot=null;document.body.dataset.s=n;for(const e of document.querySelectorAll('#menu>section'))e.hidden=e.id!=='s-'+n;$('menu').hidden=n==='fight'||n==='scene';letGo();$('ps').hidden=true;menu=false};
const card=(id,img,t,sub,on,tag='')=>`<button class="card${on?' on':''}" data-v="${id}"><img src="./art/${img}.jpg" alt="" draggable="false"><b>${t}</b><span>${sub}</span>${tag?`<em>${tag}</em>`:''}</button>`;
const FACE=Object.fromEntries(IDS.map(k=>[k,['fc_'+k,KIT[k].name,CAST[k].sub]]));
let step=0;// 选人画面：0 选自己 1 选对手
let pmode='vs',rs='tie',pv=null;
// 选人画面：左边是真的 3D 人，右边选格子
function preview(k){if(pv===k&&shot)return;pv=k;$('pin').innerHTML=`<b>${KIT[k].name}</b><span>${CAST[k].title}</span><i>${CAST[k].sub}</i>`;$('pin').style.setProperty('--c','#'+KIT[k].col2.toString(16).padStart(6,'0'));const u=!isReady(k);$('ld').hidden=!u;ensure(k).then(()=>{$('ld').hidden=true;if(pv!==k||scr!=='pick')return;const o=k==='bai'?'tie':'bai';cast(k,o);g.mode='stand';show(1,false);const q=pl[0];q.f.x=0;q.f.px=0;q.hold=PL.poseOf(q,'talk');q.f.pose=q.hold.slice();q.f.snap();const t0=st.t;shot=()=>{show(1,false);const x=q.f.root.position.x;return{p:new T.Vector3(x+1.1-Math.min(1,(st.t-t0)*.5)*.3,1.15,4.0),l:new T.Vector3(x,.93,0),ox:.27,k:.2}}}).catch(()=>{$('ld').hidden=true})}
function pick(){const on=!!net,rt=pmode==='route'&&!on;$('ptt').textContent=rt?'看谁的故事？':on?'选你的人':step?'选对手':'选你的人';const cur=rt?rs:on?net.me.w:step?sel.b:sel.a;$('pks').innerHTML=Object.keys(FACE).map(k=>{const[a,b]=FACE[k],his=on&&net.o&&net.o.w===k,lk=rt?PL.locked(k):'';return card(k,a,b,CAST[k].w,cur===k,his?'朋友选了':lk==='锁'?'先看主线':lk)}).join('');preview(cur);if(on&&net.o&&net.o.w)ensure(net.o.w).catch(()=>{});$('pok').textContent=rt?(rs==='bai'?'去主线':PL.locked(rs)==='锁'?'看完主线结局才开放':PL.save.d['p_'+rs]?'继续故事':'开始故事'):on&&net.sd===1?(net.me.ok?'等房主开始…':'选好了'):'选好了';$('pok').disabled=on&&net.sd===1&&!!net.me.ok||rt&&PL.locked(rs)==='锁'}
$('pks').onclick=e=>{const b=e.target.closest('.card');if(!b)return;S.unlock();const v=b.dataset.v;if(net)net.push({w:v});else if(pmode==='route')rs=v;else if(step)sel.b=v;else sel.a=v;S.voice('p0',CAST[v].v+5,4,{rate:CAST[v].vr||1});pick()};
$('pok').onclick=()=>{S.unlock();if(pmode==='route'&&!net){if(rs==='bai'){pmode='main';PL.story()}else PL.route(rs)}else if(net){if(net.sd===1){net.push({ok:1});pick()}else{go('stage');stg()}}else if(!step){step=1;pick()}else{go('stage');stg()}};
$('pbk').onclick=()=>{if(net)quit();else if(step){step=0;pick()}else go('home')};
function stg(){$('sts').innerHTML=[RAND,...STAGES].map(([k,n,d])=>card(k,'th_'+k,n,d,sel.st===k)).join('');$('sok').textContent=net?(net.o&&net.o.ok?'开打':'等朋友选好…'):'开打';$('sok').disabled=!!net&&!(net.o&&net.o.ok)}
$('sts').onclick=e=>{const b=e.target.closest('.card');if(!b)return;sel.st=b.dataset.v;st.set(roll(sel.st,st.id));stg()};
$('sbk').onclick=()=>{go('pick');pick()};
$('sok').onclick=()=>{S.unlock();if(net){if(!(net.o&&net.o.ok))return;const m={ep:net.ep+1,d:net.delay,a:net.me.w,b:net.o.w,s:roll(sel.st,st.id)};net.push({go:m});start(m)}else begin(sel.a,sel.b,sel.st)};
const VS=()=>{note('いざ、尋常に勝負！',2300);ref(0)};
async function begin(a,b,s){me=0;$('ld').hidden=false;try{await Promise.all([ensure(a),ensure(b)])}finally{$('ld').hidden=true}if(net)return;st.set(roll(s,st.id));if(MODE[lvl][0]!=='fight')lvl=1;g&&(g.mode='fight');cast(a,b);g.hard=MODE[lvl][2];$('mode').firstChild.textContent='对手：'+MODE[lvl][1];go('fight');VS()}
async function start(m){const nt=net;nt.busy=m.ep;me=net.sd;const ok=k=>KIT[k]?k:'bai';$('ld').hidden=false;try{await Promise.all([ensure(ok(m.a)),ensure(ok(m.b))])}finally{$('ld').hidden=true}if(net!==nt)return;st.set(STAGES.some(q=>q[0]===m.s)?m.s:'grass');if(g)g.mode='fight';cast(ok(m.a),ok(m.b));g.ext=1;net.begin(m.ep|0,Math.max(4,Math.min(14,m.d|0)));net.push({ok:0});go('fight');VS()}
function finish(i){if(scr!=='fight')return;if(PL.on){vo(pl[i],8,8,{at:.1});return PL.done(i)}vo(pl[i],8,8,{at:.35});if(net)net.stop();go('end');$('ett').textContent=net?(i===me?'胜利':'败北'):i===0?'胜利':'败北';$('enm').textContent=pl[i].K.name+' 赢了 '+wins[i]+' 比 '+wins[1-i];$('eag').textContent=net?(net.sd===0?'再来一场':'等房主再开一场…'):'再来一场';$('eag').disabled=!!net&&net.sd===1;if(net&&net.sd===1)net.push({ok:1})}
$('eag').onclick=()=>{S.unlock();if(net){if(net.sd===0){const m={ep:net.ep+1,d:net.delay,a:net.me.w,b:net.o.w,s:roll(sel.st,st.id)};net.push({go:m});start(m)}}else begin(sel.a,sel.b,sel.st)};
$('esl').onclick=()=>{if(net){net.push({ok:0});go('pick');pick()}else{step=0;go('pick');pick()}};
$('ehm').onclick=()=>quit();
function quit(msg){PL.leave();PL.job++;S.hushAll();cineEnd();if(net){net.leave();net=null}me=0;go('home');if(g)g.ext=0;$('hms').textContent=msg||''}
$('solo').onclick=()=>{S.unlock();step=0;pmode='vs';go('pick');pick()};$('sty').onclick=()=>{S.unlock();pmode='main';PL.story()};$('rte').onclick=()=>{S.unlock();PL.routes()};
// 联机大厅
$('onl').onclick=async()=>{S.unlock();go('lobby');$('lbm').textContent='正在连线…';$('lbx').hidden=true;const r=await openRoom();if(scr!=='lobby')return;if(!r){$('lbm').innerHTML='这里连不上联机。<br>要登入 Claude，而且页面主人要先邀请你，才可以联机。';return}$('lbm').textContent='';$('lbx').hidden=false;$('rcd').hidden=true;$('inv').hidden=true};
$('lbk').onclick=()=>quit();
const nev={here:()=>{$('lbm').textContent='朋友来了';S.unlock();setTimeout(()=>{if(net&&scr==='lobby'){net.push({w:net.sd?'tie':'bai',ok:0});go('pick');pick()}},700)},peer:()=>{if(!net)return;if(scr==='pick')pick();else if(scr==='stage')stg();$('pg').textContent=net.ping?Math.round(net.ping)+' 毫秒':''},go:m=>{if(net&&net.sd===1&&m&&(m.ep|0)>net.ep&&net.busy!==m.ep)start(m)},full:()=>quit('这个房间已经有两个人了。'),left:()=>quit('朋友离开了，或是断线了。'),lost:()=>quit('联机断了，请再试一次。'),desync:()=>{if(net&&net.sd===0&&net.o){note('重新同步',900);const m={ep:net.ep+1,d:net.delay,a:net.me.w,b:net.o.w,s:roll(sel.st,st.id)};net.push({go:m});start(m)}}};
// 只有自己网址上才有：全屏按钮、加到主画面的提示、把房间链接传给朋友
const solo=matchMedia('(display-mode:standalone)').matches||matchMedia('(display-mode:fullscreen)').matches||navigator.standalone;
if(site&&!solo){const inapp=/Instagram|FBAN|FBAV|Line\/|MicroMessenger/i.test(navigator.userAgent),e=$('fsh');if(inapp)e.textContent='在这里打开会变小，请按右上角 ⋯ 改用 Safari 或 Chrome 打开';else if(document.fullscreenEnabled){$('fs').hidden=false;$('fs').onclick=()=>{const d=document;if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}}else if(/iPhone|iPad|iPod/.test(navigator.userAgent))e.textContent='想全屏：按分享 → 加入主屏幕，再从图标打开'}
const link=c=>location.origin+'/?r='+c;
$('inv').onclick=async()=>{const u=link($('rcd').textContent);try{if(navigator.share)await navigator.share({title:'雨中对决',text:'来跟我打一场',url:u});else{await navigator.clipboard.writeText(u);$('lbm').textContent='链接复制好了，传给朋友'}}catch{}};
const enter=async(code,sd,n=0)=>{$('lbm').textContent=sd?'正在进房间…':'正在开房间…';try{net=await Net.join(code,sd,nev);if(sd)$('lbm').textContent='正在找房主…';else{$('lbm').textContent='把房号告诉朋友，等他进来';$('rcd').hidden=false;$('rcd').textContent=code;$('inv').hidden=!site;$('lbx').hidden=true}const me0=net;if(sd)setTimeout(()=>{if(net===me0&&!net.op&&scr==='lobby'){net.leave();net=null;$('lbm').textContent='找不到这个房间。请对一次房号，朋友要停在房号的画面。'}},6000)}catch(e){net=null;if(e&&e.code==='full'&&!sd&&n<5)return enter(String(1000+Math.random()*9000|0),0,n+1);$('lbm').textContent=e&&e.code==='full'?'这个房间已经有两个人了。':'连不上，请检查网络再试一次。'}};
$('mk').onclick=()=>{if(!net)enter(String(1000+Math.random()*9000|0),0)};
$('jn').onclick=()=>{const v=$('code').value.replace(/\D/g,'');if(v.length!==4){$('lbm').textContent='房号是 4 个数字。';return}$('code').blur();if(!net)enter(v,1)};
// 朋友点链接进来：直接进房间
{const r=site&&new URLSearchParams(location.search).get('r');if(r&&/^\d{4}$/.test(r)){history.replaceState(null,'','/');addEventListener('zmready',()=>{$('onl').click();setTimeout(()=>{$('code').value=r;enter(r,1)},300)},{once:true})}}
$('pau').onclick=()=>{S.unlock();letGo();menu=!net;$('ps').hidden=false};$('pgo').onclick=()=>{$('ps').hidden=true;menu=false};$('phm').onclick=()=>quit();
$('swap').onclick=()=>{if(net)return quit();if(PL.on){PL.leave();PL.job++;return pmode==='route'?PL.routes():PL.story()}step=0;pmode='vs';go('pick');pick()};
let sm=0;const sp=v=>{menu=v;$('ps').hidden=true;$('spanel').hidden=!v;letGo();if(v)drawS()};
const drawS=()=>{$('smode').innerHTML=S.MODES.map((n,i)=>`<button data-m="${i}" aria-pressed="${i===sm}">${n.replace('声音：','')}</button>`).join('');$('sets').innerHTML=S.SETS.map(([k,n,d])=>`<li class="${k===S.getSet()?'on':''}"><p><b>${n}</b><span>${d}</span></p><div>${[['sword',0,'剑轻'],['sword',1,'剑重'],['axe',0,'斧轻'],['axe',1,'斧重']].map(([w,p,t])=>`<button data-z="${k}" data-w="${w}" data-p="${p}">${t}</button>`).join('')}<button class="use" data-u="${k}">${k===S.getSet()?'使用中':'用这个'}</button></div></li>`).join('')};
$('snd').onclick=()=>{S.unlock();sp(true)};$('sclose').onclick=()=>sp(false);
$('spanel').addEventListener('click',e=>{const d=e.target.dataset;if(!d)return;S.unlock();if(d.z)S.preview(d.z,d.w,+d.p);else if(d.u){S.setSet(d.u);drawS();S.preview(d.u,'sword',1)}else if(d.m){sm=+d.m;S.setMode(sm);drawS()}});S.prep();cv.src='./art/ult.mp4';for(const k of['touchend','click'])addEventListener(k,prime,{capture:true,passive:true});
const list=v=>{menu=v;$('ps').hidden=true;$('list').hidden=!v;letGo();if(v)$('rows').innerHTML=`<h2>${KIT[my].name}</h2>`+(MOVELIST[my]||[]).map(([n,k])=>`<li><b>${n}</b><span>${k}</span></li>`).join('')};$('moves').onclick=()=>{S.unlock();list(true)};$('close').onclick=()=>list(false);
for(const k of['touchend','click','pointerup','keydown'])addEventListener(k,()=>S.unlock(),{capture:true,passive:true});
document.addEventListener('contextmenu',e=>e.preventDefault());
await rigReady;const PL=player({get pl(){return pl},get g(){return g},get scr(){return scr},get over(){return over},st,E,S,calm,ensure,cast,go,hud,note,quit,shot:f=>{shot=f},talk:v=>{talk=v},me0(){me=0},pick(m){pmode=m;step=0;go('pick');pick()},glow(q){fx.glow(new T.Vector3(q.f.x,1,.4),20,q.K.col);fx.show('rays',30,new T.Vector3(q.f.x,1.1,0),2.6,2.6,.4,q.K.col,.9,1.2);fx.show('ringG',34,new T.Vector3(q.f.x,.03,0),.7,.7,0,q.K.col,.8,4)}});
cast('bai');size();go('home');
let lt=performance.now(),acc=0,slow=0;const auto=!window.__stop;
function loop(n){requestAnimationFrame(loop);let d=n-lt;lt=n;if(d>250)d=16;slow=slow*.95+d*.05;acc+=d;let i=0;while(acc>=1000/60&&i++<5){tick();acc-=1000/60}if(i>=5)acc=0;draw(Math.min(1,acc*.06));$('wt').hidden=!(net&&net.live&&net.wait&&performance.now()-net.wait>900);
 // 手机跑不动时自动降画质
 if(slow>25&&n>9000){slow=14;if(E.q>1.3){E.q-=.35;size()}else if(E.q>.8){E.q-=.2;size()}}}
draw(1);Promise.all([st.ready,rigReady]).then(()=>{$('load').remove();draw(1);window.zmReady=1;dispatchEvent(new Event('zmready'));if(auto){lt=performance.now();requestAnimationFrame(loop)}}).catch(e=>{console.error(e);$('err').style.display='grid'});document.fonts?.ready.then(size);
window.zm={PL,CAST,IDS,ensure,set shot(v){shot=v;SC.on=0},go,begin,quit,get net(){return net},get me(){return me},get scr(){return scr},get wins(){return wins},sel,scene,BT,S,letGo,get g(){return g},get p(){return pl},fx,E,In,st,tick,draw,cast,size,cam,KIT,STOP,IX,ren};
