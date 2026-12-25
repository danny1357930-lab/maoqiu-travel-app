'use strict';
/* 飯店附近最近的超市、超商、藥妝店，走路要幾分鐘。
   內建飯店的結果先查好放在 near-data.js（離線也看得到）；使用者自己帶進來的飯店，有網路時用開放街圖（OpenStreetMap）現查。
   分鐘數是估的：直線距離乘 1.3 當作走路距離，每分鐘走 80 公尺。畫面上一定要標示資料來源。 */
const Near=(()=>{
const N=typeof NEAR!=='undefined'?NEAR:require('./near-data.js'),ST=typeof Streets!=='undefined'?Streets:require('./streets.js');
const KINDS=[['c','超商'],['m','超市'],['d','藥妝店']],FAR=1500,OK=10;
/* 藥妝店只認連鎖，免得帶人去處方箋藥局；超市排掉專賣店、批發和已經換招牌的店 */
const CHAIN=/マツモトキヨシ|マツキヨ|matsumoto|スギ薬局|スギドラッグ|ツルハ|ウエルシア|welcia|ココカラ|ダイコク|daikoku|コスモス|キリン堂|アオキ|ゲンキー|サツドラ|トモズ|tomod|コクミン|ドラッグ|drug|セイムス|クリエイト|カワチ|ザグザグ|ドラモリ|新生堂|大賀|白十字|レディ薬局|レデイ|くすりの|アマノ|ウォンツ|ウェルネス|ミドリ薬局|Medi\+/i;
const NO=/KALDI|カルディ|くまモン|Seria|ベトナム|韓国|TOMIZ|富澤|100ban|フェリオ|自然食品|ナチュレ|プライス|C&C|廣記|プロマート|Lion d|がんばりや|マーケットプレイス|日曜市|ワンダーモール|CELEST|City Market|ゆらてぃく|商店$|ストアー$|JUPITER|ジュピター|グロサーズ|こだわりや|くだもの|730コート|Seven Eleven|ナリタ|今市|Boss Foods|Vショップ|高田屋|Fresh Mart|ドン・キホーテ|ドンキ|サンクス|サークルK|halal|ハラール|業務用|酒|物産|アジア|中華|食材|soo mart|鮮魚|精肉|青果|魚菜/i;
const name=p=>String(p.n||p.en||'').trim(),IS={
  c:p=>p.s==='convenience'&&name(p)&&!/サンクス|サークルK/.test(name(p)),
  m:p=>p.s==='supermarket'&&name(p)&&!NO.test(name(p)),
  d:p=>(p.s==='chemist'||p.s==='pharmacy')&&CHAIN.test(p.n||p.en)&&!/調剤|処方|ドラッグ.?リラックス|DRUG RELAX/i.test(p.n+p.en)};
const ZH=[[/セブン.?イレブン|7.?Eleven/i,'7-Eleven'],[/ファミリーマート|FamilyMart/i,'全家'],[/ローソン|Lawson/i,'Lawson'],[/ミニストップ/,'Ministop'],[/デイリーヤマザキ/,'Daily Yamazaki'],[/セイコーマート/,'Seicomart'],[/マツモトキヨシ|マツキヨ|matsumoto/i,'松本清'],[/ダイコク/,'大國藥妝'],[/ツルハ/,'鶴羽藥妝'],[/サンドラッグ/,'Sun Drug'],[/ココカラファイン/,'Cocokara Fine'],[/ウエルシア/,'Welcia'],[/スギ薬局|スギドラッグ/,'杉藥局'],[/コスモス/,'Cosmos'],[/ドラッグイレブン/,'Drug Eleven'],[/トモズ/,"Tomod's"],[/サツドラ/,'札幌藥妝'],[/コクミン/,'國民藥妝'],[/成城石井/,'成城石井'],[/まいばすけっと/,'My Basket'],[/マックスバリュ/,'MaxValu'],[/業務スーパー/,'業務超市'],[/イオン/,'永旺'],[/西友/,'西友']];
const zh=n=>{const z=ZH.find(x=>x[0].test(n));return z?z[1]:n;};
const dist=(a,b,c,d)=>Math.hypot((a-c)*110950,(b-d)*111320*Math.cos(a*Math.PI/180));
/* 附近的店 → 三種各取最近的一家 {c:[店名,直線幾公尺], …}，走路太遠的不算 */
function pick(L,la,lo){const o={};for(const[k]of KINDS){let b=null,m=FAR;for(const p of L)if(IS[k](p)){const d=dist(la,lo,p.la,p.lo);if(d<m){m=d;b=p;}}if(b)o[k]=[name(b),Math.round(m)];}return o;}
const TIP='走路時間用直線距離估的，實際會因路口和坡度不同。店家資料 © OpenStreetMap 貢獻者。';
const mins=(r,k)=>r&&r[k]?Math.max(1,Math.round(r[k][1]*1.3/80)):null;
const got=new Map(),of=n=>(Object.prototype.hasOwnProperty.call(N,n)?N[n]:got.get(n))||null;
/* 一行文字：超商約 1 分、超市約 4 分 */
const text=r=>r?KINDS.map(([k,n])=>{const m=mins(r,k);return m?`${n}約 ${m} 分`:`${n}附近沒查到`;}).join('、'):'';
const okay=(r,want)=>want.every(k=>{const m=mins(r,k);return m&&m<=OK;});
const want=w=>KINDS.map(k=>k[0]).filter(k=>Array.isArray(w)&&w.includes(k));
/* 在 Google 地圖看這間飯店附近的店，營業時間和有沒有開以地圖為準 */
const JP={c:'コンビニ',m:'スーパー',d:'ドラッグストア'},link=(h,k)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(`${JP[k]} near ${h}`);
/* ---------- 現查 ---------- */
const nz=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s・&\-ー.’'()]/g,''),two=s=>{const S=new Set();for(let i=0;i<s.length-1;i++)S.add(s.slice(i,i+2));return S;};
const like=(a,b)=>{const A=two(nz(a)),B=two(nz(b));let k=0;for(const x of A)if(B.has(x))k++;return A.size+B.size?2*k/(A.size+B.size):0;};
/* at：飯店座標（沒有就用店名在 base 附近找，不夠像就當作找不到，不亂猜） */
async function find(n,at,base){
  if(of(n))return of(n);let a=at;
  if(!a){if(!base)return null;const L=await ST.pois(base.lat,base.lon,2);if(!L)return null;let b=null,m=.8;for(const p of L)if(p.c==='lodging'||/hotel|hostel|guest|motel/.test(p.s)){const s=Math.max(like(n,p.n),like(n,p.en));if(s>=m){m=s+1e-9;b=p;}}if(!b)return null;a=[b.la,b.lo];}
  const L=await ST.pois(a[0],a[1],1);if(!L)return null;const r=pick(L,a[0],a[1]);got.set(n,r);return r;
}
return{KINDS,OK,pick,mins,of,text,okay,want,TIP,link,find,zh,like};
})();
if(typeof module!=='undefined')module.exports=Near;
