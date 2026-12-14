export async function connect(db,req,member,user){
 const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
 if(!member||member.role!=='owner')return reply({error:'Kurucu yetkisi gerekli.'},403);
 const q=(s,...a)=>db.prepare(s).bind(...a), company=member.id;
 if(req.method==='GET')return reply({connections:(await q('SELECT id,name,provider,endpoint,externalSku,externalQuantity,created FROM v7_connect WHERE company=? ORDER BY created DESC',company).all()).results});
 if(req.method!=='POST'||req.headers.get('X-Ege-Request')!=='1')return reply({},403);
 const b=await req.json().catch(()=>null);if(!b)return reply({},400);
 if(b.action==='delete'){await q('DELETE FROM v7_connect WHERE company=? AND id=?',company,String(b.id)).run();return reply({ok:true});}
 if(b.action!=='create')return reply({},400);
 const name=String(b.name||'').trim(),provider=String(b.provider||''),endpoint=String(b.endpoint||'').trim(),sku=String(b.externalSku||'').trim(),qty=String(b.externalQuantity||'').trim();
 if(!name||name.length>100||!['SAP','SAP B1','Logo','Canias','Netsis','Mikro','Dynamics','Odoo','Parasut','Oracle','REST','SOAP','CSV'].includes(provider)||!sku||!qty||sku===qty||sku.length>80||qty.length>80)return reply({error:'Alanlari kontrol edin.'},400);
 if(endpoint){try{const u=new URL(endpoint);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||endpoint.length>500)throw Error();}catch{return reply({error:'HTTPS adresi girin; anahtar veya sorgu parametresi eklemeyin.'},400);}}
 const count=await q('SELECT COUNT(*) AS n FROM v7_connect WHERE company=?',company).first();if(count.n>=100)return reply({error:'100 profil siniri.'},409);
 await q('INSERT INTO v7_connect VALUES(?,?,?,?,?,?,?,?,?)',company,crypto.randomUUID(),name,provider,endpoint,sku,qty,new Date().toISOString(),user).run();return reply({ok:true});
}
