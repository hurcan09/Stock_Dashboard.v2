export function canReview(t,member,user){
 if(member.role!=='manager')return false;
 if(t.status==='source_pending')return t.sourceBranch===member.branch;
 return t.status==='target_pending'&&t.targetBranch===member.branch&&t.sourceApproval?.member!==user.id;
}
export function requestTransfer(state,data,member,user,id){
 const source=state.products.find(p=>p.id===data.product&&(member.role==='owner'||p.branch===member.branch));
 const target=state.warehouses.find(w=>w.id===data.target);
 if(!source||!target||source.warehouse===target.id)return 'Geçerli kaynak, malzeme ve farklı hedef depo seçin.';
 if(!Number.isInteger(data.quantity)||data.quantity<=0||data.quantity>source.quantity)return 'Talep miktarı kullanılabilir stoku aşamaz.';
 if(typeof data.requestId!=='string'||!data.requestId||data.requestId.length>100||state.transfers.some(t=>t.requestId===data.requestId))return 'Geçersiz veya daha önce kaydedilmiş talep.';
 const planned=new Date(data.planned);
 if(typeof data.planned!=='string'||!Number.isFinite(+planned))return 'Transfer için tarih ve saat seçin.';
 state.transfers.unshift({id,requestId:data.requestId,product:source.id,from:source.warehouse,to:target.id,sourceBranch:source.branch,targetBranch:target.branch,
  name:source.name,sku:source.sku,serial:source.serial,unit:source.unit||'Adet',quantity:data.quantity,date:new Date().toISOString(),planned:planned.toISOString(),
  author:user.name,authorId:user.id,status:'source_pending'});
}
export function reviewTransfer(state,data,member,user){
 const t=state.transfers.find(t=>t.id===data.id);
 if(!t||!canReview(t,member,user)||data.stage!==t.status)return 'Talebin onay sırası veya yetkisi uygun değil.';
 if(!['approve','reject'].includes(data.decision))return 'Geçerli karar seçin.';
 const log={member:user.id,name:user.name,at:new Date().toISOString(),decision:data.decision};
 if(t.status==='source_pending')t.sourceApproval=log;else t.targetApproval=log;
 if(data.decision==='reject'){t.status='rejected';return;}
 if(t.status==='source_pending'){t.status='target_pending';return;}
 const source=state.products.find(p=>p.id===t.product&&p.warehouse===t.from);
 if(!source||source.quantity<t.quantity||source.sku!==t.sku||(source.unit||'Adet')!==t.unit||source.serial!==t.serial)return 'Kaynak stok veya ürün bilgisi değişti. Transfer gerçekleşmedi.';
 let dest=state.products.find(p=>p.warehouse===t.to&&p.sku.localeCompare(t.sku,'tr',{sensitivity:'accent'})===0);
 if(dest&&((dest.unit||'Adet')!==t.unit||dest.serial!==source.serial||dest.quantity&&dest.price!==source.price||dest.quantity+t.quantity>1000000))
  return 'Hedef depo stok bilgileri bu transferle uyumsuz.';
 if(!dest){
  dest={...structuredClone(source),id:crypto.randomUUID(),branch:t.targetBranch,warehouse:t.to,quantity:0,createdAt:log.at};
  state.products.push(dest);
 }
 if(!dest.quantity)dest.price=source.price;
 source.quantity-=t.quantity;dest.quantity+=t.quantity;t.status='completed';t.completedAt=log.at;
}
