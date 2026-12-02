import { useRef, useState, type FormEvent } from 'react';
import type { Inventory } from './InventoryPanel';
import { contains, dayKey, matchesProduct, RecordFilters } from './recordFilters';

export type Movement = {
  id:string; branch:string; date:string; source:'manual'|'count'; authorName:string; recipient?:string;contact?:string;contactName?:string; description?:string;
  lines:{id:string;name:string;warehouse?:string;sku:string;barcode?:string;unit:string;quantity:number}[];
};

const button='rounded-lg bg-cyan-800 px-4 py-2.5 font-semibold text-white disabled:opacity-50';
const input='w-full rounded-lg border border-slate-300 bg-white p-2';
const blank=()=>({id:'',quantity:'1'});
const instant=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});

export default function StockIssues({data,save}:{data:Inventory;save:(path:string,body:object)=>Promise<void>}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [branch,setBranch]=useState(''),[mode,setMode]=useState('day'),[period,setPeriod]=useState('');
  const [search,setSearch]=useState(''),[person,setPerson]=useState(''),[source,setSource]=useState('');
  const [issueBranch,setIssueBranch]=useState(''),[lines,setLines]=useState([blank()]);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const branchName=(id:string)=>data.branches.find(b=>b.id===id)?.name||'';
  const products=data.products.filter(p=>p.branch===issueBranch&&p.quantity>0);
  const productIndex=new Map(data.products.map(p=>[p.id,p]));
  const visible=data.movements.filter(m=>
    (!branch||m.branch===branch)&&(!source||m.source===source)&&
    (!period||dayKey(m.date).slice(0,mode==='year'?4:mode==='month'?7:10)===period.slice(0,mode==='year'?4:mode==='month'?7:10))&&
    [m.authorName,m.recipient||''].some(name=>contains(name,person))
  ).map(m=>({...m,lines:m.lines.filter(l=>matchesProduct(productIndex.get(l.id)||l,search))})).filter(m=>m.lines.length);
  const totals=new Map<string,number>();
  for(const movement of visible)for(const line of movement.lines)totals.set(line.unit,(totals.get(line.unit)||0)+line.quantity);
  const periods=new Map<string,Map<string,number>>();
  for(const [unit] of totals)periods.set(unit,new Map());
  for(const movement of visible){
    const bucket=dayKey(movement.date).slice(0,mode==='year'?4:mode==='month'?7:10);
    for(const line of movement.lines){
      const values=periods.get(line.unit)!;
      values.set(bucket,(values.get(bucket)||0)+line.quantity);
    }
  }
  function open(){
    setError('');setMessage('');setLines([blank()]);setIssueBranch(branch||data.branches[0]?.id||'');
    dialog.current?.showModal();
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    const form=new FormData(e.currentTarget);
    setBusy(true);setError('');
    try{
      await save('issues',{branch:issueBranch,contact:form.get('contact'),recipient:form.get('recipient'),description:form.get('description'),lines:lines.map(l=>({id:l.id,quantity:Number(l.quantity)}))});
      dialog.current?.close();setMessage('Stok çıkışı kaydedildi.');
    }catch(error){setError(error instanceof Error?error.message:'Çıkış kaydedilemedi.');}
    finally{setBusy(false);}
  }
  return <div className="space-y-4">
    <div className="report-box flex flex-wrap items-center justify-between gap-3">
      <p>{data.tracking==='manual'?'Manuel çıkışlar kaydedildiğinde stoktan düşülür.':'Onaylı sayımlardaki stok eksikleri, sayım tarihinde tahmini çıkış olarak görünür. Satış, fire ve kayıp bu kayıttan ayırt edilemez.'}</p>
      {data.tracking==='manual'&&!data.branches.length&&<p>Çıkış kaydetmek için önce bir şube ekleyin.</p>}
      {data.tracking==='manual'&&data.branches.length>0&&<button className={button} onClick={open}>Yeni stok çıkışı</button>}
    </div>
    <RecordFilters branches={data.branches} branch={branch} setBranch={setBranch} mode={mode} setMode={setMode} period={period} setPeriod={setPeriod} search={search} setSearch={setSearch}>
      <label>Personel <input value={person} onChange={e=>setPerson(e.target.value)} placeholder="Teslim alan veya kaydeden"/></label>
      <label>Kaynak <select value={source} onChange={e=>setSource(e.target.value)}><option value="">Tüm kaynaklar</option><option value="manual">Manuel çıkış</option><option value="count">Tahmini çıkış</option></select></label>
    </RecordFilters>
    {message&&<p role="status">{message}</p>}
    <section className="report-box">
      <h2 className="mb-2">Çıkış toplamı</h2>
      <p>{visible.length} kayıt{Array.from(totals,([unit,amount])=>' · '+amount.toLocaleString('tr-TR')+' '+unit).join('')}</p>
      <div className="mt-3 overflow-auto">
        <table className="w-full text-left text-sm"><thead><tr>{['Tarih','Şube','Kaynak','Personel','Malzemeler'].map(label=><th className="p-2" key={label}>{label}</th>)}</tr></thead>
        <tbody>{visible.map(m=><tr className="border-t align-top" key={m.id}><td className="p-2">{instant.format(new Date(m.date))}</td><td className="p-2">{branchName(m.branch)}</td><td className="p-2">{m.source==='manual'?'Manuel':'Sayım tahmini'}<div>{m.description}</div></td><td className="p-2">{m.recipient&&<div>Teslim alan: {m.recipient}</div>}{m.authorName}</td><td className="p-2">{m.lines.map(l=><div key={l.id}>{l.name} · {l.quantity} {l.unit}</div>)}</td></tr>)}</tbody></table>
        {!visible.length&&<p className="p-2">Bu filtrelerle eşleşen çıkış yok.</p>}
      </div>
    </section>
    {!!periods.size&&<section className="report-box">
      <h2>Çıkış eğilimi</h2>
      {Array.from(periods,([unit,values])=>{
        const entries=Array.from(values).sort(([a],[b])=>b.localeCompare(a)).slice(0,12).reverse();
        const maximum=Math.max(...entries.map(([,quantity])=>quantity));
        return <div key={unit} className="mt-3">
          <h3 className="text-sm font-semibold">{unit}{values.size>12?' · Son 12 dönem':''}</h3>
          {entries.map(([bucket,quantity])=><div className="mt-1 grid grid-cols-[7rem_1fr_5rem] items-center gap-2 text-sm" key={bucket}>
            <span>{bucket}</span><div aria-hidden="true" className="h-3 overflow-hidden rounded bg-cyan-50"><div className="h-full rounded bg-cyan-700" style={{width:100*quantity/maximum+'%'}}/></div><span className="text-right">{quantity.toLocaleString('tr-TR')}</span>
          </div>)}
        </div>;
      })}
    </section>}
    <dialog className="report-dialog" ref={dialog} onClose={()=>setError('')} onCancel={e=>{if(busy)e.preventDefault();}}>
      <form className="report-dialog-body" onSubmit={submit}>
        <header><h2>Yeni stok çıkışı</h2><button type="button" aria-label="Kapat" disabled={busy} onClick={()=>dialog.current?.close()}>×</button></header>
        <label>Şube<select className={input} value={issueBranch} onChange={e=>{setIssueBranch(e.target.value);setLines([blank()]);}}>{data.branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label>Cari<select className={input} name="contact"><option value="">Cari seçilmedi</option>{data.contacts.filter(c=>c.branch===issueBranch).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Teslim alan<input className={input} name="recipient" maxLength={100} required/></label>
        <label>Açıklama<input className={input} name="description" maxLength={250}/></label>
        {lines.map((line,i)=><div className="flex flex-wrap items-end gap-2" key={i}>
          <label className="min-w-40 flex-1">Malzeme<select required value={line.id} className={input} onChange={e=>setLines(lines.map((l,j)=>i===j?{...l,id:e.target.value}:l))}><option value="">Seçin</option>{products.filter(p=>p.id===line.id||!lines.some(l=>l.id===p.id)).map(p=><option key={p.id} value={p.id}>{p.name} ({p.sku}) · {data.warehouses.find(w=>w.id===p.warehouse)?.name} · {p.quantity} {p.unit||'Adet'}</option>)}</select></label>
          <label className="w-24">Miktar<input type="number" min="1" max={products.find(p=>p.id===line.id)?.quantity} step="1" required className={input} value={line.quantity} onChange={e=>setLines(lines.map((l,j)=>i===j?{...l,quantity:e.target.value}:l))}/></label>
          <button type="button" disabled={lines.length===1} onClick={()=>setLines(lines.filter((_,j)=>j!==i))}>Kaldır</button>
        </div>)}
        {!products.length&&<p>Bu şubede çıkış yapılabilecek stok yok.</p>}
        <div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg border px-3 py-2" disabled={lines.length>=Math.min(products.length,100)} onClick={()=>setLines([...lines,blank()])}>Kalem ekle</button><button className={button} disabled={busy||!products.length}>Çıkışı kaydet</button></div>
        {error&&<p role="alert">{error}</p>}
      </form>
    </dialog>
  </div>;
}
