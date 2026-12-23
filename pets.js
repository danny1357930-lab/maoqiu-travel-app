'use strict';
/* 貓狗角色與漫畫材質，取自《毛球派對》。由 tools/sync-pets.js 產生，請勿手改 */
THREE.ColorManagement.legacyMode=false;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const CHARS={
  li:{n:'奶油貴賓 力旺',st:[5,3,6,6],en:'LIWANG',k:'dog',sp:'curly',fur:'#ecd0a2',fur2:'#fbecd0',mark:'#dcae76',eye:'#33201a',top:'#2c2f42',top2:'#151622',cape:'#d8262e',trim:'#ffc83a',bottom:'#d8262e',num:'88',h:.94},
  sho:{n:'橘貓 小嵐',st:[5,5,5,5],en:'LAN',k:'cat',sp:'tabby',fur:'#f7a243',fur2:'#fff1dc',mark:'#d0661c',eye:'#2f9e4f',top:'#2f7bff',top2:'#1749c9',trim:'#ffd21f',bottom:'#ffffff',band:'#ff4b3e',num:'7',h:1},
  natsu:{n:'柴犬 夏夏',st:[4,5,6,5],en:'NATSU',k:'dog',sp:'shiba',fur:'#e88a3a',fur2:'#fff4e4',mark:'#c2661f',eye:'#4a2a18',top:'#ff5f97',top2:'#e23373',trim:'#ffffff',bottom:'#ffd21f',num:'11',h:.98},
  mame:{n:'柯基 阿短',st:[5,5,7,3],en:'SHORTY',k:'dog',sp:'corgi',fur:'#eb9b4c',fur2:'#ffffff',mark:'#c97529',eye:'#4a2a18',top:'#58c93f',top2:'#2f9e35',trim:'#fff27a',bottom:'#ffffff',num:'3',h:.9,wide:1.08},
  rin:{n:'暹羅 小鈴',st:[3,7,4,6],en:'BELL',k:'cat',sp:'siam',fur:'#f7e8d2',fur2:'#fff8ec',mark:'#5a4038',eye:'#2f8fff',top:'#ffffff',top2:'#8fdcff',trim:'#ff4b3e',bottom:'#1f5fd0',num:'5',h:.97},
  gou:{n:'法鬥 大岩',st:[8,3,6,3],en:'ROCKY',k:'dog',sp:'french',fur:'#d9b48c',fur2:'#f8e6cc',mark:'#3a2f30',eye:'#4a2a18',top:'#ff8a1f',top2:'#e05a08',trim:'#fff3dc',bottom:'#2b2b38',num:'1',h:1.02,wide:1.24,brow:1},
  rei:{n:'英短 博士',st:[4,8,5,3],en:'DR.BLUE',k:'cat',sp:'british',fur:'#8d9bb4',fur2:'#b8c4d8',mark:'#6d7a94',eye:'#f09a00',top:'#19b5a5',top2:'#0c7f7a',trim:'#ffffff',bottom:'#3a3f66',glasses:1,num:'0',h:.97,wide:1.1},
  ren:{n:'貴賓 紫月',st:[4,6,4,6],en:'LUNA',k:'dog',sp:'poodle',fur:'#c98a5e',fur2:'#e2ae84',mark:'#b07248',eye:'#4a2a18',top:'#9a4dff',top2:'#6a22cf',trim:'#ff8be0',bottom:'#2e2250',num:'13',h:1.02},
  jun:{n:'豹貓 雲王',st:[6,4,4,6],en:'KING',k:'cat',sp:'bengal',fur:'#efc27c',fur2:'#fffaf0',mark:'#5d3d28',eye:'#2fa86a',top:'#26223a',top2:'#c8142c',trim:'#ffc928',bottom:'#26223a',crown:1,num:'9',h:1.07,wide:1.06,brow:1},
  bo:{n:'哈士奇 二哈',st:[5,3,8,4],en:'HUSKY',k:'dog',sp:'husky',fur:'#5f6b80',fur2:'#ffffff',mark:'#434d60',eye:'#38a8ff',top:'#22c7e8',top2:'#0f86b0',trim:'#ffffff',bottom:'#2a3a5a',num:'2',h:1.06,wide:1.05},
  mi:{n:'三花 米米',st:[4,5,4,7],en:'MIMI',k:'cat',sp:'calico',fur:'#f2eadf',fur2:'#ffffff',mark:'#3c3338',eye:'#d89a10',top:'#ffc91f',top2:'#f08a10',trim:'#ffffff',bottom:'#ff5f97',num:'8',h:.95},
  ko:{n:'大麥町 點點',st:[4,4,6,6],en:'SPOTTY',k:'dog',sp:'dalma',fur:'#efeae6',fur2:'#f6f3f0',mark:'#2c2a34',eye:'#5a3a20',top:'#ff4b5c',top2:'#c21f38',trim:'#ffffff',bottom:'#2b2b38',num:'10',h:1.05},
  tu:{n:'波斯 雪球',st:[5,7,5,3],en:'SNOW',k:'cat',sp:'persian',fur:'#f0e8dd',fur2:'#f7f2ea',mark:'#d2c5b5',eye:'#ff8a1f',top:'#b48aff',top2:'#7f52d8',trim:'#ffffff',bottom:'#5a3fa0',num:'6',h:.96,wide:1.1}
};
for(const k in CHARS){CHARS[k].id=k;}
const RACKET0={id:'wind',n:'旋風 Zero',cost:0,st:[1,1,0,0],s:6,sp:'wind',f:'#1e9bff',f2:'#ffffff',pv:'PERFECT 集氣 +20%',k:{gain:1.2},d:'平衡入門拍，陪你走第一哩路'};
const SHOE0={id:'dove',n:'白鴿 Basic',cost:0,st:[0,0,1,1],r:5,a:'#ffffff',b:'#1e63ff',pv:'無特殊效果',k:{},d:'耐穿的練習鞋'};
const VZ=.74;
/* 所有立體美術都由程式建模：同一關節的零件合併成一個網格，用頂點色上色，再加描邊。 */
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),C3=h=>new THREE.Color(h);
const FONT='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const canvasTex=(w,h,fn,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;};
/* 漫畫質感：兩階明暗的硬邊陰影，再加一圈硬邊亮光 */
const GM=(()=>{const a=new Uint8Array([62,62,255,255].flatMap(v=>[v,v,v,255])),t=new THREE.DataTexture(a,4,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;})();
function tmat(o={}){const q=Object.assign({},o);for(const k of['roughness','metalness','envMapIntensity'])delete q[k];return new THREE.MeshToonMaterial(Object.assign(q,{gradientMap:GM}));}
function toon(o={},rim=.3){const m=tmat(Object.assign({vertexColors:true},o)),k=(rim*.7).toFixed(2);
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <output_fragment>',`float rimF=1.0-max(dot(normal,normalize(vViewPosition)),0.0);outgoingLight+=(diffuseColor.rgb*.7+.3)*smoothstep(.6,.68,rimF)*step(0.,normal.y+normal.x*.6)*${k};\n#include <output_fragment>`);};m.customProgramCacheKey=()=>'toon'+k;
  return m;
}
/* 墨線：把模型往外撐一點、只畫背面。粗細依距離調整，遠近看起來都一樣粗；頭部的嘴邊不加，免得像鬍子 */
const INKC='#07060f',hullM=[0,1].map(hd=>{const m=new THREE.MeshBasicMaterial({color:INKC,side:THREE.BackSide,fog:false});m.userData.keep=true;
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`float hS=length(modelMatrix[0].xyz),hD=-(modelViewMatrix*vec4(position,1.)).z;vec3 transformed=position+normalize(normal+vec3(1e-5))*.0036*clamp(hD,3.2,24.)/max(hS,1e-4)*${hd?'(1.-smoothstep(.12,.34,position.z)*(1.-smoothstep(.1,.4,position.y))*.97)':'1.'};`);};m.customProgramCacheKey=()=>'hull'+hd;return m;});
function inkify(root,hd){const L=[];root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.hull)L.push(o);});for(const o of L){const m=o.material,g=o.geometry;if(o.userData.inked||!m||Array.isArray(m)||m.transparent||!m.isMeshToonMaterial||/Plane|Circle|Ring|Shape/.test(g.type)||!g.attributes.normal)continue;const h=new THREE.Mesh(g,hullM[hd||o.userData.face?1:0]);h.userData.hull=1;o.userData.inked=1;o.add(h);}return root;}
const outlineMat=()=>{const m=new THREE.MeshBasicMaterial({color:0x07060f,side:THREE.BackSide});m.userData.w={value:.012};
  m.onBeforeCompile=s=>{s.uniforms.uW=m.userData.w;s.vertexShader='uniform float uW;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*uW;');};return m;};
/* 道具與地形的表面細節：依位置產生柔和斑駁、細紋，並讓底部稍暗（近似環境遮蔽） */
const NOISE='float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}';
function detail(m,k=1){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDp;varying vec3 vDn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDp=position;vDn=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDp;varying vec3 vDn;'+NOISE).replace('#include <color_fragment>',`#include <color_fragment>\n{float a=vn(vDp*1.7),b=vn(vDp*7.),c=vn(vDp*vec3(34.,34.,34.));diffuseColor.rgb*=1.+(a-.5)*${(.16*k).toFixed(3)}+(b-.5)*${(.13*k).toFixed(3)}+(c-.5)*${(.1*k).toFixed(3)};diffuseColor.rgb*=mix(.8,1.,smoothstep(-.9,.25,vDn.y));}`);};m.customProgramCacheKey=()=>'detail'+k;return m;}
/* 會流動的水面、有裂紋的冰面、帶亮點的雪地 */
const gT={value:0};
const VOR='vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}float ved(vec2 x,float t){vec2 n=floor(x),f=fract(x);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=h22(n+g);o=.5+.42*sin(t+6.283*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}';
function ground(kind,c1,c2,c3){const m=tmat({color:'#ffffff'}),U={cA:{value:C3(c1)},cB:{value:C3(c2)},cC:{value:C3(c3||'#ffffff')}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{gT});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 cA,cB,cC;uniform float gT;'+NOISE+VOR).replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='water'?'{vec2 p=vW.xz;float fd=exp(-length(vViewPosition)*.018);float n=vn(vec3(p*.09,gT*.12));vec2 q=p+vec2(vn(vec3(p*.6,gT*.4)),vn(vec3(p*.6+9.,gT*.4)))*1.3;float e=1.-smoothstep(.02,.2,ved(q*.42,gT*.7)),e2=1.-smoothstep(.0,.14,ved(q*.95+4.,gT*.9));diffuseColor.rgb=mix(cA,cB,n*.9+.1*sin(p.y*.3+gT));diffuseColor.rgb=mix(diffuseColor.rgb,cC,(e*.3*smoothstep(.3,.75,n+.12)+e2*.08)*(.25+.75*fd));}':'{vec2 p=vW.xz;float n=vn(vec3(p*.13,1.)),k=vn(vec3(p*.5,3.)),f=vn(vec3(p*6.,5.));float w=.5+.5*sin(p.x*1.1+p.y*.5+vn(vec3(p*.3,2.))*9.);diffuseColor.rgb=mix(cA,cB,clamp(n*.65+k*.3+w*.14,0.,1.));diffuseColor.rgb*=.96+.06*f;float sp=step(.988,h31(vec3(floor(p*9.),2.)));diffuseColor.rgb+=sp*.3*(.5+.5*sin(gT*2.+p.x*7.+p.y*5.));}'));};m.customProgramCacheKey=()=>'ground'+kind;return m;}
function iceMat(o={}){const m=tmat(Object.assign({vertexColors:true},o));m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDp;varying vec3 vDn;varying vec3 vV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDp=position;vDn=normal;vV=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDp;varying vec3 vDn;varying vec3 vV;'+NOISE+VOR).replace('#include <color_fragment>','#include <color_fragment>\n{float up=smoothstep(.6,.95,vDn.y);vec2 p=vDp.xz;vec2 q=p-normalize(vV).xz*.35;float n=vn(vec3(p*.5,1.)),c=1.-smoothstep(.0,.035,ved(p*.42+n*.8,2.)),d=1.-smoothstep(.0,.09,ved(q*.42+n*.8,2.)),b=1.-smoothstep(.0,.03,ved(p*1.3+n,5.));vec3 a=diffuseColor.rgb;a=mix(a,a*vec3(.62,.84,.98),d*.5*up);a=mix(a,vec3(1.),(c*.75+b*.2*step(.5,n))*up);a=mix(a,vec3(1.),smoothstep(.45,.8,vn(vec3(p*1.1,7.)))*.18*up);float g=vn(vec3(p*vec2(9.,1.2),3.));a*=.95+.1*g;a*=mix(.85+.25*vn(vDp*vec3(2.,.6,2.)),1.,up);float fr=pow(1.-clamp(normalize(vV).y,0.,1.),2.);a=mix(a,vec3(.93,.98,1.),fr*.5*up);diffuseColor.rgb=a;}');};m.customProgramCacheKey=()=>'ice';return m;}
/* ---------- 幾何工具 ---------- */
function paint(g,col){ // col: 色碼或 (面中心)=>色碼
  g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=p.count,a=new Float32Array(n*3),c=new THREE.Color();
  const cache={};const get=h=>cache[h]||(cache[h]=C3(h).clone());
  for(let i=0;i<n;i+=3){
    const h=typeof col==='function'?col((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3):col;
    c.copy(get(h));for(let j=0;j<3;j++){a[(i+j)*3]=c.r;a[(i+j)*3+1]=c.g;a[(i+j)*3+2]=c.b;}
  }
  g.setAttribute('color',new THREE.BufferAttribute(a,3));g.userData={c:typeof col==='string'?col:'',min:.03};return g;
}
/* 逐頂點平滑上色，毛色花紋邊緣會柔和過渡 */
function vp(g,fn){const p=g.attributes.position,n=g.attributes.normal,a=new Float32Array(p.count*3),c=new THREE.Color();for(let i=0;i<p.count;i++){c.set(fn(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)));a.set([c.r,c.g,c.b],i*3);}g.setAttribute('color',new THREE.BufferAttribute(a,3));const q=g.index?g.toNonIndexed():g;q.userData={c:'vp',min:.03};return q;}
function merge(list){
  let n=0;list.forEach(g=>n+=g.attributes.position.count);
  const o=new THREE.BufferGeometry();
  for(const k of['position','normal','color']){const a=new Float32Array(n*3);let f=0;for(const g of list){a.set(g.attributes[k].array,f);f+=g.attributes[k].array.length;}o.setAttribute(k,new THREE.BufferAttribute(a,3));}
  {const q=o.attributes.normal.array;for(let i=0;i<q.length;i+=3)if(!(Math.abs(q[i])+Math.abs(q[i+1])+Math.abs(q[i+2])>.01)){q[i]=0;q[i+1]=1;q[i+2]=0;}}
  o.userData={src:list};return o;
}
const at=(g,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>g.applyMatrix4(new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V3(sx,sy,sz)));
let LOD=1; // 派對模式同場角色多，降低面數
const ball=(r,a=16,b=12)=>new THREE.SphereGeometry(r,Math.max(6,Math.round(a*LOD)),Math.max(5,Math.round(b*LOD)));
const cyl=(a,b,h,s=14)=>new THREE.CylinderGeometry(a,b,h,s,1);
/* 錐形肢體：沿 -Y 從原點長出 */
function limbG(r0,r1,len,col){const m=merge([paint(at(cyl(r0,r1,len,14),0,-len/2,0),col),paint(ball(r0,14,10),col),paint(at(ball(r1,14,10),0,-len,0),col)]);m.userData={c:col,min:.03};return m;}
/* 髮束：貝茲曲線放樣、尖端收斂 */
function lock(b,m,t,w,flat,col,tip){
  const N=7,K=6,pos=[],idx=[],cl=[],c1=C3(col),c2=C3(tip||col),up=V3();
  for(let i=0;i<=N;i++){
    const u=i/N,p=V3(0,0,0).addScaledVector(b,(1-u)*(1-u)).addScaledVector(m,2*u*(1-u)).addScaledVector(t,u*u);
    const tan=V3(0,0,0).addScaledVector(m.clone().sub(b),1-u).addScaledVector(t.clone().sub(m),u).normalize();
    up.copy(b).normalize();const sd=V3().crossVectors(tan,up).normalize(),nn=V3().crossVectors(sd,tan).normalize();
    const r=w*Math.pow(1-u,.75)*(.75+.6*Math.sin(Math.min(1,u*2.2)*1.57)*.6);
    for(let k=0;k<K;k++){const a=k/K*6.2832,q=p.clone().addScaledVector(sd,Math.cos(a)*r).addScaledVector(nn,Math.sin(a)*r*flat);pos.push(q.x,q.y,q.z);const cc=c1.clone().lerp(c2,Math.pow(u,1.6)*.75);cl.push(cc.r,cc.g,cc.b);}
  }
  for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=i*K+k,b2=i*K+(k+1)%K;idx.push(a,a+K,b2,b2,a+K,b2+K);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setIndex(idx);g.computeVertexNormals();
  g=g.toNonIndexed();return g;
}
/* ---------- 頭部：以頭半徑為 1 建模 ---------- */
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const mixer=()=>{const c=new THREE.Color(),t=new THREE.Color();return{set(h){c.set(h);return this;},to(h,k){if(k>0)c.lerp(t.set(h),clamp(k,0,1));return this;},c};};
const HX=1.1,HY=.95,HZ=1;
function furCol(ch){ // 各品種臉部與後腦花色
  const M=mixer(),F=ch.fur,W=ch.fur2,K=ch.mark,n3=(x,y,z,f)=>Math.sin(x*f+1.3)*Math.sin(y*f*1.1+.4)*Math.sin(z*f+.8);
  return(x,y,z)=>{
    M.set(F);const ax=Math.abs(x),fr=smooth(-.05,.35,z),muz=1-smooth(.38,.72,Math.hypot(x*.8,(y+.38)*1.05)),brow=1-smooth(.09,.15,Math.hypot(ax-.36,(y-.55)*1.25));
    switch(ch.sp){
      case'tabby':M.to(K,(1-fr)*smooth(.1,.5,Math.sin(y*11))*.8);M.to(W,fr*muz);M.to(K,fr*smooth(.22,.4,y)*Math.max(1-smooth(.03,.08,ax),1-smooth(.03,.08,Math.abs(ax-.2)),.0));M.to(K,fr*smooth(.62,.7,ax)*Math.max(1-smooth(.03,.07,Math.abs(y+.05+(ax-.7)*.5)),1-smooth(.03,.07,Math.abs(y+.27+(ax-.7)*.4))));break;
      case'bengal':{const v=Math.sin(x*5+.6)*Math.sin(y*5.4+1)+Math.sin(z*5)*.55;M.to('#c98a4a',smooth(.3,.45,v)*(1-fr*.75));M.to(K,(1-smooth(.06,.15,Math.abs(v-.36)))*(1-fr*.85));M.to(W,fr*muz);M.to(K,fr*smooth(.32,.45,y)*(1-smooth(.04,.09,Math.abs(ax-.2+(y-.4)*.12))));M.to(K,fr*(1-smooth(.03,.08,Math.abs(y+.02+(ax-.7)*.6)))*smooth(.62,.7,ax));break;}
      case'siam':M.to(K,smooth(-.1,.4,z)*(1-smooth(.3,.72,Math.hypot(x*.95,y+.12))));break;
      case'british':M.to(W,fr*muz*.8);break;
      case'calico':{const v=Math.sin(x*3.1+.7)+Math.sin(y*3.3+2.1)*.8+Math.sin(z*2.9+.4)*.7;M.to('#f08a2c',smooth(.35,.5,v+(x>0?.55:-.35)*smooth(-.1,.3,y)));M.to(K,smooth(.35,.5,-v*.8+(x<0?.75:-.6)*smooth(0,.35,y)-.1));M.to(W,fr*Math.max(muz,1-smooth(.06,.13,ax)));break;}
      case'persian':M.to(K,(1-fr)*.35);M.to(W,fr*muz);break;
      case'shiba':M.to(W,fr*Math.max(muz,smooth(-.02,-.22,y)*smooth(.2,.5,ax)));M.to(W,fr*brow);break;
      case'corgi':M.to(W,fr*Math.max(muz,1-smooth(.09,.17,ax-Math.max(0,-y)*.4)));M.to(W,(1-fr)*smooth(-.35,-.6,y));break;
      case'husky':{const e=Math.hypot((ax-.4)*.95,(y-.05)*.8);M.to(W,fr*Math.max(muz,1-smooth(.36,.46,e),smooth(0,-.25,y)));M.to(F,fr*(1-smooth(.06,.12,ax))*smooth(-.05,.1,y));M.to(K,(1-fr)*.35);break;}
      case'poodle':M.to(W,fr*muz*.6);break;
      case'curly':M.to(W,fr*muz*.9);M.to(K,(1-fr)*.25);break;
      case'french':M.to(K,smooth(.1,.45,z)*(1-smooth(.36,.58,Math.hypot(x*.85,y+.38))));M.to(W,fr*(1-smooth(.05,.12,ax))*smooth(.1,.3,y));break;
      case'dalma':M.to(K,smooth(.3,.42,n3(x,y,z,6.2))*(1-fr*muz));M.to(K,fr*(x>0?1:0)*(1-smooth(.3,.4,Math.hypot(ax-.44,y-.1))));break;
    }
    return M.c;
  };
}
const hz=(x,y)=>HZ*Math.sqrt(Math.max(.02,1-(x/HX)**2-(y/HY)**2));
/* 把零件貼在頭部表面並朝外 */
function onHead(g,x,y,out=0,rz=0){const z=hz(x,y),n=V3(x/HX/HX,y/HY/HY,z).normalize(),q=new THREE.Quaternion().setFromUnitVectors(V3(0,0,1),n).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0,0,1),rz));return g.applyMatrix4(new THREE.Matrix4().compose(V3(x,y,z).addScaledVector(n,out),q,V3(1,1,1)));}
const eyeTex={};
function eyeMap(col,cat){const key=col+(cat?'c':'d');return eyeTex[key]||(eyeTex[key]=canvasTex(512,640,(c,W,H)=>{
  let q=c.createRadialGradient(W/2,H/2,60,W/2,H/2,340);q.addColorStop(0,'#ffffff');q.addColorStop(.75,'#fbfaff');q.addColorStop(1,'#cfc8dc');c.fillStyle=q;c.fillRect(0,0,W,H);
  const x=W*.5,y=H*.52,rx=cat?176:170,ry=cat?226:226,k=C3(col),D=m=>k.clone().multiplyScalar(m).getStyle();
  c.fillStyle='#1b1220';c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.save();c.beginPath();c.ellipse(x,y,rx-15,ry-16,0,0,7);c.clip();
  q=c.createLinearGradient(0,y-ry,0,y+ry);q.addColorStop(0,D(.32));q.addColorStop(.45,D(.85));q.addColorStop(.8,k.clone().lerp(C3('#ffffff'),.35).getStyle());q.addColorStop(1,k.clone().lerp(C3('#ffffff'),.7).getStyle());c.fillStyle=q;c.fillRect(0,0,W,H);
  // 虹膜放射纖維
  for(let i=0;i<150;i++){const a=i/150*6.283+Math.random()*.05,r0=.34+Math.random()*.16,r1=.72+Math.random()*.26;c.strokeStyle=i%3?`rgba(255,255,255,${.1+Math.random()*.2})`:'rgba(20,8,30,.2)';c.lineWidth=2+Math.random()*4;c.beginPath();c.moveTo(x+Math.cos(a)*rx*r0,y+Math.sin(a)*ry*r0);c.lineTo(x+Math.cos(a)*rx*r1,y+Math.sin(a)*ry*r1);c.stroke();}
  q=c.createRadialGradient(x,y,rx*.55,x,y,ry);q.addColorStop(0,'rgba(20,8,30,0)');q.addColorStop(1,'rgba(20,8,30,.42)');c.fillStyle=q;c.fillRect(0,0,W,H);
  c.fillStyle='#120a18';c.beginPath();if(cat)c.ellipse(x,y,58,168,0,0,7);else c.ellipse(x,y,98,140,0,0,7);c.fill();
  q=c.createLinearGradient(0,y-ry,0,y-20);q.addColorStop(0,'rgba(15,6,25,.6)');q.addColorStop(1,'rgba(15,6,25,0)');c.fillStyle=q;c.fillRect(0,0,W,H);
  q=c.createRadialGradient(x+30,y+150,8,x+30,y+150,120);q.addColorStop(0,'rgba(255,255,255,.5)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,W,H);c.restore();
  c.fillStyle='#ffffff';c.beginPath();c.ellipse(x-58,y-104,50,62,.35,0,7);c.fill();c.beginPath();c.ellipse(x+66,y+92,23,27,0,0,7);c.fill();c.globalAlpha=.75;c.beginPath();c.arc(x+30,y-140,14,0,7);c.fill();c.globalAlpha=1;
  q=c.createLinearGradient(0,0,0,150);q.addColorStop(0,'rgba(60,40,90,.5)');q.addColorStop(1,'rgba(60,40,90,0)');c.fillStyle=q;c.fillRect(0,0,W,150);}));}
const arcG=(r,t,a,x,y,z,rz,col)=>paint(at(new THREE.TorusGeometry(r,t,8,18,a),x,y,z,0,0,rz),col);
function buildHead(ch,mat){
  const H=new THREE.Group(),L=[],dog=ch.k==='dog',b=ch.sp,F=ch.fur,W=ch.fur2,K=ch.mark,INK='#2a1a2c',flat=b==='french'||b==='persian';
  const hq=Math.max(LOD,['dalma','bengal','calico','tabby'].includes(ch.sp)?.85:0),hg=new THREE.SphereGeometry(1,Math.round(64*hq),Math.round(48*hq)),p=hg.attributes.position,wd=b==='british'||b==='persian'||b==='french'?.13:.075;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),pf=1+wd*Math.exp(-(((y+.3)/.38)**2));p.setXYZ(i,x*HX*pf,y*HY,z*HZ*(1+.02*pf));}hg.computeVertexNormals();
  L.push(vp(hg,furCol(ch)));
  // 口鼻：貓短小、狗突出、扁臉品種寬而平
  const mc=b==='siam'||b==='french'?K:b==='husky'?'#ffffff':W,mz=dog&&!flat?1.36:flat?1.02:1.1;
  if(dog&&!flat){L.push(paint(at(ball(1,28,20),0,-.33,.98,.12,0,0,.36,.27,.44),mc));for(const e of[-1,1])L.push(paint(at(ball(1,22,16),e*.13,-.42,1.12,0,0,0,.2,.17,.24),mc));L.push(paint(at(ball(1,20,14),0,-.56,.98,0,0,0,.25,.15,.3),mc));}
  else{const mw=flat?.5:.36;for(const e of[-1,1])L.push(paint(at(ball(1,26,18),e*mw*.45,-.35,flat?.86:.88,0,0,0,mw*.74,mw*.62,mw*(flat?.5:.7)),mc));L.push(paint(at(ball(1,22,16),0,-.48,.82,0,0,0,mw*.72,mw*.5,mw*.55),mc));}
  const ny=dog&&!flat?-.19:flat?-.13:-.19,nz=dog&&!flat?1.4:flat?1.08:1.12,nw=dog?.15:.095;L.push(paint(at(ball(1,20,14),0,ny,nz,.15,0,0,nw,nw*.72,nw*.62),dog||b==='siam'?INK:'#ff7f96'),paint(at(ball(1,10,8),-nw*.3,ny+nw*.36,nz+nw*.42,0,0,0,nw*.28,nw*.16,nw*.12),'#ffffff'));
  if(!dog)for(const e of[-1,1])for(let i=0;i<3;i++)L.push(paint(at(cyl(.002,.0095,.6,5),e*.62,-.3-i*.09,.92,0,e*.25,e*(1.42+i*.16)),b==='siam'?'#d8c8b8':'#ffffff'));
  if(b==='french')for(const e of[-1,1])L.push(paint(at(ball(1,18,12),e*.27,-.52,.92,.2,0,e*.35,.17,.24,.16),K));
  // 耳朵
  const cone=(w,h,d,r=0)=>{const g=new THREE.LatheGeometry([[0,-.3],[.7,-.2],[.8,0],[.68+r*.12,.28],[.42+r*.3,.62],[.2+r*.42,.9],[.09+r*.3,.985],[0,1]].map(q=>new THREE.Vector2(q[0],q[1])),Math.round(24*Math.max(.7,LOD)));g.computeVertexNormals();return at(g,0,0,0,0,0,0,w,h,d);};
  const up=(w,h,x,y,rz,c,inn,r=0)=>{for(const e of[-1,1]){L.push(paint(at(cone(w,h,.2,r),e*x,y,.04,.02,0,-e*rz),typeof c==='function'?c(e):c),paint(at(cone(w*.64,h*.74,.12,r),e*x,y+.02,.15,.02,0,-e*rz),inn));}};
  const floppy=(w,h,x,y,c,pf)=>{for(const e of[-1,1]){if(pf){for(const[dx,dy,r]of[[.1,-.05,.3],[.16,-.34,.34],[.13,-.66,.32],[-.02,-.5,.24]])L.push(paint(at(ball(r,16,12),e*(x+dx),y+dy,-.02+dy*.05),c));}else{const g=ball(1,24,18),q=g.attributes.position;for(let i=0;i<q.count;i++){const yy=q.getY(i);q.setX(i,q.getX(i)*(1-.28*yy));}g.computeVertexNormals();L.push(paint(at(g,e*x,y,-.02,0,e*.15,e*.2,w,h,.24),c));}}};
  switch(b){
    case'tabby':up(.47,.72,.62,.72,.34,F,'#ffb9b0');break;
    case'siam':up(.54,.84,.66,.68,.42,K,'#c99a92');break;
    case'british':up(.4,.46,.68,.74,.4,F,'#e8b8c0',.35);break;
    case'bengal':up(.42,.58,.64,.74,.36,F,'#ffc0b8',.3);break;
    case'calico':up(.46,.68,.62,.72,.34,e=>e>0?'#f08a2c':K,'#ffb9b0');break;
    case'persian':up(.36,.4,.7,.7,.5,F,'#ffc6c0',.4);break;
    case'shiba':up(.4,.54,.62,.76,.28,F,'#fff0dc',.25);break;
    case'husky':up(.42,.66,.58,.76,.2,F,'#ffe8e0',.15);break;
    case'corgi':up(.52,.96,.66,.7,.36,F,'#ffc6b4',.5);break;
    case'french':up(.4,.8,.6,.72,.26,F,'#f0b0a4',.75);break;
    case'poodle':floppy(0,0,.95,.28,K,1);break;
    case'curly':for(const e of[-1,1])for(const[dx,dy,dz,r]of[[0,.02,0,.27],[.13,-.2,.03,.3],[.19,-.46,.05,.31],[.14,-.7,.07,.27],[-.02,-.62,.1,.2],[.27,-.32,-.08,.2],[.06,-.86,.08,.17]])L.push(paint(at(ball(r,16,12),e*(.93+dx),.42+dy,dz),dy<-.6?C3(K).multiplyScalar(.9).getStyle():K));break;
    case'dalma':floppy(.27,.56,1.02,.12,K);break;
  }
  if(['tabby','siam','calico','bengal','husky','shiba','corgi','persian','british'].includes(b))for(const e of[-1,1])for(let i=0;i<4;i++){const x0=e*(.5+i*.07),y0=.8-i*.02;L.push(lock(V3(x0,y0,.2),V3(x0+e*.02,y0+.16,.34),V3(x0+e*(.04+i*.035),y0+.4-i*.05,.2),.05,.5,'#fff8ee','#ffffff'));}
  // 毛髮特徵
  if(b==='tabby'||b==='calico')for(const[u,v,c]of[[-.1,1.14,.24],[.05,1.22,.3],[.2,1.12,.2]])L.push(lock(V3(u*.6,.86,.22),V3(u,1.05,.42),V3(u*1.9,v,c+.5),.14,.7,b==='calico'?'#fffaf2':F,b==='calico'?'#ffffff':F));
  if(b==='poodle')for(const[x,y,z,r]of[[0,1.12,.12,.46],[-.38,1.0,.1,.36],[.38,1.0,.1,.36],[0,.98,.5,.34],[0,1.0,-.32,.4],[-.24,1.36,.06,.3],[.24,1.36,.06,.3],[0,1.42,.2,.26]])L.push(paint(at(ball(r,18,14),x,y,z),W));
  // 捲毛：整頭小毛球，口鼻周圍一圈鬍子
  if(b==='curly'){for(let i=0;i<46;i++){const u=i/46,ph=Math.acos(1-u*.86),a=i*2.399,x=Math.sin(ph)*Math.cos(a),y=Math.cos(ph),z=Math.sin(ph)*Math.sin(a);if(z>.55&&y<.62)continue;L.push(paint(at(ball(.23+.05*Math.sin(i*1.7),12,9),x*1.0,y*.93+.04,z*.93),i%3?F:W));}
    for(const[x,y,z,r]of[[0,.98,.52,.26],[-.27,.92,.5,.22],[.27,.92,.5,.22],[.1,1.16,.3,.24],[-.14,1.14,.24,.25]])L.push(paint(at(ball(r,14,10),x,y,z),W));
    for(const e of[-1,1])for(const[x,y,z,r]of[[.33,-.36,.98,.17],[.4,-.54,.84,.18],[.24,-.64,.94,.17],[.62,-.52,.62,.2],[.13,-.7,.98,.14]])L.push(paint(at(ball(r,14,10),e*x,y,z),W));}
  if(b==='persian'||b==='husky')for(const e of[-1,1])for(let i=0;i<4;i++)L.push(lock(V3(e*.86,.15-i*.2,.28),V3(e*1.25,.02-i*.24,.32),V3(e*(1.42-i*.07),-.22-i*.28,.22),b==='husky'?.17:.24,.6,b==='husky'?'#ffffff':F,'#ffffff'));
  if(b==='persian')for(const u of[-.22,0,.22])L.push(lock(V3(u*.7,.84,.35),V3(u,1.08,.6),V3(u*2.2,.86,.92),.18,.6,F,'#ffffff'));
  // 配件
  if(ch.band&&!HAT[ch.id])L.push(paint(at(new THREE.TorusGeometry(1.0,.09,12,48),0,.66,-.03,Math.PI/2+.1,0,0,.88,.88,1.3),ch.band),paint(at(ball(.17,14,10),0,.6,-.86),ch.band));
  if(ch.crown&&!HAT[ch.id]){const r=.42;L.push(paint(at(new THREE.TorusGeometry(r,.07,10,30),0,.97,-.05,Math.PI/2,0,0,1,1,1.6),ch.trim));for(let i=0;i<5;i++){const q=i*1.2566+1.5708;L.push(paint(at(new THREE.ConeGeometry(.13,.34,12),Math.cos(q)*r,1.17,-.05+Math.sin(q)*r),ch.trim),paint(at(ball(.075,12,8),Math.cos(q)*r,1.36,-.05+Math.sin(q)*r),i?'#ffffff':'#ff3b4e'));}}
  const bow=(x,y,z,c)=>{for(const e of[-1,1])L.push(paint(at(ball(1,16,12),x+e*.17,y,z,0,0,e*.5,.2,.14,.1),c));L.push(paint(at(ball(.075,10,8),x,y,z+.06),'#ffffff'));};
  if(b==='calico'&&0)bow(.6,.86,.42,ch.bottom);if(b==='poodle'&&0)bow(-.5,1.02,.5,ch.trim);if(b==='persian'&&0)bow(.62,.8,.46,ch.top);
  const hm=new THREE.Mesh(merge(L.map(g=>g.index?g.toNonIndexed():g)),mat);hm.userData.face=1;hm.castShadow=true;hm.receiveShadow=true;H.add(hm);
  // 眼睛、眼皮、眉毛
  const E=dog?[.38,ch.band&&!HAT[ch.id]?.03:.09,.18,.25]:[.39,ch.band&&!HAT[ch.id]?.03:.07,.225,ch.band&&!HAT[ch.id]?.28:.3],eg=new THREE.SphereGeometry(1,32,24),ep=eg.attributes.position,eu=eg.attributes.uv;for(let i=0;i<ep.count;i++)eu.setXY(i,ep.getX(i)*.5+.5,ep.getY(i)*.5+.5);
  const em=tmat({map:eyeMap(ch.eye,!dog),roughness:.16,envMapIntensity:.7,emissive:'#ffffff',emissiveMap:eyeMap(ch.eye,!dog),emissiveIntensity:.34}),eyes=new THREE.Group();H.add(eyes);
  for(const e of[-1,1])eyes.add(new THREE.Mesh(onHead(at(eg.clone(),0,0,0,0,0,0,E[2],E[3],.09),e*E[0],E[1],-.005,-e*(dog?.06:-.12)),em));
  const G2=g=>{const m=new THREE.Mesh(merge(g),mat);m.userData.inked=1;H.add(m);return m;},lid=b==='siam'?'#ffffff':INK;
  const curve=u=>[-1,1].map(e=>onHead(paint(at(new THREE.TorusGeometry(.2,.042,8,20,2.5),0,u?-.08:.1,0,0,0,(u?0:Math.PI)+.32),lid),e*E[0],E[1],.03));
  const lids={blink:G2(curve(false)),smile:G2(curve(true))};
  const br=t=>G2([-1,1].map(e=>onHead(paint(at(ball(1,16,10),0,0,0,0,0,e*t,ch.brow?.2:.13,ch.brow?.06:.04,.05),b==='british'||b==='siam'||b==='husky'?'#3a3444':K),e*(E[0]+.01),E[1]+E[3]+(ch.band&&!HAT[ch.id]?.1:.12),.045)));
  const brows={normal:br(ch.brow?.22:-.08),angry:br(.42),sad:br(-.42)};
  // 嘴：狗笑開會吐舌頭
  const my=dog&&!flat?-.47:-.5,mouth={},mk=b==='siam'||b==='french'?'#fff0e4':INK,zz=dog&&!flat?1.31:mz+.07;
  mouth.normal=G2([-1,1].map(e=>arcG(.09,.019,Math.PI,e*.09,my+.03,zz,Math.PI,mk)));mouth.sad=G2([arcG(.11,.022,Math.PI,0,my-.12,zz-.02,0,mk)]);
  const op=(w,h,tg)=>G2([paint(at(ball(1,24,18),0,my-.07,zz-.13,.25,0,0,w,h,.17),'#7a1730'),paint(at(ball(1,18,12),0,my-.07-h*.45,zz-.05,.2,0,0,w*.62,h*.42,.12),'#ff7b8f'),paint(at(ball(1,14,8),0,my-.07+h*.72,zz-.025,.2,0,0,w*.55,h*.16,.06),'#ffffff'),...(tg?[paint(at(ball(1,18,12),.03,my-h*1.25,zz+.02,.15,0,0,w*.5,h*.62,.05),'#ff8fa0')]:[])]);mouth.smile=op(.2,.17,dog);mouth.shout=op(.22,.25);
  if(ch.glasses){const g=[];for(const e of[-1,1])g.push(onHead(paint(new THREE.TorusGeometry(.38,.042,10,36),'#2b3157'),e*.41,.06,.13));g.push(paint(at(cyl(.032,.032,.16,8),0,.1,1.12,0,0,1.57),'#2b3157'));G2(g);}
  H.userData.mood=k=>{const sm=k==='smile',bl=k==='blink';eyes.visible=!sm&&!bl;lids.smile.visible=sm;lids.blink.visible=bl;brows.angry.visible=k==='shout';brows.sad.visible=k==='sad';brows.normal.visible=!(k==='shout'||k==='sad');for(const m in mouth)mouth[m].visible=m===(bl?'normal':k);};
  H.userData.mood('normal');return H;
}
/* ---------- 專屬武器的造型 ----------
   座標：握把 y 0~.16、中管 .17~.41、拍框中心 y=.56（半徑 rx .112、ry .146） */
const WP={
  // 狂牙骨拍：骨頭握把、整圈尖牙
  li(A,c){for(const e of[-1,1]){A(ball(.034,14,10),e*.026,-.024,0,'#fff6e2');A(ball(.03,14,10),e*.024,.41,0,'#fff6e2');}for(let i=0;i<14;i++){const a=i/14*6.283+.22,big=i===2||i===4||i===9||i===11;c(Math.cos(a)*(big?.142:.132),.56+Math.sin(a)*(big?.177:.167),a-1.5708,big?.1:.06,big?.03:.022,'#fffaf0');}},
  // 星塵法杖：頂端大星星、兩側小月亮
  sho(A,c){star5(A,0,.765,.062,'#ffd21f');for(const e of[-1,1]){star5(A,e*.135,.655,.026,'#ffffff');A(new THREE.TorusGeometry(.04,.011,8,18,3.6),e*.045,.4,0,'#ffd21f',0,0,e>0?-1.8:1.4);}},
  // 月牙武士：頭頂大月牙、圓形刀鍔、紅穗
  natsu(A){A(moonG(.115,.05),0,.835,0,'#ffc83a');A(cyl(.05,.05,.014,24),0,.182,0,'#ffc83a');A(cyl(.034,.034,.018,20),0,.182,0,'#2a2440');for(let i=0;i<3;i++)A(ball(1,10,8),.03+i*.004,-.05-i*.03,0,'#ff3b4e',0,0,.2,.016,.028,.012);},
  // 綠林長弓：兩側弓臂加弓弦，頂端箭頭
  mame(A,c){for(const e of[-1,1]){A(at(new THREE.TorusGeometry(.172,.014,8,26,2.2),0,0,0,0,0,e>0?-1.1:2.0416),0,.56,0,'#c98a4a',0,0,0,1.16,1.02,1);A(ball(.021,10,8),e*.09,.404,0,'#ffd21f');A(ball(.021,10,8),e*.09,.716,0,'#ffd21f');}c(0,.765,0,.075,.032,'#e8eef8');A(cyl(.008,.008,.05,8),0,.72,0,'#8a5a30');for(const e of[-1,1])A(ball(1,10,8),e*.03,.3,0,'#5fe04a',0,0,e*.8,.012,.036,.008);},
  // 神鈴：兩側大鈴鐺、紅繩結
  rin(A){for(const[x,y,r]of[[-.15,.5,.042],[.15,.5,.042],[0,.752,.046]]){A(ball(r,18,14),x,y,0,'#ffcf4a');A(new THREE.TorusGeometry(r*1.02,r*.16,8,22),x,y,0,'#c98a10',1.5708);A(ball(r*.26,8,6),x,y-r*.62,r*.6,'#3a2030');}for(const e of[-1,1]){A(ball(1,12,8),e*.035,.4,.01,'#ff3b4e',0,0,e*.5,.036,.02,.014);A(ball(1,10,8),e*.022,.35,.01,'#ff3b4e',0,0,-e*.3,.009,.045,.008);}},
  // 開山巨斧：兩片斧刃
  gou(A){for(const e of[-1,1]){A(axeG(),0,.56,0,'#c4cede',0,e>0?0:3.1416);A(cyl(.02,.02,.05,12),e*.115,.56,0,'#8a5a30',0,0,1.5708);}A(new THREE.ConeGeometry(.024,.08,6),0,.752,0,'#c4cede');A(cyl(.03,.03,.03,14),0,.41,0,'#ffc83a');},
  // 真理鉛筆：整支是鉛筆，頂端筆尖、尾端橡皮擦
  rei(A){A(new THREE.CylinderGeometry(.022,.022,.24,6),0,.29,0,'#ffc83a');A(cyl(.03,.03,.05,16),0,-.035,0,'#ff8a9a');A(cyl(.031,.031,.022,16),0,-.004,0,'#c4cede');A(new THREE.ConeGeometry(.052,.12,6),0,.765,0,'#f4dcb0');A(new THREE.ConeGeometry(.0195,.045,6),0,.804,0,'#2a2440');for(const e of[-1,1])for(let i=0;i<5;i++)A(new THREE.BoxGeometry(i%2?.018:.03,.006,.012),e*(.12+(i%2?.004:.01)),.48+i*.04,0,'#ffffff');},
  // 月影舞扇：上半圈展開扇骨與扇面
  ren(A){for(let i=0;i<9;i++){const a=.42+i*.2875;A(ball(1,12,8),Math.cos(a)*.155,.56+Math.sin(a)*.19,0,i%2?'#ffb8f0':'#7a2ee0',0,0,a-1.5708,.03,.062,.009);A(ball(.011,8,6),Math.cos(a)*.195,.56+Math.sin(a)*.238,0,'#ffd86a');}A(moonG(.045,.018),0,.41,.012,'#ffd86a');},
  // 王者權杖：頂端皇冠、紅寶石
  jun(A){A(cyl(.062,.05,.03,20),0,.72,0,'#ffc928');for(let i=0;i<5;i++){const x=(i-2)*.028;A(new THREE.ConeGeometry(.015,.06+(i%2?0:.018),6),x,.762,0,'#ffc928');A(ball(.0105,8,6),x,.795+(i%2?0:.01),0,i===2?'#ff3b4e':'#ffffff');}A(new THREE.OctahedronGeometry(.036),0,.405,.012,'#ff2a44',0,0,0,1,1.3,.7);for(const e of[-1,1])A(ball(1,12,8),e*.05,.405,0,'#ffc928',0,0,e*1.1,.014,.042,.012);},
  // 拆家大劍：外框是劍身，粗護手、還咬了缺口
  bo(A,c){A(bladeG(),0,.56,0,'#dfe8f8');for(const e of[-1,1]){A(new THREE.BoxGeometry(.085,.034,.034),e*.05,.385,0,'#ffc83a',0,0,e*.18);A(ball(.022,12,8),e*.095,.395,0,'#ff5a4a');}},
  // 船錨：拍框下方就是錨臂，頂端圓環
  mi(A,c){A(new THREE.TorusGeometry(.034,.011,8,22),0,.742,0,'#8fa0c4');A(new THREE.TorusGeometry(.17,.017,10,26,2.3),0,.545,0,'#6a7aa4',0,0,-2.72);for(const e of[-1,1])c(e*.172,.49,-e*.35,.07,.032,'#6a7aa4');A(cyl(.014,.014,.13,10),0,.35,0,'#6a7aa4',0,0,1.5708);for(const e of[-1,1])A(ball(.018,10,8),e*.066,.35,0,'#ffc83a');},
  // 斑點西洋劍：長尖刺、碗形護手、框上斑點
  ko(A,c){A(new THREE.ConeGeometry(.014,.17,8),0,.79,0,'#e8eef8');A(new THREE.SphereGeometry(.058,20,10,0,6.2832,0,1.5708),0,.166,0,'#ffc83a');A(new THREE.TorusGeometry(.046,.007,8,20,3.1416),.028,.085,0,'#ffc83a',0,0,-1.5708);for(let i=0;i<11;i++){const a=i*.571+.2;A(ball(1,10,8),Math.cos(a)*.113,.56+Math.sin(a)*.147,.012,'#2a2440',0,0,a,.013,.017,.012);}},
  // 永凍冰晶：上緣一排冰柱、握把底冰塊
  tu(A){for(const[a,l,w]of[[1.5708,.12,.03],[1.12,.085,.024],[2.02,.085,.024],[.66,.06,.02],[2.48,.06,.02],[.2,.045,.016],[2.94,.045,.016]])A(new THREE.ConeGeometry(w,l,5),Math.cos(a)*(.118+l*.42),.56+Math.sin(a)*(.152+l*.42),0,l>.08?'#d8f4ff':'#9be0ff',0,0,a-1.5708);A(new THREE.OctahedronGeometry(.036),0,-.04,0,'#b48aff');A(new THREE.OctahedronGeometry(.03),0,.41,.01,'#ffffff',0,0,0,1,1.3,.8);}
};
const ext=(s,d)=>{const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:14});g.translate(0,0,-d/2);return g;};
function star5(A,x,y,r,c){const s=new THREE.Shape();for(let i=0;i<10;i++){const q=i%2?r*.48:r,a=i*.6283+1.5708;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(Math.cos(a)*q,Math.sin(a)*q);}A(ext(s,.02),x,y,0,c);}
function moonG(r,t){const s=new THREE.Shape();s.absarc(0,0,r,-2.9,-.24,false);s.bezierCurveTo(r*.62,-r*1.02+t*.55,-r*.62,-r*1.02+t*.55,-r*.97,-r*.24);return ext(s,.018);}
function axeG(){const s=new THREE.Shape();s.moveTo(.105,-.04);s.lineTo(.105,.04);s.quadraticCurveTo(.15,.05,.18,.135);s.quadraticCurveTo(.245,0,.18,-.135);s.quadraticCurveTo(.15,-.05,.105,-.04);return ext(s,.02);}
function bladeG(){const s=new THREE.Shape();[[-.098,-.15],[-.135,.03],[-.12,.05],[-.138,.07],[-.128,.12],[0,.27],[.128,.12],[.142,-.02],[.122,-.04],[.138,-.06],[.098,-.15]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const h=new THREE.Path();h.absellipse(0,0,.112,.146,0,6.2832,true);s.holes.push(h);return ext(s,.016);}
/* ---------- 球拍 ---------- */
let strTex=null;
function buildRacket(r,lv=0){
  const g=new THREE.Group(),L=[],rx=.112,ry=.146,hy=.56;
  const head=new THREE.TorusGeometry(1,.16,12,48),p=head.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i);const sq=r.id==='thunder'||r.id==='flame'?1+.08*Math.pow(Math.abs(x*y)*2,1.2):1;const drop=r.id==='phantom'||r.id==='star'?1-.1*Math.max(0,-y):1;p.setXYZ(i,x*rx*sq*drop,y*ry*sq,p.getZ(i)*.155);}
  head.computeVertexNormals();
  L.push(paint(at(head,0,hy,0),(x,y)=>{const a=Math.atan2(y-hy,x);return Math.abs(Math.sin(a*1.5+.8))>.55?r.f:r.f2;}));
  L.push(paint(at(cyl(.0125,.0125,.25,12),0,.29,0),r.f2),paint(at(cyl(.019,.019,.055,12),0,.4,0),r.f),paint(at(cyl(.02,.012,.035,10),0,.165,0),r.f));
  L.push(paint(at(new THREE.CylinderGeometry(.025,.028,.17,16,8),0,.075,0),(x,y)=>Math.floor((y+x*.6)*46)%2?'#ffffff':r.f),paint(at(cyl(.035,.035,.022,16),0,-.012,0),r.f2));
  const cone=(x,y,a,l,w,c)=>L.push(paint(at(new THREE.ConeGeometry(w,l,4),x,y,0,0,0,a,1,1,.45),c));
  const fin=(n,l,c,c2)=>{for(const e of[-1,1])for(let k=0;k<n;k++)cone(e*(.03+k*.014),.405+k*.026,-e*(.75+k*.1),l*(1-k*.16),.013,k%2&&c2?c2:c);};
  if(r.id==='wind')fin(1,.07,'#ffffff');if(r.id==='thunder'){fin(3,.085,'#ffd400','#222233');}
  if(r.id==='ice')fin(3,.075,'#e8fbff','#8fe6ff');if(r.id==='phantom'){fin(2,.11,'#d7a3ff',r.f);cone(0,hy+ry*1.14,0,.05,.014,'#d7a3ff');}
  if(r.id==='flame'){fin(4,.1,'#ffd23f','#ff7a1f');for(const e of[-1,1])cone(e*rx*.9,hy+ry*.72,-e*.55,.06,.017,'#ff7a1f');}
  if(r.id==='star'){L.push(paint(at(new THREE.TorusGeometry(.05,.006,6,24),0,.4,0,1.2),'#ffe27a'));fin(2,.09,'#ffe27a','#ffffff');}
  if(r.own&&WP[r.own])WP[r.own]((q,x,y,z,c,...o)=>L.push(paint(at(q,x,y,z,...o),c)),cone);
  const G2=merge(L.map(q=>q.index?q.toNonIndexed():q));g.add(new THREE.Mesh(G2,toon({emissive:C3(r.f),emissiveIntensity:.06+lv*.05,roughness:.28,envMapIntensity:.9},.35)));
  if(!strTex)strTex=canvasTex(256,320,(c,w,h)=>{c.beginPath();c.ellipse(w/2,h/2,w/2-4,h/2-4,0,0,7);c.clip();c.fillStyle='rgba(255,255,255,.16)';c.fillRect(0,0,w,h);c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=3;for(let i=0;i<w;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke();}for(let i=0;i<h;i+=16){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke();}});
  const st=new THREE.Mesh(new THREE.PlaneGeometry(rx*2,ry*2),new THREE.MeshBasicMaterial({map:strTex,transparent:true,side:THREE.DoubleSide,depthWrite:false}));st.position.y=hy;g.add(st);
  g.userData.geo=G2;return g;
}
/* ---------- 球鞋：沿鞋長放樣的截面，花紋由側面投影 ---------- */
function shoeTex(s){return canvasTex(512,256,(c,W,H)=>{ // x: 鞋跟→鞋尖 y: 高度
  c.fillStyle=s.a;c.fillRect(0,0,W,H);const poly=(p,k)=>{c.fillStyle=k;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0]*W,H*(1-q[1])):c.moveTo(q[0]*W,H*(1-q[1])));c.fill();};
  poly([[0,.2],[0,.75],[.09,.8],[.15,.2]],s.b);poly([[.8,.2],[.86,.42],[1,.42],[1,.2]],s.b);
  if(s.id==='volt')poly([[.2,.72],[.5,.5],[.44,.44],[.8,.22],[.42,.36],[.5,.43],[.24,.52]],s.b);
  else if(s.id==='rock'){poly([[.2,.22],[.32,.62],[.42,.62],[.34,.22]],s.b);poly([[.42,.22],[.52,.55],[.6,.52],[.54,.22]],s.b);}
  else if(s.id==='pegasus'){poly([[.16,.3],[.6,.52],[.74,.3],[.5,.38]],s.b);poly([[.16,.42],[.5,.62],[.58,.54]],s.b);}
  else poly([[.18,.28],[.44,.36],[.72,.56],[.52,.28],[.3,.2]],s.b);
  c.fillStyle=s.id==='dove'||s.id==='pegasus'?'#ffffff':s.b;c.fillRect(0,H*.8,W,H*.2);c.fillStyle='#1a1330';c.globalAlpha=.55;c.fillRect(0,H*.79,W,4);c.globalAlpha=1;c.fillStyle=s.id==='dove'?'#1e63ff':'#ffffff';c.fillRect(0,H*.88,W,H*.035);
});}
function shoeG(s,side=1){
  const St=[[-.088,.02,.07],[-.08,.036,.098],[-.05,.043,.112],[-.018,.043,.108],[.01,.044,.088],[.05,.049,.066],[.09,.052,.054],[.125,.046,.045],[.148,.03,.036],[.157,.008,.022]],N=20,pos=[],uv=[],idx=[],y0=-.045;
  St.forEach(([z,w,h],i)=>{for(let k=0;k<N;k++){const a=k/N*6.2832,ca=Math.cos(a),sa=Math.sin(a),x=Math.sign(ca)*Math.pow(Math.abs(ca),.7)*w*(sa<0?1.08:1-.35*sa),y=y0+(sa<0?.018*(1-Math.pow(-sa,.5)):.018+Math.pow(sa,.8)*(h-.018));pos.push(x+side*-.004*Math.max(0,z*8),y,z);uv.push((z+.088)/.245,(y-y0)/.115);}});
  const n=St.length;for(let i=0;i<n-1;i++)for(let k=0;k<N;k++){const a=i*N+k,b=i*N+(k+1)%N;idx.push(a,b,a+N,b,b+N,a+N);}
  for(const[o,f]of[[0,1],[(n-1)*N,0]]){for(let k=1;k<N-1;k++)f?idx.push(o,o+k+1,o+k):idx.push(o,o+k,o+k+1);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g=paint(g.toNonIndexed(),'#ffffff');
  const L=[];for(let i=0;i<4;i++)L.push(paint(at(cyl(.0045,.0045,.05-.003*i,6),0,.047-i*.0105,.008+i*.019,0,0,1.57),s.id==='volt'||s.id==='rock'?s.b:'#ffffff'));L.push(paint(at(new THREE.TorusGeometry(.033,.009,8,18),0,.062,-.045,1.4),s.b));
  const wing=(m,l,c)=>{for(let i=0;i<m;i++)L.push(paint(at(new THREE.ConeGeometry(.017,l*(1-i*.2),4),side*.05,.02+i*.02,-.075-i*.01,-1.85+i*.25,0,-side*.3,.45,1,1),c));};
  if(s.id==='pegasus')wing(4,.15,'#ffffff');if(s.id==='swallow')wing(3,.11,'#ffffff');
  g.userData={extra:merge(L)};return g;
}
function shoeMesh(s,side,ol){const g=new THREE.Group(),b=shoeG(s,side),m=toon({map:shoeTex(s),roughness:.3,envMapIntensity:.8},.25),a=new THREE.Mesh(b,m),c=new THREE.Mesh(b.userData.extra,toon({},.2));a.castShadow=true;g.add(a,c);return g;}
/* ---------- 角色：大頭短身，關節零件不描邊 ---------- */
const DIM={HIP:.46,UA:.215,FA:.195,TH:.215,SH:.2,S:.315,SX:.205,SY:.315,RS:1.22};
/* 服裝：每隻都有自己的帽盔（座標以頭為單位，半徑約 1），披風跟著球衣顏色 */
const HAT={
  // 力旺：飛行護目鏡推到額頭上，捲毛才看得到
  li:c=>{const L=[paint(at(new THREE.CylinderGeometry(1.0,1.12,.17,40,1,true),0,.66,-.03,.12,0,0,1.08,1,1),'#1b1c28')];for(const e of[-1,1])L.push(paint(at(cyl(.27,.27,.16,26),e*.31,.86,.86,1.05,0,e*-.12),'#c89a3a'),paint(at(cyl(.205,.205,.18,24),e*.31,.868,.872,1.05,0,e*-.12),'#ff5a2a'),paint(at(ball(1,10,8),e*.31-.07,.94,.93,1.05,0,.5,.07,.02,.035),'#ffffff'));L.push(paint(at(new THREE.BoxGeometry(.14,.08,.1),0,.86,.92),'#1b1c28'));return L;},
  sho:c=>[paint(at(cyl(1.24,1.32,.09,34),0,.93,-.08,.1),c.top),paint(at(cyl(.92,.98,.24,30),0,1.06,-.08,.08),c.trim),hg2(at(new THREE.ConeGeometry(.93,1.4,26),0,1.76,-.15,-.12,0,.1),c.top2,c.top,1,2.2),paint(at(ball(.2,14,10),-.1,2.44,-.25),c.trim)],
  natsu:c=>{const L=[hg2(at(ball(1,26,14),0,.86,-.04,0,0,0,.88,.52,.86),c.top2,c.top,.9,1.35),paint(at(cyl(1.0,1.12,.13,30),0,.94,-.05),c.trim),paint(at(cyl(.2,.2,.1,20),0,1.12,.8,1.3),c.bottom)];for(const e of[-1,1])L.push(...[0,1,2,3].map(k=>paint(at(new THREE.ConeGeometry(.12-.02*k,.4,8),e*(.2+k*.17),1.24+k*.2,.78-k*.03,0,0,-e*(1.05-k*.22)),c.bottom)));return L;},
  mame:c=>[hg2(at(ball(1,26,14),0,.9,-.05,0,0,0,.86,.46,.86),c.top2,c.top,.9,1.3),paint(at(ball(1,24,10),0,.95,.42,.12,0,0,.8,.07,.78),c.top2),paint(at(cyl(.88,.9,.14,28),0,.98,-.05),c.trim),paint(at(ball(1,14,10),.62,1.5,-.2,-.35,0,-.35,.09,.56,.2),'#ff4b3e'),paint(at(ball(1,14,10),.74,1.42,-.3,-.5,0,-.6,.08,.42,.16),'#ffffff')],
  rin:c=>{const L=[paint(at(new THREE.TorusGeometry(.86,.075,10,40),0,.86,-.02,1.5708-.12),c.trim),paint(at(new THREE.OctahedronGeometry(.2),0,1.12,.78,0,0,0,.8,1.35,.6),'#38b6ff')];for(const e of[-1,1])for(let k=1;k<4;k++)L.push(paint(at(new THREE.ConeGeometry(.1,.62-.13*k,8),e*k*.22,1.12-.03*k,.76-k*.07,.1,0,-e*.18*k),'#ffc83a'));return L;},
  gou:c=>{const L=[hg2(at(ball(1,26,14),0,.84,-.04,0,0,0,.92,.6,.9),'#4a5068','#aeb6cc',.85,1.4),paint(at(cyl(.96,1.0,.16,30),0,.9,-.04),'#ffc83a'),paint(at(new THREE.BoxGeometry(.16,.8,.1),0,1.18,.62,-.62),'#ffc83a')];for(const e of[-1,1])for(let k=0;k<5;k++)L.push(paint(at(ball(.22-.035*k,14,10),e*(.86+k*.17-(k>2?(k-2)*.08:0)),1.0+k*k*.075,0),k>3?'#6a5238':'#f4e8cc'));return L;},
  rei:c=>[paint(at(cyl(.8,.86,.26,28),0,1.0,-.05),c.top2),paint(at(new THREE.BoxGeometry(1.75,.1,1.75),0,1.17,-.05,.05,.785,0),c.top),paint(at(ball(.09,12,8),0,1.25,-.05),c.trim),paint(at(cyl(.025,.025,.95,6),.45,1.24,.3,1.5708,0,.9),'#ffc83a'),paint(at(cyl(.09,.13,.36,12),.93,1.0,.6),'#ffc83a')],
  ren:c=>[hg2(at(ball(1,28,14),.12,1.62,-.05,0,0,-.24,1.05,.34,.98),c.top2,c.top,1.4,1.9),paint(at(cyl(.7,.74,.16,28),0,1.4,-.04,0,0,-.16),c.trim),paint(at(ball(1,14,10),.98,1.98,-.12,-.2,0,-.75,.09,.6,.2),'#ffffff'),paint(at(ball(.12,12,10),.62,1.5,.5),'#ffc83a')],
  jun:c=>{const r=.62,L=[paint(at(cyl(r+.04,r,.26,28),0,1.0,-.05),c.trim),hg2(at(ball(1,20,12),0,1.05,-.05,0,0,0,.56,.36,.56),'#8a0c20',c.top2,1,1.4)];for(let i=0;i<7;i++){const q=i*.8976+1.5708;L.push(paint(at(new THREE.ConeGeometry(.15,.46,6),Math.cos(q)*r,1.3,-.05+Math.sin(q)*r),c.trim),paint(at(ball(.085,12,8),Math.cos(q)*r,1.56,-.05+Math.sin(q)*r),i?'#ffffff':'#ff3b4e'));}return L;},
  bo:c=>[paint(at(cyl(1.02,1.02,.12,30),0,.95,0),c.top2),hg2(at(ball(1,24,14),0,.95,0,0,0,0,.86,.55,.86),c.top2,c.top,.9,1.4),paint(at(new THREE.BoxGeometry(.14,.5,1.2),0,1.36,.02),'#ffc83a'),hg2(at(ball(1,18,12),0,1.72,-.18,-.3,0,0,.12,.34,.62),'#c81e30','#ff5a4a',1.4,2)],
  mi:c=>{const L=[hg2(at(ball(1,26,14),0,.95,-.05,0,0,0,.8,.5,.78),c.top2,c.top,.9,1.4),paint(at(cyl(.84,.86,.12,28),0,1.02,-.05),c.bottom)];for(const[a,z]of[[0,.66],[2.3,.6],[-2.3,.6]])L.push(paint(at(ball(1,22,12),Math.sin(a)*z,1.12,Math.cos(a)*z-.05,-.35*Math.cos(a),a,0,.86,.3,.12),c.top2));L.push(paint(at(ball(.15,14,10),0,1.16,.78,0,0,0,1,.9,.4),'#ffffff'),...[-1,0,1].map(k=>paint(at(ball(.065,10,8),k*.15,1.34-Math.abs(k)*.04,.76,0,0,0,1,1,.4),'#ffffff')));return L;},
  ko:c=>[paint(at(cyl(1.3,1.36,.09,34),0,.95,-.06,.05,0,-.12),c.top2),paint(at(cyl(.72,.86,.5,28),0,1.2,-.08),c.top),paint(at(cyl(.87,.89,.14,28),0,1.04,-.08),'#ffc83a'),...[0,1,2].map(k=>paint(at(ball(1,14,10),.7+k*.16,1.5-k*.02,-.35-k*.22,-.7-k*.25,0,-.6-k*.2,.13,.5,.24),k%2?'#ffe2d8':'#ffffff'))],
  tu:c=>{const L=[paint(at(cyl(.7,.68,.16,28),0,.98,-.03),'#dff4ff')];for(let i=0;i<9;i++){const q=i*.698+1.5708,h=[.95,.62,.45,.6,.4,.4,.6,.45,.62][i];L.push(hg2(at(new THREE.ConeGeometry(.15,h,5),Math.cos(q)*.66,1.03+h/2,-.03+Math.sin(q)*.66,Math.sin(q)*.2,0,-Math.cos(q)*.2),'#7ab8ff','#ffffff',1,1.6));}L.push(paint(at(new THREE.OctahedronGeometry(.13),0,1.05,.7),c.top));return L;}
};
const hg2=(g,lo,hi,y0,y1)=>{const M=mixer();return vp(g,(x,y)=>M.set(lo).to(hi,smooth(y0,y1,y)).c);};
function capeG(c1,c2,len){const g=new THREE.PlaneGeometry(1,1,14,9),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=.5-p.getY(i),a=u*(1.15+.25*v),R=.17+v*.27;p.setXYZ(i,Math.sin(a)*R,-v*len-(v>.95?Math.abs(Math.sin(u*5))*.035:0),-Math.cos(a)*R*(1+.12*Math.sin(u*9)*v)-.02-v*.05);}g.computeVertexNormals();return hg2(g,c2,c1,-len,-.14);}
function buildChar(ch,rk,se,lv=0){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);const mat=toon({},.34),w=ch.wide||1,{UA,FA,TH,SH,S,SX,SY,RS}=DIM,F=ch.fur,b=ch.sp;
  const part=(geo,parent,m=mat)=>{const g=new THREE.Group(),q=new THREE.Mesh(geo,m);q.castShadow=true;q.receiveShadow=true;g.add(q);geo.userData={};parent.add(g);return g;};
  // 梨形身體＋球衣貼圖
  const prof=[[.001,-.1],[.15,-.095],[.2,-.04],[.215,.03],[.21,.12],[.19,.22],[.16,.31],[.12,.37],[.07,.4],[.001,.41]].map(q=>new THREE.Vector2(q[0]*w,q[1]));
  let tg=new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(Math.round(34*LOD)),Math.round(44*LOD));at(tg,0,0,0,0,0,0,1.04,1,.86);tg.computeVertexNormals();
  const jt=canvasTex(1024,512,(c,W,H)=>{const Y=v=>H*(1-v);c.fillStyle=ch.top;c.fillRect(0,0,W,H);
    const band=(o,h,col)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<=64;i++)c.lineTo(i/64*W,Y(.42+o+h-.13*Math.sin(i/64*6.2832)));for(let i=64;i>=0;i--)c.lineTo(i/64*W,Y(.42+o-.13*Math.sin(i/64*6.2832)));c.fill();};
    if(b==='french'){c.fillStyle=ch.trim;for(const u of[0,1]){c.save();c.translate(u*W,Y(.52));c.beginPath();c.moveTo(-150,-120);c.quadraticCurveTo(-60,10,0,40);c.quadraticCurveTo(60,10,150,-120);c.lineTo(110,-130);c.quadraticCurveTo(50,-40,0,-22);c.quadraticCurveTo(-50,-40,-110,-130);c.fill();c.restore();}}
    else{band(-.7,.7,ch.top2);band(0,.075,ch.trim);}
    c.fillStyle=ch.top2;c.fillRect(0,Y(.2),W,H*.2);c.fillStyle=ch.trim;c.fillRect(0,Y(.9),W,H*.045);
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const t=(q,x,y,z)=>{c.font='900 '+z+'px Fredoka,'+FONT;c.lineWidth=z*.2;c.strokeStyle='#ffffff';c.fillStyle='#22264f';c.strokeText(q,x,y);c.fillText(q,x,y);};
    c.lineWidth=2;for(let y=0;y<H;y+=9)for(let x=(y/9%2)*7;x<W;x+=14){c.strokeStyle='rgba(20,10,50,.1)';c.beginPath();c.moveTo(x,y);c.lineTo(x+7,y+6);c.lineTo(x+14,y);c.stroke();c.strokeStyle='rgba(255,255,255,.09)';c.beginPath();c.moveTo(x,y+3);c.lineTo(x+7,y+9);c.lineTo(x+14,y+3);c.stroke();}
    for(let i=0;i<16;i++){const x=(i+.5)/16*W,q=c.createLinearGradient(x-30,0,x+30,0);q.addColorStop(0,'rgba(15,5,45,0)');q.addColorStop(.5,`rgba(15,5,45,${.05+.07*(i%3)/2})`);q.addColorStop(1,'rgba(255,255,255,.05)');c.fillStyle=q;c.beginPath();c.moveTo(x-26,Y(.2));c.quadraticCurveTo(x+(i%2?18:-18),Y(.42),x-8,Y(.62));c.lineTo(x+20,Y(.62));c.quadraticCurveTo(x+(i%2?40:6),Y(.4),x+26,Y(.2));c.fill();}
    c.setLineDash([11,8]);c.lineWidth=3;c.strokeStyle='rgba(255,255,255,.6)';for(const v of[.235,.875]){c.beginPath();c.moveTo(0,Y(v));c.lineTo(W,Y(v));c.stroke();}for(const u of[.25,.75]){c.beginPath();c.moveTo(u*W,Y(.2));c.lineTo(u*W,Y(.88));c.stroke();}c.setLineDash([]);
    c.fillStyle='rgba(20,10,50,.16)';for(let x=0;x<W;x+=12)c.fillRect(x,Y(.945),4,H*.045);
    c.fillStyle='#ffffff';c.beginPath();c.arc(W/2,Y(.52),88,0,7);c.fill();c.strokeStyle=ch.trim;c.lineWidth=12;c.stroke();c.lineWidth=0;c.fillStyle='#22264f';c.font='900 '+(ch.num.length>1?108:132)+'px Fredoka,'+FONT;c.fillText(ch.num,W/2,Y(.505));
  });
  const torso=new THREE.Group();body.add(torso);const tm=new THREE.Mesh(paint(tg.toNonIndexed(),'#ffffff'),toon({map:jt,roughness:.9},.16));tm.castShadow=true;tm.receiveShadow=true;torso.add(tm);
  part(merge([-1,1].map(e=>paint(at(ball(.088*w,18,14),e*SX*w*.93,SY-.01,0),ch.top2))),torso);
  // 短褲
  const hips=part(merge([paint(at(ball(.205*w,26,18),0,-.025,0,0,0,0,1.03,.68,.86),ch.bottom),paint(at(new THREE.TorusGeometry(.208*w,.017,8,36),0,.035,0,1.5708,0,0,1.02,.86,1),ch.trim)]),body);
  // 尾巴：多節串接，擺動時會甩
  const tail=[];{const T={tabby:[8,.055,.05,.082],siam:[9,.045,.032,.085],british:[6,.075,.062,.078],bengal:[9,.062,.06,.085],calico:[8,.055,.048,.082],persian:[6,.095,.12,.085],dalma:[7,.045,.018,.08]}[b];let pr=hips;
    if(T)for(let i=0;i<T[0];i++){const u=i/(T[0]-1),r=lerp(T[1],T[2],u),c=b==='siam'?ch.mark:b==='tabby'||b==='bengal'?(i%2||u===1?ch.mark:F):b==='calico'?(i%4<2?'#f08a2c':i>5?ch.mark:F):b==='dalma'?(i%3===1?ch.mark:F):F;const g=part(merge([paint(ball(r,16,12),c),paint(at(cyl(r*.98,r,T[3],16),0,0,-T[3]/2,1.5708),c)]),pr);g.position.set(0,i?0:.02,i?-T[3]:-.16*w);tail.push(g);pr=g;}
    else{const L=[];if(b==='shiba'||b==='husky')L.push(paint(at(new THREE.TorusGeometry(.095,.062,12,24,4.7),0,.12,-.05,0,1.5708,.8),F),paint(at(ball(.066,14,10),0,.2,0),ch.fur2));else if(b==='curly')for(let i=0;i<9;i++){const u=i/8,q=-.5+u*3.5;L.push(paint(at(ball(.04+.052*Math.sin(Math.min(1,u*1.25)*2.2),14,10),0,.1+Math.sin(q-1)*.11,-.02-Math.cos(q-1)*.085-.03),i%2?F:ch.fur2));}
      else if(b==='poodle')L.push(paint(at(cyl(.025,.03,.16,10),0,.05,-.05,-.7),F),paint(at(ball(.095,18,14),0,.15,-.12),ch.fur2));else L.push(paint(at(ball(b==='corgi'?.085:.06,18,14),0,.02,0),b==='corgi'?ch.fur2:F));
      const g=part(merge(L),hips);g.position.set(0,.02,-.17*w);tail.push(g);}}
  // 頭
  const head=new THREE.Group();torso.add(head);head.position.set(0,.37,.015);const hm=buildHead(ch,mat);hm.scale.setScalar(S);hm.position.y=S*.8;head.add(hm);
  const tails=[];if(ch.band&&!HAT[ch.id])for(const e of[-1,1]){const t=part(merge([paint(at(ball(1,14,10),0,-.12,0,0,0,0,.045,.14,.018),ch.band)]),head);t.position.set(e*.03,S*1.18,-S*1.05);tails.push(t);}
  // 手腳
  const cape=new THREE.Group();cape.position.y=.34;{const q=new THREE.Mesh(merge([capeG(ch.cape||ch.top,ch.top2,.6)]),toon({side:THREE.DoubleSide},.15));q.geometry.type='PlaneGeometry';q.castShadow=true;q.receiveShadow=true;cape.add(q,new THREE.Mesh(paint(at(ball(.045,12,10),0,-.03,.185),ch.trim),mat));torso.add(cape);}
  if(HAT[ch.id]){const q=new THREE.Mesh(merge(HAT[ch.id](ch).map(g=>g.index?g.toNonIndexed():g)),mat);q.receiveShadow=true;hm.add(q);}
  const paw=b==='siam'?ch.mark:b==='corgi'||b==='husky'||b==='shiba'||b==='calico'||b==='curly'?ch.fur2:F,fluff=(r,y)=>b==='curly'?Array.from({length:8},(_,i)=>paint(at(ball(.036,12,9),Math.cos(i*.785)*r,y+(i%2?.014:-.012),Math.sin(i*.785)*r),i%2?F:ch.fur2)):[];
  const arm=e=>({u:part(merge([limbG(.062*w,.055*w,UA,F),paint(at(cyl(.077*w,.09*w,.125,20),0,-.045,0),ch.top2),paint(at(new THREE.TorusGeometry(.086*w,.014,8,24),0,-.105,0,1.5708),ch.trim)]),body),
    f:part(merge([...fluff(.052*w,-FA*.42),limbG(.055*w,.05*w,FA,F),paint(at(cyl(.063*w,.063*w,.055,20),0,-FA+.055,0),ch.trim),paint(at(ball(.082*w,20,16),0,-FA-.035,.004,0,0,0,.95,1,1.02),paw),paint(at(ball(.036*w,14,10),-e*.055,-FA-.02,.055),paw),...[-1,0,1].map(i=>paint(at(ball(.036*w,14,10),i*.042,-FA-.097+Math.abs(i)*.012,.018),paw)),paint(at(ball(1,14,10),0,-FA-.04,-.066,0,0,0,.034,.03,.02),'#ff9fb0'),...[-1,0,1].map(i=>paint(at(ball(1,10,8),i*.034,-FA-.088+Math.abs(i)*.01,-.045,0,0,0,.013,.014,.012),'#ff9fb0'))]),body)});
  const leg=e=>({t:part(merge([limbG(.09*w,.072*w,TH,F),paint(at(cyl(.108*w,.118*w,.125,24),0,-.055,0),ch.bottom),paint(at(new THREE.TorusGeometry(.114*w,.014,8,28),0,-.115,0,1.5708),ch.trim)]),body),s:part(merge([...fluff(.07*w,-SH*.42),limbG(.072*w,.062*w,SH,F),paint(at(cyl(.074*w,.07*w,.1,20),0,-SH+.055,0),'#ffffff'),paint(at(new THREE.TorusGeometry(.074*w,.013,8,24),0,-SH+.105,0,1.5708),ch.trim)]),body),f:(()=>{const g=shoeMesh(se,e);g.scale.setScalar(1.6*Math.sqrt(w));body.add(g);return g;})()});
  const racket=buildRacket(rk,lv);racket.children.forEach(o=>o.castShadow=true);racket.scale.setScalar(RS);body.add(racket);
  const k=1.06*ch.h;root.scale.setScalar(k);
  const aR=arm(-1),aL=arm(1),lR=leg(-1),lL=leg(1);inkify(root);
  return{root,body,torso,hips,head,tails,tail,cape,aR,aL,lR,lL,racket,ch,w,k,setMood:hm.userData.mood,big:1,sq:0,
    H:V3(-.32,.8,.28),D:V3(0,.8,.6),lean:0,twist:0,low:0,yaw:0,blink:2};
}

const DN=V3(0,-1,0),_d=V3(),_p=V3(),_m=V3();
function ik(a,b,l1,l2,pole,gu,gl){
  _d.copy(b).sub(a);let d=_d.length();const mx=(l1+l2)*.998;if(d>mx){b.copy(a).addScaledVector(_d,mx/d);d=mx;}_d.normalize();
  const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),s=Math.sqrt(1-c*c);_p.copy(pole).addScaledVector(_d,-pole.dot(_d));if(_p.lengthSq()<1e-5)_p.set(0,0,1);_p.normalize();
  _m.copy(a).addScaledVector(_d,l1*c).addScaledVector(_p,l1*s);
  gu.position.copy(a);gu.quaternion.setFromUnitVectors(DN,V3().copy(_m).sub(a).normalize());gl.position.copy(_m);gl.quaternion.setFromUnitVectors(DN,V3().copy(b).sub(_m).normalize());
}
/* 目標值以「慣用肩」為原點、手臂長為單位，換角色體型也適用 */
const SW={over:{w:[[-.42,.42,-.35],[-.1,.35,-.9]],f:[[.62,-.55,.72],[.5,-.65,.5]],t:[-.8,.7],l:[-.16,.4]},side:{w:[[-.95,-.1,-.4],[-.75,.4,-.55]],f:[[.75,.25,.75],[.75,.45,.45]],t:[-.65,.6],l:[.06,.22]},under:{w:[[-.6,-.8,-.35],[-.55,-.35,-.75]],f:[[.35,.65,.75],[.2,.95,.15]],t:[-.35,.4],l:[.3,.06]}};
const REST=[[-.42,-.28,.78],[-.12,.8,.5]],AL=.4;
