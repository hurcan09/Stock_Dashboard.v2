const text=(value,max=100)=>typeof value==='string'&&value.trim().length<=max?value.trim():'';
const equal=(a,b)=>a.localeCompare(b,'tr',{sensitivity:'accent'})===0;
export const mainWarehouse=branch=>'main-'+branch;
export function prepareCatalog(state,defaults){
 state.units??=[...defaults];
 state.groups??=[];state.contacts??=[];state.transfers??=[];state.warehouses??=[];
 for(const branch of state.branches){
  if(!state.warehouses.some(w=>w.id===mainWarehouse(branch.id)))
   state.warehouses.push({id:mainWarehouse(branch.id),branch:branch.id,name:branch.name+' Ana Depo'});
 }
 for(const p of state.products)p.warehouse??=mainWarehouse(p.branch);
}
export const catalogActions=['warehouses','groups','units','contacts','transfers'];
export function changeCatalog(state,action,data,ctx){
 const {id,user,accessible,owner,manager}=ctx;
 if(!owner&&!manager)return 'Bu işlem için yönetici yetkisi gerekir.';
 const name=text(data.name);
 if(action==='units'){
  if(!name||state.units.some(u=>equal(u,name)))return 'Benzersiz bir birim adı girin.';
  state.units.push(name);
 }else if(action==='groups'){
  if(!name||state.groups.some(g=>equal(g.name,name)&&g.parent===(data.parent||'')))return 'Bu düzeyde benzersiz bir grup adı girin.';
  if(data.parent&&!state.groups.some(g=>g.id===data.parent))return 'Üst grup bulunamadı.';
  state.groups.push({id,name,parent:data.parent||''});
 }else if(action==='transfers'){
  const source=state.products.find(p=>p.id===data.product&&accessible(p.branch));
  const target=state.warehouses.find(w=>w.id===data.target&&accessible(w.branch));
  const qty=data.quantity;
  if(!source||!target||source.warehouse===target.id)return 'Yetkili olduğunuz iki farklı depo seçin.';
  if(!Number.isInteger(qty)||qty<=0||qty>source.quantity)return 'Transfer miktarı kullanılabilir stoku aşamaz.';
  if(!text(data.requestId)||state.transfers.some(t=>t.requestId===data.requestId))return 'Bu transfer daha önce kaydedildi.';
  let dest=state.products.find(p=>p.warehouse===target.id&&equal(p.sku,source.sku));
  if(dest&&((dest.unit||'Adet')!==(source.unit||'Adet')||dest.serial!==source.serial||dest.quantity&&dest.price!==source.price))
   return 'Hedef depoda aynı kodun birimi, seri numarası veya stok değerlemesi farklı.';
  if(dest&&dest.quantity+qty>1000000)return 'Hedef stok sınırı aşılıyor.';
  if(!dest){
   dest={...structuredClone(source),id:crypto.randomUUID(),branch:target.branch,warehouse:target.id,quantity:0,createdAt:new Date().toISOString()};
   state.products.push(dest);
  }
  if(!dest.quantity)dest.price=source.price;
  source.quantity-=qty;dest.quantity+=qty;
  state.transfers.unshift({id,requestId:data.requestId,from:source.warehouse,to:target.id,sourceBranch:source.branch,targetBranch:target.branch,
   name:source.name,sku:source.sku,quantity:qty,unit:source.unit||'Adet',date:new Date().toISOString(),author:user.name});
 }else{
  if(!state.branches.some(b=>b.id===data.branch&&accessible(b.id)))return 'Yetkili olduğunuz bir şube seçin.';
  if(!name)return 'Ad girin.';
  if(action==='warehouses'){
   if(state.warehouses.some(w=>w.branch===data.branch&&equal(w.name,name)))return 'Depo adı kullanılıyor.';
   state.warehouses.push({id,name,branch:data.branch});
  }else{
   const record=data.id&&state.contacts.find(c=>c.id===data.id&&c.branch===data.branch);
   if(data.id&&!record)return 'Cari bulunamadı.';
   if(state.contacts.some(c=>c.branch===data.branch&&c.id!==record?.id&&equal(c.name,name)))return 'Cari adı kullanılıyor.';
   const fields={name,phone:text(data.phone),address:text(data.address,250),branch:data.branch};
   if(record)Object.assign(record,fields);else state.contacts.push({id,...fields});
  }
 }
}
