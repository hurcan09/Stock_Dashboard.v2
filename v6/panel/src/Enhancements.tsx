import {useEffect,useState} from 'react';
import type {Inventory} from './InventoryPanel';
import {accountStorage} from './utils/accountStorage';
import {matchesProduct} from './recordFilters';
import {Dialog} from './Operations';
import './enhancements.css';

export function preference<T>(key:string,fallback:T):T {
 try {
  const value=accountStorage.getItem(key);
  return value===null?fallback:JSON.parse(value);
 } catch {return fallback;}
}

export function remember(key:string,value:unknown){
 try {accountStorage.setItem(key,JSON.stringify(value));}catch{}
}

export function Enhancements({data,navigate,searchProduct}:{
 data?:Inventory;
 navigate:(page:string)=>void;
 searchProduct:(query:string)=>void;
}){
 const [theme,setTheme]=useState(()=>preference('theme','light'));
 const [open,setOpen]=useState('');
 const [query,setQuery]=useState('');

 useEffect(()=>{
  const media=matchMedia('(prefers-color-scheme: dark)');
  const apply=()=>{
   document.documentElement.dataset.egeTheme=
    theme==='dark'||(theme==='system'&&media.matches)?'dark':'light';
  };
  apply();
  remember('theme',theme);
  media.addEventListener('change',apply);
  return ()=>media.removeEventListener('change',apply);
 },[theme]);

 useEffect(()=>{
  const handler=(e:KeyboardEvent)=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    if(document.querySelector('dialog[open]'))return;
    e.preventDefault();
    setQuery('');
    setOpen('search');
   }
  };
  window.addEventListener('keydown',handler);
  return ()=>window.removeEventListener('keydown',handler);
 },[]);

 const critical=data?.products.filter(p=>p.quantity<=p.minimum)||[];
 const transfers=data?.transfers.filter(t=>t.canReview)||[];
 const pending=data?.counts.filter(c=>
  (data.role==='owner'&&c.status==='owner_pending')||
  (data.role==='manager'&&c.status==='manager_pending')
 )||[];

 const pages=[
  ['dashboard','Anasayfa'],
  ['materials','Malzeme'],
  ['reports','Raporlar'],
  ['profile','Profil']
 ];

 const products=query.trim()?data?.products.filter(p=>
  matchesProduct(p,query)
 ).slice(0,20)||[]:[];

 function go(page:string){
  setOpen('');
  navigate(page);
 }

 useEffect(()=>{const handler=(e:Event)=>{setQuery('');setOpen((e as CustomEvent<string>).detail);};window.addEventListener('ege:enhance',handler);return()=>window.removeEventListener('ege:enhance',handler);},[]);
 return <>{open==='theme'&&<Dialog title="Tema seçimi" close={()=>setOpen('')}>  <label>Tema
   <select value={theme} onChange={e=>setTheme(e.target.value)}>
    <option value="light">Açık</option>
    <option value="dark">Koyu</option>
    <option value="system">Sistem</option>
   </select>
  </label></Dialog>}
  {open==='search'&&<Dialog title="Hizli arama" close={()=>setOpen('')}>
   <input className="ege-form-field" value={query}
    placeholder="Malzeme, barkod veya menu ara"
    onChange={e=>setQuery(e.target.value)}/>
   <div className="ege-result-list">
    {pages.filter(p=>p[1].toLocaleLowerCase('tr').includes(
      query.toLocaleLowerCase('tr')
    )).map(([id,label])=>
     <button key={id} onClick={()=>go(id)}>{label}</button>
    )}
    {products.map(p=>
     <button key={p.id} onClick={()=>{
      setOpen('');
      searchProduct(p.sku||p.name);
     }}>{p.name} - {p.sku}</button>
    )}
   </div>
  </Dialog>}

  {open==='alerts'&&<Dialog title="Bildirim merkezi" close={()=>setOpen('')}>
   <div className="ege-result-list">
    <h3>Kritik stok</h3>
    {!critical.length&&<p>Kritik stok bulunmuyor.</p>}
    {critical.map(p=><button key={p.id} onClick={()=>{
     setOpen('');searchProduct(p.sku||p.name);
    }}>{p.name}: {p.quantity} / {p.minimum}</button>)}
    <h3>Transfer onaylari</h3>
    {transfers.map(t=><button key={t.id} onClick={()=>go('transfers')}>
     {t.name} - {t.quantity} {t.unit}
    </button>)}
    <h3>Sayim onaylari</h3>
    {pending.map(c=><button key={c.id} onClick={()=>go('stock-count')}>
     {c.title}
    </button>)}
   </div>
  </Dialog>}
 </>;
}

export function Skeleton(){
 return <div className="ege-skeleton" role="status" aria-label="Yukleniyor">
  <div/><div/><div/><div/>
 </div>;
}
