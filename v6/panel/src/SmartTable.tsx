import type {ReactNode} from 'react';
import {usePreference} from './workspacePreferences';
import type {Inventory,Product} from './InventoryPanel';

export function useSmartTable(data:Inventory,products:Product[]){
 const [hidden,setHidden]=usePreference<string[]>('material-hidden',[]);
 const [sort,setSort]=usePreference('material-sort',{key:'name',direction:1});
 const [critical,setCritical]=usePreference('material-critical',false);
 const [order,setOrder]=usePreference<string[]>('premium-column-order',[]);
 const [pinned,setPinned]=usePreference(falseKey(),false);
 const [group,setGroup]=usePreference('premium-group','');
 const [saved,setSaved]=usePreference<{name:string;critical:boolean;hidden:string[];sort:{key:string;direction:number};group:string}[]>('premium-filters',[]);
 function falseKey(){return 'premium-pin-name';}
 function reorder(from:string,to:string){if(from===to)return;const keys=visible.map(c=>c.key).filter(k=>k!==from);const i=keys.indexOf(to);if(i<0)return;keys.splice(i,0,from);setOrder(keys);}


 const branch=(id:string)=>data.branches.find(b=>b.id===id)?.name||'';
 const warehouse=(id?:string)=>data.warehouses.find(w=>w.id===id)?.name||'';
 const money=(n:number)=>new Intl.NumberFormat('tr-TR',{
  style:'currency',currency:'TRY'
 }).format(n/100);

 type Column={
  key:string;
  label:string;
  value:(p:Product)=>string|number;
  render?:(p:Product)=>ReactNode;
 };

 const columns:Column[]=[
  {key:'name',label:'Malzeme',value:p=>p.name},
  {key:'sku',label:'Kod',value:p=>p.sku},
  {key:'branch',label:'Şube',value:p=>branch(p.branch)},
  {key:'warehouse',label:'Depo',value:p=>warehouse(p.warehouse)},
  {key:'quantity',label:'Stok',value:p=>p.quantity,
   render:p=><span className={p.quantity<=p.minimum?'ege-stock-critical':'ege-stock-normal'}>{p.quantity} {p.unit||'Adet'}</span>},
  {key:'price',label:'Birim fiyat',value:p=>p.price,render:p=>money(p.price)},
  ...data.customFields.map(f=>({
   key:'custom:'+f.id,label:f.name,value:(p:Product)=>p.custom?.[f.id]||''
  }))
 ];

 const active=columns.find(c=>c.key===sort.key)||columns[0];
 const rows=products.filter(p=>!critical||p.quantity<=p.minimum)
 .slice().sort((a,b)=>{
  const x=active.value(a),y=active.value(b);
  return sort.direction*(typeof x==='number'&&typeof y==='number'
   ?x-y:String(x).localeCompare(String(y),'tr',{numeric:true}));
 });

 function changeSort(key:string){
  setSort(old=>({key,direction:old.key===key?-old.direction:1}));
 }

 const visible=columns.filter(c=>c.key==='name'||!hidden.includes(c.key)).sort((a,b)=>{if(pinned&&(a.key==='name'||b.key==='name'))return a.key==='name'?-1:1;const rank=(k:string)=>order.includes(k)?order.indexOf(k):order.length+columns.findIndex(c=>c.key===k);return rank(a.key)-rank(b.key);});
 if(group)rows.sort((a,b)=>String(group==='branch'?branch(a.branch):group==='warehouse'?warehouse(a.warehouse):a.category||'').localeCompare(String(group==='branch'?branch(b.branch):group==='warehouse'?warehouse(b.warehouse):b.category||''),'tr'));


 const toolbar=<div className="ege-smart-toolbar">
  <label><input type="checkbox" checked={critical}
   onChange={e=>setCritical(e.target.checked)}/> Sadece kritik stok</label>
  <details>
   <summary>Sütunları düzenle</summary>
   <div className="ege-column-options">
    {columns.map(c=><label key={c.key}>
     <input type="checkbox" disabled={c.key==='name'}
      checked={c.key==='name'||!hidden.includes(c.key)}
      onChange={e=>setHidden(old=>e.target.checked?
       old.filter(k=>k!==c.key):[...old,c.key])}/>
     {c.label}
    </label>)}
   </div>
  </details>
  <button type="button" onClick={()=>{
   setHidden([]);setCritical(false);setSort({key:'name',direction:1});setOrder([]);setPinned(false);setGroup('');
  }}>Görünümü sıfırla</button>
  <label><input type="checkbox" checked={pinned} onChange={e=>setPinned(e.target.checked)}/> Malzeme sütununu sabitle</label>
  <label>Gruplama <select value={group} onChange={e=>setGroup(e.target.value)}><option value="">Yok</option><option value="branch">Şube</option><option value="warehouse">Depo</option><option value="category">Kategori</option></select></label>
  <button type="button" onClick={()=>{const name=window.prompt('Filtre adı');if(name?.trim())setSaved(old=>[...old.filter(x=>x.name!==name.trim()),{name:name.trim(),critical,hidden,sort,group}]);}}>Filtreyi kaydet</button>
  <select aria-label="Kayıtlı filtreler" value="" onChange={e=>{const f=saved.find(x=>x.name===e.target.value);if(f){setCritical(f.critical);setHidden(f.hidden);setSort(f.sort);setGroup(f.group);}}}><option value="">Kayıtlı filtreler</option>{saved.map(f=><option key={f.name}>{f.name}</option>)}</select>
  <small>Sütun başlıklarını sürükleyerek sıralayın.</small>
 </div>;

 return {rows,visible,sort,changeSort,toolbar,pinned,reorder};
}
