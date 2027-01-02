// 五种陀螺：底轴、钢盘、彩色外圈、金色镶片、武器零件、名字圈、头像。全部用算的，没有外来模型
import * as T from 'three';
const TAU=Math.PI*2,fr=(a,n)=>((a/TAU*n)%1+1)%1;
const PROF={
 雷:a=>{const f=fr(a,3);return f<.1?.68+.34*(f/.1):.68+.34*Math.pow(1-(f-.1)/.9,1.7)+(f>.42&&f<.48?.09:0)},
 山:a=>{const f=Math.abs(fr(a,8)-.5)*2;return f<.6?.98:f<.76?.98-.19*(f-.6)/.16:.79},
 风:a=>.62+.4*Math.pow(Math.sin(Math.PI*Math.pow(fr(a,6),1.9)),.75),
 刺:a=>.7+.34*Math.pow(1-Math.abs(fr(a,12)-.5)*2,1.35),
 焰:a=>{const f=fr(a,7);return .64+.4*Math.pow(f,2.4)*(f<.93?1:(1-f)/.07)}};
const ring=(f,inner,depth,bev,seg=3,N=300)=>{const s=new T.Shape(),h=new T.Path();for(let i=0;i<=N;i++){const a=i/N*TAU,r=f(a);s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}h.absarc(0,0,inner,0,TAU,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:seg,curveSegments:48});g.rotateX(-Math.PI/2);return g};
const lathe=(p,n=72)=>new T.LatheGeometry(p.map(v=>new T.Vector2(v[0],v[1])),n);
const cv=(w,f)=>{const c=document.createElement('canvas');c.width=c.height=w;f(c.getContext('2d'),w);return c},tex=(c,s)=>{const t=new T.CanvasTexture(c);if(s)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// 刻在金属上的花纹（每种不同），和车床留下的细圈
const BP={雷:(x,w)=>{x.beginPath();x.moveTo(w*.6,0);x.lineTo(w*.3,w*.55);x.lineTo(w*.55,w*.5);x.lineTo(w*.35,w);x.stroke()},山:(x,w)=>{for(const k of[.2,.45,.7]){x.strokeRect(w*k/2,w*k/2,w*(1-k),w*(1-k))}},风:(x,w)=>{for(let i=0;i<3;i++){x.beginPath();x.arc(w/2,w*(.3+i*.3),w*.28,Math.PI,TAU);x.stroke()}},刺:(x,w)=>{x.beginPath();x.moveTo(0,0);x.lineTo(w,w);x.moveTo(w,0);x.lineTo(0,w);x.stroke()},焰:(x,w)=>{x.beginPath();x.moveTo(w*.5,w);x.bezierCurveTo(0,w*.7,w*.6,w*.5,w*.4,0);x.bezierCurveTo(w,w*.4,w*.9,w*.8,w*.5,w);x.stroke()}};
const bump={};const bumpOf=k=>{if(!bump[k]){const t=tex(cv(128,(x,w)=>{x.fillStyle='#999';x.fillRect(0,0,w,w);x.strokeStyle='#111';x.lineWidth=7;BP[k](x,w);x.strokeStyle='#eee';x.lineWidth=2;x.translate(3,3);BP[k](x,w)}));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4.5,4.5);bump[k]=t}return bump[k]};
let lat=null;const latOf=()=>lat||(lat=tex(cv(512,(x,w)=>{x.fillStyle='#888';x.fillRect(0,0,w,w);for(let r=4;r<w*.72;r+=2.2){x.strokeStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},0,.25)`;const g=90+Math.random()*120|0;x.strokeStyle=`rgb(${g},${g},${g})`;x.beginPath();x.arc(w/2,w/2,r,0,TAU);x.stroke()}})));
const M=(c,r,m,o)=>new T.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o});
let SH=null;const sh=()=>SH||(SH={steel:M(0xe4e9ef,.19,1),dark:M(0x23252c,.32,1),gun:M(0x5d646f,.26,1),gold:M(0xffc255,.17,1,{emissive:0x331b00}),rub:M(0x16161a,.75,0)});
const G={};const geo=k=>{if(G[k])return G[k];const f=PROF[k];const uv=(g,s)=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*s+.5,u.getY(i)*s+.5);return g};
 return G[k]={edge:ring(f,.52,.055,.03),top:ring(a=>f(a)*.955,.5,.07,.026,4),inlay:ring(a=>.5+(f(a)-.5)*.56,.49,.03,.014,2),low:uv(ring(a=>f(a+.3)*.84+.02,.44,.08,.022),.5)}};
const body=lathe([[0,-.55],[.035,-.545],[.06,-.52],[.07,-.46],[.1,-.42],[.1,-.38],[.17,-.36],[.19,-.31],[.3,-.28],[.33,-.24],[.46,-.2],[.52,-.15],[.54,-.1],[0,-.1]]),tip=lathe([[0,-.57],[.04,-.56],[.055,-.52],[.05,-.49],[0,-.49]],32),
 drum=lathe([[.49,.02],[.54,.03],[.555,.06],[.555,.12],[.53,.155],[.5,.16],[.49,.15]]),bowl=lathe([[.5,.12],[.47,.15],[.43,.235],[.42,.25],[.4,.262],[.345,.262],[.335,.25],[.33,.2],[0,.2]]),bez=new T.TorusGeometry(.335,.014,12,64).rotateX(Math.PI/2),
 capG=new T.CircleGeometry(.325,56).rotateX(-Math.PI/2),bolt=new T.CylinderGeometry(.032,.036,.035,6),notch=new T.BoxGeometry(.05,.05,.12),disc=new T.RingGeometry(.52,1.0,72,1).rotateX(-Math.PI/2),
 cone=new T.ConeGeometry(.055,.2,5).rotateZ(-Math.PI/2),hex=new T.CylinderGeometry(.085,.1,.11,6),fin=(()=>{const g=new T.BoxGeometry(.3,.018,.16,8,1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+.07*Math.sin((x+.15)/.3*Math.PI)+p.getZ(i)*.45)}g.computeVertexNormals();return g})(),
 wedge=(()=>{const s=new T.Shape();s.moveTo(-.17,0);s.lineTo(.02,.055);s.lineTo(.0,.015);s.lineTo(.19,.0);s.lineTo(0,-.055);s.lineTo(.02,-.012);s.closePath();return new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1}).rotateX(-Math.PI/2)})(),
 flame=(()=>{const s=new T.Shape();s.moveTo(-.12,0);s.bezierCurveTo(-.05,.1,.02,.06,.04,.2);s.bezierCurveTo(.14,.1,.15,.04,.12,0);s.closePath();return new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:2}).translate(0,0,-.015)})();
let blurT=null;const blurOf=()=>blurT||(blurT=tex(cv(256,(x,w)=>{x.translate(w/2,w/2);for(let i=0;i<150;i++){const a=Math.random()*TAU,l=.3+Math.random()*1.3,r=w*(.27+Math.random()*.22);x.strokeStyle=`rgba(255,255,255,${.05+Math.random()*.3})`;x.lineWidth=1+Math.random()*3;x.beginPath();x.arc(0,0,r,a,a+l);x.stroke()}})));
const drawCap=(c,name,css,img)=>{const x=c.getContext('2d'),w=c.width;x.clearRect(0,0,w,w);x.fillStyle=css;x.fillRect(0,0,w,w);if(img){const s=Math.min(img.width,img.height);x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,w,w)}else{const g=x.createRadialGradient(w*.38,w*.3,8,w/2,w/2,w*.6);g.addColorStop(0,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(0,0,0,.25)');x.fillStyle=g;x.fillRect(0,0,w,w);x.fillStyle='#140c0a';x.textAlign='center';x.textBaseline='middle';x.font=`900 ${w*.6}px "Noto Sans SC",sans-serif`;x.fillText([...name][0]||'?',w/2,w*.54)}};
// 名字沿着圆圈写上去
const nameTex=name=>tex(cv(512,(x,w)=>{x.translate(w/2,w/2);x.fillStyle='#0d0907';x.beginPath();x.arc(0,0,w/2,0,TAU);x.fill();x.fillStyle='#ffdb8f';x.textAlign='center';x.textBaseline='middle';const L=[...name].slice(0,8),fs=46;x.font=`900 ${fs}px "Noto Sans SC",sans-serif`;const st=.25;for(const o of[0,Math.PI])L.forEach((ch,i)=>{x.save();x.rotate(o+(i-(L.length-1)/2)*st);x.fillText(ch,0,-w*.425);x.restore()});for(const o of[-1,1]){x.save();x.rotate(o*Math.PI/2);x.beginPath();x.arc(0,-w*.425,9,0,TAU);x.fill();x.restore()}}),1);
const nameG=new T.RingGeometry(.345,.478,72,1);nameG.rotateX(-Math.PI/2);{const p=nameG.attributes.position,u=nameG.attributes.uv;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));p.setY(i,r>.4?0:.062);u.setXY(i,p.getX(i)/.956+.5,-p.getZ(i)/.956+.5)}nameG.computeVertexNormals()}
export function makeTop(type,T0,name,n,css,av){const o=new T.Group(),spin=new T.Group(),g=geo(type),S=sh(),B=bumpOf(type);
 const en=M(T0.col,.42,.45,{clearcoat:.5,clearcoatRoughness:.32,emissive:T0.col,emissiveIntensity:.12,bumpMap:B,bumpScale:1.6}),glow=new T.MeshStandardMaterial({color:T0.col,emissive:T0.col,emissiveIntensity:1.6,roughness:.3});S.gun.bumpMap=latOf();S.gun.bumpScale=.6;
 const add=(ge,m,y=0,p=spin)=>{const q=new T.Mesh(ge,m);q.position.y=y;q.castShadow=true;p.add(q);return q},around=(ge,m,c,r,y,f)=>{const q=new T.InstancedMesh(ge,m,c),d=new T.Object3D();for(let i=0;i<c;i++){const a=i/c*TAU;d.position.set(Math.cos(a)*r,y,-Math.sin(a)*r);d.rotation.set(0,a,0);d.scale.setScalar(1);f&&f(d,i,a);d.updateMatrix();q.setMatrixAt(i,d.matrix)}q.castShadow=true;spin.add(q);return q};
 add(body,S.dark);add(tip,S.rub);add(g.low,S.gun,-.1);add(g.edge,S.steel,-.005);add(g.top,en,.045);add(g.inlay,en,.125);add(drum,S.gold,.04);add(bowl,S.dark,.04);add(bez,S.gold,.3);
 around(bolt,S.steel,12,.525,.205);around(notch,S.gun,18,.42,-.1);
 if(type==='雷')around(wedge,glow,3,.74,.15,(d,i,a)=>{d.rotation.y=a+.5;d.position.set(Math.cos(a+.42)*.74,.17,-Math.sin(a+.42)*.74);d.scale.setScalar(1.15)});
 else if(type==='山'){around(hex,en,8,.83,.17,(d,i,a)=>{const b=a+TAU/16;d.position.set(Math.cos(b)*.83,.16,-Math.sin(b)*.83)});around(bolt,S.gold,8,.83,.225,(d,i,a)=>{const b=a+TAU/16;d.position.set(Math.cos(b)*.83,.225,-Math.sin(b)*.83)})}
 else if(type==='风')around(fin,S.steel,12,.68,.2,(d,i,a)=>{d.rotation.y=a+.55});
 else if(type==='刺')around(cone,S.steel,12,.9,.09,(d,i,a)=>{const b=a+TAU/24;d.position.set(Math.cos(b)*.9,.1,-Math.sin(b)*.9);d.rotation.y=b;d.scale.set(1.2,1,1)});
 else around(flame,glow,7,.68,.14,(d,i,a)=>{d.rotation.y=a+1.15;d.scale.setScalar(.95)});
 const nt=nameTex(name),nr=new T.Mesh(nameG,new T.MeshStandardMaterial({map:nt,roughness:.35,metalness:.3,emissive:0xffffff,emissiveMap:nt,emissiveIntensity:.75}));nr.position.y=.272;o.add(nr);
 const cc=cv(256,()=>{});drawCap(cc,name,css);const ct=tex(cc,1),cap=new T.Mesh(capG,new T.MeshPhysicalMaterial({map:ct,roughness:.3,clearcoat:1,clearcoatRoughness:.05,emissive:0xffffff,emissiveMap:ct,emissiveIntensity:.28}));cap.position.y=.3;o.add(cap);
 if(av){const im=new Image();if(/^https:/.test(av))im.crossOrigin='anonymous';im.onload=()=>{try{drawCap(cc,name,css,im);ct.needsUpdate=true}catch{}};im.src=av}
 const blur=new T.Mesh(disc,new T.MeshBasicMaterial({map:blurOf(),color:T0.col,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));blur.position.y=.17;o.add(blur);
 o.add(spin);o.userData={spin,en,glow,blur,cap,nr,T0,kill(){en.dispose();glow.dispose();spin.traverse(q=>q.isInstancedMesh&&q.dispose());nt.dispose();nr.material.dispose();ct.dispose();cap.material.dispose();blur.material.dispose()}};return o}
