const text=(value,max=100)=>typeof value==='string'&&value.trim().length<=max?value.trim():'';
const equal=(a,b)=>a.localeCompare(b,'tr',{sensitivity:'accent'})===0;
export const mainWarehouse=branch=>'main-'+branch;
export function prepareCatalog(state,defaults){
 state.departments??=[];state.assignments??={};
 state.units??=[...defaults];
 state.groups??=[];state.contacts??=[];state.transfers??=[];state.warehouses??=[];
 for(const branch of state.branches){
  if(!state.warehouses.some(w=>w.id===mainWarehouse(branch.id)))
   state.warehouses.push({id:mainWarehouse(branch.id),branch:branch.id,name:branch.name+' Ana Depo'});
 }
 for(const p of state.products)p.warehouse??=mainWarehouse(p.branch);
}
export const catalogActions=['warehouses','groups','units','contacts'];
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
