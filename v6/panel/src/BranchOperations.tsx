import {useId,useState} from 'react';
import type {Inventory} from './InventoryPanel';
import {ActionForm,Dialog,box,button,field,muted,time,states} from './Operations';
type Props={data:Inventory;save:(path:string,payload:object)=>Promise<void>};
type Warehouse={id:string;name:string;branch:string};
export type BranchData={
 departments:Warehouse[];staff:{id:string;name:string;branch:string;department:string}[];ownDepartment:string;
 warehouseDirectory:{id:string;name:string}[];
};
export type Transfer={id:string;from:string;to:string;name:string;sku:string;quantity:number;unit:string;date:string;author:string;planned?:string;status?:string;canReview:boolean;
 sourceApproval?:Approval;targetApproval?:Approval};
type Approval={name:string;at:string;decision:string};
const labels:Record<string,string>={source_pending:'Kaynak şube yöneticisinin onayında',target_pending:'Hedef şube yöneticisinin onayında',completed:'Tamamlandı',rejected:'Reddedildi'};
export function Departments({data,save}:Props){
 const [mode,setMode]=useState(''),[branch,setBranch]=useState('');
 const edit=data.role!=='employee';
 function open(m:string){setMode(m);setBranch(data.branches[0]?.id||'');}
 function history(id?:string){const counts=data.counts.filter(c=>c.department===id);
  return counts.length?counts.map(c=><article key={c.id} className="border-t py-2"><strong>{c.title}</strong><p>{time(c.date)} · {c.authorName} · {states[c.status||'approved']}</p>
  {c.lines.map(l=><p key={l.id}>{l.name} · {l.actual} {l.unit||'Adet'} · {time(c.date)}</p>)}</article>):<p>Henüz sayım kaydı yok.</p>;}
 return <section className={box+' space-y-4'}>
 {edit&&<div className="flex flex-wrap gap-2"><button className={button} onClick={()=>open('departments')}>Birim ekle</button><button disabled={!data.departments.length} className={muted} onClick={()=>open('assign-department')}>Personel ata</button></div>}
 {data.branches.map(b=><section key={b.id}><h2 className="font-bold">{b.name}</h2>{!data.departments.some(d=>d.branch===b.id)&&<p>Birim tanımlanmamış.</p>}
 {data.departments.filter(d=>d.branch===b.id).map(d=><details className="border-t py-2" key={d.id}><summary>{d.name} · {data.counts.filter(c=>c.department===d.id).length} sayım</summary>
 {edit&&<p>Personel: {data.staff.filter(p=>p.department===d.id).map(p=>p.name).join(', ')||'Atama yok'}</p>}{history(d.id)}</details>)}</section>)}
 {data.counts.some(c=>!c.department)&&<details><summary>Birimi belirtilmemiş sayımlar</summary>{history()}</details>}
 {mode&&<Dialog title={mode==='departments'?'Şube birimi oluştur':'Personele birim ata'} close={()=>setMode('')}><ActionForm submit="Kaydet" action={async f=>{await save(mode,Object.fromEntries(f));setMode('');}}>
 <label>Şube<select className={field} name="branch" required value={branch} onChange={e=>setBranch(e.target.value)}>{data.branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 {mode==='departments'?<label>Birim adı<input className={field} name="name" required maxLength={100}/></label>:<>
 <label>Personel<select className={field} name="person" required>{data.staff.filter(p=>p.branch===branch).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <label>Yeni birim<select className={field} name="department" required>{data.departments.filter(d=>d.branch===branch).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label></>}
 </ActionForm></Dialog>}</section>;
}
type Option={id:string;name:string};
function SearchChoice({label,options,selected,choose}:{label:string;options:Option[];selected:string;choose:(id:string)=>void}){
 const [query,setQuery]=useState(''),id=useId();
 const current=options.find(o=>o.id===selected);
 return <div><label htmlFor={id}>{label}</label><input id={id} className={field} placeholder={label+' ara'} value={current?.name??query} onChange={e=>{choose('');setQuery(e.target.value);}}/>
 {!current&&<div className="max-h-32 overflow-auto">{options.filter(o=>o.name.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))).map(o=><button type="button" className="block w-full border-b p-2 text-left" key={o.id} onClick={()=>{choose(o.id);setQuery('');}}>{o.name}</button>)}</div>}</div>;
}
export function Transfers({data,save}:Props){
 const [open,setOpen]=useState(false),[source,setSource]=useState(''),[target,setTarget]=useState(''),[product,setProduct]=useState(''),[requestId,setRequestId]=useState('');
 const name=(id:string)=>data.warehouseDirectory.find(w=>w.id===id)?.name||id;
 return <section className={box+' space-y-3'}><button className={button} onClick={()=>{setSource('');setProduct('');setTarget('');setRequestId(crypto.randomUUID());setOpen(true);}}>Transfer talebi oluştur</button>
 {!data.transfers.length&&<p>Transfer kaydı yok.</p>}
 {data.transfers.map(t=><article className="border-t py-3" key={t.id}><strong>{name(t.from)} → {name(t.to)}</strong><p>{t.name} · {t.sku} · {t.quantity} {t.unit}</p><p>{labels[t.status||'completed']}</p>
 <p>Talep: {time(t.date)} · {t.author}</p>{t.planned&&<p>İstenen transfer zamanı: {time(t.planned)}</p>}
 {([['Kaynak',t.sourceApproval],['Hedef',t.targetApproval]] as const).map(([label,a])=>a&&<p key={label}>{label}: {a.name} · {time(a.at)} · {a.decision==='approve'?'Onayladı':'Reddetti'}</p>)}
 {t.canReview&&<ActionForm submit="Kararı kaydet" action={async f=>save('review-transfer',{id:t.id,stage:t.status,decision:f.get('decision')})}><label>Karar<select className={field} name="decision" required defaultValue=""><option value="">Seçin</option><option value="approve">Onayla</option><option value="reject">Reddet</option></select></label></ActionForm>}</article>)}
 {open&&<Dialog title="Transfer talebi oluştur" close={()=>setOpen(false)}><ActionForm submit="Kaydet ve onaya gönder" action={async f=>{
 if(!source||!product||!target)throw Error('Kaynak depo, malzeme ve hedef depoyu listeden seçin.');
 await save('transfers',{product,target,quantity:Number(f.get('quantity')),planned:new Date(String(f.get('planned'))).toISOString(),requestId});setOpen(false);
 }}><SearchChoice label="Kaynak depo" options={data.warehouses.map(w=>({id:w.id,name:name(w.id)}))} selected={source} choose={id=>{setSource(id);setProduct('');setTarget('');}}/>
 {source&&<><SearchChoice key={source} label="Malzeme" options={data.products.filter(p=>p.warehouse===source&&p.quantity>0).map(p=>({id:p.id,name:p.name+' · '+p.sku+' · '+p.quantity+' '+(p.unit||'Adet')}))} selected={product} choose={setProduct}/>
 <SearchChoice label="Hedef depo" options={data.warehouseDirectory.filter(w=>w.id!==source)} selected={target} choose={setTarget}/></>}
 <label>Miktar<input className={field} name="quantity" type="number" min="1" step="1" required/></label>
 <label>İstenen transfer zamanı<input className={field} name="planned" type="datetime-local" required/></label></ActionForm></Dialog>}</section>;
}
