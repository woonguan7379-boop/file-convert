// 直播流程：报名 → 发射 → 对战 → 颁奖 → 下一局。只认“谁说了什么、谁送了什么”，不管是真观众还是假观众
import {Sim,TYPES,KEYS,GIFTS,N,DT,ARENAS,AKEYS} from './sim.js';
const KEY='spin_rank1',T={sign:14,count:3.2,win:9};
export class Show{
 constructor(say){this.say=say;this.q=[];this.seat=[];this.ph='sign';this.t=T.sign;this.no=1;this.sim=null;this.pick={};this.help={};this.last=null;let r={};try{r=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}this.rk=r;this.ev=[];this.slow=0;this.arena='漆盘';this.hist=['漆盘'];this.newVote()}
 // 投票选下一场：两个最近没玩过的
 newVote(){const L=AKEYS.filter(k=>!this.hist.slice(-3).includes(k)).sort(()=>Math.random()-.5);this.opt=L.slice(0,2);this.vote={}}
 votes(){const v=[0,0];for(const k in this.vote)v[this.vote[k]]++;return v}
 save(){try{const a=Object.entries(this.rk).sort((a,b)=>b[1].x-a[1].x).slice(0,300);localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(a)))}catch{}}
 rec(u){return this.rk[u.id]=this.rk[u.id]||{n:u.name,x:0,w:0}}
 lv(id){const r=this.rk[id];return r?1+Math.floor(Math.sqrt(r.x/12)):1}
 top(){return Object.values(this.rk).filter(r=>r.w>0).sort((a,b)=>b.w-a.w||b.x-a.x).slice(0,3)}
 find(id){return this.sim&&this.ph!=='sign'&&this.sim.p.find(p=>p.id===id)||null}
 join(u,type){const s=this.seat.find(v=>v.id===u.id),w=this.q.find(v=>v.id===u.id);if(type)this.pick[u.id]=type;const ty=this.pick[u.id]||KEYS[Math.random()*5|0];
  if(s){if(type&&this.ph==='sign'){s.type=type;this.ev.push({k:'pick',u:s});this.say(`${u.name} 换成「${type}」`)}return s}
  if(w){if(type){w.type=type;this.say(`${u.name} 下一局用「${type}」`)}else this.say(`${u.name} 排在第 ${this.q.indexOf(w)+1} 位`);return w}
  const p={id:u.id,name:u.name,av:u.av,type:ty,bot:u.bot};if(this.ph==='sign'&&this.seat.length<N){this.seat.push(p);this.ev.push({k:'seat',u:p});this.say(`${u.name} 带着「${ty}」上场`);if(this.seat.length===N)this.t=Math.min(this.t,5)}else{this.q.push(p);this.say(`${u.name} 排队成功，第 ${this.q.length} 位`)}return p}
 // 弹幕
 chat(u,s){s=s.trim();let m;if(/^(1|１|参赛|加入|报名|排队)$/.test(s))return this.join(u);if(TYPES[s])return this.join(u,s);
  if(/^[AaＡBbＢ]$/.test(s)){this.vote[u.id]=/^[AaＡ]/.test(s)?0:1;return}if(/^退/.test(s)){const i=this.q.findIndex(v=>v.id===u.id);if(i>=0){this.q.splice(i,1);this.say(u.name+' 不排了')}return}
  if(m=s.match(/^帮\s*([1-8])/)){this.help[u.id]=+m[1]-1;return}
  if(s==='找我'){const p=this.find(u.id);if(p)this.ev.push({k:'find',q:p});else{const i=this.q.findIndex(v=>v.id===u.id);this.say(i>=0?`${u.name} 排在第 ${i+1} 位`:`${u.name} 还没报名，发 1 就能玩`)}return}
  const c=s.match(/^(冲|撞|守|放)\s*([1-8])?$/);if(!c)return;const p=this.find(u.id);if(this.ph!=='fight'||!p)return;const e=c[1]==='守'?this.sim.block(p):c[1]==='放'?this.sim.fire(p):this.sim.dash(p,c[2]?+c[2]-1:null);if(e&&u.me)this.say(e);if(!e)p.auto=Math.max(p.auto,4)}
 // 礼物：自己在场上就帮自己，不在就帮指定的人，没有指定就帮转速最低的人
 gift(u,g,c=1,nm){const G0=GIFTS[g];if(!G0)return;const G=nm?{...G0,n:nm}:G0;if(c>1)for(let i=1;i<Math.min(c,3);i++)this.gift(u,g,1,nm);const r=this.rec(u);r.x+=2;if(this.ph!=='fight'){this.say(`谢谢 ${u.name} 的${G.n}，荣誉 +2`);this.ev.push({k:'cheer',u,g});return}
  let p=this.find(u.id);if(!p||!p.alive){const h=this.sim.p[this.help[u.id]];p=h&&h.alive?h:this.sim.live().sort((a,b)=>a.spin-b.spin)[0]}
  const ok=p&&this.sim.gift(p,g);this.say(ok?`${u.name} 的${G.n}　${p.i+1}号${G.d}`:`谢谢 ${u.name} 的${G.n}，这种助力满了，换成荣誉 +2`);this.ev.push({k:'cheer',u,g,q:ok?p:null})}
 like(u,n=1){const p=this.find(u.id);if(p&&p.alive)p.en=Math.min(100,p.en+.6*n)}
 tick(){this.t-=DT;
  if(this.ph==='sign'){if(this.t<=0){let i=0;while(this.seat.length<N)this.seat.push({id:'b'+this.no+'_'+i,name:'陪练'+'甲乙丙丁戊己庚辛'[i++],type:KEYS[Math.random()*5|0],bot:1});this.sim=new Sim(this.seat,Math.random,this.arena);this.ph='count';this.t=T.count;this.ev.push({k:'count'});this.say('各就各位，准备发射！')}}
  else if(this.ph==='count'){if(this.t<=0){this.ph='fight';this.ev.push({k:'go'});this.say('开打！停转或者掉下去就淘汰')}}
  else if(this.ph==='fight'){this.sim.step();for(const e of this.sim.ev){this.ev.push(e);this.line(e)}this.sim.ev.length=0;if(this.sim.over){this.ph='win';this.t=T.win;this.award()}}
  else{this.sim.step();this.sim.ev.length=0;if(this.t<=0){const v=this.votes();this.arena=this.opt[v[1]>v[0]?1:v[0]>v[1]?0:Math.random()*2|0];this.hist.push(this.arena);this.newVote();this.ph='sign';this.no++;this.sim=null;this.seat=[];this.t=T.sign;this.ev.push({k:'new'});for(const p of this.q.splice(0,N)){this.seat.push(p);this.ev.push({k:'seat',u:p})}if(this.seat.length===N)this.t=8;this.say(`第 ${this.no} 局　${this.arena}　${ARENAS[this.arena].mode}`)}}}
 line(e){const n=q=>`${q.i+1}号 ${q.name}`;if(e.k==='die')this.say(e.by?e.why==='out'?`${n(e.by)} 把 ${n(e.q)} 撞下台！`:`${n(e.by)} 把 ${n(e.q)} 打到停转！`:`${n(e.q)} ${e.why==='out'?'自己掉下去了':'转不动了'}`);else if(e.k==='ult')this.say(`${n(e.q)} 放大招「${e.q.T.ult}」！`);else if(e.k==='crack')this.say('冰边碎了，往中间靠！');else if(e.k==='crown0')this.say('金冠出现了，快抢！');else if(e.k==='crown')this.say(e.steal?`${n(e.q)} 抢走了金冠！`:`${n(e.q)} 戴上金冠！`);else if(e.k==='wall')this.say(e.all?'围墙全部落下，小心掉下去！':'两段围墙落下了！');const L=this.sim.live();if(e.k==='die'&&L.length===2&&!this.sim.duo)this.say(`最后两个：${L[0].name} 对 ${L[1].name}`);for(const q of L)if(q.spin<15&&!q.warn){q.warn=1;this.say(`${n(q)} 快转不动了！`)}}
 award(){const A=[12,7,4,2,2,1,1,1];this.last=this.sim.p.slice().sort((a,b)=>a.rank-b.rank).map(q=>{const a=(this.sim.duo&&q.team===this.sim.over.team?10:A[q.rank-1])+q.ko;if(!/^b\d/.test(q.id)){const b=this.lv(q.id),r=this.rec(q);r.n=q.name;r.x+=a;if(q.rank===1)r.w++;return{q,a,up:this.lv(q.id)>b}}return{q,a:0}});this.save()}
}
