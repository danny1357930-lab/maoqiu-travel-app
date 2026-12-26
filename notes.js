'use strict';
/* 景點的筆記和照片。筆記跟著行程存（t.notes = {景點代號:{t:文字, p:[照片代號]}}），
   照片檔案比較大，縮小後另外存在這台裝置的 IndexedDB，行程裡只記代號。 */
const Notes=(()=>{
const MAX=500,PICS=6,ID=/^p\d{13}_[a-z0-9]{6}$/,has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const one=x=>{if(!x||typeof x!=='object')return null;const t=typeof x.t==='string'?x.t.replace(/\r\n?/g,'\n').trim().slice(0,MAX):'',p=[...new Set(Array.isArray(x.p)?x.p:[])].filter(i=>typeof i==='string'&&ID.test(i)).slice(0,PICS);return t||p.length?{t,p}:null;};
const clean=(q,ok)=>{const o={};if(q&&typeof q==='object')for(const k of Object.keys(q))if(has(q,k)&&ok(k)){const x=one(q[k]);if(x)o[k]=x;}return o;};
const of=(t,id)=>t.notes&&has(t.notes,id)?t.notes[id]:null;
/* 回傳新的行程；空的就拿掉 */
const put=(t,id,x)=>{const n=Object.assign({},t.notes),y=one(x);if(y)n[id]=y;else delete n[id];return Object.assign({},t,{notes:n});};
const pics=L=>new Set(L.filter(Boolean).flatMap(t=>Object.values(t.notes||{}).flatMap(x=>x.p)));
/* ---------- 照片 ---------- */
const mem=new Map();let db=null;
const base=()=>db||(db=new Promise((ok,no)=>{const q=indexedDB.open('lvri-photos',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);q.onblocked=()=>no(Error('blocked'));}).catch(e=>{db=null;throw e;}));
const run=async(mode,f)=>{const d=await base();return new Promise((ok,no)=>{const x=d.transaction('p',mode),q=f(x.objectStore('p'));x.oncomplete=()=>ok(q&&q.result);x.onerror=x.onabort=()=>no(x.error);});};
const get=async id=>{if(mem.has(id))return mem.get(id);const v=await run('readonly',s=>s.get(id)).catch(()=>null);if(v)mem.set(id,v);return v||null;};
const load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('讀不到'));i.src=u;});
const small=(i,max,q)=>{const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*k));c.height=Math.max(1,Math.round(i.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);if(!q)return c;const u=c.toDataURL('image/jpeg',q);c.width=c.height=1;return u;};
/* 縮成長邊 1280，順便去掉照片裡的拍攝地點；存不進去會丟錯誤 */
async function add(file){
  const u=URL.createObjectURL(file);let i;try{i=await load(u);}finally{URL.revokeObjectURL(u);}
  const v={b:small(i,1280,.82),s:small(i,360,.8),w:i.naturalWidth,h:i.naturalHeight},id='p'+Date.now()+'_'+Math.random().toString(36).slice(2,8).padEnd(6,'0');
  await run('readwrite',s=>s.put(v,id));mem.set(id,v);if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});return id;
}
/* 沒有行程在用的照片，過一天就清掉（剛加還沒存的不動） */
async function sweep(L){try{const use=pics(L),old=Date.now()-864e5;for(const k of await run('readonly',s=>s.getAllKeys()))if(!use.has(k)&&+String(k).slice(1,14)<old)await run('readwrite',s=>s.delete(k));}catch(e){}}
/* 報告用：縮小過的圖 */
async function draws(t){const o={};for(const id of pics([t])){const v=await get(id);if(v)try{o[id]=small(await load(v.b),760);}catch(e){}}return o;}
/* 在筆記裡加一行；已經有就拿掉。太長加不下就回傳 null */
const line=(t,s)=>{const L=t.split('\n'),i=L.findIndex(x=>x.trim()===s);if(i>=0){L.splice(i,1);return L.join('\n');}const n=t.trimEnd()?t.trimEnd()+'\n'+s:s;return n.length>MAX?null:n;};
const hasLine=(t,s)=>t.split('\n').some(x=>x.trim()===s);
return{line,hasLine,MAX,PICS,clean,of,put,pics,get,add,sweep,draws};
})();
if(typeof module!=='undefined')module.exports=Notes;
