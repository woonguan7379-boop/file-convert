// 直播间来源。以后接抖音，只要另外写一个同样会呼叫 on.chat / on.gift / on.like 的来源就行
import {KEYS,GIFTS} from './sim.js';
const A='爱吃面的阿明 半夜不睡觉 小鱼干 老王来了 开心最重要 橘子汽水 慢慢 一只胖橘 大力出奇迹 明天减肥 阿杰 雨天喝茶 不服再来 小月亮 风一样的男子 打工人小李 阿婆的孙子 甜甜圈 路过看看 十三 北方的狼 今晚吃鸡 芒果冰 豆豆 我是来赢的 糖醋排骨 晚风 可乐加冰 星期五 大白'.split(' ');
const W='哈哈哈哈;这个好玩;撞他撞他;太快了吧;刚刚是谁;我要报仇;主播好;再来一局;差一点！;漂亮;好险;学会了;谁来单挑'.split(';'),pick=a=>a[Math.random()*a.length|0];
export class FakeRoom{
 constructor(on,show){this.on=on;this.s=show;this.us=A.map((n,i)=>({id:'f'+i,name:n,rich:i%7===0?1:i%3===0?.3:.05}));this.c=.4;this.g=5;this.n=18;this.run=1}
 tick(dt){if(!this.run)return;const s=this.s,us=this.us.slice(0,this.n);
  if((this.c-=dt)<=0){const u=pick(us),p=s.find(u.id),in_=s.seat.some(v=>v.id===u.id);this.c=(s.ph==='sign'?.35:.5)+Math.random()*.8;let t;
   if(s.ph==='fight'&&p&&p.alive){const L=s.sim.live().filter(q=>q!==p),r=Math.random();t=p.en>=100?'放':r<.55&&L.length?'冲'+(pick(L).i+1):r<.7?'守':r<.78?'找我':pick(W)}
   else if(s.ph==='win'&&Math.random()<.4)t=Math.random()<.5?'A':'B';else if(!in_||s.ph==='win')t=Math.random()<.62?(Math.random()<.5?'1':pick(KEYS)):pick(W);else t=Math.random()<.3?pick(KEYS):pick(W);this.on.chat(u,t)}
  if((this.g-=dt)<=0){this.g=4+Math.random()*7;const u=pick(us.filter(v=>Math.random()<v.rich+.02))||us[0];const r=Math.random();this.on.gift(u,r<.45?'心':r<.65?'花':r<.8?'糖':r<.9?'鸭':r<.97?'炮':'车')}
  if(Math.random()<dt*3)this.on.like(pick(us))}
}
// 真的直播间：从直播服务器收弹幕、礼物、点赞。断线会自己重连
export class LiveRoom{
 constructor(on,key,state,gifts){this.run=1;const es=this.es=new EventSource('/api/events?key='+encodeURIComponent(key));es.onopen=()=>state(1);es.onerror=()=>state(0);
  es.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.k==='hi')return gifts(m.gifts);if(m.u&&m.u.av)m.u.av='/avatar?u='+encodeURIComponent(m.u.av);if(m.k==='chat')on.chat(m.u,m.s);else if(m.k==='gift')on.gift(m.u,m.g,m.n);else if(m.k==='like')on.like(m.u,m.n)}}
 tick(){}
}
// 抖音＋小工具（DouyinBarrageGrab）：小工具在同一台电脑上读直播间，游戏直接连它
export const PORT=8888;
// 小工具给的是价钱（抖币）。认得名字就照名字，不认得就按价钱分档
const BY={小心心:'心',玫瑰:'花',棒棒糖:'糖',加油鸭:'鸭',礼花筒:'炮',跑车:'车'};
export const giftOf=(name,coin)=>BY[name]||(coin>=500?'车':coin>=99?'炮':coin>=15?'鸭':coin>=5?'糖':coin>=2?'花':'心');
// 号码太长，直接读会丢掉后面几位，先变成文字
export const parse=t=>{const o=JSON.parse(t),d=typeof o.Data==='string'?JSON.parse(o.Data.replace(/"(\w+)"\s*:\s*(-?\d{16,})(?=\s*[,}])/g,'"$1":"$2"')):o.Data;return{type:+o.Type,d}};
export class GrabRoom{
 constructor(on,state,url='ws://127.0.0.1:'+PORT){this.run=1;this.on=on;this.st=state;this.url=url;this.seen=new Set();this.room=null;this.n=0;this.go()}
 go(){this.st('找工具');let w;try{w=new WebSocket(this.url)}catch{return setTimeout(()=>this.go(),3000)}this.w=w;w.onopen=()=>this.st(this.room?'好':'等直播间',this.who);w.onmessage=e=>{if(typeof e.data==='string')try{this.take(e.data)}catch{}};w.onclose=()=>{this.st('找工具');setTimeout(()=>this.go(),2000)};w.onerror=()=>{try{w.close()}catch{}}}
 take(t){const{type,d}=parse(t);if(!d||!(type>=1&&type<=9))return;const rid=String(d.RoomId||d.WebRoomId||'');
  // 只认第一个收到的直播间，免得电脑上别的直播间也混进来
  if(rid){if(!this.room){this.room=rid;this.who=d.Owner&&d.Owner.Nickname||'';this.st('好',this.who)}else if(rid!==this.room)return}
  const m=String(d.MsgId||'');if(m&&m!=='0'){if(this.seen.has(m))return;this.seen.add(m);if(this.seen.size>6000)this.seen=new Set([...this.seen].slice(3000))}
  const q=d.User;if(!q)return;const name=String(q.Nickname||'观众').slice(0,16),id='d_'+(q.SecUid||(q.Id||'')+name),u={id,name,av:/^https:\/\/[\w.-]+\.(douyinpic|byteimg)\.com\//.test(q.HeadImgUrl||'')?q.HeadImgUrl:''};this.n++;
  if(type===1)this.on.chat(u,String(d.Content||'').slice(0,60));else if(type===2)this.on.like(u,Math.min(30,+d.Count||1));
  else if(type===5){const c=Math.max(1,+d.GiftCount||1);this.on.gift(u,giftOf(String(d.GiftName||''),+d.DiamondCount||1),Math.min(99,c),String(d.GiftName||'').slice(0,8))}}
 tick(){}
}
