// 手机震动。安卓直接支持；iPhone 没有开放给网页，只能借用系统开关按钮的那一下轻震（不保证每台都有）
let on=1,last=0,lb=null;const can=typeof navigator!=='undefined'&&typeof navigator.vibrate==='function',ios=!can&&typeof document!=='undefined'&&/iP(hone|ad|od)/.test(navigator.userAgent);
if(ios){lb=document.createElement('label');lb.setAttribute('aria-hidden','true');lb.style.cssText='position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0';const i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');i.tabIndex=-1;lb.append(i);lb.addEventListener('click',e=>e.stopPropagation());document.body.append(lb)}
export const buzz={ok:can||ios,get on(){return on},set(v){on=v;if(!v&&can)navigator.vibrate(0)},
 go(ms,force){if(!on)return 0;const n=performance.now();if(!force&&n-last<420)return 0;last=n;try{if(can)return navigator.vibrate(ms)?1:0;if(lb){lb.click();return 1}}catch{}return 0}};
