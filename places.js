'use strict';
/* 從 Google 地圖帶店家進來，以及租車連結。
   Google 沒有讓別的 App 讀「已儲存清單」的管道，所以支援兩種：貼上分享的文字或連結，或選 Google 匯出的檔案（zip、csv、json）。
   店家＝{n 店名, k food｜hotel｜car, a 備註或地址, u 地圖連結} */
const Places=(()=>{
const KIND={food:'餐廳',hotel:'飯店',car:'租車'},MAX=80,cut=(s,n)=>String(s??'').replace(/\s+/g,' ').trim().slice(0,n);
const ok=u=>{try{const x=new URL(u),h=x.hostname;return x.protocol==='https:'&&(h==='maps.app.goo.gl'||h==='goo.gl'&&x.pathname.startsWith('/maps')||/^(www\.|maps\.)?google\.(com|co\.jp|com\.tw|com\.hk)$/.test(h)&&(h.startsWith('maps.')||x.pathname.startsWith('/maps')));}catch(e){return false;}};
const find=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q),near=(q,b)=>`https://www.google.com/maps/search/${encodeURIComponent(q)}/@${b.lat},${b.lon},15z`;
/* 完整的 Google 地圖網址裡有店家座標（!3d緯度!4d經度），短網址沒有 */
const at=u=>{const m=/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(String(u||'')),a=m&&[+m[1],+m[2]];return a&&a[0]>20&&a[0]<46.5&&a[1]>122&&a[1]<154?a:null;};
const CAR=/レンタカー|レンタリース|rent.?a.?car|car.?rental|rental.?car|租車/i,HOT=/ホテル|hotel|旅館|飯店|酒店|旅店|民宿|住宿|ゲストハウス|hostel|\binn\b|resort|リゾート|mimaru|airbnb/i;
const guess=(n,list='')=>CAR.test(n)||CAR.test(list)?'car':HOT.test(n)||HOT.test(list)?'hotel':'food';
const fromUrl=u=>{try{const x=new URL(u),m=x.pathname.match(/\/maps\/place\/([^/@]+)/),s=m?decodeURIComponent(m[1].replace(/\+/g,' ')):x.searchParams.get('query')||x.searchParams.get('q')||'';return/^[\d.,\s-]+$/.test(s)?'':cut(s,MAX);}catch(e){return'';}};
const item=(n,u,a='',list='')=>({n:cut(n,MAX),k:guess(n+' '+a,list),a:cut(a,120),u});
const https=u=>String(u||'').trim().replace(/^http:/,'https:');
/* 分享文字：連結前面的字就是店名，再下一行多半是地址 */
function text(s){const L=[];let buf=[];for(const p of String(s).split(/(https?:\/\/\S+)|\n/)){if(!p||!p.trim())continue;if(/^https?:/.test(p)){const u=https(p.replace(/[)）」。，、]+$/,''));if(ok(u)){const n=fromUrl(u);L.push(item(n||buf[0]||'',u,n?buf.filter(b=>b!==n).join(' '):buf.slice(1).join(' ')));}buf=[];}else buf.push(p.trim());}return L;}
function rows(s){const R=[[]];let c='',q=false;for(let i=0;i<s.length;i++){const x=s[i];if(q){if(x==='"'){if(s[i+1]==='"'){c+='"';i++;}else q=false;}else c+=x;}else if(x==='"')q=true;else if(x===','){R[R.length-1].push(c);c='';}else if(x==='\n'){R[R.length-1].push(c.replace(/\r$/,''));c='';R.push([]);}else c+=x;}R[R.length-1].push(c);return R;}
/* 不看欄位名稱（各語言不同）：有地圖網址的那列才是店家 */
const csv=(s,list='')=>rows(String(s).replace(/^\uFEFF/,'')).map(r=>{const i=r.findIndex(c=>ok(https(c)));if(i<0)return null;const u=https(r[i]);return item(r[0]&&i>0?r[0]:fromUrl(u),u,i>1?r[1]:'',list);}).filter(Boolean);
const json=s=>(JSON.parse(s).features||[]).map(f=>{const p=f.properties||{},l=p.location||p.Location||{},n=l.name||l['Business Name']||p.Title||'',u=https(p.google_maps_url||p['Google Maps URL']);return n||ok(u)?item(n||fromUrl(u),ok(u)?u:find(n),l.address||l.Address||''):null;}).filter(Boolean);
async function unzip(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),dec=new TextDecoder();let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  const out=[];let p=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i>0;i--){if(v.getUint32(p,true)!==0x02014b50)break;const m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),us=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),o=v.getUint32(p+42,true),name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);
    if(!/\.(csv|json)$/i.test(name)||us>2e7)continue;const at=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),d=b.subarray(at,at+cs);out.push([name,m===0?d:new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())]);}
  return out;
}
/* 一個檔案 → 清單們 [{list, items}] */
async function file(name,bytes){
  let F;try{F=/\.zip$/i.test(name)||bytes[0]===0x50&&bytes[1]===0x4b?await unzip(bytes):[[name,bytes]];}catch(e){throw Error('讀不出這個壓縮檔，請重新下載一次');}
  const out=[];for(const[n,b]of F){const s=new TextDecoder().decode(b),list=n.split('/').pop().replace(/\.\w+$/,'');let items=[];try{items=/\.json$/i.test(n)?json(s):csv(s,list);}catch(e){if(F.length===1)throw Error('讀不出這個檔案，請選 Google 匯出的 zip 或 csv');}if(items.length)out.push({list,items});}
  return out;
}
const clean=L=>{const seen=new Set();return(Array.isArray(L)?L:[]).filter(x=>x&&typeof x==='object'&&cut(x.n,MAX)).map(x=>Object.assign({n:cut(x.n,MAX),k:KIND[x.k]?x.k:'food',a:cut(x.a,120),u:ok(x.u)?String(x.u):find(cut(x.n,MAX))},/^[a-z0-9]{2,20}$/i.test(x.s||'')&&{s:x.s},Number.isInteger(x.d)&&x.d>=0&&x.d<31&&{d:x.d},['午餐','晚餐','點心'].includes(x.m)&&{m:x.m})).filter(x=>!seen.has(x.u)&&seen.add(x.u)).slice(0,200);};
const merge=(t,L)=>Object.assign({},t,{places:clean([...(t.places||[]),...L])}),drop=(t,u)=>Object.assign({},t,{places:(t.places||[]).filter(x=>x.u!==u)}),of=(t,k)=>(t.places||[]).filter(x=>x.k===k);
const toText=t=>Object.keys(KIND).filter(k=>of(t,k).length).map(k=>`【我存的${KIND[k]}】\n${of(t,k).map(x=>`・${x.n} ${x.u}`).join('\n')}\n`).join('\n');
return{KIND,ok,find,near,guess,text,csv,json,file,clean,merge,drop,of,toText,at};
})();
const Rent=(()=>{
const P=typeof Planner!=='undefined'?Planner:require('./planner.js');
const CO=[['豐田租車','トヨタレンタカー'],['日本租車','ニッポンレンタカー'],['歐力士租車','オリックスレンタカー'],['Times 租車','タイムズカー レンタル'],['日產租車','日産レンタカー']];
const list=r=>{const h=P.hotel(r),z=P.airOf(r.from),a=[z.n,z.jp];return[{n:`${h.n}附近的租車`,jp:'レンタカー',d:'看住宿附近有哪些店',u:Places.near('レンタカー',h)},...CO.map(([n,jp])=>({n,jp,d:`${a[0]}取車的據點`,u:Places.find(`${jp} ${a[1]}`)}))];};
/* 租車比價網。tabirai 只有東京、大阪確定有分區頁，其他地區開首頁 */
const TAB={tokyo:'car/tokyo/',kansai:'car/osaka/'};
const sites=r=>[{n:'Tabirai 旅來',d:'比較日本大型租車公司，標價含基本保險（CDW）',u:'https://tc.tabirai.net/'+(TAB[r.region]||'')},{n:'Klook 租車',d:'繁體中文，付款方便，保險在下單時選',u:'https://www.klook.com/zh-TW/car-rentals/'},{n:'ToCoo!',d:'日本的租車平台，車源多，會另外加保險費',u:'https://www2.tocoo.jp/cn/'}];
return{list,sites};
})();
if(typeof module!=='undefined')module.exports={Places,Rent};
