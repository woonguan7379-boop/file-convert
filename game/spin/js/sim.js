// 对战规则。只算数，不画画，所以可以一口气跑几千局来调平衡
export const HURT=.225,R=5,DT=1/60,LEN=60,N=8;
export const TYPES={
 雷:{k:'雷',role:'强攻',ult:'连环雷闪',tip:'连撞三下',m:1,atk:1.2,def:1.1,drain:1,spd:1.25,col:0x3f7dff,css:'#7ba6ff'},
 山:{k:'山',role:'重甲',ult:'落地震山',tip:'落地震飞',m:1.24,atk:.92,def:1,drain:1.05,spd:.82,col:0x2fa866,css:'#63d697'},
 风:{k:'风',role:'续航',ult:'吸星旋风',tip:'吸走转速',m:1.07,atk:1.04,def:1.04,drain:.7,spd:1.05,col:0xbfe9f2,css:'#d3f4fb'},
 刺:{k:'刺',role:'反击',ult:'满身是刺',tip:'撞我会痛',m:1.1,atk:.95,def:1.07,drain:1,spd:1,thorn:.32,col:0x9a45f0,css:'#c795ff'},
 焰:{k:'焰',role:'爆发',ult:'一声爆燃',tip:'蓄力爆炸',m:1.05,atk:1.5,def:1.16,drain:1.05,spd:1.05,col:0xff5a1c,css:'#ff9566'}};
export const KEYS=Object.keys(TYPES);
// 礼物：每人每局最多 CAP 份有用，多的变成荣誉，不会让有钱的人稳赢
export const CAP=6;
export const GIFTS={
 心:{n:'小心心',d:'加速 5 秒'},花:{n:'玫瑰',d:'变大 6 秒'},糖:{n:'棒棒糖',d:'挡一下'},
 鸭:{n:'加油鸭',d:'撞更远'},炮:{n:'礼花筒',d:'大招充满'},车:{n:'跑车',d:'金身 8 秒'}};
// 围墙分八段，打到后面一段一段落下
export const DROP=[[14,[0,4]],[26,[2,6]],[40,[1,3,5,7]]];
// 六个场地，六种打法
export const ARENAS={
 漆盘:{k:'漆盘',mode:'经典战',rule:'围墙会一段段落下'},
 冰湖:{k:'冰湖',mode:'缩圈战',rule:'冰边会一圈圈碎掉',ice:[[15,4.45],[26,3.85],[37,3.2]]},
 火山:{k:'火山',mode:'躲喷发',rule:'地上亮红就要喷火'},
 弹珠:{k:'弹珠',mode:'弹射战',rule:'撞到柱子会被弹飞'},
 星空:{k:'星空',mode:'抢金冠',rule:'戴金冠会一直回转速'},
 戏台:{k:'戏台',mode:'红蓝队战',rule:'单号红队，双号蓝队'}};
export const AKEYS=Object.keys(ARENAS);
const hyp=Math.hypot,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
export class Sim{
 constructor(ps,rnd=Math.random,arena='漆盘'){this.rnd=rnd;this.A=ARENAS[arena];this.R=R;this.duo=arena==='戏台';this.pins=arena==='弹珠'?[0,1,2].map(i=>({a:i*2.0944,r:2.55,s:.42,x:0,z:0,hit:0})):[];this.vents=[];this.vt=6;this.crown=arena==='星空'?{x:0,z:0,own:null,on:0,cd:0}:null;this.t=0;this.ev=[];this.walls=Array(8).fill(1);this.over=null;this.pair={};const off=rnd()*6.28;
  this.p=ps.map((q,i)=>{const a=off+i/ps.length*6.283,T=TYPES[q.type];return{i,team:i%2,id:q.id,av:q.av,name:q.name,type:q.type,T,x:Math.cos(a)*3.6,z:Math.sin(a)*3.6,y:0,vy:0,vx:-Math.sin(a)*4,vz:Math.cos(a)*4,spin:100,en:20+rnd()*15,alive:1,rank:0,ko:0,gift:0,gs:{},cd:0,gd:0,dash:0,tgt:null,guard:0,shield:0,big:0,fast:0,push:0,gold:0,ult:0,hops:0,burn:0,auto:1.5+rnd()*2.5,hit:null,hitT:-9,out:0,dir:rnd()<.5?1:-1}})}
 e(k,o){this.ev.push({k,...o})}
 live(){return this.p.filter(q=>q.alive)}
 rad(q){return .86*(q.big>0?1.25:1)*(q.gold>0?1.12:1)}
 mass(q){return q.T.m*(q.big>0?1.3:1)*(q.gold>0?1.2:1)}
 foe(a,b){return a!==b&&!(this.duo&&a.team===b.team)}
 near(q,n){let b=null,d=99;if(this.crown&&this.crown.own!==null&&this.crown.own!==q.i&&!n&&this.rnd()<.5)return this.p[this.crown.own];for(const o of this.p)if(o.alive&&this.foe(o,q)){const k=hyp(o.x-q.x,o.z-q.z)*(n?1:.5+this.rnd());if(k<d){d=k;b=o}}return b}
 // 命令：冲、守、放。做不到会说原因
 dash(q,i,free){const o=i===undefined||i===null?this.near(q):this.p[i];if(!q.alive)return'已经出局';if(!o||!o.alive||o===q)return'这个号不在场上';if(!this.foe(o,q))return'那是自己队友';if(q.cd>0&&!free)return'冲刺还要 '+Math.ceil(q.cd)+' 秒';const dx=o.x+o.vx*.15-q.x,dz=o.z+o.vz*.15-q.z,d=hyp(dx,dz)||1,v=9.5*q.T.spd**.5*(q.fast>0?1.12:1);q.vx=dx/d*v;q.vz=dz/d*v;q.dash=.55;q.tgt=o.i;if(!free)q.cd=3;this.e('dash',{q,o});return''}
 block(q){if(!q.alive)return'已经出局';if(q.gd>0)return'开盾还要 '+Math.ceil(q.gd)+' 秒';q.guard=1.6;q.gd=7;this.e('guard',{q});return''}
 fire(q){if(!q.alive)return'已经出局';if(q.en<100)return'大招还差 '+Math.ceil(100-q.en)+'%';if(q.y>0||q.ult>0)return'正在放';q.en=0;this.e('ult',{q});const k=q.type;
  if(k==='雷'){q.hops=3;q.ult=1.5;q.hopT=0}else if(k==='山'){q.vy=8.2;q.y=.01;q.ult=1}else if(k==='风')q.ult=2.4;else if(k==='刺')q.ult=3.6;else q.ult=.75;return''}
 gift(q,g){if(!q.alive)return 0;if(q.gift>=CAP||(q.gs[g]||0)>=(g==='车'?1:2))return 0;q.gift++;q.gs[g]=(q.gs[g]||0)+1;
  if(g==='心'){q.spin=Math.min(100,q.spin+5);q.fast=5}else if(g==='花')q.big=6;else if(g==='糖')q.shield=Math.min(2,q.shield+1);else if(g==='鸭')q.push=8;else if(g==='炮')q.en=100;else{q.gold=8;q.spin=Math.min(100,q.spin+8)}
  this.e('gift',{q,g});return 1}
 hurt(q,d,by,why){if(!q.alive||d<=0)return 0;if(q.gold>0)d*=.8;d*=HURT*(this.pins.length?.66:1)/q.T.def;q.spin-=d;q.en=Math.min(100,q.en+d*1.1);if(by&&by!==q){q.hit=by.i;q.hitT=this.t}return d}
 kick(q,nx,nz,v){if(q.y>.4)return;const k=v/this.mass(q);q.vx+=nx*k;q.vz+=nz*k}
 die(q,why){if(!q.alive)return;q.rank=this.live().length;q.alive=0;q.out=1;q.spin=Math.max(0,q.spin);const by=q.hit!==null&&this.t-q.hitT<4?this.p[q.hit]:null;if(by)by.ko++;if(by&&by.alive){by.en=Math.min(100,by.en+25);by.spin=Math.min(100,by.spin+5)}this.e('die',{q,by,why});if(this.crown&&this.crown.own===q.i){this.crown.own=null;this.crown.cd=.6;const d=hyp(q.x,q.z)||1,k=Math.min(1,2.5/d);this.crown.x=q.x*k;this.crown.z=q.z*k}const L=this.live();if(!this.over&&(L.length===1||this.duo&&L.every(o=>o.team===L[0].team))){L.sort((a,b)=>b.spin-a.spin).forEach((o,i)=>o.rank=i+1);this.over=L[0];this.e('win',{q:L[0]})}}
 step(){const r=this.rnd;this.t+=DT;const P=this.p;if(!this.over){this.field();if(!this.A.ice)for(const[t,w]of DROP)if(this.t>=t&&this.walls[w[0]]){for(const i of w)this.walls[i]=0;this.e('wall',{w,all:w.length>2})}}
  const late=this.t>42?1+(this.t-42)*.09:1;
  for(const q of P){if(!q.alive){if(q.out){q.vy-=18*DT;q.y+=q.vy*DT;q.x+=q.vx*DT;q.z+=q.vz*DT;q.vx*=.985;q.vz*=.985}continue}
   for(const k of['cd','gd','dash','guard','big','fast','push','gold'])if(q[k]>0)q[k]=Math.max(0,q[k]-DT);
   if(!this.over){q.spin-=.62*q.T.drain*late*DT*(q.gold>0?.6:1);q.en=Math.min(100,q.en+2.6*DT)}
   const d=hyp(q.x,q.z)||.001,nx=q.x/d,nz=q.z/d,SP=q.T.spd*(q.fast>0?1.4:1);
   // 盘子中间低，会往里滚；自转又会带着它绕圈
   if(q.dash<=0){const ic=this.A.ice,nx2=ic&&ic.find(v=>this.t<v[0]),W=nx2&&nx2[0]-this.t<2.6&&d>nx2[1]-this.rad(q)-.1;const pull=(ic?1.25:1.5)+(d>this.R-1?2.2:0)+(W?7.5:0);q.vx+=(-nx*pull-nz*q.dir*1.7*SP)*DT;q.vz+=(-nz*pull+nx*q.dir*1.7*SP)*DT;const o=this.near(q,1);if(this.crown&&this.crown.on&&this.crown.own===null&&!this.over){const l=hyp(this.crown.x-q.x,this.crown.z-q.z)||1;q.vx+=(this.crown.x-q.x)/l*2.6*DT;q.vz+=(this.crown.z-q.z)/l*2.6*DT}if(o&&!this.over){const l=hyp(o.x-q.x,o.z-q.z)||1;q.vx+=(o.x-q.x)/l*1.9*SP*DT;q.vz+=(o.z-q.z)/l*1.9*SP*DT}}
   const sp=hyp(q.vx,q.vz),mx=q.dash>0?11:4.2*SP;if(sp>mx){const k=Math.max(mx/sp,.975);q.vx*=k;q.vz*=k}const fr=this.A.ice?.9988:.997;q.vx*=fr;q.vz*=fr;
   // 大招进行中
   if(q.type==='雷'&&q.hops>0&&(q.hopT-=DT)<=0){const o=this.near(q,1);if(o&&this.live().length>1){this.dash(q,o.i,1);this.e('bolt',{q,o})}q.hops--;q.hopT=.48}
   if(q.y>0||q.vy>0){q.vy-=17*DT;q.y+=q.vy*DT;if(q.y<=0){q.y=0;q.vy=0;q.ult=0;this.e('slam',{q});for(const o of P)if(o.alive&&this.foe(o,q)){const dx=o.x-q.x,dz=o.z-q.z,l=hyp(dx,dz)||1;if(l<2.9){this.area(q,o,13*(1-l/5),dx/l,dz/l,8.5*(1-l/6))}}}}
   if(q.type==='风'&&q.ult>0)for(const o of P)if(o.alive&&this.foe(o,q)){const dx=q.x-o.x,dz=q.z-o.z,l=hyp(dx,dz)||1;if(l<3.1){if(!(o.guard>0)){o.vx+=dx/l*7.5*DT;o.vz+=dz/l*7.5*DT;const s=this.hurt(o,6.5*DT,q);q.spin=Math.min(100,q.spin+s*.55)}}}
   if(q.ult>0&&q.type!=='山'){q.ult-=DT;if(q.ult<=0){q.ult=0;if(q.type==='焰'&&!this.over){this.e('boom',{q});q.spin-=2;for(const o of P)if(o.alive&&this.foe(o,q)){const dx=o.x-q.x,dz=o.z-q.z,l=hyp(dx,dz)||1;if(l<2.7)this.area(q,o,17*(1-l/5.5),dx/l,dz/l,9.5*(1-l/6))}}}}
   // 没人下命令的时候自己打
   if(!this.over&&(q.auto-=DT)<=0){q.auto=3+r()*2.6;const c=r();if(q.en>=100)this.fire(q);else if(c<.7)this.dash(q);else if(c<.85)this.block(q)}
   if(this.over){q.x*=.975;q.z*=.975;q.vx*=.95;q.vz*=.95;q.spin=Math.max(q.spin,60)}q.x+=q.vx*DT;q.z+=q.vz*DT;this.edge(q);if(q.alive&&q.spin<=0&&!this.over)this.die(q,'stop')}
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)this.bump(P[i],P[j]);
  if(!this.over&&this.t>=LEN){const L=this.live().sort((a,b)=>a.spin-b.spin);while(L.length>1)this.die(L.shift(),'time')}}
 // 场地机关
 field(){const r=this.rnd,A=this.A;
  if(A.ice)for(const[t,n]of A.ice)if(this.t>=t&&this.R>n){const from=this.R;this.R=n;this.e('crack',{from,to:n})}
  for(const k of this.pins){k.a+=.32*DT;k.x=Math.cos(k.a)*k.r;k.z=Math.sin(k.a)*k.r;if(k.hit>0)k.hit-=DT;for(const q of this.p){if(!q.alive||q.y>.6)continue;const dx=q.x-k.x,dz=q.z-k.z,d=hyp(dx,dz)||.01,m=this.rad(q)+k.s;if(d<m){const nx=dx/d,nz=dz/d,v=Math.max(7.4,hyp(q.vx,q.vz)*1.06);q.x=k.x+nx*m;q.z=k.z+nz*m;q.vx=nx*v;q.vz=nz*v;q.dash=Math.max(q.dash,.28);this.hurt(q,1);k.hit=.25;this.e('pin',{q,k,x:k.x+nx*k.s,z:k.z+nz*k.s})}}}
  if(A.mode==='躲喷发'){if((this.vt-=DT)<=0){this.vt=this.t>35?2.3:3.3;const n=this.t>25?3:2;for(let i=0;i<n;i++){const o=this.live()[r()*this.live().length|0],a=r()*6.283,d=i?Math.sqrt(r())*4:0;this.vents.push({x:i?Math.cos(a)*d:o.x*.9,z:i?Math.sin(a)*d:o.z*.9,t:1.35,r:1.15})}this.e('warn',{})}
   for(let i=this.vents.length-1;i>=0;i--){const v=this.vents[i];if((v.t-=DT)<=0){this.vents.splice(i,1);this.e('vent',{x:v.x,z:v.z,r:v.r});for(const q of this.p)if(q.alive){const dx=q.x-v.x,dz=q.z-v.z,d=hyp(dx,dz)||.1;if(d<v.r+.35){if(q.guard>0)continue;if(q.shield>0){q.shield--;this.e('pop',{q});continue}this.hurt(q,22);this.kick(q,dx/d,dz/d,7)}}}}}
  const c=this.crown;if(c){if(c.cd>0)c.cd-=DT;if(!c.on&&this.t>2.5){c.on=1;this.e('crown0',{})}if(c.on){if(c.own===null){if(c.cd<=0)for(const q of this.p)if(q.alive&&hyp(q.x-c.x,q.z-c.z)<this.rad(q)+.3){c.own=q.i;c.cd=1;this.e('crown',{q});break}}else{const q=this.p[c.own];q.spin=Math.min(100,q.spin+1.05*DT);q.en=Math.min(100,q.en+2*DT);c.x=q.x;c.z=q.z}}}}
 area(q,o,d,nx,nz,v){if(o.y>.5)return;if(o.guard>0){d*=.25;v*=.3}else if(o.shield>0){o.shield--;this.e('pop',{q:o});return}this.hurt(o,d*q.T.atk,q);this.kick(o,nx,nz,v*(q.push>0?1.3:1))}
 edge(q){const d=hyp(q.x,q.z),a=this.rad(q);const R=this.R;if(d<R-a-(this.A.ice&&R<5?.25:0)||q.y>.6&&d<R+.2)return;const nx=q.x/d,nz=q.z/d,s=Math.floor(((Math.atan2(nz,nx)/6.28319+1)%1)*8),vn=q.vx*nx+q.vz*nz;
  if(this.walls[s]&&R===5||this.over){q.x=nx*(R-a);q.z=nz*(R-a);if(vn>0){q.vx-=1.85*vn*nx;q.vz-=1.85*vn*nz;if(vn>2.5){if(!this.over)this.hurt(q,vn*.22);this.e('rim',{q,v:vn,x:nx*R,z:nz*R})}}}
  else if(d>R+(this.A.ice?.05:.15)){q.vy=1.5;this.die(q,'out')}else if(vn<(this.A.ice?5.2:3)&&vn>0){const b=this.A.ice?34:12;q.vx-=nx*b*DT;q.vz-=nz*b*DT}}
 bump(a,b){if(!a.alive||!b.alive||Math.abs(a.y-b.y)>.6)return;const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz)||.001,s=this.rad(a)+this.rad(b);if(d>=s)return;const nx=dx/d,nz=dz/d,ma=this.mass(a),mb=this.mass(b),ov=s-d;a.x-=nx*ov*mb/(ma+mb);a.z-=nz*ov*mb/(ma+mb);b.x+=nx*ov*ma/(ma+mb);b.z+=nz*ov*ma/(ma+mb);
  const vn=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(vn<=0)return;const key=a.i*8+b.i;if(this.t-(this.pair[key]||-9)<.12)return;this.pair[key]=this.t;
  const f=(q,o)=>(o.guard>0?1.5:1)*(q.push>0?1.3:1)*(q.dash>0?1.12:1),J=((2.05*vn+1.2)/(1/ma+1/mb)+1)*(this.A.ice?.8:1);
  a.vx-=nx*J/ma*f(b,a);a.vz-=nz*J/ma*f(b,a);b.vx+=nx*J/mb*f(a,b);b.vz+=nz*J/mb*f(a,b);
  const tx=-nz*.7,tz=nx*.7;a.vx+=tx;a.vz+=tz;b.vx-=tx;b.vz-=tz;
  if(!this.over&&this.foe(a,b)){this.dmg(a,b,vn);this.dmg(b,a,vn);const c=this.crown;if(c&&c.own!==null&&vn>3.4&&c.cd<=0){const o=c.own===a.i?b:c.own===b.i?a:null;if(o&&(o.dash>0||vn>6)){c.own=o.i;c.cd=1.2;this.e('crown',{q:o,steal:1})}}}const big=vn>7;this.e('hit',{a,b,v:vn,big,x:a.x+nx*this.rad(a),z:a.z+nz*this.rad(a)});for(const q of[a,b])if(q.dash>0)q.dash=Math.min(q.dash,.08)}
 // q 打 o
 dmg(q,o,v){let d=(.7+v*.52)*q.T.atk*(q.dash>0?1.55:1)*(o.dash>0&&!(q.dash>0)?.5:1)*(q.gold>0?1.12:1);if(o.guard>0)d*=.2;else if(o.shield>0&&d>2.5){o.shield--;this.e('pop',{q:o});return}
  d=this.hurt(o,d,q);q.en=Math.min(100,q.en+d*.9);const th=(o.T.thorn||0)+(o.type==='刺'&&o.ult>0?1.5:0);if(th&&d>.8){this.hurt(q,Math.min(14,d*th/HURT),o);if(o.ult>0)this.e('thorn',{q:o,o:q})}}
}
