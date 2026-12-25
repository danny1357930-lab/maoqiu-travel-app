'use strict';
/* 旅遊報告：把一趟行程排成 A4 雜誌版面，再包成 PDF。
   layout 只對畫布寫字畫線（測試用假畫布）；pdf 是純位元組；build 才會真的建立畫布。
   文字是圖片，所以手機、電腦、列印看起來都一樣；連結另外疊在上面，可以點。 */
const Report=(()=>{
const N=typeof SPOTS==='undefined',S=N?require('./data.js').SPOTS:SPOTS,R=N?require('./data.js').REGIONS:REGIONS,P=N?require('./planner.js'):Planner,EE=N?require('./eats.js'):{Eats,HOME_NOTE},O=N?require('./overview.js'):Overview,HT=N?require('./hotels.js').Hotels:Hotels,PL=N?require('./places.js').Places:Places,SH=N?require('./shops.js').Shops:Shops,NR=N?require('./near.js'):Near,GD=N?require('./guide.js'):Guide;
const W=595,H=842,M=54,RT=W-M,BT=H-62,SCALE=2.5,INK='#1d1d1b',RED='#b9301a',DIM='#5c5a55',HAIR='#d5d2ca';
const SERIF='"Noto Serif TC","Songti TC","PMingLiU",serif',SANS='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const font=(s,w,sans)=>`${w} ${s}px ${sans?SANS:SERIF}`,BADL='，。、；：！？）」』》〉…',BADR='（「『《〈';
/* 換行：中文逐字斷，英數整段不拆，標點不放行首 */
function wrap(c,s,w){
  const T=String(s).match(/[A-Za-z0-9:.,\/–%&'\-]+|\s|[\s\S]/gu)||[],L=[];let l='';
  for(const t of T){if(l&&c.measureText(l+t).width>w&&!BADL.includes(t)){let k='';while(l.length>1&&BADR.includes(l.slice(-1))){k=l.slice(-1)+k;l=l.slice(0,-1);}L.push(l.trimEnd());l=t===' '?k:k+t;}else l+=t;}
  if(l.trim())L.push(l.trimEnd());return L;
}
const gmap=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
const route=(a,b,by)=>`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(a)}&destination=${encodeURIComponent(b)}&travelmode=${{walk:'walking',car:'driving',transit:'transit',rail:'transit',fly:'transit',ship:'transit'}[by]}`;
function layout(t,c,o={}){
  const r=P.norm(t.req),go=P.route(r),h=P.hotel(r),bk=HT.clean(t.book),my=PL.clean(t.places),links=[],sims=t.days.map((d,i)=>SH.sim(t,i)),name=P.name(r),mark=[...P.mark(r)],ms=Math.min(62,300/mark.length),all=t.days.flatMap(d=>d.ids);let pg=0,y=0,dry=0;
  const put=(s,x,yy,f,col,al)=>{if(dry)return;c.font=f;c.fillStyle=col||INK;c.textAlign=al||'left';c.fillText(s,x,yy);if(o.chars)o.chars(f,s);};
  const line=(yy,col,x=M,x2=RT)=>{if(dry)return;c.fillStyle=col||INK;c.fillRect(x,yy,x2-x,col?.6:.9);};
  const link=(x,yy,w,hh,url)=>{if(!dry)links.push({page:pg,x,y:yy,w,h:hh,url});};
  const foot=()=>{put('旅日帖',M,H-32,font(9.5,900),DIM);put(`${name}　${P.kDays(r)}`,W/2,H-32,font(9.5,600),DIM,'center');put(String(pg),RT,H-32,font(9.5,600),DIM,'right');};
  const page=()=>{if(dry)return;if(pg&&o.endPage)o.endPage(pg);pg++;if(o.onPage)o.onPage(pg);c.fillStyle='#fff';c.fillRect(0,0,W,H);y=M;if(pg>1)foot();};
  const need=k=>{if(!dry&&y+k>BT)page();};
  /* 一整塊盡量不要拆頁：先試排量高度，放不下就換頁 */
  const keep=(f,extra=0)=>{if(dry)return f();const y0=y;dry=1;f();const k=y-y0;dry=0;y=y0;if(y+k+extra>BT&&y>M)page();f();};
  const para=(s,x,w,f,lh,col)=>{c.font=f;for(const l of wrap(c,s,w)){need(lh);y+=lh;put(l,x,y-lh*.27,f,col);}};
  /* 右邊的小連結，回傳寬度 */
  const act=(s,yy,url,x=RT)=>{const f=font(9.5,500,1);c.font=f;const w=c.measureText(s).width;put(s,x-w,yy,f,RED);if(!dry){c.fillStyle=RED;c.fillRect(x-w,yy+2.5,w,.6);}link(x-w-4,yy-13,w+8,20,url);return w;};
  const chap=s=>{y+=30;put(s,M,y,font(27,900));y+=14;line(y);y+=8;};
  const sub=s=>keep(()=>{y+=28;put(s,M,y,font(15,900));y+=9;line(y);},40);
  const saved=x=>keep(()=>{y+=5;const y0=y;para(x.n,M,RT-M-70,font(12.5,700),18);act('看地圖',y0+13,x.u);if(x.a)para(x.a,M,RT-M-70,font(10,400,1),15.5,DIM);y+=5;line(y,HAIR);});
  /* ---------- 封面 ---------- */
  page();{
    const mh=560,tw=112,p=O.pins(t),v=O.fit(p,W,mh,tw+34),q=O.place(p,v),E=O.ends(t),X=lo=>lo*v.k+v.x,Y=la=>-Math.log(Math.tan(Math.PI/4+la*Math.PI/360))*180/Math.PI*v.k+v.y;
    c.save();c.beginPath();c.rect(0,0,W,mh);c.clip();c.fillStyle='#f3f5f5';c.fillRect(0,0,W,mh);
    if(typeof GEO!=='undefined'){c.beginPath();for(const f of GEO[P.geo(r)].land){for(let i=0;i<f.length;i+=2)c[i?'lineTo':'moveTo'](X(f[i]/1e4),Y(f[i+1]/1e4));c.closePath();}c.fillStyle='#fff';c.fill();c.strokeStyle=INK;c.lineWidth=.7;c.lineJoin='round';c.stroke();}
    c.strokeStyle=RED;c.lineWidth=1.1;for(const d of t.days){const L=O.track(q,d.i,E),off=(d.i%7-3)*2.4;if(!L.length)continue;c.beginPath();c.moveTo(L[0].x,L[0].y);for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b.x-a.x,b.y-a.y)||1,bow=Math.min(22,l*.1)+off;c.quadraticCurveTo((a.x+b.x)/2-(b.y-a.y)/l*bow,(a.y+b.y)/2+(b.x-a.x)/l*bow,b.x,b.y);}c.stroke();}
    const used=q.map(a=>[a.x-11,a.y-11,a.x+11,a.y+11]),box=[0,0,tw+34,mark.length*ms+70],hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];used.push(box);
    for(const a of q){if(a.id==='hotel'){c.fillStyle=INK;c.fillRect(a.x-7,a.y-7,14,14);}else{c.fillStyle=RED;c.beginPath();c.arc(a.x,a.y,9.5,0,7);c.fill();put(P.kan(a.day+1),a.x,a.y+4,font(a.day>9?8:11,700),'#fff','center');}}
    q.forEach((a,j)=>{const s=a.n.split(/與|（| 展/)[0],f=font(11.5,700);c.font=f;const w=c.measureText(s).width;for(const[x,yy]of[[a.x+13,a.y-8],[a.x-13-w,a.y-8],[a.x-w/2,a.y+12],[a.x-w/2,a.y-28]]){const b=[x-2,yy,x+w+2,yy+16];if(b[0]<24||b[2]>W-24||b[1]<22||b[3]>mh-4||used.some((z,i)=>i!==j&&hit(b,z)))continue;used.push(b);c.fillStyle='#ffffffd9';c.fillRect(b[0],b[1],w+4,16);put(s,x,yy+12,f);break;}});
    c.restore();
    c.fillStyle='#fff';c.fillRect(M-14,0,tw-6,mark.length*ms+62);
    mark.forEach((s,i)=>put(s,M+60,M+58+i*ms,font(ms*.9,900),INK,'center'));[...P.kDays(r)].forEach((s,i)=>put(s,M+10,M+26+i*19,font(16,600),RED,'center'));
    y=mh+20;const who=['大人',r.baby&&'小小孩',r.elder&&'長輩'].filter(Boolean).join('、'),last=t.days[t.days.length-1].date;
    const F=[['日期',`${r.start.replace(/-/g,'/')}（${P.WD[P.wday(r.start)]}）到 ${last.slice(5).replace('-','/')}（${P.WD[P.wday(last)]}）`],['班機',`${r.arrive} 抵達，${r.leave} 起飛`],['住宿',go.length?go.join('、'):bk.hotel||`${h.n}附近`],['交通',{transit:'大眾運輸',car:'租車自駕'}[r.mode]],['同行',who],['步調',`${['','悠閒','標準','充實'][r.pace]}，共 ${all.length} 個景點`]];
    F.forEach(([a,b],i)=>{const x=i%2?W/2+14:M,yy=y+Math.floor(i/2)*42;line(yy,HAIR,x,i%2?RT:W/2-14);put(a,x,yy+25,font(10.5,400,1),DIM);c.font=font(12.5,700);const L=wrap(c,b,(i%2?RT:W/2-14)-x-38);if(L.length>1)L.slice(0,2).forEach((l,j)=>put(l,x+38,yy+19+j*13,font(10.5,700)));else put(b,x+38,yy+25,font(12.5,700));});
    line(y+130);put('旅日帖',M,H-54,font(17,900));put('旅遊報告',M+66,H-54,font(12,600),RED);put('景點開放時間可能變動，出發前請再確認',RT,H-54,font(9.5,400,1),DIM,'right');
  }
  /* ---------- 一覽 ---------- */
  page();chap('行程一覽');
  t.days.forEach((d,i)=>keep(()=>{const y0=y;y+=6;para(d.ids.length?d.ids.map(x=>S[x].n).join('、'):d.to-d.from<90||sims[i].move?'交通日':'自由活動',M+140,RT-M-140,font(13,700),20);const yy=Math.max(y,y0+42);put(P.kan(i+1),M,y0+29,font(22,900),RED);put(P.dLabel(d.date),M+38,y0+20,font(11.5,600));if(sims[i].items.length)put(`${P.hm(sims[i].items[0].s)}–${P.hm(sims[i].end)}`,M+38,y0+35,font(10,400,1),DIM);y=yy+6;line(y,HAIR);}));
  {const a=P.adviceText(r);if(a){y+=8;para(a,M,RT-M,font(10.5,400,1),17,'#a3220d');}}
  if(t.skipped.length){y+=8;para('沒排進去：'+t.skipped.map(k=>`${S[k.id].n}（${k.why}）`).join('、'),M,RT-M,font(10.5,400,1),17,'#a3220d');}
  y+=14;keep(()=>{sub('航班和飯店');for(const[a,b]of[['去程航班',bk.out&&`${bk.out}，${P.dLabel(r.start)} ${r.arrive} 抵達`],['回程航班',bk.back&&`${bk.back}，${P.dLabel(P.addDays(r.start,r.days-1))} ${r.leave} 起飛`],...(go.length?HT.fields(r).slice(2,-1).map(([k,n])=>[n,bk[k]]):[['飯店名稱',bk.hotel],['飯店地址',bk.addr],['飯店電話',bk.tel]]),['訂位代號',bk.code]]){const y0=y;if(b){y+=3;para(b,M+100,RT-M-(/飯店(名稱|$|（)/.test(a)?150:100),font(12,700),18);y+=5;}y=Math.max(y,y0+26);put(a,M,y0+17,font(11,400,1),DIM);if(b&&/飯店(名稱|$|（)/.test(a))act('地圖',y0+17,gmap(b));line(y,HAIR,b?M:M+100);}});
  for(const z of P.stays(r))if(!bk[z.k]&&!z.k.endsWith('2'))keep(()=>{y+=6;sub(`${z.n}附近的飯店`);for(const x of HT.list(r,z)){y+=20;put(x.n,M,y,font(12.5,700));act('看地圖',y,PL.find(x.jp));y+=2;para(`${x.jp}，${x.w}。${x.d}。${x.q?'（還沒查證）':''}${NR.of(x.jp)?`走路：${NR.text(NR.of(x.jp))}。`:''}`,M,RT-M-20,font(10,400,1),15.5,DIM);y+=5;line(y,HAIR);}});
  for(const k of['hotel','car']){const L=my.filter(x=>x.k===k&&!HT.chosen(t).some(z=>z.n===x.n));if(!L.length)continue;y+=6;sub('我存的'+PL.KIND[k]);L.forEach(saved);}
  /* ---------- 每日時間表 ---------- */
  /* 景點導讀：左邊小標、右邊內文。好吃的每一區只在第一個景點寫，後面不重複 */
  const told=new Set(),taste={},from={};t.days.forEach(d=>d.ids.forEach(id=>{if(taste[id])return;const A=['m','s'].flatMap(k=>EE.Eats.near(id,d.date,k).filter(x=>!told.has(x.n)).slice(0,k==='m'?2:1)),B=SH.of([id]).filter(x=>x.r&&!told.has(x.n)).slice(0,1);for(const x of[...A,...B])told.add(x.n);
    taste[id]=[A.map(x=>`${x.n}${x.raw?'（生食）':''}：${x.d}`).join('；'),B.map(x=>`店家可以看${x.n}（Tabelog ${SH.star(x)}）`)[0]].filter(Boolean).join('。');const z=S[id].region+S[id].area;if(taste[id])from[z]=from[z]||id;else if(from[z])taste[id]=`和${S[from[z]].n}同一區，看那一站寫的`;}));
  const lead=(n,s,x,w)=>{if(!s)return;y+=3;need(16.5);put(n,x,y+12,font(10.5,900),RED);para(s,x+44,w-44,font(10.5,400,1),16.5);};
  t.days.forEach((d,i)=>{
    const s=sims[i],wn=Object.fromEntries(s.warn.map(w=>[w.id,w.m])),X=M+58,XW=RT-X,nm=k=>k==='hotel'?HT.end(t,d,'b'):k==='start'?HT.end(t,d,'a'):k.startsWith('eat:')?SH.jp(sims[i].F[k.slice(4)]):S[k].jp,F=SH.day(t,i,s),eat=m=>{const x=F[m];if(!x)return;y+=20;put((x.n.length>24?x.n.slice(0,24)+'…':x.n)+(SH.star(x)?' '+SH.star(x):''),X,y-4,font(12.5,700));act('看地圖',y-4,x.u);};
    if(i===0||y>H*.62)page();else y+=26;
    const top=()=>{y+=26;put(`第${P.kan(i+1)}天`,M,y,font(24,900),RED);put(`${P.kDate(d.date)}，星期${P.WD[P.wday(d.date)]}`,M+92,y,font(14,700));put([...new Set(d.ids.map(k=>S[k].area))].join('、'),RT,y,font(10.5,400,1),DIM,'right');y+=12;line(y);y+=4;};
    if(!d.ids.length&&!s.move)return keep(()=>{top();y+=22;put(d.to-d.from<90?(i?'一早就要去機場，不排景點。':'到的時間晚，先進飯店休息。'):'這天留白，可以自由活動。',M,y,font(12.5,600),DIM);});
    keep(top,170);if(wn.hotel)para(wn.hotel,M,RT-M,font(10.5,500,1),17,'#a3220d');
    s.items.forEach((k,j)=>keep(()=>{
      if(k.k==='move'){y+=19;put(P.hm(k.s),M,y-5,font(10.5,600),DIM);put(`${P.BY[k.by]}約 ${k.e-k.s} 分${k.km>=1?`，${k.km<10?k.km.toFixed(1):Math.round(k.km)} 公里`:''}${k.to==='hotel'?'，'+P.goal(d):''}`,X,y-5,font(10.5,400,1),DIM);act('看路線',y-5,route(nm(k.from),nm(k.to),k.by));return;}
      if(k.k!=='stop'){y+=19;put(P.hm(k.s),M,y-5,font(10.5,600),DIM);const near=['午餐','晚餐','點心'].includes(k.n)?s.items.slice(0,j).reverse().concat(s.items.slice(j)).find(x=>x.k==='stop'):null;put(`${k.n}，${k.e-k.s} 分`,X,y-5,font(10.5,500,1));if(near&&!k.shop)para('附近可以吃'+EE.Eats.near(near.id,d.date,'m').map(x=>x.n).join('、'),X,XW-60,font(10,400,1),15,DIM);eat(k.n);return;}
      const p=S[k.id],op=P.openOn(p,d.date),n=d.ids.indexOf(k.id)+1;y+=5;line(y,HAIR);y+=21;put(P.hm(k.s),M,y,font(12.5,700));put(p.n,X,y,font(15.5,900));put(P.kan(n),RT,y,font(14,900),RED,'right');act('地圖',y,gmap(p.jp),RT-28);
      y+=3;para(`${p.jp}，${P.hm(k.s)}–${P.hm(k.e)}，${op.open?`開放 ${P.hm(op.o)}–${op.c>=1440?'24:00':P.hm(op.c)}`:op.why}${k.eat?`，${k.eat}在這裡吃`:''}`,X,XW,font(10.5,400,1),16,DIM);
      para(p.tip,X,XW,font(11,500,1),17);{const g=GD.of(k.id);if(g){lead('看什麼',g.see,X,XW);lead('小知識',g.know,X,XW);}lead('好吃的',taste[k.id],X,XW);}if(k.eat)eat(k.eat);if(wn[k.id])para('注意：'+wn[k.id],X,XW,font(10.5,700,1),16,'#a3220d');y+=6;line(y,HAIR);y+=3;
    }));
    if(F['晚餐']&&!SH.slots(s.items).some(x=>x[0]==='晚餐'))keep(()=>{y+=19;put('晚上',M,y-5,font(10.5,600),DIM);const m=SH.night(t,i,s);put(m?`晚餐，從飯店${P.BY[m.by]}約 ${m.min} 分`:'晚餐，在飯店附近',X,y-5,font(10.5,500,1));eat('晚餐');});
    if(F.rest.length)keep(()=>{y+=6;para('還想吃：'+F.rest.map(x=>x.n).join('、'),X,XW,font(11,500,1),17);});
  });
  /* ---------- 吃與買 ---------- */
  page();chap('一路吃什麼');{const L=my.filter(x=>x.k==='food');if(L.length){sub('想吃的店');L.forEach(saved);sub('各地代表料理');}}const seen=new Set();
  for(const d of t.days){const L=['m','s'].flatMap(k=>EE.Eats.day(d.ids,d.date,k).filter(x=>!seen.has(x.n)&&seen.add(x.n)).map((x,j)=>Object.assign({kd:j?'':k==='m'?'正餐':'點心'},x)));L.forEach((x,i)=>keep(()=>{if(!i){y+=8;put(`第${P.kan(d.i+1)}天`,M,y+15,font(12,900),RED);}y+=15;if(x.kd)put(x.kd,M,y+(i?0:17),font(11,700),DIM);put(x.n+(x.raw?'（生食）':''),M+58,y,font(13,700));act('找附近的店',y,gmap(x.jp+' '+x.area));y+=2;para(`${x.jp}，${x.area}。${x.d}`,M+58,RT-M-130,font(10.5,400,1),16,DIM);y+=5;if(i===L.length-1)line(y,HAIR);}));}
  if(!all.length){y+=20;put('還沒有排景點。',M,y,font(12,500,1),DIM);}
  if(y>H*.6)page();else y+=26;chap('帶什麼回家');
  for(const x of EE.Eats.gifts(t))keep(()=>{const g=x.g,k=EE.Eats.tags(g);y+=20;put(x.day<0?'回程買':`第${P.kan(x.day+1)}天`,M,y,font(12,900),RED);put(g.n,M+58,y,font(13,700));if(k.length)put(k.join('、'),RT,y,font(10,500,1),'#a3220d','right');y+=2;para(`${g.jp}。${g.d}。在${g.buy}買`,M+58,RT-M-58,font(10.5,400,1),16,DIM);y+=5;line(y,HAIR);});
  keep(()=>{y+=26;put('帶回台灣要注意',M,y,font(14,900));y+=5;para(EE.HOME_NOTE,M,RT-M,font(11,400,1),18.5);});
  /* ---------- 出發前確認 ---------- */
  page();chap('出發前確認');
  const box=(s,url,lab)=>keep(()=>{const y0=y;y+=7;para(s,M+24,RT-M-100,font(11.5,500,1),18);if(!dry){c.strokeStyle=INK;c.lineWidth=.9;c.strokeRect(M+1,y0+11,10,10);}if(url)act(lab,y0+20,url);y+=6;line(y,HAIR);});
  sims.forEach((s,i)=>s.warn.forEach(w=>box(`第${P.kan(i+1)}天${w.id==='hotel'?'':`，${S[w.id].n}`}：${w.m}`)));
  box('護照效期、機票姓名和訂房都對過一次');box('手機網路或漫遊已經準備好');if(r.mode==='car')box('駕照的日文譯本，在台灣監理單位先辦好');if(r.mode==='car'&&P.multi(r)){if(!r.back&&P.airOf(r.from).s!==P.airOf(r.to).s)box('甲地租、乙地還要加收費用，預約時先問清楚');const m=+r.start.slice(5,7);if((m>=11||m<=4)&&P.regs(r).some(g=>g==='tohoku'||g==='hokkaido'))box('租車有雪胎（スタッドレス），出發前查山路有沒有封閉');}if(r.baby)box('推車、奶粉尿布、常用藥已經準備好');
  const un=[...new Set(all)].filter(i=>!S[i].v);if(un.length){sub('這些景點的開放時間還沒查證');un.forEach(i=>box(S[i].n,'https://www.google.com/search?q='+encodeURIComponent(S[i].jp+' 営業時間 休業日'),'查最新時間'));}
  sub('緊急電話');for(const[a,b]of[['警察','110'],['急救、消防','119'],['旅客諮詢熱線，24 小時，可以說中文','050-3816-2787']])keep(()=>{y+=22;put(a,M,y-3,font(11.5,500,1));put(b,RT,y-3,font(14,900),INK,'right');y+=4;line(y,HAIR);});
  y+=6;para('「小知識」整理自一般通說，傳說的部分各地說法不同。移動時間用直線距離估算，實際班次請按「看路線」。店家去之前請先看地圖確認有沒有營業。海岸線資料：日本國土交通省 國土數值情報。',M,RT-M,font(9.5,400,1),16,DIM);
  if(o.endPage)o.endPage(pg);return{pages:pg,links};
}
/* ---------- PDF：每頁一張圖，加上可以點的連結 ---------- */
function pdf(jpgs,links,px,title){
  const enc=new TextEncoder(),out=[],off=[];let len=0;const add=b=>{if(typeof b==='string')b=enc.encode(b);out.push(b);len+=b.length;},obj=(n,b)=>{off[n]=len;add(`${n} 0 obj\n`);for(const x of[].concat(b))add(x);add('\nendobj\n');};
  add('%PDF-1.4\n');const n=jpgs.length,id=i=>4+i*3,F=v=>+v.toFixed(2);let next=4+n*3;const ann=jpgs.map((_,i)=>links.filter(l=>l.page===i+1).map(l=>({l,id:next++})));
  const hex='FEFF'+[...title].map(c=>[...Array(c.length)].map((_,i)=>c.charCodeAt(i).toString(16).padStart(4,'0')).join('')).join('');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${n}/Kids[${jpgs.map((_,i)=>id(i)+' 0 R').join(' ')}]>>`);obj(3,`<</Title<${hex}>>>`);
  jpgs.forEach((j,i)=>{const s=`q ${W} 0 0 ${H} 0 0 cm /I Do Q`;obj(id(i),`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${id(i)+2} 0 R>>>>/Contents ${id(i)+1} 0 R/Annots[${ann[i].map(a=>a.id+' 0 R').join(' ')}]>>`);obj(id(i)+1,`<</Length ${s.length}>>stream\n${s}\nendstream`);
    obj(id(i)+2,[`<</Type/XObject/Subtype/Image/Width ${px.w}/Height ${px.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`,j,'\nendstream']);});
  for(const a of ann.flat())obj(a.id,`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${F(a.l.x)} ${F(H-a.l.y-a.l.h)} ${F(a.l.x+a.l.w)} ${F(H-a.l.y)}]/A<</S/URI/URI(${a.l.url.replace(/[\\()]/g,'\\$&')})>>>>`);
  const at=len;add(`xref\n0 ${next}\n0000000000 65535 f \n${off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${next}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${at}\n%%EOF\n`);
  const all=new Uint8Array(len);let p=0;for(const b of out){all.set(b,p);p+=b.length;}return all;
}
const file=t=>`旅日帖_${P.name(P.norm(t.req))}_${t.req.start}.pdf`;
/* ---------- 真的畫出來 ---------- */
async function build(t){
  const cv=document.createElement('canvas');cv.width=W*SCALE;cv.height=H*SCALE;const c=cv.getContext('2d',{alpha:false}),use={},jpgs=[];c.setTransform(SCALE,0,0,SCALE,0,0);
  layout(t,c,{chars:(f,s)=>{f=f.replace(/[\d.]+px/,'16px');const k=use[f]||(use[f]=new Set());for(const x of s)k.add(x);}}); // 先排一次，知道要載哪些字
  if(document.fonts)await Promise.race([Promise.all(Object.entries(use).map(([f,s])=>document.fonts.load(f,[...s].join('')).catch(()=>{}))),new Promise(r=>setTimeout(r,9000))]);
  const R1=layout(t,c,{endPage(){const u=atob(cv.toDataURL('image/jpeg',.9).split(',')[1]),b=new Uint8Array(u.length);for(let i=0;i<u.length;i++)b[i]=u.charCodeAt(i);jpgs.push(b);}});
  cv.width=cv.height=1;return{name:file(t),pages:jpgs.map(b=>new Blob([b],{type:'image/jpeg'})),pdf:new Blob([pdf(jpgs,R1.links,{w:Math.floor(W*SCALE),h:H*SCALE},`${P.title(P.norm(t.req))} 旅遊報告`)],{type:'application/pdf'})};
}
return{wrap,layout,pdf,file,build};
})();
if(typeof module!=='undefined')module.exports=Report;
