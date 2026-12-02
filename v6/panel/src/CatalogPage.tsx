import {useState} from 'react';
import type {Inventory,Product} from './InventoryPanel';
import {ActionForm,Dialog,box,button,field,muted,time} from './Operations';

export const catalogPages:Record<string,string>={
 warehouses:'Depolar',groups:'Ürün Grupları',units:'Birimler',ledger:'Cari Giriş',contacts:'Cari Listesi',transfers:'Depolar Arası Transfer'
};
type Warehouse={id:string;name:string;branch:string};
type Group={id:string;name:string;parent:string};
type Contact=Warehouse&{phone:string;address:string};
type Transfer={id:string;from:string;to:string;name:string;sku:string;quantity:number;unit:string;date:string;author:string};
export type Catalog={warehouses:Warehouse[];groups:Group[];units:string[];contacts:Contact[];transfers:Transfer[]};
const headings:Record<string,string>={warehouses:'Depo ekle',groups:'Ürün grubu ekle',units:'Birim ekle',ledger:'Cari ekle',contacts:'Cari ekle',transfers:'Transfer oluştur'};
function ProductList({rows}:{rows:Product[]}){
 return <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Malzeme','Stok kodu','Stok'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(p=><tr key={p.id} className="border-t"><td>{p.name}</td><td>{p.sku}</td><td>{p.quantity} {p.unit||'Adet'}</td></tr>)}</tbody></table>{!rows.length&&<p>Malzeme yok.</p>}</div>;
}
export default function CatalogPage({page,data,save}:{page:string;data:Inventory;save:(path:string,payload:object)=>Promise<void>}){
 const [open,setOpen]=useState(false),[edit,setEdit]=useState<Contact>(),[source,setSource]=useState(''),[requestId,setRequestId]=useState('');
 const [selected,setSelected]=useState(''),[query,setQuery]=useState('');
 const canWrite=data.role!=='employee',isContact=page==='ledger'||page==='contacts';
 const branchName=(id:string)=>data.branches.find(b=>b.id===id)?.name;
 const warehouseName=(id:string)=>data.warehouses.find(w=>w.id===id)?.name||'Diğer şube deposu';
 const warehouseOptions=data.warehouses.map(w=><option key={w.id} value={w.id}>{branchName(w.branch)} · {w.name}</option>);
 function show(contact?:Contact){setEdit(contact);setRequestId(crypto.randomUUID());setSource(data.warehouses[0]?.id||'');setOpen(true);}
 function groupName(id:string){const names=[];let g=data.groups.find(g=>g.id===id);while(g){names.unshift(g.name);g=data.groups.find(x=>x.id===g!.parent);}return names.join(' / ');}
 const contacts=data.contacts.filter(c=>[c.name,c.phone,c.address].join(' ').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')));
 const selectedContact=data.contacts.find(c=>c.id===selected);
 const moves=data.movements.filter(m=>m.source==='manual'&&(!selected||m.contact===selected));
 function movements(list:typeof moves){return list.length?list.map(m=><article className="py-3 border-t" key={m.id}>
  <strong>{m.contactName||'Cari belirtilmemiş'} · {branchName(m.branch)}</strong><p>{time(m.date)} · {m.authorName}</p>
  <p>Teslim alan: {m.recipient} {m.description&&' · '+m.description}</p>
  {m.lines.map(l=><p key={l.id}>{l.sku} · {l.name} · {l.quantity} {l.unit}{l.warehouse&&' · '+warehouseName(l.warehouse)}</p>)}</article>):<p>Kayıtlı çıkış yok.</p>;}
 return <section className={box+' space-y-3'}>
  {canWrite&&<button className={button} onClick={()=>show()}>{headings[page]}</button>}
  {page==='warehouses'&&data.warehouses.map(w=><details className="border-t py-3" key={w.id}><summary>{w.name} · {branchName(w.branch)} · {data.products.filter(p=>p.warehouse===w.id).length} kalem</summary><ProductList rows={data.products.filter(p=>p.warehouse===w.id)}/></details>)}
  {page==='groups'&&<>{data.groups.map(g=><details className="border-t py-3" key={g.id}><summary>{groupName(g.id)} · {data.products.filter(p=>p.group===g.id).length} kalem</summary><ProductList rows={data.products.filter(p=>p.group===g.id)}/></details>)}<details><summary>Grupsuz malzemeler</summary><ProductList rows={data.products.filter(p=>!p.group)}/></details></>}
  {page==='units'&&data.units.map(unit=>{
   const rows=data.products.filter(p=>(p.unit||'Adet')===unit);
   const ids=new Set(rows.map(p=>p.id));
   const counts=data.counts.map(c=>({...c,lines:c.lines.filter(l=>l.unit?l.unit===unit:ids.has(l.id))})).filter(c=>c.lines.length);
   return <details className="border-t py-2" key={unit}><summary>{unit} · {rows.length} kalem · {counts.length} sayım</summary>
    <p>Mevcut stok: {rows.reduce((n,p)=>n+p.quantity,0)} {unit}</p>
    {counts.map(c=><p key={c.id}>{c.title} · {branchName(c.branch)} · {time(c.date)} · {c.lines.reduce((n,l)=>n+l.actual,0)} {unit}</p>)}</details>;
  })}
  {page==='transfers'&&<>{!data.transfers.length&&<p>Henüz transfer yok.</p>}{data.transfers.map(t=><article className="border-t py-2" key={t.id}><strong>{warehouseName(t.from)} → {warehouseName(t.to)}</strong><p>{t.name} · {t.sku} · {t.quantity} {t.unit}</p><p>{time(t.date)} · {t.author}</p></article>)}</>}
  {page==='contacts'&&<><label>Cari ara<input className={field} value={query} onChange={e=>setQuery(e.target.value)} /></label>
   {contacts.map(c=><article key={c.id} className="border-t py-2"><button className="font-semibold underline" onClick={()=>setSelected(c.id)}>{c.name}</button><p>{branchName(c.branch)} · {c.phone} {c.address}</p>
   {canWrite&&<button className={muted} onClick={()=>show(c)}>Düzenle</button>}</article>)}{!contacts.length&&<p>Cari bulunamadı.</p>}
   {selectedContact&&<Dialog title={selectedContact.name+' · Stok çıkışları'} close={()=>setSelected('')}>{movements(moves)}</Dialog>}</>}
  {page==='ledger'&&<><label>Cari hareketleri<select className={field} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Tüm cariler ve eski çıkışlar</option>{data.contacts.map(c=><option key={c.id} value={c.id}>{c.name} · {branchName(c.branch)}</option>)}</select></label>{movements(moves)}</>}
  {open&&<Dialog title={edit?'Cari düzenle':headings[page]} close={()=>setOpen(false)}>
   <ActionForm submit="Kaydet" action={async f=>{
    const payload=Object.fromEntries(f);
    await save(isContact?'contacts':page,{...payload,...(edit?{id:edit.id,branch:edit.branch}:{}),...(page==='transfers'?{quantity:Number(f.get('quantity')),requestId}:{})});setOpen(false);
   }}>
    {(page==='warehouses'||isContact)&&<label>Şube<select className={field} name="branch" required defaultValue={edit?.branch} disabled={!!edit}>{data.branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}
    {page!=='transfers'&&<label>Ad<input className={field} name="name" required maxLength={100} defaultValue={edit?.name}/></label>}
    {isContact&&<><label>Telefon<input className={field} name="phone" type="tel" maxLength={100} defaultValue={edit?.phone}/></label><label>Adres<input className={field} name="address" maxLength={250} defaultValue={edit?.address}/></label></>}
    {page==='groups'&&<label>Üst grup<select name="parent" className={field}><option value="">Ana grup</option>{data.groups.map(g=><option key={g.id} value={g.id}>{groupName(g.id)}</option>)}</select></label>}
    {page==='transfers'&&<><label>Kaynak depo<select className={field} value={source} onChange={e=>setSource(e.target.value)}>{warehouseOptions}</select></label>
     <label>Malzeme<select className={field} key={source} name="product" required>{data.products.filter(p=>p.warehouse===source&&p.quantity>0).map(p=><option key={p.id} value={p.id}>{p.name} · {p.sku} · {p.quantity} {p.unit||'Adet'}</option>)}</select></label>
     <label>Hedef depo<select key={'target'+source} className={field} name="target" required>{warehouseOptions.filter(o=>o.key!==source)}</select></label>
     <label>Miktar<input className={field} type="number" min="1" step="1" name="quantity" required/></label></>}
   </ActionForm></Dialog>}
 </section>;
}
