'use strict';
/* 立體沙盤：真實位置（北方朝上）、海岸線和街道＋景點模型＋沿路線跑的小車。位置和街道由 Streets 算。
   show() 換一座沙盤；play() 播放一天；onStep(k) 通知介面目前走到第幾站。 */
const PEAKS={ // 緯度, 經度, 半徑公里, 名稱（Fuji 另有造型）
  tokyo:[[35.3606,138.7274,13,'fuji'],[35.233,139.021,6],[35.474,139.163,9],[35.625,139.243,5],[35.48,138.86,6],[35.86,138.94,10],[35.33,139.55,2],[36.765,139.491,6,'fuji'],[36.406,138.523,8,'fuji'],[36.80,139.38,8],[34.903,139.094,1.2],[34.86,139.0,7],[36.62,139.42,7]],
  kansai:[[34.778,135.264,6],[35.066,135.834,4],[34.678,135.679,4],[35.06,135.634,5],[34.985,135.81,2],[34.692,135.862,2],[35.09,135.72,4],[34.5,135.67,5],[34.9,135.2,5],[34.94,135.55,5],[33.85,135.9,10],[33.75,135.65,8],[34.17,135.9,9]],
  hokkaido:[[43.022,141.31,2.5],[43.076,141.194,5],[42.827,140.811,9,'fuji'],[43.6635,142.854,12],[43.418,142.686,8],[42.69,141.376,6],[42.543,140.839,3],[42.93,141.15,6],[43.15,140.95,4],[43.05,141.02,6],[42.0633,140.6772,7,'fuji'],[41.759,140.704,1.6],[43.387,144.009,6,'fuji'],[43.453,144.16,5],[43.572,144.561,4],[43.22,142.75,9],[42.543,140.839,2.5]],
  fukuoka:[[33.54,130.58,4],[33.436,130.369,6],[33.282,131.390,5],[33.287,131.43,4],[32.884,131.104,11],[33.476,130.926,7],[33.846,130.797,3],[33.62,130.24,2.5],[32.95,130.65,5],[31.585,130.657,5],[31.934,130.861,9],[31.18,130.528,3,'fuji'],[32.761,130.299,7],[32.98,130.08,6],[31.47,130.4,4],[32.7,131.35,8],[31.75,131.3,7],[32.15,131.2,9]],
  okinawa:[[26.64,127.93,4],[26.45,127.84,3],[26.717,128.219,6],[26.55,127.96,3],[26.19,127.78,1.5],[24.428,124.183,3],[24.35,123.8,6]],
  tohoku:[[39.8527,141.001,8],[40.659,140.877,8],[40.6556,140.3031,7,'fuji'],[39.7611,140.7994,7],[39.5586,141.4886,8],[38.9608,140.7883,8],[38.1438,140.44,8],[38.4088,140.7119,5],[40.92,140.62,3]],
  chubu:[[36.155,136.771,10],[36.576,137.62,9],[36.289,137.648,8],[35.893,137.48,9],[36.106,137.554,7],[35.79,137.80,8],[35.02,136.418,6],[35.418,136.406,5],[36.22,137.02,6],[35.95,136.62,8],[34.41,136.78,4],[36.52,136.76,5],[36.62,138.05,8],[36.73,138.52,8],[36.226,138.107,6],[36.6,137.75,9]],
  sanin:[[35.3711,133.5461,9,'fuji'],[35.35,134.0,8],[35.4,134.4,8],[35.2,133.2,8],[35.43,132.75,4],[35.55,132.9,5],[35.12,132.62,5]],
  setouchi:[[33.768,133.115,10],[33.854,134.094,10],[34.273,133.845,1.6,'fuji'],[34.28,132.32,2.5],[33.68,132.9,7],[34.52,134.29,3.5],[34.48,132.62,5],[34.55,133.0,6],[34.72,133.6,6],[34.15,133.95,6],[34.52,132.3,6],[33.87,133.9,8],[33.75,133.55,8]]
};
const Sandbox=(()=>{
let R,S,cam,cv,box,W=0,H=0,sun,hemi,world=null,cur=null,veh={},pet=null,petK='',T=0,last=0,raf=0,on=true,tagEl,onStep=()=>{},onTime=()=>{},ok=false;
const S2=10,LAND=.34,view={yaw:0,pit:1.13,dist:24,tx:0,tz:0,ty:0},goal={...view};let drag=null,ptr=new Map(),pinch=0,playing=false,seg=0,segT=0,follow=false,touched=0;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- 幾何 ---------- */
const rng=s=>()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return((s^s>>>14)>>>0)/4294967296;};
function clip(poly){ // 裁進正方形沙盤
  let p=poly;for(const[ax,sg]of[[0,1],[0,-1],[1,1],[1,-1]]){const q=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ia=a[ax]*sg<=S2,ib=b[ax]*sg<=S2;
    if(ia)q.push(a);if(ia!==ib){const t=(S2*sg-a[ax])/(b[ax]-a[ax]);q.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}p=q;if(!p.length)break;}return p;
}
const inside=(x,y,ps)=>{for(const p of ps){let c=false;for(let i=0,k=p.length-1;i<p.length;k=i++)if((p[i][1]>y)!==(p[k][1]>y)&&x<(p[k][0]-p[i][0])*(y-p[i][1])/(p[k][1]-p[i][1])+p[i][0])c=!c;if(c)return true;}return false;};
const season=d=>{const m=+d.slice(5,7);return m===12||m<=2?'winter':m<=5?'spring':m<=8?'summer':'autumn';};
function pal(region,d){const s=season(d),m=+d.slice(5,7),md=d.slice(5),snow=region==='hokkaido'&&(m===12||m<=3)||region==='tohoku'&&(m===12||m<=2),sea=region==='okinawa'?['#b9d0d2','#d5e4e3']:['#b4c7ce','#d3e0e3'];
  if(snow)return{land:'#eef0ef',land2:'#dde2e4',edge:'#b3b2ac',tree:['#dfeaf5'],hill:['#b5bfc4','#ffffff'],sea,snow:1};
  const hana=region==='okinawa'?m===1:region==='hokkaido'?m===5:region==='tohoku'?md>='04-08'&&md<='05-05':md>='03-20'&&md<='04-15',koyo=region!=='okinawa'&&(region==='hokkaido'?m===10:region==='tohoku'?md>='10-10'&&md<='11-20':m===11||md>='12-01'&&md<='12-08'),dry=(s==='winter'||s==='autumn')&&region!=='okinawa';
  return{land:dry?'#e6e2cf':'#dfe5d1',land2:dry?'#d9d3ba':'#cfd9bd',edge:'#c2b59f',tree:hana?['#e6bcc2','#efd2d4','#93ab80']:koyo?['#c0684a','#d3a05a','#a84f3a']:['#8fa883','#a6ba95','#7a9774'],hill:koyo?['#a3a87e','#cf9468']:['#9db18f','#bccba9'],sea,snow:0};
}
function hillG(r,h,c,snow,fuji){const pts=fuji?[[0,1],[.13,.97],[.2,.8],[.36,.5],[.6,.22],[1,0]]:[[0,1],[.22,.95],[.45,.76],[.7,.42],[.9,.12],[1,0]],g=new THREE.LatheGeometry(pts.slice().reverse().map(p=>new THREE.Vector2(Math.max(.001,p[0])*r,p[1]*h)),fuji?22:14);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i)/h,w=1+Math.sin(a*3+r)*.07*(1-y)+Math.sin(a*5)*.04;p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w);}g.computeVertexNormals();
  return paint(g,(x,y,z)=>{const a=Math.atan2(z,x),t=y/h;return fuji?(t>.62+Math.sin(a*7)*.07?'#ffffff':t>.25?'#93a3b4':'#9db18f'):snow&&t>.35?'#ffffff':t>.55+Math.sin(a*4)*.08?c[1]:c[0];});}
/* ---------- 建一座沙盤 ---------- */
function dispose(o){o.traverse(m=>{if(m.geometry)m.geometry.dispose();const a=m.material;if(a&&a.userData&&a.userData.own){if(a.map)a.map.dispose();a.dispose();}});}
/* 住宿、照順序的景點和餐廳、終點、還沒排進路線的店 */
const all=o=>[o.hotel,...o.stops,...(o.end?[o.end]:[]),...(o.extra||[])];
function build(o,tiles){
  if(world){S.remove(world.g);dispose(world.g);}
  const g=new THREE.Group(),G=GEO[o.region],P=pal(o.region,o.date),nodes=all(o),endI=o.stops.length+1,{P:pos,T:real,pr,k,big,box:bnd}=Streets.arrange(nodes,o.wide),away=i=>Math.hypot(pos[i][0]-real[i][0],pos[i][1]-real[i][1])>.3*big,rd=rng(nodes.reduce((n,s)=>n+s.lat*1e4+s.lon*1e3|0,7));
  const polys=[];for(const f of G.land){const q=[];for(let i=0;i<f.length;i+=2)q.push(pr(f[i+1]/1e4,f[i]/1e4));if(!q.some(p=>Math.abs(p[0])<14&&Math.abs(p[1])<14)&&q.length<40)continue;const c=clip(q);if(c.length>2)polys.push(c);}
  // 同一張畫布畫海面與地面
  const PX=1024,m2=v=>(v+S2)/(2*S2)*PX,tex=fn=>{const t=canvasTex(PX,PX,fn);return t;},trace=(c,p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(m2(q[0]),m2(q[1])):c.moveTo(m2(q[0]),m2(q[1])));c.closePath();};
  const seaT=tex((c,w,h)=>{c.fillStyle=P.sea[0];c.fillRect(0,0,w,h);c.lineJoin='round';for(const[lw,col]of[[150,P.sea[1]+'55'],[90,P.sea[1]+'99'],[46,'#e9f0f1'],[22,'#ffffff']]){c.lineWidth=lw;c.strokeStyle=col;for(const p of polys){trace(c,p);c.stroke();}}
    c.strokeStyle='#ffffff55';c.lineWidth=4;c.lineCap='round';for(let i=0;i<70;i++){const x=rd()*w,y=rd()*h,l=10+rd()*16;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y-7,x+l,y);c.quadraticCurveTo(x+l*1.5,y+7,x+l*2,y);c.stroke();}});
  let mask=null;if(tiles){const mc=document.createElement('canvas');mc.width=mc.height=512;const x=mc.getContext('2d',{willReadFrequently:true});Streets.paint(x,512,tiles,pr,k,{},true);mask=x.getImageData(0,0,512,512).data;}
  const on=(x,z,ch)=>{const i=(Math.floor((z+S2)/(2*S2)*512)*512+Math.floor((x+S2)/(2*S2)*512))*4;return mask&&mask[i+ch]>90;};
  const landT=tiles?canvasTex(2048,2048,(c,w)=>{c.fillStyle=P.land;c.fillRect(0,0,w,w);c.fillStyle='rgba(60,80,95,.13)';c.fillRect(0,0,w,w);Streets.paint(c,w,tiles,pr,k,{wood:P.snow?'#cdd6d3':'#b9c8a4',park:P.snow?'#cdd6d3':'#b9c8a4',sea:P.sea[0],edge:P.snow?'#9da3a6':'#a89f8a',road:'#ffffff',fast:'#ecd0a4',rail:'#5c5a55'});
    c.font=`600 ${Math.round(w*.03)}px "Noto Serif TC",serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';for(const a of Streets.names(tiles,pr,[...pos.map(p=>[p[0],p[1],1.35*big]),...real.map(p=>[p[0],p[1],.3]),...(PEAKS[o.region]||Object.values(PEAKS).flat()).map(([la,lo,rk])=>[...pr(la,lo),clamp(rk*k,.75,3)])],9,(x,z)=>inside(x,z,polys))){const x=(a.x+S2)/(2*S2)*w,y=(a.z+S2)/(2*S2)*w;c.strokeStyle='#ffffffd9';c.lineWidth=w*.007;c.strokeText(a.n,x,y);c.fillStyle='#45413a';c.fillText(a.n,x,y);}
    c.strokeStyle='#6b675f';c.lineWidth=7;for(const p of polys){c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo']((q[0]+S2)/(2*S2)*w,(q[1]+S2)/(2*S2)*w));c.closePath();c.stroke();}}):tex((c,w,h)=>{c.fillStyle=P.land;c.fillRect(0,0,w,h);for(let i=0;i<90;i++){c.fillStyle=P.land2+'66';c.beginPath();c.ellipse(rd()*w,rd()*h,20+rd()*60,14+rd()*34,rd()*3,0,7);c.fill();}
    c.fillStyle=P.land2;for(let y=0;y<h;y+=16)for(let x=(y/16%2)*8;x<w;x+=16){const d=Math.min(...pos.map(p=>Math.hypot(m2(p[0])-x,m2(p[1])-y)));const r=clamp((d-120)/90,0,3.2);if(r>.4){c.beginPath();c.arc(x,y,r,0,7);c.fill();}}
    c.lineJoin='round';c.strokeStyle='#6b675f';c.lineWidth=5;for(const p of polys){trace(c,p);c.stroke();}});
  const own=m=>{m.userData.own=1;return m;};
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(S2*2,S2*2),own(tmat({map:seaT})));sea.rotation.x=-Math.PI/2;sea.position.y=.02;sea.receiveShadow=true;g.add(sea);
  const lm=[own(tmat({map:landT})),own(tmat({color:P.edge}))];
  for(const p of polys){const sh=new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],-q[1]))),e=new THREE.ExtrudeGeometry(sh,{depth:LAND,bevelEnabled:false}),u=e.attributes.uv,v=e.attributes.position;for(let i=0;i<v.count;i++)u.setXY(i,(v.getX(i)+S2)/(2*S2),(v.getY(i)+S2)/(2*S2));e.rotateX(-Math.PI/2);const m=new THREE.Mesh(e,lm);m.receiveShadow=true;m.castShadow=false;g.add(m);}
  // 底座：深藍金線
  const base=new THREE.Mesh(merge(flatG([bx(21.4,.9,21.4,0,-1.0,0,'#efece4'),bx(21.7,.16,21.7,0,-.42,0,'#d8d2c4'),...[[0,1],[0,-1],[1,0],[-1,0]].map(([a,b])=>bx(a?.5:21.4,.42,a?21.4:.5,a*10.45,-.18,b*10.45,'#f7f5ef'))])),modelMat());base.receiveShadow=true;const bg=new THREE.Group();bg.add(base);g.add(inkify(bg));
  // 路線
  const dots=pos.concat(real),far=(x,z,d,l=dots)=>l.every(p=>Math.hypot(p[0]-x,p[1]-z)>d),legs=[],order=[...o.stops.map((_,i)=>i+1)],seq=(o.stops.length||o.end)&&o.route!==false?[0,...order,o.end?endI:0]:[];
  for(let i=0;i+1<seq.length;i++){const ia=seq[i],ib=seq[i+1],a=real[ia],b=real[ib],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,bow=clamp(d*.1,.15,.8)*(i===seq.length-2&&o.stops.length===1?-1:1),ra=away(ia)?.1:Math.min(1.12*big*(nodes[ia].w||1),d*.36),rb=away(ib)?.1:Math.min(1.12*big*(nodes[ib].w||1),d*.36);
    const A=V3(a[0]+ux*ra,LAND+.1,a[1]+uz*ra),B=V3(b[0]-ux*rb,LAND+.1,b[1]-uz*rb),M=V3((a[0]+b[0])/2-uz*bow,LAND+.1,(a[1]+b[1])/2+ux*bow),c=new THREE.QuadraticBezierCurve3(A,M,B),wet=[.3,.5,.7].some(t=>{const q=c.getPoint(t);return!inside(q.x,q.z,polys);});if(wet&&d>3.4)c.v1.y+=1.1;
    const by=(o.legs[i]||{}).by||'transit',col={walk:'#b9301a',transit:'#b9301a',car:'#b9301a'}[by],grp=new THREE.Group();
    if(by==='walk'){const n=Math.max(3,Math.round(c.getLength()/.36)),L=[];for(let j=0;j<=n;j++){const q=c.getPoint(j/n);L.push(sp(.1,q.x,q.y+.02,q.z,'#b9301a',1,.6,1));}const m=new THREE.Mesh(merge(flatG(L)),modelMat());grp.add(m);}
    else{const m=new THREE.Mesh(paint(new THREE.TubeGeometry(c,28,.085,7),col),modelMat());m.castShadow=true;grp.add(m);const n=Math.max(1,Math.round(c.getLength()/1.5)),L=[];for(let j=1;j<=n;j++){const t=j/(n+1),q=c.getPoint(t),w=c.getTangent(t);const cone=new THREE.ConeGeometry(.2,.4,4);cone.rotateX(Math.PI/2);cone.lookAt(w);cone.translate(q.x,q.y+.06,q.z);L.push(paint(cone,'#ffffff'));}grp.add(new THREE.Mesh(merge(flatG(L)),modelMat()));}
    inkify(grp);g.add(grp);legs.push({c,by,len:c.getLength(),dur:clamp(c.getLength()/2.6,1.3,3.4),a:seq[i],b:seq[i+1]});}
  const onRoute=(x,z,d)=>legs.some(l=>{for(let t=0;t<=1;t+=.125){const q=l.c.getPoint(t);if(Math.hypot(q.x-x,q.z-z)<d)return true;}return false;});
  // 景點
  nodes.forEach((n,i)=>{const h=new THREE.Group(),pd=new THREE.Mesh(merge(flatG([cy(1.22,1.3,.2,0,0,0,'#d8d2c4',28),cy(1.14,1.14,.06,0,.19,0,i&&n!==o.end?'#fbf9f4':'#8b867b',28)])),modelMat());pd.receiveShadow=true;const pg=new THREE.Group();pg.add(pd);h.add(inkify(pg));const m=buildModel(i?n.type:n.type||'hotel');m.position.y=.24;m.scale.setScalar(.95);m.rotation.y=-.15;h.add(m);h.position.set(pos[i][0],LAND-.04,pos[i][1]);h.userData.m=m;h.scale.setScalar(big*(n.w||1));g.add(h);n._g=h;});
  // 模型站旁邊時，用紅點和細線標出真正的位置
  {const L=[];nodes.forEach((n,i)=>{if(!away(i))return;const[a,b]=[real[i],pos[i]],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),q=bx(d,.05,.07,0,0,0,'#1d1d1b');q.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.atan2(dz,dx)).setPosition((a[0]+b[0])/2,LAND+.06,(a[1]+b[1])/2));L.push(q,cy(.2,.2,.08,a[0],LAND+.02,a[1],'#ffffff',20),cy(.14,.14,.12,a[0],LAND+.03,a[1],'#b9301a',20));});if(L.length)g.add(new THREE.Mesh(merge(flatG(L)),modelMat()));}
  // 山
  const HL=[];for(const[la,lo,rk,kind]of PEAKS[o.region]||Object.values(PEAKS).flat()){const[x,z]=pr(la,lo),r=clamp(rk*k,.75,3);if(Math.abs(x)>9.2-r*.6||Math.abs(z)>9.2-r*.6||!inside(x,z,polys)||!far(x,z,r*.75+1.15)||onRoute(x,z,r*.7))continue;HL.push([x,z,r,kind]);}
  if(HL.length){const L=HL.map(([x,z,r,kind])=>{const q=hillG(r,kind?r*1.05:r*(.62+rd()*.3),P.hill,P.snow,kind);q.applyMatrix4(new THREE.Matrix4().makeTranslation(x,LAND-.02,z));return q;}),m=new THREE.Mesh(merge(flatG(L)),modelMat());m.castShadow=m.receiveShadow=true;const q=new THREE.Group();q.add(m);g.add(inkify(q));}
  // 房子與樹：大量複製的物件，墨線另外疊一層放大的黑殼
  const free=(x,z,d)=>!on(x,z,0)&&Math.abs(x)<9.7&&Math.abs(z)<9.7&&far(x,z,1.42*big)&&!(o.hero&&Math.hypot(x,z-6.1)<2.3)&&!onRoute(x,z,d)&&far(x,z,1.1,HL.map(h=>h).filter(()=>false))&&HL.every(h=>Math.hypot(h[0]-x,h[1]-z)>h[2]*.95)&&inside(x,z,polys)&&inside(x+.25,z,polys)&&inside(x-.25,z,polys)&&inside(x,z+.25,polys)&&inside(x,z-.25,polys);
  const HS=[],TS=[];for(let i=0;i<1600&&HS.length<(k>.5?120:70);i++){const p=pos[Math.floor(rd()*pos.length)],a=rd()*6.283,r=1.45*big+rd()*(k>.5?1:rd())*(k>.5?4.2:2.6),x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r;if(free(x,z,.42)&&!on(x,z,1)&&far(x,z,.42,HS))HS.push([x,z,(tiles?.15:.24)+rd()*.1,rd()]);}
  for(let i=0;i<900&&TS.length<(tiles?80:110);i++){const x=(rd()*2-1)*9.7,z=(rd()*2-1)*9.7;if((!tiles||on(x,z,1)||rd()<.04)&&free(x,z,.3)&&far(x,z,.32,HS)&&far(x,z,.3,TS))TS.push([x,z,(P.snow?.8:tiles?.4:.55)+rd()*.45,rd()]);}
  const inst=(geo,L,cols,sc)=>{if(!L.length)return;const m=new THREE.InstancedMesh(geo,modelMat(),L.length),b=new THREE.InstancedMesh(geo,hullM[0],L.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();L.forEach((h,i)=>{q.setFromAxisAngle(V3(0,1,0),h[3]*6.283);const s=sc(h);M.compose(V3(h[0],LAND-.02,h[1]),q,s);m.setMatrixAt(i,M);b.setMatrixAt(i,M);if(cols)m.setColorAt(i,c.set(cols[Math.floor(h[3]*97)%cols.length]));});m.castShadow=m.receiveShadow=true;g.add(m,b);};
  inst(merge(flatG([bx(1,1,1,0,0,0,'#ffffff')])),HS,['#fbf8f1','#f3ede0','#eceeee','#f2e8e2'],h=>V3(h[2],h[2]*(.8+h[3]*1.5),h[2]));
  inst(merge(flatG([rf(1.35,1.35,.5,0,1,0,'#ffffff',.15)])),HS,P.snow?['#ffffff','#d5d8d9']:['#cfc7b8','#bdb7ab','#ddd5c6','#c8b7a6'],h=>V3(h[2],h[2]*(.8+h[3]*1.5),h[2]));
  const conif=P.snow;inst(merge(flatG(conif?[cy(.05,.06,.2,0,0,0,'#6a4a30',7),co(.27,.42,0,.14,0,'#8fa89a',8),co(.2,.36,0,.4,0,'#ffffff',8)]:[cy(.05,.06,.2,0,0,0,'#a5713f',7),sp(.25,0,.4,0,'#ffffff',1,1.05,1)])),TS,conif?['#ffffff']:P.tree,h=>V3(h[2],h[2]*(.85+h[3]*.35),h[2]));
  if(o.hero){const m=new THREE.Mesh(merge(flatG([cy(1.75,1.9,.5,0,-.2,0,'#1b2136',6),cy(1.8,1.8,.1,0,.26,0,'#ffc83a',6),cy(1.55,1.55,.1,0,.32,0,'#d8262e',6)])),modelMat()),q=new THREE.Group();m.receiveShadow=true;q.add(m);inkify(q);q.position.set(0,LAND-.2,6.1);g.add(q);}
  // 船和雲
  for(let i=0,n=0;i<60&&n<3;i++){const x=(rd()*2-1)*8.8,z=(rd()*2-1)*8.8;if([0,1,2,3,4,5].every(j=>!inside(x+Math.cos(j)*.9,z+Math.sin(j)*.9,polys))&&far(x,z,1.9)){const m=new THREE.Mesh(merge(flatG(boatG(0,0,1.5))),modelMat()),q=new THREE.Group();q.add(m);inkify(q);q.position.set(x,0,z);q.rotation.y=rd()*6;q.userData.bob=rd()*6;g.add(q);n++;}}
  const clouds=[];for(let i=0;i<4;i++){const m=new THREE.Mesh(merge(flatG([sp(.6,0,0,0,'#ffffff',1.2,.6,.8),sp(.45,.6,-.05,.05,'#ffffff',1,.6,.8),sp(.42,-.62,-.06,0,'#ffffff',1,.55,.8),sp(.38,.1,.25,0,'#ffffff',1,.8,.8)])),modelMat()),q=new THREE.Group();q.add(m);inkify(q);const a=i*1.57+.6;q.userData.a=a;q.userData.r=13.5;q.position.set(Math.cos(a)*13.5,1.6+i%2,Math.sin(a)*13.5);g.add(q);clouds.push(q);}
  S.add(g);world={g,nodes,pos,real,legs,clouds,o,big,bnd,map:!!tiles};
  for(const v of Object.values(veh))g.add(v);if(pet)g.add(pet.root);
  tags();if(dirEl)dirEl.classList.toggle('src',!!tiles);
}
/* ---------- 導遊 ---------- */
const LODp=.6;
function setPet(key){if(key===petK&&pet)return;if(pet){pet.root.parent&&pet.root.parent.remove(pet.root);dispose(pet.root);}petK=CHARS[key]?key:'li';LOD=LODp;pet=buildChar(CHARS[petK],RACKET0,SHOE0);LOD=1;pet.racket.visible=false;pet.setMood('normal');if(world)world.g.add(pet.root);}
const moodP=(m,k)=>{if(m.md!==k){m.md=k;m.setMood(k);}};
function posePet(m,{run=0,mv=0,wave=1,sit=0,smile=0}){ // 站、走、坐、揮手
  const D=DIM,w=m.w,hy=D.HIP+(mv?Math.abs(Math.sin(run))*.05:0)-(sit?.16:0),br=Math.sin(T*2.6)*.012;m.body.scale.set(1-br,1+br,1-br);m.body.position.y=0;m.hips.position.set(0,hy+.01,0);m.torso.position.set(0,hy+.05,0);m.torso.rotation.set(mv*.14,Math.sin(T*1.6)*.05*(1-mv),0);m.torso.updateMatrix();
  for(const[e,l]of[[-1,m.lR],[1,m.lL]]){const ph=run+(e>0?Math.PI:0),b=sit?V3(e*.12*w,hy-.14,.3):V3(e*.13*w*(1-.3*mv),.074+Math.max(0,-Math.sin(ph))*mv*.17,(e<0?-.01:.03)*(1-mv)+Math.cos(ph)*.24*mv);ik(V3(e*.1*w,hy-.03,0),b,D.TH,D.SH,V3(e*.35,0,1),l.t,l.s);l.f.position.copy(b);l.f.rotation.set(mv*Math.max(0,-Math.sin(ph))*.6,e*(1-mv)*.25,0);}
  for(const[e,a]of[[-1,m.aR],[1,m.aL]]){const s=V3(e*D.SX*w,D.SY,0).applyMatrix4(m.torso.matrix),up=e>0&&wave,h=s.clone().add(up?V3(.17+Math.sin(T*7)*.09,.3,.1):sit?V3(e*-.04,-.16,.32):mv?V3(e*.07,-.24,Math.sin(run+(e>0?0:Math.PI))*.2+.08):V3(e*.17,-.27,.12));ik(s,h,D.UA,D.FA+.035,V3(e*.9,-.5,-.4),a.u,a.f);}
  m.head.rotation.set(Math.sin(T*1.3)*.03,Math.sin(T*.8)*.12*(1-mv),Math.sin(T*1.6)*.05);if(m.cape)m.cape.rotation.set(.06+mv*.6+(sit?.35:0)+Math.sin(T*3)*.04,0,0);
  m.tail.forEach((t,i)=>{const q=Math.sin(T*4-i*.55)*.2;if(m.tail.length>1)t.rotation.set(i?.24:-.35,q*(i?1:1.6),0);else t.rotation.set(-.25,q,0);});
  m.blink-=1/60;let k=smile?'smile':'normal';if(!smile&&m.blink<0){k='blink';if(m.blink<-.11)m.blink=1.5+Math.random()*3;}moodP(m,k);
}
/* ---------- 標籤 ---------- */
let dirEl=null;
function tags(){tagEl.innerHTML='';if(cur.hero&&!cur.names)return;world.nodes.forEach((n,i)=>{const b=document.createElement('button');const st=!i||n===cur.end;b.className='tag'+(st?' ho':n.eat?' ea':'');b.type='button';if(cur.route!==false||!i){const e=document.createElement('b');e.textContent=st?n.tag||'住':n.eat?'食':n.no||i;b.append(e);}const s=document.createElement('span');s.textContent=n.short||n.n;b.append(s);b.onclick=()=>{if(i){focus(i);cur.pick&&cur.pick(n.id);}else reset();};tagEl.append(b);n._t=b;});}
/* 名牌先試模型上面，會蓋到別的模型或名牌就改放下面，再不行才縮成編號，貼在模型上 */
function placeTags(){
  if(!world)return;const v=new THREE.Vector3(),done=[{x:W-26,y:40,w:44},...(world.map?[{x:W-75,y:58,w:150}]:[]),...(playing||seg||segT?[{x:105,y:34,w:200},{x:105,y:58,w:200}]:[])],px=(x,y,z)=>{v.set(x,y,z).project(cam);return[(v.x+1)/2*W,(1-v.y)/2*H,v.z];},cy=Math.cos(view.yaw),sy=Math.sin(view.yaw);
  const L=world.nodes.filter(n=>n._t).map(n=>{const g=n._g.position,b=world.big*(n.w||1),h=n.type==='needle'||n.type==='tower'?3.3:2.75,a=px(g.x,g.y+h*b,g.z),c=px(g.x,g.y+.6*b,g.z),e=px(g.x+cy*b,g.y+.6*b,g.z-sy*b),f=px(g.x+sy*1.35*b,g.y,g.z+cy*1.35*b);return{n,x:a[0],y:a[1],z:c[2],cx:c[0],cy:c[1],r:Math.hypot(e[0]-c[0],e[1]-c[1])*.8,low:f[1]+27};}).sort((a,b)=>a.z-b.z);
  const hit=(t,x,y,w)=>done.some(d=>Math.abs(d.x-x)<(d.w+w)/2+2&&Math.abs(d.y-y)<26)||L.some(m=>m!==t&&Math.abs(m.cx-x)<w/2+m.r&&y>m.cy-m.r&&y-24<m.cy+m.r);
  for(const t of L){
    const el=t.n._t,w=t.n._w||(t.n._w=el.offsetWidth),off=t.x<-20||t.x>W+20||t.cy<-30||t.cy>H+30,X=q=>W>q+8?clamp(t.x,q/2+4,W-q/2-4):t.x,top=Math.max(t.y,28);let x=X(w),y=0,mini=false;
    if(!off){const f=[top,t.low].find(k=>k<H-50&&!hit(t,x,k,w));if(f!=null)y=f;else{mini=true;x=X(26);const m=clamp(t.cx,17,W-17),free=(a,k)=>k>=26&&k<H-4&&!done.some(d=>Math.abs(d.x-a)<(d.w+26)/2&&Math.abs(d.y-k)<24);y=[top,t.low].find(k=>k>=26&&k<H-50&&!hit(t,x,k,26));if(y==null){const c=t.cy+12,q=[[m,c],[m-14,c],[m+14,c],[m,c-14],[m,c+14],[m-24,c],[m+24,c]].find(a=>free(...a))||[m,c];[x,y]=q;}}done.push({x,y,w:mini?26:w});}
    el.classList.toggle('mini',mini);el.style.transform=`translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;el.style.visibility=off?'hidden':'';el.style.zIndex=Math.round((1-t.z)*1e4);
  }
}
/* ---------- 鏡頭 ---------- */
/* 北方朝上，把今天所有的點都框進畫面、又靠得最近 */
function fit(){
  const a=W/Math.max(1,H),t=Math.tan(cam.fov*Math.PI/360),pit=1.13,cp=Math.cos(pit),sn=Math.sin(pit),big=world.big;let best=null;
  for(const yaw of[0]){const c=Math.cos(yaw),n=Math.sin(yaw),Q=world.pos.concat(world.real).map(p=>[p[0]*c-p[1]*n,p[0]*n+p[1]*c]),xs=Q.map(q=>q[0]),zs=Q.map(q=>q[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,mz=(Math.min(...zs)+Math.max(...zs))/2;
    const fits=d=>Q.every(([x,z])=>[[-1.3,0,1.2],[1.3,0,1.2],[-1.2,3.2,0],[1.2,3.2,0]].every(([ex,ey,ez])=>{const X=x-mx+ex*big,Y=ey*big,Z=z-mz+ez*big,dep=d-Y*sn-Z*cp,v=(Y*cp-Z*sn)/(dep*t);return dep>2&&Math.abs(X/(dep*t*a))<.95&&v<.93&&v>-.72;}));
    let d=12;while(d<48&&!fits(d))d+=.5;best={d,yaw,tx:mx*c+mz*n,tz:-mx*n+mz*c};}
  return{yaw:best.yaw,dist:best.d,tx:best.tx,tz:best.tz,ty:0,pit};
}
function reset(){follow=false;if(!world)return;if(cur.hero)Object.assign(goal,{dist:W/H<1.1?15.5:14,tx:0,tz:2,ty:1.3,pit:.42,yaw:.2});else Object.assign(goal,fit());}
function focus(i){const p=world.pos[i];if(!p)return;follow=false;Object.assign(goal,{dist:12,tx:p[0],tz:p[1],ty:.7,pit:.62});}
function input(){
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;touched=T;});
  cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;touched=T;
    if(ptr.size===1){goal.yaw-=dx*.007;goal.pit=clamp(goal.pit+dy*.006,.25,1.4);}
    else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)goal.dist=clamp(goal.dist*pinch/d,6,44);pinch=d;const s=goal.dist*.0009,c=Math.cos(goal.yaw),n=Math.sin(goal.yaw);goal.tx=clamp(goal.tx-(dx*c+dy*n)*s,-9,9);goal.tz=clamp(goal.tz-(-dx*n+dy*c)*s,-9,9);follow=false;}});
  const up=e=>{ptr.delete(e.pointerId);pinch=0;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();goal.dist=clamp(goal.dist*Math.exp(e.deltaY*.001),6,44);touched=T;},{passive:false});
}
/* 跑路線時現在幾點：路上從出發走到抵達，停留時走到下一段出發。停下來沒在跑就是 null */
const STAY=1.6;
function clock(){
  const l=(playing||seg||segT)&&world.legs[seg],L=cur.legs||[],a=l&&L[seg];if(!a||a.s==null)return onTime(null);
  const b=L[seg+1],go=segT<1;onTime(Math.round(go?lerp(a.s,a.e,segT):b?lerp(a.e,b.s,Math.min(1,(segT-1)/STAY)):a.e),go,l.by,world.nodes[l.b],!b);
}
/* ---------- 每一格 ---------- */
function step(dt){
  T+=dt;if(!world)return;const w=world;
  for(const c of w.clouds){c.userData.a+=dt*.03;c.position.x=Math.cos(c.userData.a)*c.userData.r;c.position.z=Math.sin(c.userData.a)*c.userData.r;c.visible=!(cur.hero)&&!follow;}
  w.g.children.forEach(c=>{if(c.userData.bob!=null){c.position.y=Math.sin(T*1.5+c.userData.bob)*.05;c.rotation.z=Math.sin(T*1.2+c.userData.bob)*.06;}});
  w.nodes.forEach((n,i)=>{const m=n._g.userData.m,hot=playing&&w.legs[seg]&&(segT>=1?w.legs[seg].b===i:false)&&i;const s=.95*(hot?1.12+Math.sin(T*9)*.04:1);m.scale.setScalar(lerp(m.scale.x,s,Math.min(1,dt*8)));});
  for(const v of Object.values(veh))v.visible=false;
  if(pet){const r=pet.root;r.visible=playing; // 導遊只在跑路線時出現
    
    if(cur.hero){r.scale.setScalar(2.55*pet.ch.h);r.position.set(0,LAND+.22,6.1);r.rotation.y=goal.yaw+Math.sin(T*.7)*.08;posePet(pet,{smile:T%7<1.6});}
    else if(playing&&w.legs[seg]){
      const l=w.legs[seg];if(segT<1){segT=Math.min(1,segT+dt/l.dur*(reduce?3:1));if(segT===1)onStep(l.b?w.nodes[l.b].no||0:0,seg);}else segT+=dt;
      const u=Math.min(1,segT),e=u*u*(3-2*u),p=l.c.getPoint(e),tg=l.c.getTangent(clamp(e,.01,.99)),yw=Math.atan2(tg.x,tg.z);
      if(l.by==='walk'){r.position.set(p.x,p.y-.08,p.z);r.rotation.y=yw;r.scale.setScalar(.95*pet.ch.h);posePet(pet,{run:T*11,mv:segT<1?1:0,wave:segT>=1,smile:segT>=1});}
      else{const v=veh[veh[l.by]?l.by:'train'];v.visible=true;v.position.set(p.x,p.y+Math.abs(Math.sin(T*14))*.025*(segT<1),p.z);v.rotation.set(-Math.asin(clamp(tg.y,-.6,.6)),yw,0,'YXZ');r.position.copy(v.position);r.position.y+=.22;r.rotation.y=yw;r.scale.setScalar(.86*pet.ch.h);posePet(pet,{sit:1,wave:segT>=1,smile:segT>=1});}
      if(follow){goal.tx=p.x;goal.tz=p.z;goal.ty=.6;}
      if(segT>=1+STAY){seg++;segT=0;if(seg>=w.legs.length){playing=false;onStep(-1,-1);reset();}}
    }else{const p=w.pos[0];{const bg=w.big;r.position.set(p[0]+Math.sin(view.yaw)*1.0*bg,LAND+.2,p[1]+Math.cos(view.yaw)*1.0*bg);};r.rotation.y=view.yaw;r.scale.setScalar(.98*pet.ch.h);posePet(pet,{smile:T%6<1.4});}
  }
  clock();
  const kk=Math.min(1,dt*5);for(const q in view)view[q]+=(goal[q]-view[q])*kk;
  const cp=Math.cos(view.pit);cam.position.set(view.tx+Math.sin(view.yaw)*cp*view.dist,view.ty+Math.sin(view.pit)*view.dist,view.tz+Math.cos(view.yaw)*cp*view.dist);cam.lookAt(view.tx,view.ty,view.tz);cam.updateMatrixWorld();if(dirEl)dirEl.firstElementChild.style.transform=`rotate(${view.yaw.toFixed(3)}rad)`;
}
function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!on||!W||document.hidden)return;step(dt);R.render(S,cam);placeTags();}
function resize(){const r=box.getBoundingClientRect();if(!r.width||!r.height)return;const f=W!==r.width||H!==r.height;W=r.width;H=r.height;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();if(f&&!playing&&T-touched>1)reset();}
/* 把模型拍成貼紙，給總覽地圖用 */
function thumb(type){
  if(!ok)return'';const sc=new THREE.Scene(),h=new THREE.HemisphereLight('#ffffff','#8a86b8',.42),l=new THREE.DirectionalLight('#fff4e4',1.05),m=buildModel(type),c=new THREE.PerspectiveCamera(30,1,.1,50),b=new THREE.Box3().setFromObject(m),z=b.getSize(new THREE.Vector3()),o=b.getCenter(new THREE.Vector3());l.position.set(-5,9,6);sc.add(h,l,m);
  const r=Math.max(z.y*.58,Math.max(z.x,z.z)*.6);c.position.set(o.x+r*1.5,o.y+r*1.9,o.z+r*3.6);c.lookAt(o);R.setPixelRatio(1);R.setSize(128,128,false);R.render(sc,c);const u=R.domElement.toDataURL('image/png');dispose(m);
  R.setPixelRatio(Math.min(2,devicePixelRatio||1));if(W)R.setSize(W,H,false);return u;
}
return{
  pal,thumb,
  init(canvas,tagBox,dir){dirEl=dir||null;
    cv=canvas;box=canvas.parentElement;tagEl=tagBox;try{R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){return false;}
    R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;for(const m of hullM)m.color.set('#6a665d');S=new THREE.Scene();cam=new THREE.PerspectiveCamera(32,1,.5,120);
    hemi=new THREE.HemisphereLight('#ffffff','#8a86b8',.38);sun=new THREE.DirectionalLight('#fff4e4',1.02);sun.position.set(-9,17,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const c=sun.shadow.camera;c.left=c.bottom=-15;c.right=c.top=15;c.near=1;c.far=50;sun.shadow.bias=-.0015;sun.shadow.normalBias=.04;S.add(hemi,sun);
    veh={car:buildVehicle('car'),train:buildVehicle('train'),fly:buildModel('plane'),ship:buildVehicle('ship')};for(const v of Object.values(veh)){v.scale.setScalar(.62);v.visible=false;}
    input();new ResizeObserver(resize).observe(box);resize();ok=true;raf=requestAnimationFrame(frame);return true;
  },
  show(o){if(!ok)return;cur=o;playing=false;seg=segT=0;build(o,Streets.ready(Streets.arrange(all(o),o.wide).box));touched=T;
    if(!world.map)Streets.load(world.bnd).then(t=>{if(t&&cur===o&&!world.map)build(o,t);});resize();reset();if(o.hero||o.snap)Object.assign(view,goal);},
  setPet,focus(no){if(world)focus(world.nodes.findIndex(n=>n.no===no));},reset(){touched=T;reset();},
  play(v=true){if(!ok||!world||!world.legs.length)return false;playing=v;if(v){if(seg>=world.legs.length){seg=0;segT=0;}follow=true;Object.assign(goal,{dist:13,pit:.72});}else{follow=false;}return playing;},
  playing:()=>playing,restart(){seg=segT=0;},set onStep(f){onStep=f;},set onTime(f){onTime=f;},run(v){on=v;},ok:()=>ok,
  /* 測試用：停下迴圈，手動往前走 */
  _step(n,dt=.05){cancelAnimationFrame(raf);for(let i=0;i<n;i++)step(dt);R.render(S,cam);placeTags();},_info:()=>R.info.render,_world:()=>world
};
})();
