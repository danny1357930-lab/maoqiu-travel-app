'use strict';
/* 把行程輸出到 Google 地圖：每天一條照順序的路線連結，或整趟一個 CSV（給 Google「我的地圖」匯入）。純函式。
   Google 的限制：手機瀏覽器一條路線中間最多 3 站，電腦 9 站，網址最長 2048 字；大眾運輸不能設中間站。 */
const GMap=(()=>{
const N=typeof SPOTS==='undefined',S=N?require('./data.js').SPOTS:SPOTS,P=N?require('./planner.js'):Planner,H=N?require('./hotels.js').Hotels:Hotels,SH=N?require('./shops.js').Shops:Shops,L0=N?require('./shops.js').SHOPS:SHOPS;
const shopName=x=>{const y=L0.find(k=>SH.url(k)===x.u);return y?y.jp:x.n;};
/* 一天照時間經過的地方；選好的店也算一站。搭新幹線或飛機的地方斷開，因為不能和其他站排在同一條路線 */
function stops(t,i){
  const r=P.norm(t.req),d=t.days[i],s=P.simulate(d.ids,d,r),F=SH.day(t,i,s),G=[[]],add=(q,n)=>{const g=G[G.length-1];if(!g.length||g[g.length-1].q!==q)g.push({q,n});};
  if(!s.items.length)return[];const a=H.end(t,d,'a'),b=H.end(t,d,'b');add(a,d.a?d.a.n:P.hotel(r).n);
  for(const k of s.items){
    if(k.k==='move'){if(k.by==='rail'||k.by==='fly')G.push([]);if(k.to==='hotel')add(b,d.b?d.b.n:P.hotel(r).n);}
    if(k.k==='stop')add(S[k.id].jp,S[k.id].n.split(/與|（| 展/)[0]);
    const m=k.k==='meal'?k.n:k.eat;if(m&&F[m])add(shopName(F[m]),F[m].n);
  }
  return G;
}
const enc=encodeURIComponent,url=(g,car)=>`https://www.google.com/maps/dir/?api=1&origin=${enc(g[0].q)}&destination=${enc(g[g.length-1].q)}${g.length>2?`&waypoints=${g.slice(1,-1).map(x=>enc(x.q)).join('%7C')}`:''}${car?'&travelmode=driving':''}`;
/* 每天的路線連結；mid：一條最多幾個中間站，超過就分段，上一段的終點是下一段的起點 */
function days(t,mid=9){
  const car=P.norm(t.req).mode==='car';return t.days.map((d,i)=>{const links=[];for(const g of stops(t,i))for(let k=0;k<g.length-1;){let n=Math.min(mid+2,g.length-k);while(n>2&&url(g.slice(k,k+n),car).length>2000)n--;const p=g.slice(k,k+n);links.push({names:p.map(x=>x.n),url:url(p,car)});k+=n-1;}return{i,date:d.date,links};});
}
/* 整趟的 CSV。公式開頭的字前面加空白，免得在試算表裡被當成公式 */
const cell=v=>{let s=String(v??'').replace(/\s+/g,' ').trim();if(/^[=+\-@]/.test(s)&&!/^-?\d+(\.\d+)?$/.test(s))s=' '+s;return/[",]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;};
function csv(t){
  const r=P.norm(t.req),R=[['名稱','天','時間','緯度','經度','日文名','說明']],row=(...a)=>R.push(a);
  const inn=new Set();for(const z of P.stays(r)){const n=(t.book&&t.book[z.k])||z.jp||z.n;if(!inn.has(n)){inn.add(n);row(`住宿 ${z.n}`,`第${P.kan(z.day+1)}天`,'',z.lat,z.lon,n,`住 ${z.nights} 晚。位置標在車站附近`);}}
  t.days.forEach((d,i)=>{const s=P.simulate(d.ids,d,r),F=SH.day(t,i,s);let n=0;for(const k of s.items)if(k.k==='stop'){const p=S[k.id];n++;const eat=['午餐','晚餐'].filter(m=>F[m]&&(k.eat===m||SH.slots(s.items).some(x=>x[0]===m&&x[1]===k.id))).map(m=>`${m}：${F[m].n}`);row(`${i+1}-${n} ${p.n}`,`第${P.kan(i+1)}天`,`${P.dLabel(d.date)} ${P.hm(k.s)}–${P.hm(k.e)}`,p.lat,p.lon,p.jp,[p.tip,...eat].join('。'));}});
  return R.map(a=>a.map(cell).join(',')).join('\r\n')+'\r\n';
}
const file=t=>`旅日帖_${P.name(P.norm(t.req))}_${t.req.start}_地圖.csv`;
return{stops,days,csv,file};
})();
if(typeof module!=='undefined')module.exports=GMap;
