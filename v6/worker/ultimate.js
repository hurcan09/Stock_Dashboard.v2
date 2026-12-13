export async function ultimate(db,req,member,user,env){
 const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
 if(!member)return reply({error:'Şirket üyeliği gerekli.'},403);
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const owner=member.role==='owner',write=owner||member.role==='manager';
 const row=await q('SELECT data FROM v6_inventory WHERE company=?',member.id).first();
 const state=JSON.parse(row?.data||'{}');
 const allowed=(state.products||[]).filter(p=>owner||p.branch===member.branch);
 const ids=new Set(allowed.map(p=>p.id));
 const admin=!!env.EGE_SUPERADMIN_ID&&user===env.EGE_SUPERADMIN_ID;
 if(req.method==='GET'){
 const rows=(await q('SELECT product,metadata FROM v6_ultimate WHERE company=?',member.id).all()).results.filter(r=>ids.has(r.product));
 const plan=await q('SELECT plan,expires FROM v6_plans WHERE company=?',member.id).first();
 const companies=admin?(await q('SELECT c.id,c.name,p.plan,p.expires FROM v6_companies c LEFT JOIN v6_plans p ON p.company=c.id').all()).results:[];
 return reply({rows:rows.map(r=>({product:r.product,...JSON.parse(r.metadata)})),plan,admin,companies});
 }
 if(req.method!=='POST'||req.headers.get('X-Ege-Request')!=='1')return reply({error:'İstek doğrulanamadı.'},403);
 const b=await req.json().catch(()=>null);if(!b)return reply({error:'Geçersiz veri.'},400);
 if(b.action==='plan'){
 if(!admin)return reply({error:'Platform yetkisi gerekli.'},403);
 if(!['trial','basic','pro'].includes(b.plan)||!/^\d{4}-\d{2}-\d{2}$/.test(b.expires)||!await q('SELECT id FROM v6_companies WHERE id=?',b.company).first())return reply({error:'Geçersiz paket.'},400);
 await q('INSERT INTO v6_plans(company,plan,expires) VALUES(?,?,?) ON CONFLICT(company) DO UPDATE SET plan=excluded.plan,expires=excluded.expires',b.company,b.plan,b.expires).run();return reply({ok:true});
 }
 if(!write||!ids.has(b.product))return reply({error:'Malzeme yetkisi gerekli.'},403);
 const m={};for(const k of ['lot','expiry','shelf','serial']){if(typeof b[k]!=='string'||b[k].length>100)return reply({error:'Geçersiz alan.'},400);m[k]=b[k];}
 if(m.expiry&&!/^\d{4}-\d{2}-\d{2}$/.test(m.expiry))return reply({error:'Geçersiz SKT.'},400);
 for(const k of ['maximum','sale']){if(!Number.isSafeInteger(b[k])||b[k]<0||b[k]>100000000)return reply({error:'Geçersiz sayı.'},400);m[k]=b[k];}
 await q('INSERT INTO v6_ultimate(company,product,metadata) VALUES(?,?,?) ON CONFLICT(company,product) DO UPDATE SET metadata=excluded.metadata',member.id,b.product,JSON.stringify(m)).run();return reply({ok:true});
}
