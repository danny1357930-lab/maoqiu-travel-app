'use strict';
/* 行程排程核心：純函式，不碰畫面。瀏覽器直接用全域 SPOTS、REGIONS；Node 測試用 require。 */
const Planner=(()=>{
const D=typeof SPOTS!=='undefined'?{SPOTS,REGIONS,CITIES,AIRS,TAGS}:require('./data.js');
const WD='日一二三四五六';
/* 日本國定假日（含補假）。超出年份就不做假日順延判斷 */
const HOL=new Set(('2026-01-01 2026-01-12 2026-02-11 2026-02-23 2026-03-20 2026-04-29 2026-05-03 2026-05-04 2026-05-05 2026-05-06 2026-07-20 2026-08-11 2026-09-21 2026-09-22 2026-09-23 2026-10-12 2026-11-03 2026-11-23 '+
 '2027-01-01 2027-01-11 2027-02-11 2027-02-23 2027-03-21 2027-03-22 2027-04-29 2027-05-03 2027-05-04 2027-05-05 2027-07-19 2027-08-11 2027-09-20 2027-09-23 2027-10-11 2027-11-03 2027-11-23 '+
 '2028-01-01 2028-01-10 2028-02-11 2028-02-23 2028-03-20 2028-04-29 2028-05-03 2028-05-04 2028-05-05 2028-07-17 2028-08-11 2028-09-18 2028-09-22 2028-10-09 2028-11-03 2028-11-23').split(' '));
/* ---------- 日期與時間 ---------- */
const utc=d=>new Date(d+'T00:00:00Z'),addDays=(d,n)=>new Date(+utc(d)+n*864e5).toISOString().slice(0,10),wday=d=>utc(d).getUTCDay();
const hm=m=>`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(Math.round(m)%60).padStart(2,'0')}`;
const mins=t=>{const[a,b]=t.split(':');return a*60+ +b;};
const dLabel=d=>`${+d.slice(5,7)}/${+d.slice(8)}（${WD[wday(d)]}）`;
/* ---------- 需求整理 ---------- */
const C=D.CITIES,CHAIN=Object.keys(C),MAX=14;
/* 從 region＋base（舊的存檔）換成城市 */
function cityOf(q){const rg=D.REGIONS[q.region]?q.region:'tokyo',b=Number.isInteger(+q.base)?Math.min(Math.max(+q.base,0),D.REGIONS[rg].base.length-1):0;return CHAIN.find(k=>C[k].r===rg&&C[k].b.includes(b));}
const modeOf=(a,b)=>D.REGIONS[C[a].r].mode==='car'&&C[a].r===C[b].r?'car':'transit';
function norm(q={}){
  const num=(v,a,b,d)=>Number.isFinite(+v)&&v!==''&&v!=null?Math.min(b,Math.max(a,Math.round(+v))):d,old=!C[q.from]&&q.region==='tohoku';
  const from=C[q.from]?q.from:old?'sendai':cityOf(q),to=C[q.to]?q.to:old?'aomori':from,c=C[from],back=from!==to&&C[from].air!==C[to].air&&(old?+q.base===1:!!q.back);
  const okD=/^\d{4}-\d\d-\d\d$/.test(q.start||'')&&!isNaN(utc(q.start))&&utc(q.start).toISOString().slice(0,10)===q.start,tm=(v,d)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||'')?v:d;
  const r={from,to,back,region:c.r,base:c.b.includes(+q.base)&&!old?+q.base:c.b[0],start:okD?q.start:addDays(new Date(Date.now()+8*36e5).toISOString().slice(0,10),30),days:num(q.days,1,MAX,5),
    arrive:tm(q.arrive,'11:00'),leave:tm(q.leave,'16:00'),pace:num(q.pace,1,3,2),mode:q.mode==='car'||q.mode==='transit'?q.mode:modeOf(from,to),
    tags:(Array.isArray(q.tags)?q.tags:[]).filter(t=>D.TAGS[t]),baby:!!q.baby,elder:!!q.elder,skip:[...new Set(Array.isArray(q.skip)?q.skip:[])].filter(k=>C[k]&&k!==from&&k!==to)},G=regs(r),ids=a=>[...new Set(Array.isArray(a)?a:[])].filter(i=>D.SPOTS[i]&&G.includes(D.SPOTS[i].region));
  r.ban=ids(q.ban);r.must=ids(q.must).filter(i=>!r.ban.includes(i));return r;
}
/* ---------- 路線：從一個城市玩到另一個城市 ---------- */
const multi=r=>r.from!==r.to;
const spot=(k,b=C[k].b[0])=>{const p=D.REGIONS[C[k].r].base[b];return{s:k,rg:C[k].r,b,n:C[k].n,jp:C[k].jp,lat:p[1],lon:p[2]};};
const airOf=k=>{const a=D.AIRS[C[k].air];return{k:'',s:'air_'+C[k].air,rg:C[k].r,n:a[0],jp:a[1],lat:a[2],lon:a[3]};};
/* 依序住哪裡。頭尾一定住，其他晚數分給最值得停的城市；同一個城市住越多晚，再加一晚的價值越低 */
function stays(r){
  if(!multi(r)){const p=spot(r.from,r.base);return[Object.assign(p,{k:'hotel',n:D.REGIONS[p.rg].base[p.b][0],day:0,nights:Math.max(1,r.days-1)})];}
  let N=r.days-1;if(!N)return[];const i=CHAIN.indexOf(r.from),j=CHAIN.indexOf(r.to),L=(i<j?CHAIN.slice(i,j+1):CHAIN.slice(j,i+1).reverse()).filter(k=>!(r.skip||[]).includes(k)&&!(C[k].side&&k!==r.from&&k!==r.to&&!(C[k].side===2&&[C[r.from].r,C[r.to].r].includes(C[k].r)))),n={};
  const last=r.back&&N>=3&&travel(spot(r.to),airOf(r.from),r).min>150;if(last)N--; // 路遠就提早一晚回到出發的城市
  const P=k=>spot(k),max=kmOf(P(r.from),P(r.to))*1.6+60,fits=c=>{const q=L.filter(k=>n[k]||k===c||k===r.from||k===r.to).map(P);const i=q.findIndex(p=>p.s===c);return q.slice(1).reduce((s,b,i)=>s+kmOf(q[i],b),0)<=max&&(i<1||i>q.length-2||kmOf(q[i-1],q[i])+kmOf(q[i],q[i+1])<=kmOf(q[i-1],q[i+1])*1.6+60);}; // 多停這個城市會不會繞太遠
  n[r.to]=1;if(N>1)n[r.from]=1;for(let k=N-Object.keys(n).length;k>0;k--){let up=null;for(const c of L){if(!n[c]&&!fits(c))continue;const v=n[c]?C[c].w*([,.5,.3,.2,.12,.08][n[c]]||.04):C[c].w-1-([C[r.from].r,C[r.to].r].includes(C[c].r)?0:2);if(!up||v>up.v)up={c,v};}n[up.c]=(n[up.c]||0)+1;}
  let day=0;const out=L.filter(c=>n[c]).map(c=>{const o=Object.assign(spot(c),{k:'hotel_'+c,day,nights:n[c]});day+=n[c];return o;});if(last)out.push(Object.assign(spot(r.from),{k:`hotel_${r.from}2`,day,nights:1}));return out;
}
/* 景點算哪個城市的：最近的城市，太遠就不算 */
const homes={},home=s=>homes[s.id]??(homes[s.id]=CHAIN.map(k=>[k,kmOf(spot(k),s)]).sort((a,b)=>a[1]-b[1]).filter(x=>x[1]<30).map(x=>x[0])[0]||'');
/* 不想去的：景點本身，或整個城市。一定要去的優先 */
const avoid=(s,r)=>r.ban.includes(s.id)||r.skip.includes(home(s))&&!r.must.includes(s.id);
/* 可以略過的城市：路上會經過的，和同一區的 */
const passing=r=>{const a=CHAIN.indexOf(r.from),b=CHAIN.indexOf(r.to),G=regs(r);return CHAIN.filter((k,i)=>k!==r.from&&k!==r.to&&(i>Math.min(a,b)&&i<Math.max(a,b)||G.includes(C[k].r)));};
/* 這趟會到的地區；地圖只跨一區用那一區，跨區用全日本 */
const regs=r=>[...new Set([r.from,...stays(r).map(s=>s.s),r.to].map(k=>C[k].r))],geo=r=>{const G=regs(r);return G.length>1?'jp':G[0];};
/* 換城市的行程，這天從哪出發、到哪結束 */
function ends(r,i,L=stays(r)){
  const at=d=>{const x=L.find(x=>d>=x.day&&d<x.day+x.nights);return{k:x.k,s:x.s,rg:x.rg,n:x.n,jp:x.jp,lat:x.lat,lon:x.lon};};
  return{a:i?at(i-1):airOf(r.from),b:i<r.days-1?at(i):airOf(r.back?r.from:r.to)};
}
/* 一天的終點怎麼說 */
const goal=d=>!d.b||d.a.k&&d.a.k===d.b.k?'回飯店':d.b.k?`到${d.b.n}住宿`:`到${d.b.n}`;
const route=r=>multi(r)?stays(r).map(x=>x.n):[];
const hotel=r=>{const s=stays(r)[0]||spot(r.from);return{id:'hotel',n:s.n,lat:s.lat,lon:s.lon};};
/* 名稱：name 用在句子，mark 用在直排標題 */
const name=r=>multi(r)?`${C[r.from].n}到${C[r.to].n}`:C[r.from].n,mark=r=>multi(r)?C[r.from].n+C[r.to].n:C[r.from].n;
/* 合不合適：照樣可以排，但要說清楚哪裡不建議 */
function judge(r){
  const why=[],R=D.REGIONS[r.region],hr=m=>`${Math.round(m/30)/2} 小時`;
  if(!multi(r)){
    if(r.days===1)why.push('一天來回，扣掉機場往返沒剩多少時間');if(r.days>Math.min(R.max,C[r.from].cap||99))why.push(`${C[r.from].n}附近的景點不夠排滿 ${r.days} 天，後面會比較空`);
  }else{
    const L=stays(r),E=Array.from({length:r.days},(_,i)=>{const e=ends(r,i,L),t=travel(e.a,e.b,r);return Object.assign(e,{i,min:t.min,by:t.by});}),far=E.reduce((a,b)=>b.min>a.min?b:a),sum=E.reduce((n,e)=>n+e.min,0);
    if(r.days<3)why.push(`${r.days===1?'一天':'兩天'}要從${C[r.from].n}玩到${C[r.to].n}太趕`);
    if(far.min>=240)why.push(`第${kan(far.i+1)}天從${far.a.n}到${far.b.n}約 ${hr(far.min)}，那天幾乎都在移動${far.by==='car'&&far.min>=300?'，改搭車會輕鬆很多':''}`);
    if(sum/(r.days*480)>.34)why.push(`光是換城市就要約 ${hr(sum)}，玩的時間不多`);
    if(r.days>L.reduce((n,s)=>n+Math.min(5,C[s.s].cap||5,Math.max(2,C[s.s].w/3)),0)+1)why.push('沿路的景點不夠排滿這麼多天，後面會比較空');
  }
  return why;
}
/* {why 不建議的原因, best 建議幾天, tip 不影響天數的提醒} */
function advice(r){
  const why=judge(r),tip=[];let best=0;if(why.length){const near=Array.from({length:MAX},(_,i)=>i+1).sort((a,b)=>Math.abs(a-r.days)-Math.abs(b-r.days));best=near.find(d=>!judge(Object.assign({},r,{days:d})).length)||0;}
  if(r.mode==='transit'&&regs(r).every(g=>D.REGIONS[g].mode==='car')&&!(!multi(r)&&['sapporo','naha','sendai','hakodate'].includes(r.from)))tip.push('這一帶班次少，不建議搭車，租車比較方便');
  if(r.baby&&multi(r)&&stays(r).length>=4)tip.push('帶小小孩常換飯店會比較累');return{why,best,tip};
}
const adviceText=r=>{const a=advice(r),L=[];if(a.why.length)L.push(`不建議這樣排：${a.why.join('；')}。${a.best?`建議 ${a.best} 天。`:r.back?`直接從${airOf(r.to).n}回家會比較好。`:'建議拆成兩趟，或選近一點的地方。'}`);if(a.tip.length)L.push(a.tip.join('；')+'。');return L.join('');};
/* ---------- 開放時間 ---------- */
function weeklyOff(s,d){ // 不看假日，只看固定公休
  const w=wday(d),m=+d.slice(5,7);if(s.off.includes(w))return true;if(s.offM&&(s.offM[m]||[]).includes(w))return true;
  return!!(s.nth&&s.nth[0]===w&&s.nth[1].includes(Math.ceil(+d.slice(8)/7)));
}
function openOn(s,d){
  let o=s.o,c=s.c;const m=+d.slice(5,7),md=d.slice(5),no=why=>({open:false,o,c,why});
  if(s.mh&&s.mh[0].includes(m)){o=s.mh[1]*60;c=s.mh[2]*60;}
  if(s.ny){const[a,b]=s.ny;if(a>b?md>=a||md<=b:md>=a&&md<=b)return no('年末年始公休');}
  if(s.iced){const[a,b]=s.iced;if(a>b?md>=a||md<=b:md>=a&&md<=b)return no(s.why);}
  const z=(s.shut||[]).find(([a,b])=>d>=a&&d<=b);if(z)return no(z[2]||'這天公休');
  const hol=HOL.has(d);
  if(weeklyOff(s,d)&&!(hol&&!s.off.includes(0)))return no(`星期${WD[wday(d)]}公休`);
  // 公休日碰到國定假日會照常開，改成下一個平日補休
  if(!hol&&!s.off.includes(0)){let p=addDays(d,-1);while(HOL.has(p)){if(weeklyOff(s,p))return no('前一天假日營業，今天補休');p=addDays(p,-1);}}
  return{open:true,o,c,why:''};
}
/* ---------- 移動 ---------- */
const kmOf=(a,b)=>{const r=Math.PI/180,x=(b.lon-a.lon)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371;};
/* 用直線距離估時間：1 公里內走路，其他搭車或開車。長輩、小小孩同行會多留時間 */
/* 四國：西邊隔著來島海峽，東邊隔著備讚瀨戶 */
const sk=p=>!!p.sk||p.lon>132&&p.lon<134.85&&p.lat>32.6&&p.lat<(p.lon<133.4?34.15:34.42),HUB={lat:34.6664,lon:133.9186},HUB4={lat:34.6664,lon:133.9186,sk:1}; // 岡山站，往四國的時候當作四國這邊的起點
const pair=(a,b,f,g)=>f(a)&&g(b)||f(b)&&g(a);
/* 要繞過海灣的：札幌到函館、長崎到熊本和鹿兒島 */
const bend=(a,b,car)=>pair(a,b,p=>p.lat>41.55&&p.lat<42.2,p=>p.lat>42.5)?(car?1.55:1.35):pair(a,b,p=>p.lon<130.3&&p.lat>32.5&&p.lat<33.15,p=>p.lon>130.45&&p.lat<33)?1.9:pair(a,b,p=>p.lat>36.3&&p.lon<137.1&&p.lon>136,p=>p.lat<35.5&&p.lat>34.6&&p.lon>136.6&&p.lon<137.8)?(car?1.25:1.5):1; // 金澤和名古屋之間隔著白山
const hida=p=>p.lat>35.75&&p.lat<36.45&&p.lon>136.85&&p.lon<137.7;
const isle=p=>p.lat>41.55?1:p.lat<27.5?p.lon<124.7?4:p.lon<126?3:2:0; // 3 宮古、4 石垣，和沖繩本島之間要搭飛機
/* 沒有新幹線的地方：山陰、南紀、宮崎、松本 */
const noBullet=p=>p.lat>35.2&&p.lon>131.8&&p.lon<134.6||p.lat<34.1&&p.lon>135&&p.lon<136.3||p.lon>131.1&&p.lon<131.95&&p.lat<32.9&&p.lat>31||p.lat>36&&p.lat<36.6&&p.lon>137.7&&p.lon<138.2;
function travel(a,b,r){
  const far=multi(r),bd=bend(a,b,r.mode==='car'),km=kmOf(a,b)*bd,up5=m=>Math.ceil((m+(r.baby||r.elder?10:0))/5)*5;
  if((a.isl||'')!==(b.isl||'')){ // 島上：先到最近的港口再搭船
    const[s,o]=a.isl?[a,b]:[b,a],q=s.pt.map(p=>({lat:p[0],lon:p[1]})).map(p=>[p,travel(o.isl?{lat:o.pt[0][0],lon:o.pt[0][1]}:o,p,r)]).sort((x,y)=>x[1].min-y[1].min)[0];
    return{by:'ship',km:q[1].km+kmOf(q[0],s),min:up5(q[1].min+s.sea+(o.isl?o.sea:0)-(r.baby||r.elder?10:0))};}
  if(sk(a)!==sk(b)&&!pair(a,b,p=>sk(p)&&p.lon>134.25,p=>!sk(p)&&p.lon>134.85&&p.lon<137)){ // 德島到關西直接走淡路島
    const[s,o]=sk(a)?[a,b]:[b,a];
    if(s.lon<133.2&&o.lon>131.9&&o.lon<133&&o.lat>34)return{by:'ship',km,min:up5(r.mode==='car'?200:120)}; // 松山到廣島
    if(s.lon<133.2&&o.lon<131.9||far&&km>450)return{by:'fly',km,min:up5(180+km/750*60)};
    const x=travel(HUB,o,r),y=travel(HUB4,s,r);return{by:x.by==='rail'||y.by==='rail'?'rail':r.mode,km:x.km+y.km,min:x.min+y.min-(r.baby||r.elder?10:0)};} // 走瀨戶大橋
  if(far&&km<450&&pair(a,b,p=>p.lat>41.55&&p.lat<42.2,p=>p.lat<=41.55&&p.lat>27.5))return{by:'rail',km:km*1.25,min:up5(km*1.25/220*60+75)}; // 青函隧道
  if(far&&isle(a)!==isle(b))return{by:'fly',km,min:up5(180+km/750*60)}; // 北海道、沖繩和本州之間搭飛機，含去機場和報到
  const sl=noBullet(a)||noBullet(b);if(far&&sl&&km>330)return{by:'fly',km,min:up5(180+km/750*60)};
  if(far&&r.mode!=='car'&&km>(pair(a,b,p=>p.lat>36.2&&p.lat<36.5&&p.lon>138.4&&p.lon<138.8,()=>true)?100:130)&&!sl&&!(isle(a)===1||sk(a)&&sk(b)))return{by:'rail',km:km*1.25,min:up5(km*1.25/220*60+(bd>1?75:40))}; // 遠的搭新幹線
  const road=km*(far?1.22:1.3),slow=r.baby||r.elder,up=m=>Math.max(5,Math.ceil(m/5)*5);
  if(road<1.25)return{by:'walk',km:road,min:up(road/4.4*60*(slow?1.3:1))};
  let m=0,k=road;for(const[len,v]of far&&r.mode==='car'?[[5,24],[13,42],[40,60],[1e9,90]]:r.mode==='car'?[[5,24],[13,42],[1e9,68]]:[[10,27],[20,45],[1e9,72]]){const u=Math.min(k,len);m+=u/v*60;k-=u;if(k<=0)break;}
  if(a.mt||b.mt)m*=1.2;else if(km>45&&(hida(a)||hida(b)))m*=1.25;else if(km>45&&sk(a)&&sk(b)&&pair(a,b,p=>p.lat<33.7&&p.lon>133.3,()=>true))m*=1.25; // 山路
  return{by:r.mode,km:road,min:up(m+(r.mode==='car'?8:12)+(slow?6:0))};
}
/* ---------- 單日 ---------- */
const PACE={1:{n:3,from:600,to:1110},2:{n:4,from:540,to:1200},3:{n:6,from:510,to:1260}};
function dayWin(r,i){
  const R=D.REGIONS[r.region],p=PACE[r.pace];let from=p.from,to=r.baby?Math.min(p.to,1110):p.to;
  const air=C[r.from].am||R.air;if(i===0)from=Math.max(from,mins(r.arrive)+air+30);           // 出關、進市區、放行李
  if(i===r.days-1)to=Math.min(to,mins(r.leave)-air-120);       // 起飛前兩小時到機場
  if(!multi(r))return{from,to};
  if(!i)from=Math.max(p.from,mins(r.arrive)+90);if(i===r.days-1)to=Math.min(r.baby?Math.min(p.to,1110):p.to,mins(r.leave)-150); // 開到機場的時間另外算，起飛前兩個半小時還車
  return Object.assign({from,to},ends(r,i));
}
const stayOf=(s,r)=>{const k=r.pace===1?1.2:r.pace===3?.85:1;return s.stay>=300?s.stay:Math.round(s.stay*k*(r.baby?1.1:1)/5)*5;};
const DAWDLE=30; // 晚回飯店的寬限
/* 自己調過的時間 day.tm：{景點代號或 午餐/晚餐/點心/休息/go: {at:幾點, min:多久}}，沒調的照原本的算。go＝早上幾點出發 */
const OWN=['午餐','晚餐','點心','休息','go'];
function cleanTm(q,ids){
  const o={};if(q&&typeof q==='object')for(const k of[...ids,...OWN]){const x=Object.prototype.hasOwnProperty.call(q,k)&&q[k];if(!x||typeof x!=='object')continue;const y={};
    if(k!=='休息'&&Number.isFinite(x.at)&&x.at>=0&&x.at<1440)y.at=Math.round(x.at);if(k!=='go'&&Number.isFinite(x.min)&&x.min>=(k==='休息'?0:15)&&x.min<=720)y.min=Math.round(x.min);if(Object.keys(y).length)o[k]=y;}
  return Object.keys(o).length?o:undefined;
}
/* food：選好的店 {午餐:{lat,lon}, 晚餐:{…}, 點心:{…, after:逛完哪個景點去吃}}，會把繞去吃飯的車程算進去；沒給就是在旁邊隨便吃 */
function simulate(ids,day,r,food={}){
  const items=[],warn=[],h=day.b||hotel(r),T=day.tm||{},own=k=>T[k]||{},A=k=>own(k).at;let t=A('go')??day.from,at=day.a||h;
  if(ids.length&&A('go')==null&&A(ids[0])!=null)t=Math.max(day.i===0?day.from:0,A(ids[0])-travel(at,D.SPOTS[ids[0]],r).min); // 調第一個景點的時間＝早點或晚點出發
  if(day.i===0&&t<day.from)warn.push({id:'hotel',m:`${hm(t)} 出發可能太早，照班機時間約 ${hm(day.from)} 才走得了`});
  let lunch=A('午餐')==null&&t>=810,dinner=A('晚餐')==null&&t>=1170,rest=!r.baby||own('休息').min===0||t>=780;const nap=own('休息').min||30,FREE='自由時間';const push=(k,min,o)=>{items.push(Object.assign({k,s:t,e:t+min},o));t+=min;};
  const early=()=>{if(items.length&&items[0].s<330)warn.push({id:'hotel',m:`回程班機太早，${hm(items[0].s)} 就要出發`});};
  /* 長途車跨過中午：搭車就在車上吃，自駕在休息站多停 40 分 */
  const trek=m=>{if(lunch||A('午餐')!=null||food['午餐']||t>=840||t+m.min<800||m.min<90)return{};lunch=true;return{eat:'午餐',stop:m.by==='car'?40:0};};
  if(!ids.length){ // 沒排景點：換城市還是要開到下一個地方
    if(!day.b||day.a.k&&day.a.k===day.b.k)return{items,warn,ok:true,end:t,km:0,move:0};
    const m=travel(at,h,r);if(!day.b.k&&day.a.k)t=Math.max(0,Math.min(t,day.to-m.min));const q=trek(m);push('move',m.min+(q.stop||0),Object.assign({by:m.by,km:m.km,from:'start',to:'hotel'},q));early();return{items,warn,ok:!warn.length,end:t,km:m.km,move:m.min};
  }
  const eat=(m,next)=>{ // det：為了這間店多花的車程
    const p=food[m],len=own(m).min||(m==='點心'?30:60),due=A(m),hold=()=>{if(due!=null&&t<due)push('wait',due-t,{n:FREE});},late=()=>due!=null&&t>due?{late:due}:{};if(!p){hold();return push('meal',len,Object.assign({n:m},late()));}
    const go=kmOf(at,p)<.12?null:travel(at,p,r),det=Math.max(0,(go?go.min:0)+(kmOf(p,next)<.12?0:travel(p,next,r).min)-(kmOf(at,next)<.12?0:travel(at,next,r).min));
    if(go)push('move',go.min,{by:go.by,km:go.km,from:at.id||'start',to:'eat:'+m});if(due!=null)hold();else if(m==='午餐'&&t<650)push('wait',660-t,{n:'午餐前，附近走走'});push('meal',len,Object.assign({n:m,shop:true,det},late()));at={id:'eat:'+m,lat:p.lat,lon:p.lon};
  };
  const meal=(stay,next)=>{
    if(!lunch&&A('午餐')==null&&t>=(stay>85?645:675)){eat('午餐',next);lunch=true;}
    if(!dinner&&A('晚餐')==null&&t>=1050){eat('晚餐',next);dinner=true;}
  };
  const move=to=>{const m=travel(at,to,r),q=trek(m);push('move',m.min+(q.stop||0),Object.assign({by:m.by,km:m.km,from:at.id||'start',to:to.id||'hotel'},q));};
  for(const id of ids){
    const s=D.SPOTS[id],w=openOn(s,day.date),mine=own(id).min,fix=A(id),st=mine||Math.min(stayOf(s,r),w.c-w.o),allday=s.stay>=300;
    let mv=travel(at,s,r);if(id===ids[0]&&day.i!==0&&A('go')==null&&fix==null&&w.open&&w.o>t+mv.min)t=Math.max(t,Math.min(660,w.o-mv.min)); // 還沒開就晚點出發
    const due=fix??(w.open&&w.o-t-mv.min>60?w.o:null),eta=()=>Math.max(t+mv.min,due??0),room=n=>fix==null||t+n+mv.min<=fix; // room：先做別的事還趕得上指定的時間嗎
    if(!allday)for(const m of['午餐','晚餐'])if(A(m)!=null&&!(m==='午餐'?lunch:dinner)&&eta()+st>A(m)+10){eat(m,s);if(m==='午餐')lunch=true;else dinner=true;mv=travel(at,s,r);} // 指定了幾點吃
    if(due!=null)for(const[m,a,b,c]of[['午餐',675,690,780],['晚餐',1050,1080,1110]])if(!(m==='午餐'?lunch:dinner)&&A(m)==null&&t<a&&due>=c&&due-mv.min-b>=60){push('wait',b-t,{n:FREE});eat(m,s);if(m==='午餐')lunch=true;else dinner=true;mv=travel(at,s,r);} // 空檔剛好跨過吃飯時間
    if(!allday&&room(60)&&eta()+st>780&&!(/market|food/.test(s.type)&&s.tags.includes('food')&&t+mv.min<=790&&!(food['午餐']&&!lunch))){meal(st,s);mv=travel(at,s,r);}
    if(!rest&&t>=(day.b&&mv.min>=60?780:840)&&t<1020&&room(nap)){push('rest',nap,{n:'寶寶休息、換尿布'});rest=true;}
    if(due!=null&&due>t+mv.min)push('wait',due-t-mv.min,{n:FREE});move(s);
    if(fix!=null&&t>fix)warn.push({id,m:`想 ${hm(fix)} 到，但前面來不及，最快 ${hm(t)}`});
    if(fix==null&&A('午餐')==null&&!allday&&w.open&&!lunch&&t>=690&&t+st>800&&t+60+st<=w.c&&!s.tags.includes('food')&&s.stay<150){const p=food['午餐'],d=p&&kmOf(s,p)>=.12?travel(s,p,r).min*2:0;if(t+60+d+st<=w.c){at=s;meal(st,s);if(at!==s&&kmOf(at,s)>=.12)move(s);}} // 移動完剛好中午：先吃再逛
    if(w.open&&t<w.o){const gap=w.o-t;push('wait',gap,{n:'等開門，附近走走'});}
    if(!w.open)warn.push({id,m:w.why});else if(t+Math.min(st,60)>w.c)warn.push({id,m:`到的時候快關門了（${hm(w.c)} 關）`});
    if(mine&&w.open&&t+mine>w.c&&t+Math.min(st,60)<=w.c)warn.push({id,m:`${hm(w.c)} 關門，停留會超過`});
    const use=mine?mine:w.open?Math.max(Math.min(st,w.c-t),Math.min(st,30)):st;if(w.open&&use<st*.7&&!warn.some(x=>x.id===id))warn.push({id,m:'停留時間不夠'});
    push('stop',use,{id});at=s;
    if(!allday&&!lunch&&(s.stay>=150||use>=90&&s.tags.includes('food'))&&t-use<=800&&t>=750&&!food['午餐']&&A('午餐')==null){lunch=true;items[items.length-1].eat='午餐';} // 停留久的大型園區，在裡面吃
    if(allday){lunch=rest=true;dinner=!food['晚餐'];}
    else if(s.tags.includes('food')&&/market|food/.test(s.type)){const it=items[items.length-1];if(!lunch&&t>=690){if(!food['午餐']&&A('午餐')==null){lunch=true;it.eat='午餐';}}else if(!dinner&&t>=1080&&!food['晚餐']&&A('晚餐')==null){dinner=true;it.eat='晚餐';}}
    if(food['點心']&&food['點心'].after===id){const n=ids[ids.indexOf(id)+1];eat('點心',n?D.SPOTS[n]:h);}
  }
  for(const m of['午餐','晚餐'])if(A(m)!=null&&!(m==='午餐'?lunch:dinner)){eat(m,h);if(m==='午餐')lunch=true;else dinner=true;}
  const home=travel(at,h,r).min;if(!lunch&&t>=(food['午餐']?540:690)&&t<930&&(food['午餐']||t+home>=780)&&t+60+home<=day.to+DAWDLE){eat('午餐',h);lunch=true;}
  if(!rest&&t>=(day.b&&home>=60?780:870)&&t<1050){push('rest',nap,{n:'寶寶休息、換尿布'});rest=true;}
  const dn=food['晚餐'];if(!dinner&&(t>=990&&t+travel(at,h,r).min>=1080||dn&&t+travel(at,dn,r).min>=1020)){eat('晚餐',h);dinner=true;}
  if(!lunch&&A('午餐')==null&&!food['午餐']){const k=items.find(k=>k.k==='stop'&&k.e-k.s>=80&&Math.min(k.e,850)-Math.max(k.s,690)>=60);if(k){k.eat='午餐';lunch=true;}} // 來不及另外吃，就在中午待的那個地方吃
  const back=travel(at,h,r),bt=trek(back);push('move',back.min+(bt.stop||0),Object.assign({by:back.by,km:back.km,from:at.id,to:'hotel'},bt));
  if(t>day.to+DAWDLE)warn.push({id:'hotel',m:day.b?`${goal(day)}約 ${hm(t)}，比預定晚`:`回到飯店約 ${hm(t)}，比預定晚`});
  const mv=items.filter(i=>i.k==='move');
  return{items,warn,ok:!warn.length,end:t,km:mv.reduce((n,i)=>n+i.km,0),move:mv.reduce((n,i)=>n+i.e-i.s-(i.stop||0),0)};
}
const towns=new WeakMap(),town=r=>{let L=towns.get(r);if(!L)towns.set(r,L=multi(r)?stays(r).filter(s=>C[s.s].w<9):[]);return L;};
/* ---------- 喜好分數 ---------- */
function score(s,r,date){
  let v=((s.score-40)/10)**2*4.6; // 平方：招牌景點明顯優先，不會被一堆順路的小點擠掉
 const hit=s.tags.filter(t=>r.tags.includes(t)).length;
  v+=r.tags.length?(hit?10+Math.min(hit,2)*8:-14):0;
  if(s.stay>=300)v+=r.tags.includes('park')?160:-400;
  if(D.REGIONS[s.region].sig.includes(s.id))v+=45; // 第一次去一定要排的招牌
  if(r.baby)v+=s.cart===2||s.nobaby?-500:(s.cart===0?8:-6)+(s.tags.includes('kid')?10:0);
  if(r.elder)v+=s.cart===2?-70:0;
  if(s.best&&date&&!s.best.includes(+date.slice(5,7)))v-=55;
  if(town(r).some(c=>kmOf(c,s)<18))v+=45; // 路線特地停小城市，就要玩到那裡
  if(r.must.includes(s.id))v+=1e4;
  return v;
}
/* 換城市：順路去一個點要多開幾分鐘 */
const base=(d,r)=>d.a?travel(d.a,d.b,r).min:0,way=(d,s,r)=>d.a?travel(d.a,s,r).min+travel(s,d.b,r).min-base(d,r):0;
/* 排一天：從每個候選起點開始，每次插入「分數高、又不太繞路」的點，挑總分最好的一組 */
function buildDay(day,pool,r,cap,lift=0){ // lift：好的點都用完時，放寬標準讓那天不要空白
  const h=hotel(r),B=base(day,r),R=B?70:20,tired=s=>{if(r.must.includes(s.id))return false;if(multi(r))return way(day,s,r)>(day.a&&day.a.k&&day.a.k===day.b.k?250:100);const m=travel(h,s,r);return m.min>125||m.by==='ship'&&!s.isl&&!h.isl;},cand=pool.filter(s=>openOn(s,day.date).open&&!tired(s)).map(s=>({s,v:score(s,r,day.date)+lift,d:kmOf(h,s)})).filter(c=>c.v>0).sort((a,b)=>b.v-a.v);
  const val=(ids,sim)=>{const seen={};let v=0;for(const id of ids){const s=D.SPOTS[id];v+=score(s,r,day.date)+lift-(seen[s.type]||0)*22;seen[s.type]=(seen[s.type]||0)+1;}
    for(const i of sim.items)if(i.k==='stop'&&D.SPOTS[i.id].dusk)v+=i.e>=1080?25:-40; // 夜景要傍晚以後
    const busy=sim.items.filter(i=>i.k==='stop').reduce((n,i)=>n+i.e-i.s,0);
    const mv=Math.max(0,sim.move-B);return v-mv*(B?.5:.24)-Math.max(0,mv-busy*.9)*.7-sim.items.filter(i=>i.k==='wait').reduce((n,i)=>n+i.e-i.s,0)*.35;};
  let best={ids:[],v:0};const areas={};
  const seeds=cand.filter(c=>c.v>9e3||(areas[c.s.area]=(areas[c.s.area]||0)+1)<=1).slice(0,14);
  for(const sd of seeds){
    let ids=[sd.s.id],sim=simulate(ids,day,r);if(!sim.ok)continue;let v=val(ids,sim);
    const near=cand.filter(c=>c.s!==sd.s&&(kmOf(c.s,sd.s)<R||B&&(kmOf(c.s,day.a)<25||kmOf(c.s,day.b)<25)||c.v>9e3)).slice(0,18);
    while(ids.length<cap&&D.SPOTS[ids[0]].stay<300){let up=null;
      for(const c of near){if(ids.includes(c.s.id)||c.s.stay>=300)continue;
        for(let k=0;k<=ids.length;k++){const n=[...ids.slice(0,k),c.s.id,...ids.slice(k)],q=simulate(n,day,r);if(!q.ok)continue;const w=val(n,q);if(w>v+4&&(!up||w>up.w))up={n,w};}}
      if(!up)break;ids=up.n;v=up.w;}
    if(v>best.v)best={ids,v};
  }
  return best.ids.length||lift?best:buildDay(day,pool,r,Math.min(cap,3),70);
}
/* ---------- 整趟 ---------- */
function plan(q){
  const r=norm(q),days=Array.from({length:r.days},(_,i)=>Object.assign({i,date:addDays(r.start,i),ids:[]},dayWin(r,i)));
  const G=regs(r);let pool=Object.values(D.SPOTS).filter(s=>G.includes(s.region)&&!avoid(s,r));
  const len=d=>d.to-d.from,todo=days.filter(d=>len(d)>=90).sort((a,b)=>(len(b)>420)-(len(a)>420)||a.i-b.i);
  // 必去景點先卡位：開放日最少的先排
  const must=r.must.map(id=>D.SPOTS[id]).filter(s=>pool.includes(s)).map(s=>({s,ok:todo.filter(d=>simulate([s.id],d,r).ok)})).sort((a,b)=>a.ok.length-b.ok.length||b.s.stay-a.s.stay),skipped=[];
  const fix=new Map();
  for(const m of must){
    let up=null;for(const d of m.ok){const cur=fix.get(d)||[];if(cur.some(id=>D.SPOTS[id].stay>=300)||(cur.length&&m.s.stay>=300))continue;
      for(let k=0;k<=cur.length;k++){const n=[...cur.slice(0,k),m.s.id,...cur.slice(k)],sim=simulate(n,d,r);if(sim.ok){const cost=sim.move-(cur.length?simulate(cur,d,r).move:0)+(cur.length?0:18)+(len(d)<420?60:0);if(!up||cost<up.cost)up={d,n,cost};}}}
    if(up)fix.set(up.d,up.n);else{const why=days.map(d=>openOn(m.s,d.date)).filter(o=>!o.open);
      skipped.push({id:m.s.id,why:why.length===days.length?`這幾天都不開（${why[0].why}）`:why.length?`開的日子時間排不下，其他天${why[0].why}`:'時間排不下，可以加天數或減少必去景點'});}
  }
  const onWay=(d,s)=>{const w=way(d,s,r);return w<=(d.a.s===d.b.s?240:110)&&!todo.some(e=>e!==d&&!e.ids.length&&openOn(s,e.date).open&&way(e,s,r)<w-40);};
  const used=new Set([...fix.values()].flat().concat(skipped.map(s=>s.id)));pool=pool.filter(s=>!used.has(s.id));
  const whole=pool;todo.forEach((d,n)=>{
    if(d.a)pool=whole.filter(s=>!used.has(s.id)&&onWay(d,s)); // 換城市：這個點留給最順路的那天
    const left=todo.length-n,good=pool.filter(s=>s.stay<300&&score(s,r,d.date)>0).length,cap=Math.max(2,Math.min(PACE[r.pace].n-(r.baby&&r.pace>1?1:0),Math.ceil(good/left)+1));
    let ids=fix.get(d);
    if(ids){ // 已有必去景點：在旁邊補滿
      if(D.SPOTS[ids[0]].stay<300)for(;ids.length<cap;){let up=null;const base=simulate(ids,d,r);
        for(const s of pool){if(s.stay>=300||!openOn(s,d.date).open)continue;const v=score(s,r,d.date);if(v<=0)continue;
          if(!ids.some(i=>kmOf(D.SPOTS[i],s)<14)&&(d.a?way(d,s,r)>60:kmOf(hotel(r),s)>14))continue;
          for(let k=0;k<=ids.length;k++){const q=[...ids.slice(0,k),s.id,...ids.slice(k)],z=simulate(q,d,r);if(!z.ok)continue;const w=v-(z.move-base.move)*.3-(ids.some(i=>D.SPOTS[i].type===s.type)?22:0);if(w>4&&(!up||w>up.w))up={q,w,s};}}
        if(!up)break;ids=up.q;pool=pool.filter(s=>s!==up.s);}
      d.ids=ids;
    }else d.ids=buildDay(d,pool,r,cap).ids;
    d.ids.forEach(i=>used.add(i));pool=pool.filter(s=>!d.ids.includes(s.id));
  });
  return{req:r,days,skipped};
}
/* ---------- 手動調整：一律回傳新的行程 ---------- */
const edit=(p,i,f)=>Object.assign({},p,{days:p.days.map(d=>d.i===i?Object.assign({},d,{ids:f(d.ids.slice())}):d)});
/* 改時間：o 是 {at, min}，null＝這一項恢復自動；k 不給＝整天恢復自動 */
const retime=(p,i,k,o)=>Object.assign({},p,{days:p.days.map(d=>{if(d.i!==i)return d;const q=Object.assign({},d,{tm:cleanTm(k==null?null:Object.assign({},d.tm,{[k]:o?Object.assign({},(d.tm||{})[k],o):null}),d.ids)});if(!q.tm)delete q.tm;return q;})});
/* 順序變了，指定的到達時間就不算數，停留多久留著 */
const unpin=(p,i,L)=>{const d=p.days.find(x=>x.i===i);if(!d||!d.tm)return p;let q=p;for(const id of L)if(d.tm[id]&&d.tm[id].at!=null)q=retime(retime(q,i,id,null),i,id,d.tm[id].min?{min:d.tm[id].min}:null);return q;};
const remove=(p,i,id)=>retime(edit(p,i,a=>a.filter(x=>x!==id)),i,id,null);
const shift=(p,i,id,dir)=>edit(unpin(p,i,(p.days.find(x=>x.i===i)||{ids:[]}).ids.filter((x,k,a)=>x===id||a[k-dir]===id)),i,a=>{const k=a.indexOf(id),n=k+dir;if(k<0||n<0||n>=a.length)return a;[a[k],a[n]]=[a[n],a[k]];return a;});
function bestSpot(d,id,r){let up=null;for(let k=0;k<=d.ids.length;k++){const n=[...d.ids.slice(0,k),id,...d.ids.slice(k)],s=simulate(n,d,r),c=s.warn.length*1e3+s.move;if(!up||c<up.c)up={n,c,s};}return up;}
const add=(p,i,id,q)=>{const r=norm(q||p.req),d=p.days.find(x=>x.i===i);return p.days.some(x=>x.ids.includes(id))?p:edit(p,i,()=>bestSpot(d,id,r).n);};
/* 這一天還能加什麼：排得進去的優先，附上多花的移動時間 */
function alts(p,i,q){
  const r=norm(q||p.req),d=p.days.find(x=>x.i===i),used=new Set(p.days.flatMap(x=>x.ids)),now=simulate(d.ids,d,r).move;
  const G=regs(r);return Object.values(D.SPOTS).filter(s=>G.includes(s.region)&&!used.has(s.id)&&!avoid(s,r)).map(s=>{const o=openOn(s,d.date),b=o.open?bestSpot(d,s.id,r):null,ok=!!b&&b.s.ok;
    return{id:s.id,ok,why:o.open?(ok?'':b.s.warn[0].m):o.why,extra:b?Math.max(0,b.s.move-now):999,v:score(s,r,d.date)-(b?(b.s.move-now)*.3:0)};}).sort((a,b)=>b.ok-a.ok||b.v-a.v);
}
const reorder=(p,i,q,food)=>{ // 依最少移動時間重排（景點少，直接試所有順序）
  p=unpin(p,i,p.days.find(x=>x.i===i).ids);const r=norm(q||p.req),d=p.days.find(x=>x.i===i);if(d.ids.length>7)return p;let best=null;
  const go=(pre,left)=>{if(!left.length){const s=simulate(pre,d,r,food),c=s.warn.length*1e3+s.end;if(!best||c<best.c)best={c,ids:pre};return;}left.forEach((x,k)=>go([...pre,x],[...left.slice(0,k),...left.slice(k+1)]));};
  go([],d.ids);return edit(p,i,()=>best.ids);
};
/* 路上吃午餐怎麼說 */
const road=i=>i.k==='move'&&i.eat?i.stop?`，中途休息吃${i.eat} ${i.stop} 分`:`，在車上吃${i.eat}`:'';
const BY={walk:'走路',ship:'搭船',transit:'搭車',car:'開車',rail:'搭新幹線',fly:'搭飛機'};
const title=r=>`${name(r)} ${r.days} 天${r.days>1?` ${r.days-1} 夜`:''}`;
/* 句子用的中文數字 */
const kan=n=>n<=10?'零一二三四五六七八九十'[n]:n<20?'十'+kan(n-10):kan(Math.floor(n/10))+'十'+(n%10?kan(n%10):''),two=n=>n===2?'兩':kan(n);
const kDate=d=>`${kan(+d.slice(5,7))}月${kan(+d.slice(8))}日`,kDays=r=>r.days===1?'一天來回':`${two(r.days)}天${two(r.days-1)}夜`;
function toText(p,q,sims){ // sims：已經算進餐廳車程的時間表
  const r=norm(q||p.req),go=route(r),L=[`【${title(r)}】${dLabel(r.start)}出發，${go.length?`住宿：${go.join('、')}`:`住${hotel(r).n}附近`}`];
  for(const d of p.days){L.push('',`第 ${d.i+1} 天 ${dLabel(d.date)}`);const s=sims?sims[d.i]:simulate(d.ids,d,r);if(!d.ids.length)L.push('・'+(d.to-d.from<90||s.move?'交通日':'自由活動'));
    for(const i of s.items){if(i.k==='stop')L.push(`・${hm(i.s)}–${hm(i.e)} ${D.SPOTS[i.id].n}（${D.SPOTS[i.id].jp}）`,...(p.notes&&p.notes[i.id]&&p.notes[i.id].t?['　筆記：'+p.notes[i.id].t.replace(/\n/g,'\n　　　　')]:[]));else if(i.k==='meal'||i.k==='rest')L.push(`・${hm(i.s)} ${i.n}${s.F&&s.F[i.n]?`：${s.F[i.n].n}`:''}`);else if(i.k==='move'&&i.min!==0)L.push(`　${BY[i.by]}約 ${i.e-i.s-(i.stop||0)} 分${road(i)}${i.to==='hotel'&&d.b?`，${goal(d)}`:''}`);}}
  L.push('','移動時間是用直線距離估算，營業時間出發前請再確認。');return L.join('\n');
}
return{passing,home,MAX,CHAIN,modeOf,multi,regs,geo,airOf,name,mark,advice,adviceText,stays,ends,goal,route,norm,openOn,travel,simulate,road,cleanTm,retime,stayOf,plan,remove,shift,add,alts,reorder,toText,kan,kDate,kDays,title,hotel,hm,dLabel,addDays,wday,kmOf,dayWin,BY,WD};
})();
if(typeof module!=='undefined')module.exports=Planner;
