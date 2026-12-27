// 对打规则。每一格固定 1/60 秒，跟画面分开，方便测试
import * as T from 'three';
import {CHARGE,PASS,SHEATH,KIT,POSE,STOP,CLASH,DASH,AIR,UP,BSTUN,react,full} from './kit.js';
import {CAST} from './cast.js';
import {Fighter,toArr,guard,IX,Clip,ROOT,TIP} from './fighter.js';
export const CDT=180;export const WALL=4.4,SEP=4.7,G0=.0056;
const inp0=()=>({x:0,y:0,L:0,H:0,G:0,D:0,S:0,U:0});
export class P{
 constructor(scene,c,i){const C=CAST[c],w=KIT[c].w;this.i=i;this.c=c;this.o={c,w,scale:C.scale||1,col:KIT[c].col,sash:C.sash,rib:C.rib};this.f=new Fighter(scene,i?-1:1,this.o);this.w=w;this.K=KIT[c];this.f.stride=this.K.stride;this.hpMax=100;
  this.tg={};for(const n in POSE[w])this.tg[n]=toArr(full(w,POSE[w][n]));this.tg.stand=toArr(guard(w));this.reset()}
 reset(){Object.assign(this,{st:'free',t:0,hp:100,seen:0,buf:null,inp:inp0(),was:inp0(),vx:0,vy:0,ax:0,cr:0,atk:null,cmb:0,taken:0,tapT:-99,tapX:0,inv:0,ko:0,pr:0,prt:-99,dc:0,dw:0,cd:{S1:0,S2:0},nx:null,lastL:-99,mp:0,hold:null,em:0});const f=this.f;f.x=(this.i?1:-1)*1.45;f.face=this.i?-1:1;f.lift=0;f.pitch=0;f.ph=f.pph=0;f.clip=null;f.pose=this.tg.stand.slice();f.vel.fill(0);f.wk=0;f.jx=0;f.prev=f.pose.slice();f.snap();for(const s of f.sc)s.ok=0}
 get ground(){return this.st!=='air'&&this.st!=='fly'&&this.st!=='lie'}
 get can(){return this.st==='free'}
}
export class Game{
 constructor(a,b,ev){this.p=[a,b];this.ev=ev;this.stop=0;this.wave=null;this.cuts=null;this.stages=[];this.run=0;this.tk=0;this.mode='fight';this.log=[];this.hard=1;this.ai={t:40,mv:{x:0,y:0},cd:60};for(const q of this.p)this.prep(q)}
 // 每招先算好：打到多远、多高；转身的招微调角度，让刀刃在命中那格正对着对手
 prep(q){if(q.K.ok)return;q.K.ok=1;const f=q.f,w=q.w;for(const m of['L','H','cL','cH','jL','jH','S1','S2','U'])for(const d of[].concat(q.K[m])){const from=toArr(guard(w)),h=d.keys.find(z=>z.f>=d.hit);const at=t=>new Clip(d,w,from.slice(),null).sample(t,[]);
   for(let i=0;i<6;i++){const c=f.zAt(at(d.hit),(ROOT[w]+TIP[w])/2);const g=-Math.atan2(c.x,c.z)*57.3;if(d.mo)for(const z of d.keys)if(z.f<d.end){const u=(z.f-d.hit)/7;z.p.spin=(z.p.spin||0)+g*Math.max(0,1-u*u)}else;else h.p.spin=(h.p.spin||0)+g}
   let z=0,lo=9,hi=0;for(let t=d.hit-1;t<=d.hit+2;t++)for(const L of[ROOT[w],TIP[w]]){const c=f.zAt(at(t),L);if(L===TIP[w]&&t<=d.hit+1)z=Math.max(z,c.z);lo=Math.min(lo,c.y);hi=Math.max(hi,c.y)}
   d.rch=z;d.lo=d.air?lo-.25:Math.min(lo-.15,.85);d.hi=d.hiY||hi+.15}}
 // 小技能用完要等 3 秒，两招分开算
 start(q,m){if(q.cd[m]>0){q.buf=null;return}if(m==='S1'||m==='S2')q.cd[m]=CDT;const l=q.K[m],d=Array.isArray(l)?l[q.cmb%l.length]:l;const ds=q.st==='dash'?1:0;q.st=d.air?'air':'atk';q.atk={d,m,hit:0,n:q.cmb,ds};q.t=0;q.f.play(d.sup?CHARGE[q.w]:d);q.buf=null;q.stp=0;this.ev('swing',q,d);if(d.sp)this.ev('special',q,d);if(d.sup){if(this.cineOn&&q.c==='bai'){this.cine=q.seen?70:178;this.ev('cine',q,{n:this.cine,first:!q.seen});q.seen=1}q.mp=0;this.sup={q,n:CHARGE[q.w].end};q.inv=d.hit+20}}
 spec(q){return q.inp.y<0||q.inp.x*q.f.face<0?'S2':'S1'}
 gain(q,v){q.mp=Math.min(100,q.mp+v)}
 rand(){return this.rnd?this.rnd():Math.random()}
 read(q,o){const n=q.inp,w=q.was;for(const k of['L','H','D','S','U'])if(n[k]&&!w[k])q.buf={k,t:14};if(q.buf&&q.buf.k==='S'&&q.buf.t===14&&q.cd[this.spec(q)]>0){q.buf=null;this.ev('cd',q)}if(q.buf&&q.buf.k==='U'&&q.mp<100){q.buf=null;this.ev('nomp',q)}
  const X=n.x*q.f.face;if(n.x!==w.x){if(n.x){if(q.tapX===n.x&&this.tk-q.tapT<13&&q.can&&!n.y){this.dash(q,X>0?'f':'b')}q.tapX=n.x;q.tapT=this.tk}}q.was={...n}}
 dash(q,k,cancel){if(k==='f'){if(q.dw>0&&!cancel){q.buf=null;return}q.dw=48}q.st='dash';q.t=0;q.dk=k;q.f.clip=null;q.f.play(DASH[k]);q.cr=0;q.buf=null;q.atk=null;this.ev('dash',q)}
 tick(){this.tk++;if(this.cine>0){this.cine--;for(const q of this.p)q.f.hold();return 0}const[a,b]=this.p;for(const q of this.p)q.f.snap();this.think();if(!this.ext){const q=this.p[1];if(q.inp.S&&q.cd[this.spec(q)]>0){q.inp.S=0;q.inp.H=1}}for(const q of this.p)this.read(q,this.p[1-q.i]);
  // 大招蓄力：对手和世界慢下来，出招的人照样动
  if(this.sup&&!this.stop){const{q}=this.sup,o=this.p[1-q.i];q.f.tick();o.f.hold();if(q.ground&&o.ground){const A=a.f,B=b.f,dx=B.x-A.x,ov=a.K.rad+b.K.rad-Math.abs(dx);if(ov>0)this.part(A,B,ov,dx)}if(--this.sup.n<=0){this.sup=null;q.f.play(q.atk.d);q.t=0}return.3}
 
  if(this.stop>0){this.stop--;for(const q of this.p){q.f.hold();q.f.jx=q.shk?(this.tk%2?1:-1)*.016*Math.min(1,.3+this.stop/8):0}if(!this.stop){for(const q of this.p){q.shk=0;q.f.jx=0}if(this.stages.length)this.run=2}return.12}
  if(this.stages.length&&--this.run<=0){this.stop=this.stages.shift();this.ev('stage')}
  for(const q of this.p)this.step(q,this.p[1-q.i]);
  // 身体不能穿过去
  const A=a.f,B=b.f,bend=q=>Math.max(0,Math.sin(Math.max(0,Math.min(90,q.f.pose[IX.lean]))*Math.PI/180)-.5)*q.f.k,need=a.K.rad+b.K.rad+bend(a)+bend(b);let dx=B.x-A.x;const ov=need-Math.abs(dx),low=q=>q.st==='lie'||q.st==='fly';const thru=!!this.cuts||[a,b].some(q=>q.atk&&q.atk.d.thru&&q.f.t<=q.atk.d.mv[1]);if(!thru&&ov>0&&Math.abs(A.lift-B.lift)<.7&&!low(a)&&!low(b))this.part(A,B,ov,dx)
  for(let i=0;i<2;i++)for(const q of this.p){const f=q.f,o=this.p[1-q.i].f;f.x=Math.max(-WALL,Math.min(WALL,f.x));const d=f.x-o.x;if(Math.abs(d)>SEP)f.x=o.x+Math.sign(d)*SEP}
  this.hits();this.extra();for(const q of this.p)if(q.buf&&--q.buf.t<=0)q.buf=null;
  if(this.stop)for(const q of this.p)q.f.jx=0;return 1}
 // 推开两个人：谁贴着场边推不动，就由另一个人多让
 part(A,B,ov,dx){const s=dx>=0?1:-1,m=Math.min(ov/2,.09),ra=WALL+s*A.x,rb=WALL-s*B.x,a=Math.max(0,Math.min(m,ra)),b=Math.max(0,Math.min(m,rb));A.x-=s*(a+Math.min(m-b,ra-a));B.x+=s*(b+Math.min(m-a,rb-b))}
 step(q,o){const f=q.f,n=q.inp,K=q.K;q.t++;if(q.dw>0)q.dw--;if(q.cd.S1>0)q.cd.S1--;if(q.cd.S2>0)q.cd.S2--;if(q.dc&&o.st!=='hit'&&o.st!=='block'&&o.st!=='fly')q.dc=0;if(q.pr&&this.tk-q.prt>75)q.pr=0;if(q.inv>0)q.inv--;f.x+=q.vx;q.vx*=.84;if(Math.abs(q.vx)<.0008)q.vx=0;
  let wk=0;const threat=o.atk&&!o.atk.hit&&(o.st==='atk'||o.st==='air')&&Math.abs(o.f.x-f.x)<o.atk.d.rch+o.atk.d.go+1;
  if(q.hold&&q.st==='free'){f.seek(q.hold,.16);f.wk*=.8;return}
  if(q.st==='free'){
   const d=o.f.x-f.x;if(Math.abs(d)>.05)f.face=d>0?1:-1;const X=n.x*f.face;q.cr=n.y<0?1:0;q.guard=n.G||X<0&&threat?1:0;
   if(q.buf&&q.buf.k==='D'){this.dash(q,X<0?'b':'f');return}
   if(q.buf){const m=q.buf.k==='S'?this.spec(q):q.buf.k==='U'?'U':(q.cr?'c':'')+q.buf.k;q.cmb=0;let M=m;if(m==='L'&&q.nx&&this.tk-q.nx.tk<22){if(q.nx.n>=K.L.length)M='H';else q.cmb=q.nx.n}q.nx=null;this.start(q,M);this.anim(q);return}
   if(n.y>0){q.st='pre';q.t=0;q.jx0=n.x;q.cr=0}
   else if(!q.cr&&!q.guard&&n.x){const v=X>0?K.walk:-K.back;f.x+=v*f.face;f.ph+=Math.PI*v*(1/ (2*K.stride));wk=1;const s=Math.floor(f.ph/Math.PI);if(s!==q.stp){q.stp=s;this.ev('step',q)}}
   f.seek(q.guard?(q.cr?q.tg.cblock:q.tg.block):q.cr?q.tg.crouch:q.tg.stand,q.guard?.55:q.cr?.42:.3)}
  else if(q.st==='pre'){f.seek(q.tg.crouch,.5);if(q.t>=4){q.st='air';q.t=0;q.vy=.114;q.ax=q.jx0*K.jump;q.atk=null;q.aused=0;this.ev('jump',q)}}
  else if(q.st==='air'){f.lift+=q.vy;q.vy-=G0;f.x+=q.ax;if(q.buf&&'LH'.includes(q.buf.k)&&!q.aused&&f.lift>.25){q.aused=1;q.cmb=0;const t=q.t;this.start(q,'j'+q.buf.k);q.t=t}
   if(f.clip)f.tick();else f.seek(q.vy>0?q.tg.rise:q.tg.fall,.3);
   if(f.lift<=0&&q.vy<0){f.lift=0;q.st='land';q.lt=q.atk?6:3;q.t=0;q.atk=null;f.clip=null;q.ax=0;this.ev('land',q)}}
  else if(q.st==='land'){f.seek(q.tg.crouch,.45);if(q.t>=q.lt){q.st='free'}}
  else if(q.st==='dash'){const D=DASH[q.dk],s=u=>{u=Math.min(1,u/D.end);return 1-(1-u)*(1-u)*Math.sqrt(Math.sqrt(1-u))};f.tick();f.x+=(s(q.t)-s(q.t-1))*D.dist*(q.dk==='f'?1:-1)*f.face;if(q.dk==='f'&&q.t>5&&q.buf){q.cmb=0;f.clip=null;this.start(q,q.buf.k==='S'?this.spec(q):q.buf.k==='D'?'L':q.buf.k)}else if(q.t>=D.end){q.st='free';f.clip=null}}
  else if(q.st==='atk'){const a=q.atk,d=a.d,p0=f.pose[IX.adv];f.tick();if(d.blink===f.t&&Math.abs(o.f.x-f.x)<3.2&&o.ground){this.ev('blink',q);const s=o.f.x>f.x?1:-1;f.x=Math.max(-WALL,Math.min(WALL,o.f.x+s*(K.rad+o.K.rad+.42)));f.px=f.x;this.face(q,o);this.ev('blink',q)}if(d.multi&&d.multi.includes(f.t))a.hit=0;if(d.mv){const e=t=>{t=Math.max(0,Math.min(1,(t-d.mv[0])/(d.mv[1]-d.mv[0])));return d.thru?t*t*(3-2*t):t};f.x+=(e(f.t)-e(f.t-1))*d.go*f.face}
   const u=d.mv?0:Math.max(a.mx||0,d.keys.some(z=>z.p.adv)?f.pose[IX.adv]:Math.min(1,q.t/d.hit));if(!d.mv&&q.t<=d.hit+1){f.x+=(u-(a.mx||0))*d.go*f.face;a.mx=u}
   // 打中或被挡住，才接得到下一下
   if(!a.con&&n.K&&q.buf&&q.buf.k==='H'&&(a.m==='L'||a.m==='cL')&&q.t>=d.hit+3){q.cmb=0;this.start(q,n.y<0?'cH':'H')}
   else if(a.con&&q.buf&&q.t>=d.hit+2&&q.t<=d.hit+18){const L=K.L.length,b=q.buf.k,nm=!d.sp;
    if(b==='U'&&!d.sup){q.cmb=0;this.face(q,o);this.start(q,'U');if(o.st==='hit')o.lt=Math.max(o.lt,o.t+q.atk.d.hit+8)}
    else if(b==='S'&&nm){q.cmb=0;this.start(q,this.spec(q))}
    else if(b==='D'&&nm&&!q.dc){q.dc=1;this.dash(q,n.x*f.face<0?'b':'f',1)}
    else if(a.m==='L'&&b==='L'&&a.n<L-1){q.cmb=a.n+1;this.start(q,'L')}
    else if(a.m==='L'&&b==='L'&&a.n>=L-1){q.cmb=0;this.start(q,'H')}
    else if((a.m==='L'||a.m==='cL')&&b==='H'){q.cmb=0;this.start(q,n.y<0?'cH':'H')}}
   if(q.st==='atk'&&q.atk===a&&q.t>=d.end){q.nx=a.m==='L'&&a.con?{n:a.n+1,tk:this.tk}:null;q.lastL=-99;q.atk=null;q.st='free';q.cmb=0;f.clip=null}}
  else if(q.st==='hit'||q.st==='block'||q.st==='clash'){if(f.clip)f.tick();else f.seek(q.tg.stand);if(q.st==='clash'&&q.cx){if(q.t<=4)f.x+=q.cx/4}if(q.t>=q.lt){q.st='free';f.clip=null;q.taken=0;q.atk=null}}
  else if(q.st==='pass'||q.st==='wait'){q.inv=4}
  else if(q.st==='fly'){if(f.clip)f.tick();f.lift+=q.vy;q.vy-=.0048;f.x+=q.ax;f.pitch=Math.max(-88,f.pitch-2.6);const fl=-.72*f.k*Math.min(1,-f.pitch/88);if(f.lift<=fl&&q.vy<0){f.lift=fl;if(!q.bn){q.bn=1;q.vy=.03;q.ax*=.45;this.ev('fall',q,1)}else{q.st='lie';q.t=0;q.taken=0;this.ev('fall',q,.4)}}}
  else if(q.st==='lie'){const w=q.ko?80:14;if(q.t===w){f.play(UP);q.ko=0}if(f.clip)f.tick();const u=Math.max(0,Math.min(1,(q.t-w)/24)),e=u*u*(3-2*u);f.pitch=-88*(1-e);f.lift=-.72*f.k*(1-e);if(q.hp<=0&&q.t>=w){q.hp=100;this.p[1-q.i].hp=100;this.ev('round',q)}if(q.t>=w+30){f.pitch=0;f.lift=0;q.st='free';f.clip=null;q.inv=16}}
  f.wk+=(wk-f.wk)*.22;if(f.wk<.01)f.wk=0;this.trail(q)}
 face(q,o){const d=o.f.x-q.f.x;if(Math.abs(d)>.05)q.f.face=d>0?1:-1}
 anim(q){q.f.tick()}
 trail(q){const f=q.f,a=q.atk;if(!a||!f.clip)return;const h=a.d.hit;if(q.f.t===Math.max(1,a.d.from-8)||a.d.multi&&a.d.multi.includes(q.f.t))this.ev('whoosh',q,a.d.p);if(f.t>h-a.d.tr&&f.t<=h+(a.d.multi?a.d.act:7))this.ev('trail',q);else if(f.t===h+(a.d.multi?a.d.act:7)+1)this.ev('cut',q)}
 inReach(q,o){const d=q.atk.d,f=q.f,g=o.f,dx=(g.x-f.x)*f.face;if(dx<-.25||dx>d.rch+o.K.rad*.7)return false;
  const top=o.st==='air'||o.st==='pre'?1.75*g.k:(o.cr||o.atk&&o.atk.d.cr)?1.18*g.k:1.72*g.k;let lo=g.lift,hi=g.lift+top;if(o.st==='air')lo+=.2;if(o.st==='fly'){lo=Math.max(0,g.lift);hi=lo+1.5}const dd=o.atk&&o.atk.d;if(dd&&dd.hop&&o.t>=dd.hop[0]&&o.t<=dd.hop[1]&&d.lvl==='low')return false;
  return f.lift+d.lo<hi&&f.lift+d.hi>lo}
 hits(){for(const q of this.p){const a=q.atk,o=this.p[1-q.i];if(!a||a.hit||(q.st!=='atk'&&q.st!=='air'))continue;const d=a.d,t=q.f.t;
   if(d.quake&&t===d.hit)this.ev('quake',q);
   if(t<d.from||t>=d.from+d.act||o.inv>0||o.st==='lie'||o.ko||(o.st==='fly'&&(o.bn&&!d.sp||o.jug>(d.sp?4:1))))continue;if(!this.inReach(q,o))continue;
   const b=o.atk;if(b&&!b.hit&&!d.sp&&!b.d.sp&&o.st==='atk'&&q.st==='atk'&&o.f.t>=b.d.hit-3&&o.f.t<=b.d.hit+2&&this.inReach(o,q))return this.clash(q,o);
   this.connect(q,o)}}
 // 兵器对撞：两把武器真的碰在一起，然后弹开
 clash(q,o){let mid=(q.f.x+o.f.x)/2;mid=Math.max(-WALL+1.45,Math.min(WALL-1.45,mid));const s=q.f.x<o.f.x?-1:1;for(const z of[q,o]){z.f.face=z===q?-s:s}
  for(const z of[q,o]){const f=z.f,c=new Clip(CLASH,z.w,f.pose.slice(),null).sample(CLASH.hit,[]),r=f.zAt(c,ROOT[z.w]+.6*(TIP[z.w]-ROOT[z.w]));const kk=CLASH.keys;f.play({end:30,keys:[{f:4,p:kk[1].p},{f:10,p:kk[2].p},{f:30,p:{}}]});z.cx=(mid-f.face*r.z)-f.x;z.st='clash';z.t=0;z.lt=26;z.atk=null;z.buf=null;z.cr=0;z.cmb=0;z.vx=0}
  this.cl=5}
 connect(q,o,w){const a=q.atk,d=w?w.d:a.d,f=q.f,g=o.f;if(!w){a.hit=1;a.con=1;a.k=(a.k||0)+1;q.lastL=this.tk}const dir=w?w.dir:f.face,X=o.inp.x*g.face;
  const G=o.inp.G,auto=G||o.i&&this.mode==='block',facing=G||(f.x-g.x)*g.face>=-.05,holds=G||o.i&&this.mode==='block'?true:X<0,low=auto?(d.lvl==='low'||o.inp.y<0&&d.lvl!=='over'):o.inp.y<0;if(d.thru)g.face=-dir;
  const bl=f.blade(f.pose,f.x,f.lift),P0=w?new T.Vector3(w.x,.4,.1):new T.Vector3().lerpVectors(bl[0],bl[1],.7);P0.x=g.x-dir*.16;P0.y=Math.max(g.lift+.35,Math.min(g.lift+1.45,P0.y));P0.z=Math.max(-.02,Math.min(.2,P0.z));
  const wall=(x)=>Math.abs(x)>=WALL-.03;const push=v=>{if(wall(g.x)&&Math.sign(g.x)===dir)q.vx-=dir*v*.85;else o.vx=dir*v};
  let kind;const wa=o.atk;if(wa&&wa.d.ward&&!w&&!d.sup&&o.st==='atk'&&g.t>=wa.d.ward[0]&&g.t<=wa.d.ward[1]){if(a)a.con=0;kind='ward';this.stop=9;o.f.t=wa.d.ward[1]-1;o.inv=14;this.face(o,q);q.st='clash';q.cx=0;q.t=0;q.lt=26;q.atk=null;q.shk=1;f.clip=null;f.play(react('light',0,26));f.lift=0;this.log.push({by:o.i,w:o.w,id:'见切',kind,stop:9,tk:this.tk});this.ev('ward',o,{o:q,P:P0,d,dir});return}
  // 铁山的硬身：举斧头的时候，轻砍砍不断他（还是会扣一点血），砍的人也接不了招。重击、技能、大招照样打得断
  const oa=o.atk;if(o.K.heavy&&oa&&!oa.hit&&!oa.am&&o.st==='atk'&&!oa.d.cr&&!d.p&&!d.sp&&g.t>=(oa.m==='L'?(a&&a.ds?1:9):a&&a.ds?1:3)&&g.t<=oa.d.hit){oa.am=1;kind='armor';const v=Math.max(1,Math.round(d.dmg*.5));o.hp=Math.max(1,o.hp-v);this.gain(o,v);if(a)a.con=0;this.stop=3;o.shk=1;this.log.push({by:q.i,w:q.w,id:d.id,kind,stop:3,tk:this.tk});this.ev(kind,q,{o,P:P0,d,dir});return}
  if(facing&&holds&&(o.st==='free'||o.st==='block')&&!(d.lvl==='low'&&!low)&&!(d.lvl==='over'&&low)){
   kind='block';o.cr=low?1:0;const Pz=full(o.w,POSE[o.w][low?'cblock':'block']);o.st='block';o.t=0;o.lt=d.bstun;o.atk=null;g.clip=null;g.play(BSTUN(Pz,d.bstun));push(d.kn*1.1+.03);this.stop=d.st;this.gain(o,4);if(d.sp)o.hp=Math.max(1,o.hp-(d.sup?8:2))}
  else{const ctr=o.atk&&!o.atk.hit?1:0,air=!o.ground;kind='hit';o.taken=(o.taken||0)+1;const dmg=Math.max(1,Math.round(d.dmg*(q.K.atk||1)*(q.pw||1)/(o.df||1)*(1/(o.K.def||1))*(ctr?1.25:1)*Math.max(.35,1-.1*(o.taken-1))));if(!d.sup)this.gain(q,dmg*.9+2);this.gain(o,dmg*.7);q.pr=0;o.pr++;o.prt=this.tk;const esc=o.pr>=8&&!d.sup;if(esc)o.pr=0;o.hp=Math.max(0,o.hp-dmg);g.face=-dir;o.buf=null;
   if(d.cuts)o.hp=Math.max(1,o.hp);const ko=o.hp<=0,up=d.launch||(d.last&&a&&a.k>=3?d.last:0)||(esc?.07:0);if(ko){o.ko=1;o.hp=0}this.stop=d.st;
   if(d.cuts){o.st='hit';o.t=0;o.lt=99;o.atk=null;g.lift=0;g.pitch=0;g.clip=null;g.play(react('stab',0,80));o.vx=0;this.cuts={q,o,n:d.cuts,t:6,dir}}
   else if(ko||up||air){o.jug=o.st==='fly'?(o.jug||0)+1:0;o.st='fly';o.t=0;o.atk=null;o.bn=0;o.vy=ko?.09:up||.062;o.ax=dir*(ko?.036:d.multi?.012:up?.022:.03);o.vx=0;if(g.lift<0)g.lift=0;g.clip=null;g.play(AIR);if(ko){this.stop=STOP.ko[0];this.stages=STOP.ko.slice(1)}}
   else{const n=d.stun+(ctr?5:0);o.st='hit';o.t=0;o.lt=n;o.atk=null;g.clip=null;g.play(react(d.re||'light',o.taken,n+4));push(d.kn)}
   o.cr=0;o.cmb=0;this.last={ko,ctr,dmg}}
  o.shk=1;this.log.push({by:q.i,w:q.w,id:d.id,kind,stop:this.stop,tk:this.tk,dx:Math.abs(g.x-f.x),rch:d.rch,ko:o.ko,n:o.taken});if(this.log.length>500)this.log.shift();
  this.ev(kind,q,{o,P:P0,d,dir,...(kind==='hit'?this.last:{})})}
 // 冲击波和一闪的连斩
 extra(){for(const q of this.p){const a=q.atk;if(a&&a.d.wave&&q.f.t===(a.d.wvAt||a.d.hit)&&!a.wv){a.wv=1;const f=q.f;this.wave={q,d:a.d.wave,dir:f.face,x:f.blade(f.pose,f.x,0)[1].x,t:0}}}
  const w=this.wave;if(w){w.t++;w.x+=w.dir*w.d.v;const o=this.p[1-w.q.i];this.ev('wave',w.q,w);if(w.t>w.d.life||Math.abs(w.x)>WALL+.6)this.wave=null;else if(Math.abs(w.x-o.f.x)<.42&&o.f.lift<.32&&o.st!=='fly'&&o.st!=='lie'&&!(o.inv>0)&&!o.ko&&!(o.st==='hit'&&w.t<4)){this.wave=null;this.connect(w.q,o,w)}}
  const c=this.cuts;if(!c)return;const{q,o}=c,g=o.f,f=q.f;if(o.st!=='hit'){this.cuts=null;if(q.st==='pass'){q.st='free';f.clip=null}return}
  if(q.st==='pass'){const u=Math.min(1,++c.u/6),e=u*u*(3-2*u),y=c.x0+(c.x1-c.x0)*e;f.x=Math.max(-WALL,Math.min(WALL,y));f.tick();this.ev('trail',q);if(c.u===3){c.n--;const last=c.n<=0;o.taken++;o.hp=Math.max(last?0:1,o.hp-(last?10:4));const P=new T.Vector3(g.x,.95+Math.sin(c.n*2.4)*.3,.1);o.shk=1;
    if(last){const ko=o.hp<=0;this.cuts=null;o.ko=ko?1:0;this.stop=ko?STOP.ko[0]:9;this.stages=ko?STOP.ko.slice(1):[];o.st='fly';o.t=0;o.jug=9;o.bn=0;o.vy=.085;o.ax=f.face*.02;o.inv=0;g.clip=null;g.play(AIR);this.ev('cut2',q,{o,P,last,ko});q.st='clash';q.cx=(c.x1-f.x);q.cx=Math.max(-WALL,Math.min(WALL,c.x1))-f.x;q.t=0;q.lt=34;q.atk=null;q.inv=20;f.play(SHEATH)}
    else{g.face=-g.face;g.clip=null;g.play(react('light',c.n,30));this.stop=2;this.ev('cut2',q,{o,P,last})}}
   else if(u>=1){this.ev('cut',q);c.t=1;q.st='wait'}return}
  if(--c.t<=0){const s=f.x<g.x?1:-1;q.st='pass';q.atk=null;q.vx=0;f.lift=0;f.face=s;c.u=0;c.x0=f.x;c.x1=g.x+s*1.55;if(Math.abs(c.x1)>WALL)c.x1=g.x+s*Math.max(.3,WALL-Math.abs(g.x));f.play(PASS[c.n%4]);this.ev('whoosh',q,0)}}
 // 陪练：站着、会挡、会打
 // 难度 0 普通 1 强 2 鬼：反应率、出手间隔、还手率
 think(){const q=this.p[1],o=this.p[0],A=this.ai;if(this.ext)return;const n=q.inp;n.L=n.H=n.S=n.U=n.D=n.G=n.K=0;if(this.mode!=='fight'){n.x=n.y=0;return}
  const lv=this.hard,V=(...v)=>v[lv],d=Math.abs(o.f.x-q.f.x),dir=o.f.x>q.f.x?1:-1,R=q.K.L[0].rch+.35,axe=!!q.K.heavy;A.cd--;
  const hurt=q.st==='hit'||q.st==='block';if(hurt)A.was=q.st;
  // 刚被打完或挡完：马上决定要还手、继续挡、还是后撤
  if(!hurt&&A.was&&q.can){const blocked=A.was==='block';A.was=0;const r=this.rand();
   if(d<R+.3&&o.atk&&r<(blocked?V(.45,.7,.9):V(.3,.45,.6))){A.g=0;A.cd=V(30,18,10);if(q.mp>=100&&this.rand()<.6)n.U=1;else{const z=this.rand();if(z<.45)n.L=1;else if(z<.7){n.S=1;n.y=-1}else n.H=1}return}
   if(r<V(.6,.8,.93)){A.g=V(14,18,22);A.lv=o.atk?o.atk.d.lvl==='low':this.rand()<.2}else if(this.rand()<.5){n.x=-dir;n.D=1;return}}
  // 看到对手出招：挡
  if(o.atk&&o.atk!==A.seen&&d<o.atk.d.rch+o.atk.d.go+.6){A.seen=o.atk;if(this.rand()<V(.45,.68,.86))A.g=26,A.lv=this.rand()<V(.8,.9,.96)?o.atk.d.lvl==='low':o.atk.d.lvl!=='low'}
  // 看到对手冲过来：斧头直接抡过去，剑先挡再打
  if(o.st==='dash'&&o.dk==='f'&&o!==A.ds&&q.can&&d<2.6){A.ds=o;if(this.rand()<V(.35,.65,.88)){if(this.rand()<(axe?.75:.6)){A.g=0;if(axe)n.L=1;else n[this.rand()<.6?'H':'S']=1;A.cd=V(30,18,10);return}A.g=20;A.lv=0}}else if(o.st!=='dash')A.ds=null;
  if(A.g>0){A.g--;n.x=-dir;n.y=A.lv?-1:0;return}
  // 对手挥空或收招：抓破绽
  if(q.can&&o.atk&&!o.atk.con&&o.f.t>o.atk.d.hit+4&&d<R+.35&&A.pn!==o.atk){A.pn=o.atk;if(this.rand()<V(.3,.6,.85)){const r=this.rand();if(r<.4)n.H=1;else if(r<(axe?.75:.7))n.L=1;else n.S=1;A.cd=V(36,22,12);return}}
  if(q.atk&&q.atk.hit&&q.atk.m==='L'&&q.t===q.atk.d.hit+4&&this.rand()<V(.5,.72,.9)){const r=this.rand();if(q.mp>=100&&r<.4)n.U=1;else if(r<.55)n.L=1;else if(r<.8)n.H=1;else n.S=1}
  if(--A.t<=0){A.t=V(12,9,6)+this.rand()*V(24,18,14);const r=this.rand();A.mv={x:0,y:0};if(d>R+.2)A.mv.x=r<.78?dir:r<.88?-dir:0;else A.mv=r<.35?{x:-dir,y:0}:r<.5?{x:0,y:-1}:{x:0,y:0};if(d>1.8&&d<3&&this.rand()<.09)A.mv={x:dir,y:1};if(d>2.4&&q.can&&this.rand()<V(.08,.16,.24)){n.x=dir;n.D=1;return}}
  n.x=A.mv.x;n.y=A.mv.y;if(A.mv.y>0&&q.st==='air')A.mv={x:0,y:0};
  if(q.st==='air'&&q.vy<.01&&!q.aused&&d<1.7)n.H=1;
  if(A.cd<=0&&q.can&&o.st!=='lie'&&d<R&&q.mp>=100&&this.rand()<.3){n.U=1;A.cd=V(90,60,40)}
  else if(A.cd<=0&&q.can&&o.st!=='lie'&&(d<R&&this.rand()<.2||d>R&&d<3.4&&this.rand()<.02)){n.S=1;n.y=d<R&&this.rand()<.5?-1:0;A.cd=V(70,44,26)+this.rand()*V(60,36,22)}
  else if(A.cd<=0&&q.can&&d<R&&o.st!=='lie'){const r=this.rand();if(r<.55)n.L=1;else if(r<.72){n.H=1;n.y=0}else{n.y=-1;if(r<.88)n.L=1;else n.H=1}A.cd=V(46,26,14)+this.rand()*V(60,34,20)}}
}
