import type { Task } from './Operations';
import { useEffect, useRef, useState } from 'react';
import Layout from './components/Layout';
import { AuthProvider } from './components/AuthContext';
import InventoryPanel, { api, type Inventory } from './InventoryPanel';

import {Enhancements,Skeleton} from './Enhancements';
import UltimatePro from './UltimatePro';
import {EnterprisePro} from './EnterprisePro';
import {PremiumToasts} from './PremiumMotion';
import './premium.css';
import {AnimatePresence,motion,MotionConfig} from 'framer-motion';
import PremiumPart2 from './PremiumPart2';
import PremiumPart3 from './PremiumPart3';

function AppContent() {
 const [initialSearch,setInitialSearch]=useState('');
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
  function navigate(next:string){setInitialSearch('');setTask(undefined);setPage(next);void reload().catch(()=>{});}
  return <Layout currentPage={page} onPageChange={navigate} inventory={data}>
    {data&&<UltimatePro data={data} navigate={navigate} search={query=>{navigate('materials');setInitialSearch(query);}}/>}
    {data&&<EnterprisePro data={data} page={page} navigate={navigate}/>}
    <Enhancements data={data} navigate={navigate}
 searchProduct={query=>{navigate('materials');setInitialSearch(query);}}/>
    <PremiumToasts/>
    {data&&<PremiumPart3 data={data}/>}
    {data&&<PremiumPart2 data={data} navigate={navigate} search={query=>{navigate('materials');setInitialSearch(query);}}/>}
    <MotionConfig reducedMotion="user"><AnimatePresence initial={false} mode="wait"><motion.div key={page} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:.22,ease:"easeOut"}}>{data?<InventoryPanel initialSearch={initialSearch} key={page+'|'+initialSearch} navigate={navigate} page={page} data={data} reload={reload} task={task} startTask={item=>{setTask(item);setPage('stock-count');}}/>:error?<p role="alert">{error}</p>:<Skeleton/>}</motion.div></AnimatePresence></MotionConfig>
  </Layout>;
}
export default function App(){return <AuthProvider><AppContent/></AuthProvider>;}