import { Boxes, ClipboardCheck, ArrowUpRight, MapPin, CalendarDays, AlertTriangle, Coins } from 'lucide-react';
import {useEffect,useRef,useState,type ReactNode,type FormEvent} from 'react';
import {api,type Inventory} from './InventoryPanel';
import {dayKey} from './recordFilters';
import {usePreference} from './workspacePreferences';

export const box='rounded-xl border border-slate-200 bg-white p-4 sm:p-5';
export const field='ege-form-field block w-full rounded-lg border border-slate-300 p-2';
export const button='ege-btn-primary rounded-lg bg-cyan-800 px-4 py-2 font-semibold text-white disabled:opacity-50';
export const muted='ege-btn-secondary rounded-lg border border-slate-300 px-3 py-2';
export const states:Record<string,string>={manager_pending:'Yönetici onayı bekliyor',owner_pending:'Sistem Kurucusu onayı bekliyor',approved:'Onaylandı',rejected:'Düzeltme bekliyor'};
export const time=(date:string)=>new Date(date).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'});
export type Task={id:string;title:string;branch:string;due:string};
export type Profile={name:string;email:string;public_id:number;phone:string;address:string;city:string;district:string};

export function Dialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{ref.current?.showModal();},[]);
 return <dialog ref={ref} aria-label={title} className="report-dialog ege-modal" onCancel={e=>{e.preventDefault();close();}}>
  <div className="report-dialog-body"><header><h2 className="text-lg">{title}</h2><button type="button" autoFocus aria-label="Pencereyi kapat" onClick={close}>×</button></header>{children}</div>
 </dialog>;
}

export function ActionForm({children,submit,action}:{children:ReactNode;submit:string;action:(data:FormData)=>Promise<void>}){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setStatus('');setBusy(true);
  try{await action(new FormData(e.currentTarget));setStatus('Kaydedildi.');window.dispatchEvent(new CustomEvent('ege:toast',{detail:{text:'İşlem başarıyla tamamlandı.'}}));}
  catch(error){setStatus(error instanceof Error?error.message:'İşlem tamamlanamadı.');}
  finally{setBusy(false);}
 }
 return <form className="ege-action-form grid gap-3" onSubmit={save}>{children}<div className="flex justify-end"><button className={button} disabled={busy}>{busy?'Kaydediliyor…':submit}</button></div>{status&&<p role="status">{status}</p>}</form>;
}
export function Branch({branches,value,onChange}:{branches:Inventory['branches'];value?:string;onChange?:(v:string)=>void}){
 return <label>Şube<select className={field} name="branch" required value={value} onChange={onChange&& (e=>onChange(e.target.value))}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>;
}
export function ProfilePage({compact=false}:{compact?:boolean}){
 const [profile,setProfile]=useState<Profile>(),[error,setError]=useState('');
 useEffect(()=>{api('profile').then(setProfile).catch(e=>setError(e.message));},[]);
 if(!profile)return <p role="status">{error||'Profil yükleniyor…'}</p>;
 return <section className={compact?'':box}>
  <h2 className="text-lg font-bold">{profile.name}</h2><p>{profile.email} · Kullanıcı ID: {profile.public_id}</p>
  <div className="mt-4"><ActionForm submit="Profili kaydet" action={async f=>{await api('profile',Object.fromEntries(f));}}>
   <div className="grid gap-3 sm:grid-cols-2">
   {([['phone','Telefon',40],['city','İl',80],['district','İlçe',80],['address','Adres',400]] as const).map(([key,label,max])=><label key={key}>{label}<input className={field} name={key} type={key==='phone'?'tel':'text'} maxLength={max} defaultValue={profile[key]}/></label>)}
   </div>
  </ActionForm></div>
 </section>;
}
type Event={id:number;page:string;action:string;at:string;name:string;public_id:number|null};
export function ActivityPage(){
 const [rows,setRows]=useState<Event[]>(),[error,setError]=useState('');
 const [query,setQuery]=useState('');
 const [page,setPage]=useState('');
 const [action,setAction]=useState('');
 const [from,setFrom]=useState('');
 const [to,setTo]=useState('');

 const load=()=>api('activities').then(setRows).catch(e=>setError(e.message));
 useEffect(()=>{void load();},[]);

 const timestamp=(s:string)=>{
  const value=s.replace(' ','T');
  return /(?:Z|[+-]\d{2}:\d{2})$/.test(value)?value:value+'Z';
 };

 const pages=[...new Set(rows?.map(r=>r.page)||[])];
 const actions=[...new Set(rows?.map(r=>r.action)||[])];

 const filtered=(rows||[]).filter(r=>{
  const day=dayKey(timestamp(r.at));
  return (!page||r.page===page)&&(!action||r.action===action)
   &&(!from||day>=from)&&(!to||day<=to)
   &&[r.name,r.public_id,r.page,r.action].join(' ')
    .toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'));
 }).sort((a,b)=>Date.parse(timestamp(b.at))-Date.parse(timestamp(a.at)));

 return <section className={box}>
  <div className="ege-smart-toolbar">
   <strong>Sistem aktivite geçmişi</strong>
   <button className={muted} onClick={load}>Yenile</button>
  </div>
  <div className="report-filters">
   <label>Kullanıcı ara<input className={field} value={query}
    onChange={e=>setQuery(e.target.value)}/></label>
   <label>Ekran<select className={field} value={page}
    onChange={e=>setPage(e.target.value)}>
    <option value="">Tümü</option>
    {pages.map(p=><option key={p}>{p}</option>)}
   </select></label>
   <label>İşlem<select className={field} value={action}
    onChange={e=>setAction(e.target.value)}>
    <option value="">Tümü</option>
    {actions.map(a=><option key={a}>{a}</option>)}
   </select></label>
   <label>Başlangıç<input className={field} type="date"
    value={from} onChange={e=>setFrom(e.target.value)}/></label>
   <label>Bitiş<input className={field} type="date"
    value={to} onChange={e=>setTo(e.target.value)}/></label>
   <button className={muted} onClick={()=>{
    setQuery('');setPage('');setAction('');setFrom('');setTo('');
   }}>Filtreleri temizle</button>
  </div>
  <p className="my-4">{filtered.length} / {rows?.length||0} aktivite</p>
  <div className="ege-timeline">
   {filtered.map(row=><article key={row.id}>
    <small>{time(timestamp(row.at))}</small>
    <strong>{row.name}{row.public_id?' · '+row.public_id:''}</strong>
    <p>{row.page} · {row.action}</p>
   </article>)}
  </div>
  <p role="status">{error||(!rows?'Aktiviteler yükleniyor…':
   !filtered.length?'Eşleşen aktivite bulunamadı.':'')}</p>
 </section>;
}
function Weather(){
 const [p,setProfile]=useState<Profile>(),[message,setMessage]=useState('Profilinize il veya ilçe ekleyin.'),[weather,setWeather]=useState<{name:string;temperature:number;code:number}>();
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){
   const profile=await api('profile') as Profile;
   if(controller.signal.aborted)return;
   setProfile(profile);
   const location=profile.district||profile.city;
   if(!location)return;
   setMessage('Hava durumu yükleniyor…');
   const options={signal:controller.signal};
   const get=async(url:string)=>{const r=await fetch(url,options);if(!r.ok)throw Error();return r.json();};
   const locations=await get('https://geocoding-api.open-meteo.com/v1/search?language=tr&countryCode=TR&count=20&name='+encodeURIComponent(location));
   const places=locations.results||[];
   const norm=(t:string)=>t.normalize('NFC').toLocaleLowerCase('tr');
   const place=profile.city&&profile.district?places.find((p:{admin1?:string})=>norm(p.admin1||'')===norm(profile.city)):places[0];
   if(!place){setMessage('Konum bulunamadı. İl ve ilçe yazımını kontrol edin.');return;}
   const forecast=await get('https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code&latitude='+place.latitude+'&longitude='+place.longitude);
   setWeather({name:place.name,temperature:forecast.current.temperature_2m,code:forecast.current.weather_code});
  }
  load().catch(()=>{if(!controller.signal.aborted)setMessage('Hava durumu şu anda alınamadı.');});
  return()=>controller.abort();
 },[]);
 const descriptions=(code:number)=>code===0?'Açık':code<4?'Bulutlu':code<50?'Sisli':code>=95?'Gök gürültülü':code===71||code===73||code===75||code===77||code===85||code===86?'Karlı':'Yağışlı';
 return <section className={box}><h2 className="font-bold">Hava durumu</h2>{weather?<div><strong className="text-3xl">{weather.temperature} °C</strong><p>{weather.name} · {descriptions(weather.code)}</p><small>Open-Meteo</small></div>:<p>{p?.city&&p.city+' · '}{message}</p>}</section>;
}
export function Home({data,save,start,navigate}:{navigate:(page:string)=>void;data:Inventory;save:(p:string,d:object)=>Promise<void>;start:(task:Task)=>void}){
 const [period,setPeriod]=useState<'daily'|'weekly'|null>(null),[edit,setEdit]=useState<Task|null>(),[branch,setBranch]=useState('');
 const owner=data.role==='owner';
 const pending=data.counts.filter(c=>c.status==='manager_pending'||c.status==='owner_pending').length;
 const stockValue = data.products.reduce(
    (total, p) => total + p.quantity * p.price / 100, 0
  );

  const formattedStockValue = stockValue.toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY'
  });

  const actions=[
  {label:'Toplam stok değeri',value:formattedStockValue,page:'reports',icon:Coins},
  {label:'Malzemeler',value:data.products.length,page:'materials',icon:Boxes},
  {label:'Onay bekleyen sayım',value:pending,page:'stock-count',icon:ClipboardCheck},
  {label:'Kritik stok',value:data.products.filter(p=>p.quantity<=p.minimum).length,page:'materials',icon:AlertTriangle}
 ];
 const [customize,setCustomize]=useState(false);
 const [order,setOrder]=usePreference<string[]>('dashboard-order',[]);
 const [hidden,setHidden]=usePreference<string[]>('dashboard-hidden',[]);

 const ordered=[...actions].sort((a,b)=>{
  const index=(label:string)=>{
   const i=order.indexOf(label);
   return i<0?order.length+actions.findIndex(x=>x.label===label):i;
  };
  return index(a.label)-index(b.label);
 });

 const [dragCard,setDragCard]=useState('');
 const [sizes,setSizes]=usePreference<Record<string,string>>('premium-card-sizes',{});
 function dropCard(target:string){if(!dragCard||dragCard===target)return;const next=ordered.map(a=>a.label).filter(x=>x!==dragCard);next.splice(next.indexOf(target),0,dragCard);setOrder(next);setDragCard('');}
 function moveCard(label:string,direction:number){
  const next=ordered.map(a=>a.label);
  const i=next.indexOf(label),j=i+direction;
  if(j<0||j>=next.length)return;
  [next[i],next[j]]=[next[j],next[i]];
  setOrder(next);
 }

 return <div className="workspace-home">
  <div className="ege-customize">
    <button className={muted} onClick={()=>setCustomize(true)}>
     Ana sayfayı kişiselleştir
    </button>
    <button className={muted} onClick={()=>{setOrder([]);setHidden([]);setSizes({});}}>
     Varsayılana dön
    </button>
   </div>
   {customize&&<Dialog title="Ana sayfa kartları" close={()=>setCustomize(false)}>
    {ordered.map((a,i)=><div className="ege-customize-row" key={a.label}>
     <label><input type="checkbox" checked={!hidden.includes(a.label)}
      onChange={e=>setHidden(old=>e.target.checked?
       old.filter(x=>x!==a.label):[...old,a.label])}/> {a.label}</label>
     <select aria-label={a.label+' boyutu'} value={sizes[a.label]||'normal'} onChange={e=>setSizes(old=>({...old,[a.label]:e.target.value}))}><option value="normal">Normal</option><option value="wide">Geniş</option></select>
     <button aria-label={a.label+' yukarı taşı'} disabled={i===0}
      onClick={()=>moveCard(a.label,-1)}>↑</button>
     <button aria-label={a.label+' aşağı taşı'} disabled={i===ordered.length-1}
      onClick={()=>moveCard(a.label,1)}>↓</button>
    </div>)}
    <p>Değişiklikler otomatik kaydedilir.</p>
    <button className={button} onClick={()=>setCustomize(false)}>Tamam</button>
   </Dialog>}
   <nav className="workspace-metrics" aria-label="Stok ve sayım işlemleri">{ordered.filter(a=>!hidden.includes(a.label)).map(({label,value,page,icon:Icon})=>
   <button key={label} data-metric={label} data-size={sizes[label]||'normal'} draggable onDragStart={e=>{setDragCard(label);e.dataTransfer.setData('text/plain',label);}} onDragEnd={()=>setDragCard('')} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();dropCard(label);}} onClick={()=>navigate(page)}><span className="metric-icon"><Icon size={19}/></span><strong>{value}</strong><span>{label}</span><ArrowUpRight className="metric-arrow" size={15}/></button>
  )}</nav>
  <div className="workspace-columns">
  <section className={box+" ege-planned-counts"}><div className="flex items-center justify-between gap-3"><h2 className="font-bold">Planlanan sayımlar</h2>{owner&&data.branches.length>0&&<button className={button} onClick={()=>{setBranch(data.branches[0].id);setEdit(null);}}>Sayım görevi oluştur</button>}</div>
   {data.tasks?.map(task=>{const record=data.counts.find(c=>c.task===task.id&&c.status!=='rejected');
    return <article className="mt-3 border-t pt-3" key={task.id}><strong>{task.title}</strong><p>{data.branches.find(b=>b.id===task.branch)?.name} · {task.due.split('-').reverse().join('.')} · {record?states[record.status||'approved']:'Planlandı'}</p>
    {!record&&<div className="mt-2 flex gap-2">{owner&&<button className={muted} onClick={()=>{setBranch(task.branch);setEdit(task);}}>Düzenle</button>}<button className={button} onClick={()=>start(task)}>Sayıma git</button></div>}</article>;
   })}
   {!data.tasks?.length&&<div className="ege-empty-count"><CalendarDays size={30}/><strong>Planlanmış sayım yok.</strong><span>Yeni sayım görevleri burada görüntülenecek.</span></div>}
  </section>
  <aside className="workspace-aside"><Weather/>{(['daily','weekly'] as const).map(key=><section key={key} className={box}>
   <h2 className="font-bold">{key==='daily'?'Günlük not':'Haftalık not'}</h2>
   <p className="my-2 whitespace-pre-wrap break-words">{data.notes?.find(n=>n.period===key)?.text||'Henüz not yok.'}</p>
   {owner&&<button className={muted} onClick={()=>setPeriod(key)}>Not yaz</button>}
  </section>)}</aside>
  </div>
  {period&&<Dialog title={period==='daily'?'Günlük not':'Haftalık not'} close={()=>setPeriod(null)}>
   <ActionForm submit="Notu yayımla" action={async f=>{await save('notes',{period,text:f.get('text')});setPeriod(null);}}>
    <label>Not<textarea name="text" className={field} rows={4} required maxLength={1000} defaultValue={data.notes?.find(n=>n.period===period)?.text}/></label>
   </ActionForm></Dialog>}
  {edit!==undefined&&<Dialog title={edit?'Sayım görevini düzenle':'Sayım görevi oluştur'} close={()=>setEdit(undefined)}>
   <ActionForm submit="Görevi kaydet" action={async f=>{await save('tasks',{...Object.fromEntries(f),id:edit?.id});setEdit(undefined);}}>
    <Branch branches={data.branches} value={branch} onChange={setBranch}/>
    <label>Sayım adı<input className={field} name="title" required maxLength={100} defaultValue={edit?.title}/></label>
    <label>Planlanan tarih<input className={field} type="date" name="due" required min={dayKey(new Date().toISOString())} defaultValue={edit?.due}/></label>
   </ActionForm></Dialog>}
 </div>;
}
