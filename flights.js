'use strict';
/* 機票比價：帶著出發機場、日本的機場和日期，開 Google 航班和 Skyscanner。純函式。
   App 讀不到即時票價，所以不顯示價格。網址寫法 2026/12/24 逐一開過確認；Trip.com 會擋，沒有放。 */
const Flights=(()=>{
const P=typeof Planner!=='undefined'?Planner:require('./planner.js'),C=typeof CITIES!=='undefined'?CITIES:require('./data.js').CITIES;
const FROMS={tpe:'桃園',tsa:'松山',rmq:'台中',khh:'高雄'};
/* 東京用城市代碼，羽田和成田一起找 */
const code=k=>{const a=C[k].air;return a==='hnd'?'tyo':a;};
const from=k=>Object.hasOwn(FROMS,k)?k:'tpe';
/* 要查的航段：進出同一個機場查來回，不同機場就去回分開查 */
function legs(req,f){
  const r=P.norm(req),h=from(f),a=code(r.from),b=r.back?a:code(r.to),d1=r.start,d2=P.addDays(r.start,r.days-1),nm=k=>k==='tyo'?'東京':P.airOf(Object.keys(C).find(c=>code(c)===k)).n.replace('機場','');
  return a===b?[{t:'來回',n:`${FROMS[h]}往返${nm(a)}`,a:h,b:a,d1,d2}]:[{t:'去程',n:`${FROMS[h]}到${nm(a)}`,a:h,b:a,d1,d2:''},{t:'回程',n:`${nm(b)}到${FROMS[h]}`,a:b,b:h,d1:d2,d2:''}];
}
const up=s=>s.toUpperCase(),ymd=d=>d.slice(2).replace(/-/g,'');
const google=l=>'https://www.google.com/travel/flights?hl=zh-TW&curr=TWD&q='+encodeURIComponent(`${l.d2?'':'one way '}flights from ${up(l.a)} to ${up(l.b)} on ${l.d1}${l.d2?' through '+l.d2:''}`);
const sky=l=>{const c=k=>k==='tyo'?'tyoa':k;return`https://www.skyscanner.com.tw/transport/flights/${c(l.a)}/${c(l.b)}/${ymd(l.d1)}/${l.d2?ymd(l.d2)+'/':''}`;};
return{FROMS,from,legs,google,sky};
})();
if(typeof module!=='undefined')module.exports=Flights;
