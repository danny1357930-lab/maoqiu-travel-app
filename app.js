'use strict';
/* 只有安裝版（自己的網址）會載入：安裝、分享、存檔、自動更新。線上的 claude.ai 版本不用這支。 */
const AppShell=(()=>{
const alone=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
let ask=null,used=false;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;});for(const k of['pointerdown','keydown'])addEventListener(k,()=>{used=true;},{once:true,capture:true});
const url=()=>location.origin+location.pathname;
/* 傳給朋友：有系統分享就用，沒有就複製連結。回傳要顯示的訊息 */
async function share(){if(navigator.share)try{await navigator.share({title:'旅日帖',text:'日本旅行行程規劃',url:url()});return'';}catch(e){if(e.name==='AbortError')return'';}
  try{await navigator.clipboard.writeText(url());return'連結已複製，可以貼給朋友';}catch(e){return'請複製網址列的連結給朋友';}}
async function install(){if(!ask)return false;const a=ask;ask=null;a.prompt();await a.userChoice.catch(()=>0);return true;}
const steps=()=>ios?['用 Safari 打開這個網頁','按下面（或右上角）的分享按鈕，方框加往上的箭頭','往下找「加入主畫面」，再按「加入」']:['用 Chrome 打開這個網頁','按右上角的三個點','選「安裝應用程式」或「加到主畫面」'];
/* 存檔：手機用系統分享，可以存到檔案或直接傳 LINE */
async function saveFile(o){const f=new File([o.pdf],o.name,{type:o.pdf.type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]}))try{return await navigator.share({files:[f]});}catch(e){if(e.name==='AbortError')throw{code:'declined'};}
  const a=document.createElement('a'),u=URL.createObjectURL(o.pdf);a.href=u;a.download=o.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);}
/* 自動更新：打開、切回來時檢查。還沒開始操作就直接換新版，正在用就先問 */
if('serviceWorker'in navigator&&location.protocol!=='file:'){
  let had=!!navigator.serviceWorker.controller,done=false;const go=()=>{if(!done){done=true;location.reload();}};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return;}if(!used||document.hidden)return go();
    if(document.getElementById('newver'))return;const b=document.createElement('button');b.id='newver';b.textContent='有新版本，按這裡更新';b.onclick=go;document.body.append(b);});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const c=()=>r.update().catch(()=>0);document.addEventListener('visibilitychange',()=>{if(!document.hidden)c();});setInterval(c,36e5);}).catch(()=>0);
}
return{alone,share,install,steps,saveFile,canAsk:()=>!!ask};
})();
