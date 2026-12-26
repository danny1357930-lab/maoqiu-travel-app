'use strict';
/* 整趟總覽：雜誌風的線條地圖。前半是純計算（Node 可測），後半的 map 才碰畫面。 */
const Overview=(()=>{
const D=typeof SPOTS!=='undefined'?{SPOTS,P:Planner}:{SPOTS:require('./data.js').SPOTS,P:require('./planner.js')};
const R=11,TOP=18,BOT=50;
const M=v=>Math.max(-85,Math.min(85,v))*Math.PI/180,mx=lon=>lon,my=lat=>-Math.log(Math.tan(Math.PI/4+M(lat)/2))*180/Math.PI; // 和一般網路地圖相同的投影
/* 換城市的行程，每天的起點和終點；一般行程是 null */
const ends=t=>{const r=D.P.norm(t.req);return D.P.multi(r)?t.days.map((_,i)=>D.P.ends(r,i)):null;};
/* 某一天的線要經過哪些標記，照順序 */
const track=(q,day,E)=>{const e=E&&E[day],h=s=>q.find(p=>p.id==='hotel'&&(!s||p.at===s)),S=q.filter(p=>p.day===day&&(!p.eat||p.sq)).sort((a,b)=>(a.sq||a.no)-(b.sq||b.no));return e?S.length||e.a.s!==e.b.s?[h(e.a.s),...S,h(e.b.s)]:[]:S.length?[h(),...S,h()]:[];};
/* 飯店＋每天的景點 */
function pins(t){const r=D.P.norm(t.req),E=ends(t);if(E){const L=[],B=t.book||{};for(const e of E.flatMap(x=>[x.a,x.b])){const at=e.s,p=L.find(x=>x.at===at);if(!p)L.push({id:'hotel',at,n:e.k&&B[e.k]||e.n,type:'hotel',day:-1,no:0,lat:e.lat,lon:e.lon});}return L.concat(spots(t));}const h=D.P.hotel(r),L=[{id:'hotel',n:(t.book&&t.book.hotel)||h.n,type:'hotel',day:-1,no:0,lat:h.lat,lon:h.lon}];return L.concat(spots(t));}
function spots(t){const L=[];t.days.forEach(d=>d.ids.forEach((id,i)=>{const s=D.SPOTS[id];L.push({id,n:s.n,type:s.type,day:d.i,no:i+1,lat:s.lat,lon:s.lon});}));return L;}
/* 把太擠的標記推開，但不離原位太遠；box 有給就留在畫面內 */
function place(p,v,box){
  const q=p.map(a=>{const x=mx(a.lon)*v.k+v.x,y=my(a.lat)*v.k+v.y;return Object.assign({},a,{x,y,ax:x,ay:y});}),need=R*1.95;
  box=box||v.box;const n=q.length;
  for(let it=0;it<260;it++){let mv=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=q[i],b=q[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=need)continue;if(d<.5){dx=Math.cos(i*2.4+j);dy=Math.sin(i*2.4+j);d=1;}const f=(need-Math.min(d,need))*.5;a.x-=dx/d*f;a.y-=dy/d*f;b.x+=dx/d*f;b.y+=dy/d*f;mv+=f;}
    if(box)for(const a of q){a.x=Math.min(box[2],Math.max(box[0],a.x));a.y=Math.min(box[3],Math.max(box[1],a.y));}
    if(mv<.05)break;}
  return q;
}
const zoom=(v,f,cx,cy)=>({k:v.k*f,x:cx-(cx-v.x)*f,y:cy-(cy-v.y)*f});
/* 讓整趟剛好放進畫面 */
function fit(p,w,h,left=0){ // left：左邊留給直排標題的寬度
  const X=p.map(a=>mx(a.lon)),Y=p.map(a=>my(a.lat)),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),pad=R+10;
  const k=Math.min((w-left-pad*2)/Math.max(x1-x0,.06),(h-pad*2-TOP-BOT)/Math.max(y1-y0,.06));
  return{k,x:(w+left)/2-(x0+x1)/2*k,y:(h+TOP-BOT)/2-(y0+y1)/2*k,box:[left+R+2,R+TOP+2,w-R-2,h-R-BOT-2]};
}
/* ---------- 畫面 ---------- */
const CITY={
  tokyo:[['東京',35.69,139.72],['橫濱',35.45,139.60],['千葉',35.60,140.12],['大宮',35.91,139.62],['鎌倉',35.33,139.53],['箱根',35.23,139.05],['河口湖',35.51,138.76],['八王子',35.66,139.32],['甲府',35.66,138.57],['日光',36.75,139.62],['輕井澤',36.35,138.63],['熱海',35.1,139.07],['伊東',34.97,139.1],['宇都宮',36.56,139.9],['高崎',36.32,139]],
  kansai:[['大阪',34.69,135.50],['京都',35.01,135.76],['奈良',34.68,135.83],['神戶',34.70,135.19],['姬路',34.83,134.69],['宇治',34.89,135.80],['大津',35.01,135.87],['淡路島',34.42,134.85],['白濱',33.68,135.35],['和歌山',34.23,135.17],['那智勝浦',33.63,135.94]],
  hokkaido:[['札幌',43.06,141.35],['小樽',43.19,140.99],['旭川',43.77,142.37],['富良野',43.34,142.38],['登別',42.45,141.17],['千歲',42.82,141.65],['洞爺湖',42.60,140.85],['夕張',43.05,141.97],['函館',41.77,140.73],['大沼',42.00,140.67],['釧路',42.98,144.38],['阿寒湖',43.43,144.09],['帶廣',42.92,143.2],['北見',43.8,143.9],['網走',44.02,144.27]],
  fukuoka:[['福岡',33.58,130.40],['北九州',33.87,130.83],['別府',33.28,131.49],['由布院',33.26,131.36],['熊本',32.80,130.71],['柳川',33.16,130.41],['佐賀',33.26,130.30],['太宰府',33.51,130.52],['阿蘇',32.94,131.12],['長崎',32.75,129.88],['佐世保',33.18,129.72],['雲仙',32.74,130.26],['鹿兒島',31.59,130.56],['指宿',31.24,130.64],['霧島',31.80,130.84],['宮崎',31.91,131.42]],
  okinawa:[['那霸',26.21,127.68],['名護',26.59,127.98],['北谷',26.32,127.76],['恩納',26.50,127.85],['本部',26.66,127.90],['糸滿',26.12,127.67],['國頭',26.75,128.18],['石垣',24.34,124.16],['宮古島',24.79,125.28],['西表島',24.33,123.82]],
  jp:[['札幌',43.06,141.35],['青森',40.82,140.75],['仙台',38.26,140.88],['東京',35.69,139.72],['名古屋',35.17,136.90],['金澤',36.56,136.65],['京都',35.01,135.76],['大阪',34.69,135.50],['廣島',34.39,132.46],['福岡',33.58,130.40],['鹿兒島',31.60,130.56],['那霸',26.21,127.68],['新潟',37.90,139.02]],
  tohoku:[['仙台',38.26,140.88],['松島',38.37,141.06],['平泉',38.99,141.11],['花卷',39.39,141.12],['盛岡',39.70,141.14],['角館',39.59,140.56],['秋田',39.72,140.10],['弘前',40.60,140.48],['青森',40.82,140.75],['八戶',40.51,141.49],['十和田湖',40.46,140.88],['山形',38.25,140.33]],
  chubu:[['名古屋',35.17,136.90],['高山',36.14,137.25],['金澤',36.56,136.65],['白川鄉',36.26,136.91],['犬山',35.38,136.94],['下呂',35.81,137.24],['福井',36.06,136.22],['富山',36.70,137.21],['伊勢',34.49,136.71],['岐阜',35.42,136.76],['能登',36.95,136.80],['松本',36.24,137.97],['長野',36.65,138.19],['高岡',36.75,137.02],['鳥羽',34.48,136.84]],
  sanin:[['鳥取',35.50,134.23],['松江',35.47,133.05],['出雲',35.37,132.75],['米子',35.43,133.33],['境港',35.54,133.23],['倉吉',35.43,133.83],['大田',35.19,132.50]],
  setouchi:[['岡山',34.66,133.93],['倉敷',34.60,133.77],['高松',34.34,134.05],['松山',33.84,132.77],['廣島',34.39,132.46],['尾道',34.41,133.20],['今治',34.07,133.00],['琴平',34.19,133.81],['小豆島',34.51,134.28],['直島',34.46,133.99],['吳',34.25,132.57],['大洲',33.51,132.54],['德島',34.07,134.55],['高知',33.56,133.53],['鳴門',34.18,134.61],['祖谷',33.87,133.84]]
};
let el,svg,g,rt,pn,W=0,H=0,v=null,P0=[],cur=null,sel=-1,pick=()=>{},raf=0,ptr=new Map(),pinch=0,moved=0;
const NS='http://www.w3.org/2000/svg',e=(t,a,p)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);p&&p.append(n);return n;};
/* 海岸線只畫一次，之後移動和縮放 */
function base(){
  const d=GEO[cur.region].land.map(f=>{let s='';for(let i=0;i<f.length;i+=2)s+=(i?'L':'M')+mx(f[i]/1e4).toFixed(4)+' '+my(f[i+1]/1e4).toFixed(4);return s+'Z';}).join('');
  svg.innerHTML='';g=e('g',{},svg);e('path',{d,class:'land','vector-effect':'non-scaling-stroke','stroke-linejoin':'round'},g);
}
const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],shown=()=>{const e=sel>=0&&cur.ends&&cur.ends[sel];return sel<0?P0:P0.filter(p=>p.day===sel||p.id==='hotel'&&(!e||p.at===e.a.s||p.at===e.b.s));};
function draw(){
  raf=0;if(!v||!W)return;g.setAttribute('transform',`translate(${v.x} ${v.y}) scale(${v.k})`);const act=shown(),q=place(act,v);rt.innerHTML='';P0.forEach((p,i)=>pn.children[i].classList.toggle('dim',!act.includes(p)));
  for(let d=0;d<cur.n;d++){const L=sel<0||sel===d?track(q,d,cur.ends):[],off=(d%7-3)*2.4;if(!L.length)continue;let s=`M${L[0].x} ${L[0].y}`;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b.x-a.x,b.y-a.y)||1,bow=Math.min(22,l*.1)+off;s+=`Q${(a.x+b.x)/2-(b.y-a.y)/l*bow} ${(a.y+b.y)/2+(b.x-a.x)/l*bow} ${b.x} ${b.y}`;}
    e('path',{d:s,class:sel===d?'rt on':'rt'},rt);}
  const used=q.map(p=>[p.x-R,p.y-R,p.x+R,p.y+R]);if(cur.left)used.push([0,0,cur.left-6,cur.tall]);
  q.forEach((p,i)=>{const n=pn.children[P0.indexOf(act[i])];n.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;n.style.zIndex=Math.round(p.y+500);if(p.no){const b=n.firstChild;b.textContent=sel<0?Planner.kan(p.day+1):p.no;b.classList.toggle('l2',sel<0&&p.day>9);}const t=n.lastChild,w=n._w||(n._w=t.offsetWidth);
    let ok=null;for(const[x,y]of[[R+1,-10],[-R-1-w,-10],[-w/2,R],[-w/2,-R-20]]){const b=[p.x+x,p.y+y,p.x+x+w,p.y+y+20];if(b[0]<2||b[2]>W-2||b[1]<2||b[3]>H-BOT+6)continue;if(used.every((c,j)=>j===i||!hit(b,c))){ok=[x,y];used.push(b);break;}} // 名字放得下才顯示
    t.style.visibility=ok?'':'hidden';if(ok)t.style.transform=`translate(${ok[0]}px,${ok[1]}px)`;});
  for(const c of el._ct.children){const x=c._p[0]*v.k+v.x,y=c._p[1]*v.k+v.y,w=c._w||(c._w=c.offsetWidth),b=[x-w/2,y-11,x+w/2,y+11],ok=used.every(z=>!hit(b,z));c.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px)`;c.style.visibility=ok?'':'hidden';if(ok)used.push(b);}
}
const ask=()=>{if(!raf)raf=requestAnimationFrame(draw);},limit=n=>n.k<cur.k0*.7||n.k>cur.k0*40&&n.k>4500?v:n;
function home(d=-1){sel=d;v=fit(shown(),W,H,cur.left);const m=cur.k0*14;if(d>=0&&v.k>m)v=Object.assign(zoom(v,m/v.k,W/2,H/2),{box:v.box});ask();}
function size(){const r=el.getBoundingClientRect();if(!r.width||r.width===W&&r.height===H)return;W=r.width;H=r.height;if(cur){cur.k0=fit(P0,W,H,cur.left).k;home(sel);}}
function init(box,cb){
  el=box;pick=cb;svg=e('svg',{'aria-hidden':'true'},el);const ct=document.createElement('div');ct.className='cts';el.append(ct);el._ct=ct;rt=e('svg',{'aria-hidden':'true'},el);pn=document.createElement('div');pn.className='pns';el.append(pn);
  el.addEventListener('pointerdown',q=>{ptr.set(q.pointerId,[q.clientX,q.clientY]);pinch=0;if(ptr.size===1)moved=0;});
  addEventListener('pointermove',q=>{const p=ptr.get(q.pointerId);if(!p||!v)return;const dx=q.clientX-p[0],dy=q.clientY-p[1];p[0]=q.clientX;p[1]=q.clientY;moved+=Math.abs(dx)+Math.abs(dy);const r=el.getBoundingClientRect();
    if(ptr.size===1)v={k:v.k,x:v.x+dx,y:v.y+dy};else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),n={k:v.k,x:v.x+dx/2,y:v.y+dy/2};v=pinch?limit(zoom(n,d/pinch,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top)):n;pinch=d;}ask();});
  const up=q=>{ptr.delete(q.pointerId);pinch=0;};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  el.addEventListener('wheel',q=>{q.preventDefault();const r=el.getBoundingClientRect();v=limit(zoom(v,Math.exp(-q.deltaY*.0015),q.clientX-r.left,q.clientY-r.top));ask();},{passive:false});
  new ResizeObserver(size).observe(el);
}
/* 顯示一組標記；left、tall 是直排標題佔掉的寬高 */
function render(region,list,left=0,tall=0,E=null,n=0){
  cur={region,k0:1,left,tall,ends:E,n};P0=list;sel=-1;const c=el._ct;c.textContent='';for(const[n,la,lo]of CITY[region]){const s=document.createElement('span');s.className='ct';s.textContent=n;s._p=[mx(lo),my(la)];c.append(s);}
  pn.textContent='';for(const p of P0){const b=document.createElement('button');b.type='button';b.className='pin'+(p.id==='hotel'?' ho':p.eat?' eat':'');b.setAttribute('aria-label',p.eat?`第 ${p.day+1} 天要吃 ${p.n}`:p.no?`第 ${p.day+1} 天第 ${p.no} 站 ${p.n}`:p.n);b.innerHTML=`<b>${p.eat?'食':''}</b><span></span>`;b.lastChild.textContent=p.n.split(/與|（| 展/)[0];b.onclick=()=>{if(moved<8&&p.id!=='hotel')pick(p);};pn.append(b);}
  const q=el.getBoundingClientRect();W=q.width;H=q.height;base();if(!W)return;v=fit(P0,W,H,left);cur.k0=v.k;draw();
}
const show=(t,left,tall,more=[])=>render(Planner.geo(t.req),[...pins(t),...more],left,tall,ends(t),t.days.length);
return{CITY,ends,track,R,TOP,BOT,pins,place,zoom,fit,init,show,render,home,by(f){v=limit(zoom(v,f,W/2,H/2));ask();},sel:()=>sel,_draw:()=>draw()};
})();
if(typeof module!=='undefined')module.exports=Overview;
