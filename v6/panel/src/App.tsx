import type { Task } from './Operations';
import { useEffect, useRef, useState } from 'react';
import Layout from './components/Layout';
import { AuthProvider } from './components/AuthContext';
import InventoryPanel, { api, type Inventory } from './InventoryPanel';

function AppContent() {
  const [page,setPage]=useState('dashboard');
  const [task,setTask]=useState<Task>();
  const [data,setData]=useState<Inventory>();
  const [error,setError]=useState('');
  async function reload(){setData(await api('inventory'));}
  useEffect(()=>{reload().catch(e=>setError(e.message));},[]);
  useEffect(()=>{
    const refresh=()=>{if(document.visibilityState==='visible')void reload().catch(e=>setError(e.message));};
    window.addEventListener('focus',refresh);
    return ()=>window.removeEventListener('focus',refresh);
  },[]);
  const lastPage=useRef('');
  useEffect(()=>{if(lastPage.current===page)return;lastPage.current=page;void api('activities',{page}).catch(()=>{});},[page]);
  function navigate(next:string){setTask(undefined);setPage(next);void reload().catch(()=>{});}
  return <Layout currentPage={page} onPageChange={navigate} inventory={data}>
    {data?<InventoryPanel key={page} navigate={navigate} page={page} data={data} reload={reload} task={task} startTask={item=>{setTask(item);setPage('stock-count');}}/>:<p role="status">{error||'Yükleniyor…'}</p>}
  </Layout>;
}
export default function App(){return <AuthProvider><AppContent/></AuthProvider>;}
