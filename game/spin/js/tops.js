// 五种陀螺的造型，全部用算的，没有外来模型
import * as T from 'three';
const TAU=Math.PI*2;
// 每种的外圈轮廓：角度 → 半径
const fr=(a,n)=>((a/TAU*n)%1+1)%1;
const PROF={
 雷:a=>{const f=fr(a,3);return f<.1?.66+.36*(f/.1):.66+.36*Math.pow(1-(f-.1)/.9,1.7)+(f>.45&&f<.5?.1:0)},
 山:a=>{const f=Math.abs(fr(a,8)-.5)*2;return f<.62?.97:f<.78?.97-.19*(f-.62)/.16:.78},
 风:a=>{const f=fr(a,6);return .6+.4*Math.pow(Math.sin(Math.PI*Math.pow(f,1.9)),.75)},
 刺:a=>{const f=Math.abs(fr(a,12)-.5)*2;return .68+.36*Math.pow(1-f,1.35)},
 焰:a=>{const f=fr(a,7);return .62+.42*Math.pow(f,2.4)*(f<.93?1:(1-f)/.07)}};
const ring=(f,inner,depth,bev,sc=1,N=420)=>{const s=new T.Shape(),h=new T.Path();for(let i=0;i<=N;i++){const a=i/N*TAU,r=f(a)*sc;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}h.absarc(0,0,inner,0,TAU,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:2,curveSegments:40});g.rotateX(-Math.PI/2);return g};
const lathe=(p,n=64)=>new T.LatheGeometry(p.map(v=>new T.Vector2(v[0],v[1])),n);
const G={};
const geo=k=>G[k]||(G[k]={blade:ring(PROF[k],.5,.13,.028),low:ring(a=>PROF[k](a+.28)*.86,.45,.1,.02)});
const body=lathe([[0,-.52],[.05,-.5],[.09,-.38],[.22,-.3],[.5,-.16],[.56,-.1],[.56,-.02],[.5,0],[0,0]]),drum=lathe([[.5,0],[.53,.05],[.53,.13],[.49,.17],[.44,.17],[.43,.14],[0,.14]]),hub=lathe([[.42,.14],[.42,.22],[.38,.27],[.345,.27],[.335,.24],[0,.24]]),capG=new T.CircleGeometry(.335,48).rotateX(-Math.PI/2),gem=new T.OctahedronGeometry(.055,0).scale(1,.8,1),disc=new T.RingGeometry(.5,1,64).rotateX(-Math.PI/2);
const M=(c,r,m,o)=>new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o});
const steel=M(0xdfe4ea,.2,1),dark=M(0x24262c,.34,1),gold=M(0xffc45c,.2,1,{emissive:0x3a2000});
const capTex=(name,n,col)=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,256,256);const g=x.createRadialGradient(100,80,10,128,128,150);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='#140c0a';x.textAlign='center';x.textBaseline='middle';x.font='900 158px "Noto Sans SC",sans-serif';x.fillText([...name][0]||'?',128,138);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
export function makeTop(type,T0,name,n,css){const o=new T.Group(),spin=new T.Group(),g=geo(type),en=M(T0.col,.24,.55,{clearcoat:1,clearcoatRoughness:.08,emissive:T0.col,emissiveIntensity:.16});
 const add=(ge,m,y=0,p=spin)=>{const q=new T.Mesh(ge,m);q.position.y=y;q.castShadow=true;p.add(q);return q};
 add(body,dark);const b=add(g.blade,en,.0),l=add(g.low,steel,-.1);add(drum,gold,.02);add(hub,dark,.02);
 for(let i=0;i<8;i++){const a=i/8*TAU,q=add(gem,en,.2);q.position.set(Math.cos(a)*.475,.21,Math.sin(a)*.475)}
 const cap=new T.Mesh(capG,new T.MeshStandardMaterial({map:capTex(name,n,css),roughness:.35,metalness:.1,emissive:0xffffff,emissiveIntensity:.25}));cap.material.emissiveMap=cap.material.map;cap.position.y=.267;o.add(cap);
 const blur=new T.Mesh(disc,new T.MeshBasicMaterial({color:T0.col,transparent:true,opacity:.12,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));blur.position.y=.1;o.add(blur);
 o.add(spin);o.userData={spin,en,blur,cap,T0,kill(){en.dispose();cap.material.map.dispose();cap.material.dispose();blur.material.dispose()}};return o}
export const goldMat=gold;
