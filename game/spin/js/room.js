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
