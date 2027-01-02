import * as T from 'three';
import {TYPES,KEYS,GIFTS,DT,ARENAS} from './sim.js';
import {Show} from './show.js';
import {FakeRoom,LiveRoom,GrabRoom} from './room.js';
import {makeView,SEAT} from './view.js';
import {snd} from './sound.js';
import {buzz} from './buzz.js';
const $=i=>document.getElementById(i),el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!==undefined)e.textContent=s;return e};
let freeze=0;const QS=new URLSearchParams(location.search),LIVE=QS.get('live')==='1'&&QS.get('key');const ME={id:'me',name:'我',me:1};let low=matchMedia('(pointer:coarse)').matches,Q=Math.min(devicePixelRatio||1,low?2:2);
// 广播：重要的话多留一会儿
let sayT=0;const say=s=>{$('say').textContent=s;$('say').classList.remove('in');void $('say').offsetWidth;$('say').classList.add('in');sayT=3.2};
const show=new Show(say),view=makeView($('c'),low);
const chat=(u,s,g,n,nm)=>{const d=el('p',u.me?'me':'');d.append(el('b','',u.name),el('span',g?'g':'',g?'送出 '+(nm||GIFTS[g].n)+(n>1?' x'+n:''):s));$('chat').append(d);while($('chat').children.length>9)$('chat').firstChild.remove()};
const on={chat:(u,s)=>{chat(u,s);show.chat(u,s)},gift:(u,g,n,nm)=>{chat(u,'',g,n,nm);show.gift(u,g,n,nm)},like:(u,n)=>show.like(u,n)};

// 礼物图案
const IC={心:'<path d="M12 21C4 15 2 11 2 7.6A5 5 0 0 1 12 6a5 5 0 0 1 10 1.6C22 11 20 15 12 21z" fill="#ff4d7d"/>',花:'<path d="M12 12v10" stroke="#4fae5b" stroke-width="2.4"/><path d="M12 17c4 0 5-2 6-4-4 0-6 1-6 4z" fill="#4fae5b"/><circle cx="12" cy="7.5" r="6" fill="#e3203c"/><path d="M8 7c2 3 6 3 8 0M12 3c-3 3 3 5 0 8" stroke="#8d0c22" stroke-width="1.5" fill="none"/>',糖:'<path d="M12 13v9" stroke="#f5ead8" stroke-width="2.2"/><circle cx="12" cy="8" r="7" fill="#ff7fb5"/><path d="M12 8a2 2 0 0 1 3 2c0 3-6 3-6-2 0-5 8-5 8.5 0" stroke="#fff" stroke-width="1.8" fill="none"/>',鸭:'<path d="M3 14c0 5 4 7 9 7s9-3 9-8c-3 1-5 1-7-1a6 6 0 1 0-9 0c-1 0-2 1-2 2z" fill="#ffcf33"/><circle cx="10" cy="7" r="1.1" fill="#3b2300"/><path d="M13 8h5l-4 2.6z" fill="#ff7a1a"/>',炮:'<path d="M3 21l5-12 7 7z" fill="#ffb02e"/><path d="M5 16l3 3M7 12l5 5" stroke="#d1471f" stroke-width="1.6"/><path d="M14 9c1-3 0-4 2-6M16 11c3-2 4 0 6-2" stroke="#6fd6ff" stroke-width="1.8" fill="none"/><circle cx="20" cy="4" r="1.5" fill="#ff5b8a"/><circle cx="11" cy="4" r="1.3" fill="#8ee04e"/>',车:'<path d="M1 16c0-3 2-4 5-4l4-4h6l3 4c3 0 4 1 4 4v1H1z" fill="#e5252a"/><path d="M8 12l3-2.5h4L17 12z" fill="#bfe9ff"/><circle cx="6.5" cy="17.5" r="2.7" fill="#191512"/><circle cx="18" cy="17.5" r="2.7" fill="#191512"/>'};
// 抖音小玩法用的礼物和直播间普通礼物不一样，名字和图案从服务器设定来
Object.assign(IC,{仙女棒:'<path d="M4 21L14 10" stroke="#f5ead8" stroke-width="2.2"/><path d="M16 2l1.8 4.6L22 8l-4.2 1.6L16 14l-1.8-4.4L10 8l4.2-1.4z" fill="#ffd94a"/>',能力药丸:'<g transform="rotate(-40 12 12)"><rect x="2" y="7.5" width="20" height="9" rx="4.5" fill="#f5f0e6"/><path d="M12 7.5h5.5a4.5 4.5 0 0 1 0 9H12z" fill="#ff4f5e"/></g>',魔法镜:'<path d="M12 15v7" stroke="#c98a2e" stroke-width="3"/><ellipse cx="12" cy="9" rx="7" ry="8" fill="#e0a63c"/><ellipse cx="12" cy="9" rx="5" ry="6" fill="#a9e6ff"/><path d="M9.5 9l4-4" stroke="#fff" stroke-width="1.5"/>',甜甜圈:'<circle cx="12" cy="12" r="6.5" fill="none" stroke="#d9924a" stroke-width="7.5"/><circle cx="12" cy="11.5" r="6.3" fill="none" stroke="#ff8fc0" stroke-width="5.4"/><path d="M6 8l1 1.5M15 5.5l1.5 1M18 13l-.5 1.5M8 16l1.5.5" stroke="#fff" stroke-width="1.5"/>',能量电池:'<rect x="6" y="5" width="12" height="17" rx="2.5" fill="#3ecf72"/><rect x="9.5" y="2" width="5" height="3" fill="#cfd6dc"/><path d="M13.5 8l-4.5 6h3l-1.5 5 4.5-6.5h-3z" fill="#fff6b0"/>',爱的爆炸:'<path d="M12 1l2.5 5 5.5-2-2 5.5 5 2.5-5 2.5 2 5.5-5.5-2L12 23l-2.5-5-5.5 2 2-5.5L1 12l5-2.5L4 4l5.5 2z" fill="#ffb02e"/><path d="M12 17c-4-3-5-4.6-5-6.3a2.5 2.5 0 0 1 5-.9 2.5 2.5 0 0 1 5 .9c0 1.7-1 3.3-5 6.3z" fill="#ff3b63"/>'});
const gifts=()=>{$('gifts').innerHTML=Object.keys(GIFTS).map(k=>`<button data-g="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[GIFTS[k].n]||IC[k]}</svg><b></b><span>${GIFTS[k].d}</span></button>`).join('');for(const b of $('gifts').children)b.children[1].textContent=GIFTS[b.dataset.g].n};
$('types').innerHTML=KEYS.map(k=>`<button data-t="${k}" style="--c:${TYPES[k].css}"><b>${k}</b><span>${TYPES[k].role}</span><i>${TYPES[k].tip}</i></button>`).join('');
gifts();
let room=LIVE?new LiveRoom(on,LIVE,v=>{$('link').textContent=v?'直播间已连接':'连接断了，正在重连…';$('link').classList.toggle('bad',!v)},L=>{for(const g of L||[])if(GIFTS[g.do])GIFTS[g.do].n=String(g.name);gifts()}):new FakeRoom(on,show);
document.body.classList.toggle('live',!!LIVE);$('link').hidden=!LIVE;
// 主播自己加人：写「名字」就帮他报名，写「名字 冲3」就帮他下命令
$('host').onclick=()=>{$('hf').hidden=!$('hf').hidden;if(!$('hf').hidden)$('hi').focus()};$('hx').onclick=()=>{$('hf').hidden=true;$('hi').blur()};$('hf').onsubmit=e=>{e.preventDefault();const w=$('hi').value.trim().split(/[\s,，、]+/).filter(Boolean),C=/^(1|参赛|退|找我|守|放|[AaBb]|[雷山风刺焰]|[冲撞]\s*[1-8]?|帮[1-8])$/;
 // 「小明 冲3」是帮小明下命令；「小明 阿花 大哥」是三个人一起上场
 for(let i=0;i<w.length;i++){const n=w[i].slice(0,12),c=C.test(w[i+1]||'')?w[++i]:'1';on.chat({id:'h_'+n,name:n},c)}$('hi').value=''};
$('vote').onclick=e=>{const b=e.target.closest('button');if(b){snd.unlock();on.chat(ME,b.dataset.v)}};
// 点画面就等于帮自己发弹幕，方便试玩
$('gifts').onclick=e=>{const b=e.target.closest('button');if(b){snd.unlock();on.gift(ME,b.dataset.g)}};
$('types').onclick=e=>{const b=e.target.closest('button');if(b){snd.unlock();on.chat(ME,b.dataset.t)}};
$('cmds').onclick=e=>{const b=e.target.closest('button');if(b){snd.unlock();buzz.go(15,1);on.chat(ME,b.dataset.s)}};
$('join').onclick=()=>{snd.unlock();on.chat(ME,'1')};
$('snd').onclick=()=>{if(!snd.ready){snd.unlock();snd.set(1)}else snd.set((snd.on+1)%3);setTimeout(bt,120)};$('fake').onclick=()=>{room.run=room.run?0:1;bt()};$('fake').hidden=!!LIVE;$('vib').hidden=!buzz.ok;$('vib').onclick=()=>{buzz.set(buzz.on?0:1);buzz.go(40,1);bt()};
const bt=()=>{$('snd').textContent=snd.ready&&snd.on?snd.on>1?'声音 大':'声音 小':'声音 关';$('vib').textContent=buzz.on?'震动 开':'震动 关';$('fake').textContent=room.run?'假观众 开':'假观众 关'};bt();addEventListener('pointerdown',()=>{snd.unlock();setTimeout(bt,150)});
// 名牌
const tags=Array.from({length:8},(_,i)=>{const t=el('button','tag');t.style.setProperty('--c',SEAT[i]);t.innerHTML='<em></em><b></b><u></u><i><s></s></i>';t.onclick=()=>{snd.unlock();on.chat(ME,'冲'+(i+1))};$('tags').append(t);return{t,n:t.children[0],b:t.children[1],s:t.querySelector('s'),u:t.children[2]}});
const pops=[];const pop=(i,s,c)=>{const d=el('div','pop',s);if(c)d.style.color=c;$('tags').append(d);pops.push({d,i,t:1.1,y:0})};
const banner=(a,b,c)=>{const n=$('ban');n.innerHTML='';n.style.setProperty('--c',c);n.append(el('b','',a),el('span','',b));n.classList.remove('in');void n.offsetWidth;n.classList.add('in')};
let W=0,H=0;function size(){const vw=innerWidth,vh=innerHeight;H=vh;W=Math.min(vw,Math.round(vh*.5625));const s=$('stage');s.style.width=W+'px';s.style.height=H+'px';document.documentElement.style.fontSize=W/54+'px';const u=W/54,bot=$('bottom').offsetHeight||38*u;view.size(W,H,[17.5*u/H,1-(bot-3.5*u)/H],Q)}addEventListener('resize',size);
const hx=s=>parseInt(s.slice(1),16),F=view.st;
function react(e){const q=e.q;switch(e.k){
 case'seat':{const i=show.seat.indexOf(e.u);if(i<0)break;const t=view.add(e.u,i);if(show.ph==='sign'&&show.t<11.5)F.focus=t;F.ft=1.8;snd.seat();break}
 case'pick':{const i=show.seat.indexOf(e.u);if(i<0)break;view.drop(i);const t=view.add(e.u,i);t.userData.drop=.5;F.focus=t;F.ft=2.2;break}
 case'count':view.arena(show.arena);show.seat.forEach((u,i)=>{if(!view.tops[i])view.add(u,i)});F.focus=null;cd=4;break;
 case'go':$('cd').textContent='';banner('开打','最后还在转的人赢','#ffd98a');snd.go();F.shake=.8;break;
 case'hit':{const k=Math.min(1,e.v/10),dx=e.b.x-e.a.x,dz=e.b.z-e.a.z,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;view.knock(e.a.i,-nx,-nz,e.v*.7);view.knock(e.b.i,nx,nz,e.v*.7);
  // 轻碰只有两三点火星；真正的重击才亮一下，而且不会连着亮
  if(k>.3)view.spray(e.x,e.z,-nz,nx,2+k*k*9|0,0xffb050,2+k*3.4);if(k>.8&&fxOK(.45)){view.star(e.x,e.z,0xffd9a0,2.2);view.flash(e.x,e.z,0xffc070,20);freeze=Math.max(freeze,.06);F.shake=Math.max(F.shake,.7);F.punch=Math.max(F.punch,.7)}snd.hit(e.v);{const my=e.a.id==='me'||e.b.id==='me';const inn=(show.find('me')||{}).alive;if(my)buzz.go(12+k*38|0);else if(k>(inn?.8:.35))buzz.go(8+k*16|0)}break}
 case'rim':view.knock(q.i,-e.x/5,-e.z/5,e.v*.5);if(e.v>6)view.spray(e.x,e.z,-e.z/5,e.x/5,4,0xff8a4a,2.6);break;
 case'pin':view.spark(e.x,0,e.z,5,0xffd060,3,3);view.knock(q.i,q.vx/8,q.vz/8,5);snd.pin();break;
 case'warn':break;
 case'vent':view.erupt(e.x,e.z);view.crack(e.x,e.z,0xff5a10,1.5);view.spark(e.x,-.3,e.z,12,0xff7a20,2.4,7);view.flash(e.x,e.z,0xff6a20,40);F.shake=Math.max(F.shake,.5);snd.vent();break;
 case'crack':view.ice(e.from,e.to);F.shake=1.2;snd.crack();break;
 case'crown0':snd.crown();banner('金冠出现','抢到就会一直回转速','#ffd98a');break;
 case'crown':snd.crown();view.ringFx(q.x,q.z,0xffd060,2,.5);view.spark(q.x,.3,q.z,8,0xffd060,2,4);pop(q.i,e.steal?'抢到了！':'戴上金冠','#ffd98a');break;
 case'dash':break;
 case'guard':break;
 case'pop':snd.pop();view.spark(q.x,0,q.z,6,0xffe7b0,2.4);break;
 case'ult':snd.ult();view.ringFx(q.x,q.z,q.T.col,1.9,.5);pop(q.i,q.T.ult,q.T.css);break;
 case'bolt':view.spark(q.x,0,q.z,4,0x6f9dff,3);break;
 case'slam':case'boom':{const c=e.k==='boom'?0xff7a25:0x66e6a0;snd.boom();buzz.go(45);fxT=time;F.shake=.9;F.punch=.8;freeze=.07;view.ringFx(q.x,q.z,c,2.9,.5);view.crack(q.x,q.z,c,1.9);view.spark(q.x,-.1,q.z,16,c,5,4);view.flash(q.x,q.z,c,50);break}
 case'thorn':view.spark(q.x,0,q.z,3,0xb060ff,3);break;
 case'gift':{const c={心:'#ff8fb0',花:'#ff7f92',糖:'#ffb6d8',鸭:'#ffe06a',炮:'#9fe3ff',车:'#ffd27a'}[e.g];pop(q.i,GIFTS[e.g].d,c);snd.gift();view.ringFx(q.x,q.z,hx(c),1.4,.5);view.spark(q.x,.1,q.z,e.g==='车'?14:6,hx(c),2,5);break}
 case'die':snd.out();buzz.go(q.id==='me'?[70,50,110]:e.by&&e.by.id==='me'?[40,30,40]:30,1);snd.speak(e.by?`${e.by.name}把${q.name}${e.why==='out'?'撞下台':'打停了'}`:`${q.name}${e.why==='out'?'掉下去了':'转不动了'}`);F.punch=.9;freeze=Math.max(freeze,.09);fxT=time;view.smoke(q.x,q.z,3,0x8a7a72,1);if(e.why==='out'){view.spark(q.x,-.3,q.z,12,0xff6a3a,3,5);F.shake=Math.max(F.shake,.6)}else view.ringFx(q.x,q.z,0x999999,1.4);if(show.sim.live().length===1||e.why==='out'&&show.sim.live().length<4){F.mid=new T.Vector3(q.x,0,q.z);show.slow=.55}break;
 case'wall':snd.wall();F.shake=1;break;
 case'win':snd.win();buzz.go(q.id==='me'?[50,60,50,60,160]:60,1);snd.speak((show.sim.duo?(q.team?'蓝队':'红队')+'获胜，':'')+'冠军，'+q.name,1);break;
 case'find':{const t=tags[q.i].t;t.classList.remove('find');void t.offsetWidth;t.classList.add('find');view.ringFx(q.x,q.z,SEAT[q.i],2.2,.9);break}
 case'cheer':if(!e.q)snd.gift();break;
 case'new':view.clear();F.focus=null;podium(0);$('fade').classList.add('on');requestAnimationFrame(()=>setTimeout(()=>{scene();$('fade').classList.remove('on')},60));break}}
let fxT=0;const fxOK=gap=>{if(time-fxT<gap)return 0;fxT=time;return 1};
let cd=0;const scene=()=>{const A=ARENAS[show.arena],L=view.arena(show.arena);if(L)$('stage').style.setProperty('--bg',L.hud);$('an').textContent=show.arena;$('am').textContent=A.mode;$('ar').textContent=A.rule;$('intro').classList.remove('in');void $('intro').offsetWidth;$('intro').classList.add('in')};
function podium(v){const p=$('pod');p.hidden=!v;if(!v)return;const L=show.last,w=L[0].q;$('pn').textContent=w.name;$('pt').textContent=(show.sim.duo?(w.team?'蓝队获胜　':'红队获胜　'):'')+`${w.i+1}号　${w.type}　打掉 ${w.ko} 个`;$('pl').innerHTML='';L.slice(0,3).forEach((r,i)=>{const d=el('p');d.append(el('em','',['冠','亚','季'][i]),el('b','',r.q.name),el('span','',r.a?`+${r.a} 经验${r.up?'　升级！':''}`:'陪练'));$('pl').append(d)})}
const v3=new T.Vector3();let hud=0,lastPh='';
function ui(dt){hud-=dt;const s=show.sim,P=show.ph,fi=P==='fight'||P==='count';
 if(P!==lastPh){lastPh=P;$('stage').dataset.ph=P;if(P==='win'){podium(1);const i=s.over.i;setTimeout(()=>{if(show.ph==='win')F.focus=view.tops[i]},900)}}
 if(P==='count'){const n=Math.ceil(show.t);if(n!==cd&&n<=3){cd=n;$('cd').textContent=n;$('cd').classList.remove('in');void $('cd').offsetWidth;$('cd').classList.add('in');snd.tick()}}
 if(hud<=0){hud=.1;$('qn').textContent=show.q.length;$('no').textContent=`第 ${show.no} 局　${show.arena}`;const t=P==='fight'?60-s.t:P==='count'?60:show.t,m=Math.max(0,Math.ceil(t));$('tm').textContent=m;$('tm').classList.toggle('hot',P==='fight'&&m<=20);
  $('st').textContent=P==='sign'?`已上场 ${show.seat.length} / 8`:P==='win'?'下一局倒数':s.duo?`红 ${s.live().filter(q=>!q.team).length}　蓝 ${s.live().filter(q=>q.team).length}`:`还剩 ${s.live().length} 人`;$('ph').textContent=P==='win'?'冠军出炉':ARENAS[show.arena].rule;{const v=show.votes();$('va').textContent=`A ${show.opt[0]} ${v[0]}票`;$('vb').textContent=`B ${show.opt[1]} ${v[1]}票`}
  const tp=show.top();$('rank').textContent=tp.length?'胜场榜　'+tp.map(r=>`${r.n} ${r.w}`).join('　'):'胜场榜　还没有人赢过，你来当第一个';
  const me=show.find('me');$('join').classList.toggle('done',!!me||show.seat.some(v=>v.id==='me')||show.q.some(v=>v.id==='me'));for(const b of $('cmds').children)b.disabled=!(P==='fight'&&me&&me.alive)&&b.dataset.s!=='找我';if(me&&me.alive){const L=s.live().filter(q=>s.foe(q,me));$('c1').textContent='冲'+(L[0]?L[0].i+1:'');$('cmds').children[0].dataset.s='冲'+(L[0]?L[0].i+1:'');$('cu').style.width=me.en+'%';$('c2').textContent='撞 '+(L[0]?L[0].i+1:'')+' 号'}else{$('c2').textContent='撞 3 号';$('c1').textContent='冲3';$('cu').style.width='0'}
  for(const b of $('types').children)b.classList.toggle('on',show.pick.me===b.dataset.t)}
 const pos=[];tags.forEach((g,i)=>{const t=view.tops[i],q=s&&P!=='sign'?s.p[i]:null,vis=t&&t.visible&&P!=='win'&&(!q||q.alive)&&!(t.userData.drop>.3);g.t.hidden=!vis;if(!vis)return;const u=t.userData.u,[x,y]=view.proj(t,.34,v3);pos.push({g,x,y:y-W*.012,i});if(g.nm!==u.name+u.type){g.nm=u.name+u.type;g.n.textContent=i+1;g.b.textContent=[...u.name].slice(0,4).join('');g.u.textContent=u.type;g.t.classList.toggle('me',u.id==='me')}g.t.dataset.tm=show.arena==='戏台'?i%2?'b':'r':'';if(q){g.s.style.width=Math.max(0,q.spin)+'%';g.t.classList.toggle('low',q.spin<20);g.t.classList.toggle('ult',q.en>=100)}else g.s.style.width='100%'});
 // 名牌不要叠在一起
 pos.sort((a,b)=>a.y-b.y);const tw=W*.17,th=W*.04;for(let k=0;k<3;k++)for(let i=0;i<pos.length;i++)for(let j=i+1;j<pos.length;j++){const a=pos[i],b=pos[j];if(Math.abs(a.x-b.x)<tw&&Math.abs(a.y-b.y)<th){const o=(th-Math.abs(a.y-b.y))/2;a.y-=o;b.y+=o}}
 for(const p of pos){const g=p.g,x=Math.max(W*.1,Math.min(W*.9,p.x));g.x=g.x===undefined||Math.abs(g.x-x)>W*.2?x:g.x+(x-g.x)*.5;g.y=g.y===undefined||Math.abs(g.y-p.y)>W*.2?p.y:g.y+(p.y-g.y)*.35;g.t.style.transform=`translate(${g.x}px,${g.y}px) translate(-50%,-100%)`}
 for(let i=pops.length-1;i>=0;i--){const p=pops[i];p.t-=dt;if(p.t<=0||!view.tops[p.i]){p.d.remove();pops.splice(i,1);continue}const[x,y]=view.proj(view.tops[p.i],.2,v3);p.d.style.transform=`translate(${x}px,${y-(1.1-p.t)*W*.09}px) translate(-50%,-50%)`;p.d.style.opacity=Math.min(1,p.t*2.5)}
 if(F.focus&&P==='sign'&&(F.ft-=dt)<=0)F.focus=null}
let lt=performance.now(),acc=0,time=0,avg=16,bad=0,good=0;
function frame(dt){time+=dt;let k=1;if(show.slow>0){show.slow-=dt;k=.28}if(freeze>0){freeze-=dt;k=.03}acc+=dt*k;if(!started)acc=0;room.tick(dt);let n=0;while(acc>=DT&&n++<5){show.tick();acc-=DT;for(const e of show.ev.splice(0))react(e)}if(n>=5)acc=0;view.draw(freeze>0?dt*.25:dt,show,time);ui(dt)}
// 变慢就先降一点清晰度，顺了会自己升回来
function pace(ms){avg=avg*.97+ms*.03;if(avg>24){if(++bad>90&&Q>1){Q=Math.max(1,Q-.25);size();bad=0;good=0}}else{bad=0;if(avg<17.5&&++good>900&&Q<Math.min(devicePixelRatio,2)){Q=Math.min(2,Q+.25);size();good=0}}}
function loop(n){requestAnimationFrame(loop);const ms=Math.min(100,n-lt);lt=n;pace(ms);frame(ms/1000)}
// 开场先选：自己试玩有假观众；开播模式没有任何假对话
let started=!!LIVE;const begin=demo=>{started=true;snd.unlock();if(!LIVE)room.run=demo?1:0;document.body.classList.toggle('cast',!demo);$('start').hidden=true;$('fake').hidden=!demo||!!LIVE;if(!demo&&!LIVE)for(const k in show.rk)if(/^f\d/.test(k))delete show.rk[k];scene();bt()};
// 抖音自动开播：只有下载版（在自己电脑上打开）才连得到小工具
const PC=!!window.__PC;let hideT=0;const auto=()=>{begin(0);document.body.classList.add('auto');$('link').hidden=false;room=new GrabRoom(on,(s,who)=>{clearTimeout(hideT);const ok=s==='好';$('link').classList.toggle('bad',!ok);$('link').hidden=false;$('link').textContent=ok?'已连上直播间'+(who?'：'+who:''):s==='等直播间'?'小工具连上了。请用浏览器打开你的直播间':'找不到小工具，请先打开它…';if(ok)hideT=setTimeout(()=>{$('link').hidden=true},6000)})};
$('s0').hidden=!PC;$('s0').onclick=auto;$('s1').onclick=()=>begin(1);$('s2').onclick=()=>begin(0);$('start').hidden=started;if(!LIVE)room.run=0;
size();scene();say('发 1 就能上场，不用花钱');Promise.race([document.fonts.load('900 20px "Noto Sans SC"','阿明我'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{size();$('load').remove();window.zt={auto,get src(){return room},begin,scene,show,view,room,on,frame,ME,size,setQ:q=>{Q=q;size()}};if(!window.__stop)requestAnimationFrame(n=>{lt=n;loop(n)})});
