import {readInventory} from './inventory.js';
let queue=Promise.resolve();
export function industrial(db,req,member,user){
 const job=queue.then(()=>handle(db,req,member,user)); queue=job.catch(()=>{}); return job;
}
async function handle(db,req,member,user){
 const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
 if(!member)return reply({error:'Şirket üyeliği gerekli.'},403);
 const {state}=await readInventory(db,member.id);
 const allowed=new Set(state.products.filter(p=>member.role==='owner'||p.branch===member.branch).map(p=>p.id));
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
const levels=['zone','aisle','rack','level','bin'];
const warehouses=[...(state.warehouses||[])];
for(const branch of state.branches||[])if(!warehouses.some(w=>w.id==='main-'+branch.id))warehouses.push({id:'main-'+branch.id,branch:branch.id});
const permitted=new Set(warehouses.filter(w=>member.role==='owner'||w.branch===member.branch).map(w=>w.id));
const locations=async()=> (await q('SELECT id,warehouse,parent,kind,code,name,capacity,unit,status FROM v7_wms_locations WHERE company=? ORDER BY code',member.id).all()).results.filter(r=>permitted.has(r.warehouse));
 if(req.method==='GET')return reply({locations:await locations(),history:(await q('SELECT * FROM v7_wms_history WHERE company=? ORDER BY at DESC LIMIT 1000',member.id).all()).results.filter(r=>permitted.has(r.warehouse)).slice(0,200),rows:(await q('SELECT product,metadata,updated FROM v7_industrial WHERE company=?',member.id).all()).results.filter(r=>allowed.has(r.product)).map(r=>({...JSON.parse(r.metadata),product:r.product,updated:r.updated}))});
 if(req.method!=='POST'||req.headers.get('X-Ege-Request')!=='1'||!['owner','manager'].includes(member.role))return reply({error:'Yetki gerekli.'},403);
 const b=await req.json().catch(()=>null);
if(b?.action==='create-location'){
 if(!permitted.has(b.warehouse))return reply({error:'Depo yetkisi gerekli.'},403);
 const rows=await locations();const parent=b.parent?rows.find(r=>r.id===b.parent&&r.warehouse===b.warehouse):null;
 if(b.parent&&!parent)return reply({error:'Üst konum bulunamadı.'},404);
 const kind=levels[parent?levels.indexOf(parent.kind)+1:0];
 if(!kind||b.kind!==kind||typeof b.code!=='string'||!/^[A-Za-z0-9_-]{1,24}$/.test(b.code)||typeof b.name!=='string'||!b.name.trim()||b.name.length>80)return reply({error:'Konum bilgileri geçersiz.'},400);
 const capacity=b.capacity===null?null:b.capacity;
 if(capacity!==null&&(kind!=='bin'||typeof capacity!=='number'||!Number.isFinite(capacity)||capacity<=0||capacity>1e9||!['adet','kg','m3','palet'].includes(b.unit)))return reply({error:'Kapasite geçersiz.'},400);
 if(!['active','inactive','maintenance'].includes(b.status))return reply({error:'Durum geçersiz.'},400);
 const code=b.code.toUpperCase();const id=crypto.randomUUID();
 try{await q('INSERT INTO v7_wms_locations(company,id,warehouse,parent,kind,code,name,capacity,unit,status) VALUES(?,?,?,?,?,?,?,?,?,?)',member.id,id,b.warehouse,parent?.id||'',kind,code,b.name.trim(),capacity,capacity===null?'':b.unit,b.status).run();}catch(e){if(String(e).includes('UNIQUE'))return reply({error:'Bu kod zaten mevcut.'},409);throw e;}
 return reply({ok:true,id});
 }
  if(!b||!allowed.has(b.product))return reply({error:'Malzeme bulunamadı.'},404);
 const m={};for(const k of ['zone','aisle','rack','level','bin','lot','expiry']){if((k==='aisle'||k==='level')&&b[k]===undefined)b[k]='';if(typeof b[k]!=='string'||b[k].length>80)return reply({error:'Alan geçersiz.'},400);m[k]=b[k].trim();}
 if(m.expiry&&(!/^\d{4}-\d{2}-\d{2}$/.test(m.expiry)||!Number.isFinite(Date.parse(m.expiry))||new Date(m.expiry).toISOString().slice(0,10)!==m.expiry))return reply({error:'Tarih geçersiz.'},400);
 if(!['raw','semi','finished','other'].includes(b.kind)||!['unchecked','accepted','quarantine','rejected'].includes(b.quality))return reply({error:'Sınıf geçersiz.'},400);
 m.kind=b.kind;m.quality=b.quality;
 const p=state.products.find(x=>x.id===b.product);
 const warehouse=p.warehouse||'main-'+p.branch;
 const locs=(await locations()).filter(x=>x.warehouse===warehouse);
 const keys=['zone','aisle','rack','level','bin'];
 const norm=x=>String(x||'').trim().toLowerCase().replace('m³','m3');
 const address=x=>JSON.stringify(keys.map(k=>norm(x[k])));
 const oldRow=await q('SELECT metadata FROM v7_industrial WHERE company=? AND product=?',member.id,b.product).first();
 const old=oldRow?JSON.parse(oldRow.metadata):{};
 const changed=address(old)!==address(m);
 if(changed&&locs.length){
  let parent='';let target;
  for(const key of keys){target=locs.find(x=>x.parent===parent&&x.kind===key&&norm(x.code)===norm(m[key]));if(!target||target.status!=='active')return reply({error:'Aktif ve tanımlı depo adresi seçin.'},400);parent=target.id;}
  if(target.capacity!==null){
   const all=(await q('SELECT product,metadata FROM v7_industrial WHERE company=?',member.id).all()).results;
   const ids=new Set(all.filter(r=>address(JSON.parse(r.metadata))===address(m)).map(r=>r.product));
   const ps=state.products.filter(x=>(x.warehouse||'main-'+x.branch)===warehouse&&(ids.has(x.id)||x.id===p.id));
   if(ps.some(x=>norm(x.unit)!==norm(target.unit)))return reply({error:'Kapasite birimi stok birimiyle eşleşmiyor.'},409);
   if(ps.reduce((n,x)=>n+x.quantity,0)>target.capacity)return reply({error:'Hedef kapasitesi yetersiz.'},409);
  }
 }
 const at=new Date().toISOString();
 const statements=[q('INSERT INTO v7_industrial(company,product,metadata,updated,actor) VALUES(?,?,?,?,?) ON CONFLICT(company,product) DO UPDATE SET metadata=excluded.metadata,updated=excluded.updated,actor=excluded.actor',member.id,b.product,JSON.stringify(m),at,user)];
 if(changed)statements.push(q('INSERT INTO v7_wms_history(company,id,warehouse,product,name,quantity,unit,source,target,at,actor) VALUES(?,?,?,?,?,?,?,?,?,?,?)',member.id,crypto.randomUUID(),warehouse,p.id,p.name,p.quantity,p.unit||'',keys.map(k=>old[k]||'').join('/'),keys.map(k=>m[k]||'').join('/'),at,user));
 await db.batch(statements);return reply({ok:true});
}
