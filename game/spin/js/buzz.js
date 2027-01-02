// 手机震动：只有安卓的网页可以。iPhone 不开放给网页，实测没有反应，所以不显示这个选项
let on=1,last=-9e9;const can=typeof navigator.vibrate==='function'&&!/iP(hone|ad|od)/.test(navigator.userAgent)&&navigator.maxTouchPoints>0;
export const buzz={ok:can,get on(){return on},set(v){on=v;if(!v&&can)navigator.vibrate(0)},go(ms,force){if(!on||!can)return 0;const n=performance.now();if(!force&&n-last<120)return 0;last=n;try{return navigator.vibrate(ms)?1:0}catch{return 0}}};
