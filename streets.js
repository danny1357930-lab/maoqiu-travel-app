'use strict';
/* 沙盤的真實位置與街道。
   arrange() 把經緯度照實際比例排進沙盤；load() 抓開放街圖（OpenStreetMap）的向量圖磚；paint() 用雜誌風的顏色重畫。
   圖磚來自 OpenFreeMap，免金鑰，畫面上一定要標示來源。抓不到（離線、claude.ai 版）就回傳 null，沙盤只畫海岸線。 */
const Streets=(()=>{
const S2=10,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),HOST='https://tiles.openfreemap.org/planet';
/* ---------- 位置：T 是真實的點，P 是模型站的地方（只有太近、模型會疊在一起時才往旁邊站） ---------- */
function arrange(nodes,minKm=1.1){
  const la=nodes.map(n=>n.lat),lo=nodes.map(n=>n.lon),lat0=(Math.min(...la)+Math.max(...la))/2,lon0=(Math.min(...lo)+Math.max(...lo))/2,kx=111.32*Math.cos(lat0*Math.PI/180),ky=110.95;
  const half=Math.max(minKm,Math.max((Math.max(...lo)-Math.min(...lo))*kx,(Math.max(...la)-Math.min(...la))*ky)/2),k=6.6/half,pr=(lat,lon)=>[(lon-lon0)*kx*k,-(lat-lat0)*ky*k];
  const T=nodes.map(n=>pr(n.lat,n.lon)),P=T.map(p=>p.slice()),wt=(i,j)=>((nodes[i].w||1)+(nodes[j].w||1))/2;let near=9;for(let i=0;i<T.length;i++)for(let j=0;j<i;j++)near=Math.min(near,Math.hypot(T[i][0]-T[j][0],T[i][1]-T[j][1])/wt(i,j));
  const big=lim(near/2.5,.6,nodes.length<=5?1.15:1);
  for(let it=0;it<200;it++){let mv=0;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){let dx=P[j][0]-P[i][0],dz=P[j][1]-P[i][1],d=Math.hypot(dx,dz);const need=2.5*big*wt(i,j);if(d>=need-1e-6)continue;if(d<.01){dx=Math.cos(i*2.4+j);dz=Math.sin(i*2.4+j);d=1;}const f=(need-Math.min(d,need))/2*.6;P[i][0]-=dx/d*f;P[i][1]-=dz/d*f;P[j][0]+=dx/d*f;P[j][1]+=dz/d*f;mv+=f;}
    for(const p of P){p[0]=lim(p[0],-8.6,8.6);p[1]=lim(p[1],-8.6,8.6);}if(mv<.01)break;}
  const ex=S2/(kx*k),ey=S2/(ky*k);return{T,P,pr,k,big,box:[lon0-ex,lat0-ey,lon0+ex,lat0+ey]};
}
/* ---------- 要抓哪幾塊圖磚：最多 3×3 塊，越小的範圍越細 ---------- */
const tx=(lon,z)=>(lon+180)/360*2**z,ty=(lat,z)=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**z;
function cover(b){for(let z=14;z>=0;z--){if(tx(b[2],z)-tx(b[0],z)>1.7||ty(b[1],z)-ty(b[3],z)>1.7)continue;const L=[];for(let x=Math.floor(tx(b[0],z));x<=Math.floor(tx(b[2],z));x++)for(let y=Math.floor(ty(b[3],z));y<=Math.floor(ty(b[1],z));y++)L.push({z,x,y});return L;}return[];}
/* ---------- 讀向量圖磚（Mapbox Vector Tile 格式） ---------- */
const USE=new Set(['water','waterway','landcover','park','transportation','place']),dec=new TextDecoder();
function fields(b,p,end,f){while(p<end){let t;[t,p]=vi(b,p);const w=t&7,n=t>>>3;if(w===0){let v;[v,p]=vi(b,p);f(n,v);}else if(w===2){let l;[l,p]=vi(b,p);if(p+l>end)throw Error('圖磚壞了');f(n,p,p+l);p+=l;}else if(w===5){f(n,p);p+=4;}else if(w===1){f(n,p);p+=8;}else throw Error('圖磚壞了');}}
function vi(b,p){let v=0,m=1,c;do{if(p>=b.length||m>2**63)throw Error('圖磚壞了');c=b[p++];v+=(c&127)*m;m*=128;}while(c&128);return[v,p];}
function decode(buf,use=USE){
  const b=new Uint8Array(buf),out={};
  fields(b,0,b.length,(n,s,e)=>{if(n!==3)return;let name='',ext=4096;const F=[],K=[],V=[];
    fields(b,s,e,(n,a,z)=>{if(n===1)name=dec.decode(b.subarray(a,z));else if(n===5)ext=a;else if(n===2)F.push([a,z]);else if(n===3)K.push([a,z]);else if(n===4)V.push([a,z]);});
    if(!use.has(name))return;const keys=K.map(([a,z])=>dec.decode(b.subarray(a,z))),vals=V.map(([a,z])=>{let v=null;fields(b,a,z,(n,x,y)=>{if(n===1)v=dec.decode(b.subarray(x,y));else if(n>=4&&n<=7)v=x;});return v;});
    out[name]={ext,f:F.map(([a,z])=>{const o={t:0,p:{},g:[]};fields(b,a,z,(n,x,y)=>{if(n===3)o.t=x;else if(n===2){while(x<y){let i,j;[i,x]=vi(b,x);[j,x]=vi(b,x);o.p[keys[i]]=vals[j];}}
      else if(n===4){let cx=0,cy=0,r=null;while(x<y){let c;[c,x]=vi(b,x);const id=c&7,k=c>>>3;if(id===7){if(r&&r.length)r.push(r[0],r[1]);continue;}for(let i=0;i<k;i++){let u,v;[u,x]=vi(b,x);[v,x]=vi(b,x);cx+=u%2?-(u+1)/2:u/2;cy+=v%2?-(v+1)/2:v/2;if(id===1)o.g.push(r=[]);r.push(cx,cy);}}}});return o;})};});
  return out;
}
/* ---------- 下載 ---------- */
const mem=new Map();let tpl=null,bad=0;
const get=(u,how)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);return fetch(u,{signal:c.signal}).then(r=>{if(!r.ok)throw Error(r.status);return r[how]();}).finally(()=>clearTimeout(t));};
const source=async()=>{const u=(await get(HOST,'json')).tiles[0];if(!u.startsWith('https://tiles.openfreemap.org/'))throw Error('網址不對');return u;};
async function load(b){
  if(Date.now()<bad)return null;const L=cover(b);
  try{if(!tpl)tpl=await source();
    return await Promise.all(L.map(async t=>{const k=`${t.z}/${t.x}/${t.y}`;if(!mem.has(k)){const d=decode(await get(tpl.replace('{z}',t.z).replace('{x}',t.x).replace('{y}',t.y),'arrayBuffer'));if(mem.size>40)mem.delete(mem.keys().next().value);mem.set(k,d);}return Object.assign({d:mem.get(k)},t);}));
  }catch(e){bad=Date.now()+60000;return null;}
}
/* 某個點周圍的店家：2r+1 塊見方的 14 級圖磚（一塊約 2 公里）。抓不到就回傳 null */
const POI=new Set(['poi']),pm=new Map();
async function pois(la,lo,r=1){
  try{if(!tpl)tpl=await source();const X=Math.floor(tx(lo,14)),Y=Math.floor(ty(la,14)),J=[];for(let x=X-r;x<=X+r;x++)for(let y=Y-r;y<=Y+r;y++)J.push([x,y]);
    return(await Promise.all(J.map(([x,y])=>{const k=x+'/'+y;if(!pm.has(k)){if(pm.size>60)pm.delete(pm.keys().next().value);const q=get(tpl.replace('{z}',14).replace('{x}',x).replace('{y}',y),'arrayBuffer').then(b=>{const L=decode(b,POI).poi;return L?L.f.filter(o=>o.g[0]).map(o=>({n:o.p['name:ja']||o.p.name||'',en:o.p['name:latin']||'',c:o.p.class||'',s:o.p.subclass||'',la:Math.atan(Math.sinh(Math.PI*(1-2*(y+o.g[0][1]/L.ext)/2**14)))*180/Math.PI,lo:(x+o.g[0][0]/L.ext)/2**14*360-180})):[];});pm.set(k,q);q.catch(()=>pm.delete(k));}return pm.get(k);}))).flat();
  }catch(e){return null;}
}
const ready=b=>{const L=cover(b).map(t=>Object.assign({d:mem.get(`${t.z}/${t.x}/${t.y}`)},t));return L.length&&L.every(t=>t.d)?L:null;};
/* ---------- 畫 ---------- */
const ROAD={motorway:[.12,5],trunk:[.11,4],primary:[.095,3],secondary:[.075,2],tertiary:[.055,1],minor:[.032,0],busway:[.032,0]};
const each=(tiles,layer,size,pr,f)=>{for(const t of tiles){const L=t.d[layer];if(!L)continue;const n=2**t.z,s=size/(2*S2),px=(x,y)=>{const q=pr(Math.atan(Math.sinh(Math.PI*(1-2*(t.y+y/L.ext)/n)))*180/Math.PI,(t.x+x/L.ext)/n*360-180);return[(q[0]+S2)*s,(q[1]+S2)*s];};for(const o of L.f)f(o,px);}};
const trace=(c,o,px)=>{c.beginPath();for(const r of o.g){for(let i=0;i<r.length;i+=2){const q=px(r[i],r[i+1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);}}};
/* C：顏色。mask＝true 時改畫判斷用的底圖：紅＝不能蓋房子，綠＝可以種樹 */
function paint(c,size,tiles,pr,k,C,mask){
  const u=size/(2*S2),w=lim(Math.sqrt(k/2.2),.55,1.25),G=(layer,ok,col)=>{c.fillStyle=mask?'#0f0':col;each(tiles,layer,size,pr,(o,px)=>{if(o.t===3&&ok(o.p)){trace(c,o,px);c.fill('evenodd');}});};
  c.lineJoin=c.lineCap='round';G('landcover',p=>p.class==='wood'||p.class==='grass',C.wood);G('park',()=>k>.5,C.park);
  c.fillStyle=mask?'#f00':C.sea;each(tiles,'water',size,pr,(o,px)=>{if(o.t===3&&o.p.brunnel!=='tunnel'){trace(c,o,px);c.fill('evenodd');}});
  c.strokeStyle=mask?'#f00':C.sea;each(tiles,'waterway',size,pr,(o,px)=>{if(o.t===2&&o.p.brunnel!=='tunnel'){c.lineWidth=(o.p.class==='river'?.09:.035)*w*u;trace(c,o,px);c.stroke();}});
  const R=[],T=[];each(tiles,'transportation',size,pr,(o,px)=>{if(o.t!==2||o.p.brunnel==='tunnel')return;if(ROAD[o.p.class])R.push([ROAD[o.p.class],o,px]);else if(o.p.class==='rail'&&!o.p.service)T.push([o,px]);});
  R.sort((a,b)=>a[0][1]-b[0][1]);
  if(mask){c.strokeStyle='#f00';for(const[[wd,r],o,px]of R)if(r){c.lineWidth=(wd*w+.22)*u;trace(c,o,px);c.stroke();}return;}
  c.strokeStyle=C.edge;for(const[[wd,r],o,px]of R)if(r){c.lineWidth=wd*w*u+Math.max(2,u*.02);trace(c,o,px);c.stroke();}
  for(const[[wd,r],o,px]of R){c.strokeStyle=r>=4?C.fast:C.road;c.lineWidth=wd*w*u;trace(c,o,px);c.stroke();}
  for(const[o,px]of T){trace(c,o,px);c.setLineDash([]);c.strokeStyle=C.rail;c.lineWidth=.045*w*u;c.stroke();c.strokeStyle='#ffffff';c.lineCap='butt';c.lineWidth=.022*w*u;c.setLineDash([.11*u,.11*u]);c.stroke();}c.setLineDash([]);
}
/* 地名：挑重要的，不和景點或彼此重疊。回傳 [{n,x,z,s}]，單位是沙盤座標 */
const RANK={city:0,town:1,suburb:2,village:3,quarter:3,island:3,neighbourhood:4};
function names(tiles,pr,avoid,max=9,ok=()=>true){
  const L=[],seen=new Set();each(tiles,'place',2*S2,pr,(o,px)=>{const n=o.p['name:ja']||o.p.name;if(o.t!==1||!n||n.length>7||!(o.p.class in RANK))return;const q=px(o.g[0][0],o.g[0][1]);L.push({n,x:q[0]-S2,z:q[1]-S2,s:RANK[o.p.class],r:+o.p.rank||99});});
  const out=[];for(const a of L.sort((a,b)=>a.s-b.s||a.r-b.r)){const hw=a.n.length*.33;if(out.length>=max||seen.has(a.n)||Math.abs(a.x)+hw>9.6||Math.abs(a.z)>9.5||avoid.some(p=>Math.abs(p[0]-a.x)<hw+p[2]&&Math.abs(p[1]-a.z)<.35+p[2])||out.some(b=>Math.abs(b.x-a.x)<hw+b.n.length*.27+.8&&Math.abs(b.z-a.z)<1.3)||![-1,-.5,0,.5,1].every(t=>ok(a.x+t*hw,a.z-.35)&&ok(a.x+t*hw,a.z+.35)))continue;seen.add(a.n);out.push(a);}
  return out;
}
return{S2,arrange,cover,decode,load,pois,ready,paint,names};
})();
if(typeof module!=='undefined')module.exports=Streets;
