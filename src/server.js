import seed from '../data/seed.json';
import guide from '../UPDATE_WORKFLOW.md';
import html from './index.html';
import client from '../build/client.js';
const KEY='radar/data-v1.json';
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export function validate(item){
 if(!item || !/^[\w-]{1,100}$/.test(item.id))throw Error('无效 ID');
 for(const k of ['title','type','country','city','status','summary','source','precision'])if(typeof item[k]!=='string'||!item[k]||item[k].length>4000)throw Error('无效字段 '+k);
 if(!['招采','赛事','项目'].includes(item.type))throw Error('无效类型');
 if(!['招标中','征集中','采购意向','待核验','已中标','已截止','已结束','项目线索'].includes(item.status))throw Error('无效状态');
 if(!Number.isFinite(item.lat)||Math.abs(item.lat)>90||!Number.isFinite(item.lon)||Math.abs(item.lon)>180)throw Error('无效坐标');
 if(!item.url||new URL(item.url).protocol!=='https:')throw Error('缺少 HTTPS 原文');
 for(const k of ['published','deadline','registrationDeadline'])if(item[k]&& !Number.isFinite(Date.parse(item[k])))throw Error('无效日期');
 if(['招标中','征集中'].includes(item.status)&&!item.deadline)throw Error('开放机会须有已核验截止时间');
 return {...item,demo:false};
}
export function mergeData(old,items,sources,now=new Date().toISOString()){
 const map=new Map(old.items.map(i=>[i.id,i]));let added=0;
 for(const raw of items){const i=validate(raw);const existing=map.get(i.id)||old.items.find(x=>x.url===i.url&&x.title===i.title);if(!existing)added++;const id=existing?.id||i.id;map.set(id,{...i,id,firstSeen:existing?.firstSeen||now,verifiedAt:now});}
 const sourceMap=new Map(old.sources.map(s=>[s.name,s]));for(const s of sources){if(typeof s.name!=='string'||typeof s.status!=='string'||!s.url||new URL(s.url).protocol!=='https:')throw Error('无效来源');sourceMap.set(s.name,{name:s.name,url:s.url,status:s.status,checkedAt:now});}
 return {...old,items:[...map.values()],sources:[...sourceMap.values()],updatedAt:now,lastRun:{at:now,added,checked:items.length},history:[{at:now,added,checked:items.length},...(old.history||[])].slice(0,30)};
}
async function read(env){const v=await env.BUCKET.get(KEY);return v?await v.json():structuredClone(seed);}
export default {async fetch(req,env){
 const u=new URL(req.url);try{
 if(u.pathname==='/api/ledger'&&req.method==='GET'){
 const entries={};let cursor;do{const listing=await env.BUCKET.list({prefix:'radar/ledger/',cursor});for(const o of listing.objects||[]){const v=await env.BUCKET.get(o.key);if(v)entries[o.key.split('/').pop()]=await v.json();}cursor=listing.truncated?listing.cursor:undefined;}while(cursor);return json(entries);
 }
 if(u.pathname.startsWith('/api/ledger/')&&req.method==='POST'){
 const origin=req.headers.get('origin');if(origin&&origin!==u.origin)return json({error:'Forbidden origin'},403);
 const id=decodeURIComponent(u.pathname.split('/').pop());if(!/^[\w-]{1,100}$/.test(id))return json({error:'Invalid ID'},400);
 const text=await req.text();if(text.length>12000)return json({error:'Too large'},413);const patch=JSON.parse(text);const key='radar/ledger/'+id;const o=await env.BUCKET.get(key);const item=o?await o.json():{};
 for(const [k,v] of Object.entries(patch)){if(k==='favorite'&&typeof v==='boolean')item[k]=v;else if(k==='stage'&&['','已联系','待回访','已完成','不跟进'].includes(v))item[k]=v;else if(k==='notes'&&typeof v==='string'&&v.length<=4000)item[k]=v;else if(k==='followDate'&&typeof v==='string'&&(!v||/^\d{4}-\d{2}-\d{2}$/.test(v)))item[k]=v;else return json({error:'Invalid field'},400);}
 item.updatedAt=new Date().toISOString();await env.BUCKET.put(key,JSON.stringify(item));return json(item);
 }
 if(u.pathname==='/api/update-guide')return new Response(guide,{headers:{'content-type':'text/plain;charset=utf-8'}});
 if(u.pathname==='/api/data')return json(await read(env));
 if(u.pathname==='/api/update'&&req.method==='POST'){
 // This shared writer relies on Sites' owner-private dispatch boundary. Keep this Site private.
 const origin=req.headers.get('origin');if(origin&&origin!==u.origin)return json({error:'Forbidden origin'},403);
 const raw=await req.text();if(raw.length>500000)return json({error:'Payload too large'},413);
 const body=JSON.parse(raw);if(!Array.isArray(body.items)||body.items.length>100||!Array.isArray(body.sources))return json({error:'Invalid update'},400);
 const old=await read(env);if(body.expectedRevision!==old.updatedAt)return json({error:'Revision conflict; read data again'},409);
 const next=mergeData(old,body.items,body.sources);await env.BUCKET.put(KEY,JSON.stringify(next),{httpMetadata:{contentType:'application/json'}});
 return json({ok:true,updatedAt:next.updatedAt,added:next.lastRun.added,total:next.items.length});
 }
 if(u.pathname==='/api/schedule'&&req.method==='POST'){
 const origin=req.headers.get('origin');if(origin&&origin!==u.origin)return json({error:'Forbidden origin'},403);
 const b=await req.json();if(typeof b.enabled!=='boolean'||typeof b.description!=='string')return json({error:'Invalid schedule'},400);
 await env.BUCKET.put('radar/schedule.json',JSON.stringify({enabled:b.enabled,description:b.description}));return json({ok:true});
 }
 if(u.pathname==='/api/schedule') {const s=await env.BUCKET.get('radar/schedule.json');return json(s?await s.json():{enabled:false,description:'每日更新尚未启用'});}
 if(u.pathname==='/app.js')return new Response(client,{headers:{'content-type':'text/javascript;charset=utf-8','cache-control':'no-cache'}});
 if(u.pathname==='/'||u.pathname==='/index.html')return new Response(html,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-cache','x-content-type-options':'nosniff'}});
 return new Response('Not found',{status:404});
 }catch(e){return json({error:String(e.message)},400);}
}};
