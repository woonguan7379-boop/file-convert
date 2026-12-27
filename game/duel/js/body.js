// 两个原创角色的身体。每个部位从关节往 +y 长出去
import * as T from 'three';
import {Part,G} from './fighter.js';
const c=Math.PI/2;
const tex=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;f(k.getContext('2d'),w,h);const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const weave=()=>tex(512,256,(x,w,h)=>{x.fillStyle='#fff6e2';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=8){x.fillStyle=`rgba(0,0,0,${.12+Math.random()*.2})`;x.fillRect(i,0,2.4,h)}for(let j=0;j<h;j+=26){x.fillStyle='rgba(0,0,0,.34)';x.fillRect(0,j,w,4)}});
const clothT=()=>tex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<46;i++){const g=x.createLinearGradient(i*5.6,0,i*5.6+5.6,0);const a=Math.random()*.14;g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(i*5.6,0,5.6,h)}});
export const BODY={
 // 白笠
 // 身体是 3D 模型（rig.js），这里只留会飘的腰带
 sword(A,M,E){const dark=M({color:0xb3261e,roughness:.8,side:T.DoubleSide});return{ribbon:dark,tail:dark,torso:E(),pel:E(),head:E(),rib:[['torso',[-.12,.02,-.1],.040,11,.068,'ribbon'],['torso',[-.09,.01,-.12],.034,9,.068,'ribbon']]}},
 // 铁山：赤膊大汉、毛领、单边铁肩、铁面
 // 铁山：身体也是 3D 模型（rig.js），这里留腰布和绑带
 axe(A,M,E){const sash=M({color:0x35204e,roughness:.85,side:T.DoubleSide});return{ribbon:sash,tail:sash,torso:E(),pel:E(),head:E(),rib:[['pel',[-.1,.02,-.17],.06,7,.062,'tail'],['pel',[.05,.0,-.18],.05,6,.062,'tail']]}}};
