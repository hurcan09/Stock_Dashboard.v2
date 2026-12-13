export async function premium(db,req,member,user){
 const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
 if(!member)return reply({error:'Üyelik gerekli.'},403);
 const q=(sql,...args)=>db.prepare(sql).bind(...args), owner=member.role==='owner', write=owner||member.role==='manager';
 const row=await q('SELECT data FROM v6_inventory WHERE company=?',member.id).first();
 const products=(JSON.parse(row?.data||'{}').products||[]).filter(p=>owner||p.branch===member.branch);
 const ids=new Set(products.map(p=>p.id));
 const rule=await q('SELECT threshold FROM v6_rules WHERE company=?',member.id).first();
 const alerts=products.filter(p=>p.quantity<=Math.max(p.minimum,rule?.threshold??0)).map(p=>({id:p.id+':'+p.quantity,text:p.name+' · '+p.quantity}));
 if(req.method==='GET'){
 const product=new URL(req.url).searchParams.get('product');
 if(product){if(!ids.has(product))return reply({},403);return reply(await q('SELECT photo FROM v6_photos WHERE company=? AND product=?',member.id,product).first()||{});}
 const reads=(await q('SELECT alert FROM v6_alert_reads WHERE company=? AND member=?',member.id,user).all()).results;
 return reply({alerts:alerts.map(a=>({...a,read:reads.some(r=>r.alert===a.id)})),threshold:rule?.threshold??0});
 }
 if(req.method!=='POST'||req.headers.get('X-Ege-Request')!=='1')return reply({},403);
 const b=await req.json().catch(()=>null);if(!b)return reply({},400);
 if(b.action==='photo'&&write&&ids.has(b.product)&&typeof b.photo==='string'&&b.photo.length<=100000&&(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(b.photo)||b.photo==='')){if(b.photo)await q('INSERT INTO v6_photos VALUES(?,?,?) ON CONFLICT(company,product) DO UPDATE SET photo=excluded.photo',member.id,b.product,b.photo).run();else await q('DELETE FROM v6_photos WHERE company=? AND product=?',member.id,b.product).run();return reply({ok:true});}
 if(b.action==='read'&&alerts.some(a=>a.id===b.id)){await q('INSERT OR IGNORE INTO v6_alert_reads VALUES(?,?,?)',member.id,user,b.id).run();return reply({ok:true});}
 if(b.action==='rule'&&owner&&Number.isInteger(b.threshold)&&b.threshold>=0&&b.threshold<=1000000){await q('INSERT INTO v6_rules VALUES(?,?) ON CONFLICT(company) DO UPDATE SET threshold=excluded.threshold',member.id,b.threshold).run();return reply({ok:true});}
 return reply({error:'Yetki veya veri geçersiz.'},403);
}
