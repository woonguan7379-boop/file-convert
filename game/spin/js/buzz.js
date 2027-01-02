// 手机震动
//  安卓：网页可以直接震，每撞一下就震
//  iPhone：苹果不让网页自己震，只有「手指按着系统开关」时拨动开关才会震。所以在盘面上铺一个看不见的开关，按住盘面，每次撞击就拨一下
import {hapticDrag,hapticTrigger} from './ios-haptics.js';
let on=1,last=-9e9,drag=null,held=0;const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,can=!ios&&typeof navigator.vibrate==='function';
export const buzz={ok:can||ios,ios,get on(){return on},get held(){return held},set(v){on=v;if(!v&&can)navigator.vibrate(0)},
 pad(el,cb){if(!ios)return;drag=hapticDrag(el);el.addEventListener('touchstart',()=>{held=1;cb&&cb()},{passive:true});for(const k of['touchend','touchcancel'])el.addEventListener(k,e=>{if(!e.touches.length)held=0},{passive:true})},
 tap(els){if(ios)for(const e of els)hapticTrigger(e)},
 go(ms,force){if(!on)return 0;const n=performance.now();if(!force&&n-last<120)return 0;last=n;try{if(can)return navigator.vibrate(ms)?1:0;if(drag&&held){drag.trigger();return 1}}catch{}return 0}};
