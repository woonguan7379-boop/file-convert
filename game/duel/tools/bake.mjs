// 把 CC0 动作逐帧换算成游戏的动作参数 → js/mocap.js
// 用法：node tools/bake.mjs <UAL2_Standard.glb> <AnimationLibrary_Godot_Standard.glb>
import fs from 'fs';import * as T from 'three';import {load} from './mocap.mjs';
const [A,B]=[await load(process.argv[2]),await load(process.argv[3])],D=180/Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1),X=V(1);
const LIST=[['A',A,'Sword_Regular_A'],['Ar',A,'Sword_Regular_A_Rec'],['B',A,'Sword_Regular_B'],['Br',A,'Sword_Regular_B_Rec'],['C',A,'Sword_Regular_C'],['D',A,'Sword_Dash_RM'],['H',B,'Sword_Attack'],['T',A,'TreeChopping_Loop'],['O',A,'OverhandThrow']];
export const COL=['hz','hy','hx','lean','tw','sd','pt','hp','phi','r','sx','th','roll','rz','ry','rx','lz','ly','lx','ax','ay','az'];
const near=(v,p,m=360)=>p===undefined?v:v+m*Math.round((p-v)/m),out={};
for(const[id,L,name]of LIST){const s=L.sample(name),R=L.rest,rows=[];const kY=.955,kA=.585/.615;let p=null;
 // 前进量交给游戏控制，这里只留身体相对两脚的位置
 const mid=s.map(f=>(f.aR.p.z+f.aL.p.z)/2*.6+f.hips.p.z*.4+.05),W=5,ref=mid.map((_,i)=>{let a=0,n=0;for(let j=-W;j<=W;j++){const q=mid[Math.max(0,Math.min(mid.length-1,i+j))];a+=q;n++}return a/n});
 s.forEach((f,i)=>{const e=new T.Euler().setFromQuaternion(f.ch.q,'YXZ'),h=new T.Euler().setFromQuaternion(f.hips.q,'YXZ'),o={};
  o.tw=near(e.y*D,p?.tw);o.lean=e.x*D;o.sd=e.z*D;o.pt=near(h.y*D-o.tw*.4,p?.pt);o.hp=-8;
  o.hz=f.hips.p.z-ref[i];o.hy=Math.min(.86,f.hips.p.y*kY);o.hx=f.hips.p.x*.8;
  // 手的位置以肩膀为准，胳膊长度按比例换算
  const q=new T.Quaternion().setFromAxisAngle(Y,o.tw/D).multiply(new T.Quaternion().setFromAxisAngle(X,o.lean/D)).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),o.sd/D));
  const gp=k=>f['h'+k].p.clone().lerp(f['m'+k].p,.75).sub(f['u'+k].p).multiplyScalar(kA);
  const hip=V(o.hx,o.hy,o.hz),sR=V(-.215,.47,0).applyQuaternion(q),sL=V(.215,.47,0).applyQuaternion(q),ch=V(0,.4,0).applyQuaternion(q);
  const H=gp('R').add(sR).sub(ch),hl=gp('L').add(sL).add(hip);
  o.ax=hl.x;o.ay=hl.y-o.hy+.84;o.az=hl.z-o.hz*.6;
  const d=f.iR.p.clone().sub(f.pR.p).normalize().lerp(f.mR.p.clone().sub(f.hR.p).normalize(),.22).normalize();
  // 刀的方向 → 挥动平面 roll + 角度 th；两种解选离上一帧近的
  const c=[];for(const sg of[1,-1]){const st=Math.hypot(d.x,d.y)*sg,th=Math.atan2(st,d.z)*D,ro=Math.atan2(-d.x*sg,d.y*sg)*D;c.push([near(th,p?.th??32),near(ro,p?.roll??0)])}
  const cost=a=>Math.abs(a[0]-(p?.th??32))+Math.abs(a[1]-(p?.roll??0))*.6*Math.min(1,Math.hypot(d.x,d.y)*2);c.sort((a,b)=>cost(a)-cost(b));[o.th,o.roll]=c[0];
  const l=H.clone().applyAxisAngle(V(0,0,1),-o.roll/D);o.sx=l.x;o.r=Math.hypot(l.y,l.z);o.phi=near(Math.atan2(l.y,l.z)*D,p?.phi??-32);
  for(const[k,x]of[['r','R'],['l','L']]){o[k+'z']=f['a'+x].p.z-ref[i]+.05;o[k+'y']=Math.max(0,(f['a'+x].p.y-.105)*.95);o[k+'x']=f['a'+x].p.x}
  p=o;rows.push(o)});
 out[id]=rows.map(o=>COL.map(k=>+o[k].toFixed(/^(lean|tw|sd|pt|hp|phi|th|roll)$/.test(k)?1:3)))}
fs.writeFileSync(new URL('../js/mocap.js',import.meta.url),'// 由 tools/bake.mjs 生成。动作来源：Quaternius Universal Animation Library 1 & 2（CC0）\nexport const COL='+JSON.stringify(COL)+';\nexport const MO='+JSON.stringify(out)+';\n');
for(const k in out){const m=COL.map((c,j)=>{let d=0;for(let i=1;i<out[k].length;i++)d=Math.max(d,Math.abs(out[k][i][j]-out[k][i-1][j]));return c+':'+d.toFixed(2)});console.log(k,out[k].length,m.join(' '))}
