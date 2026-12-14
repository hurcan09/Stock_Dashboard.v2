import './shell-pro.css';
import './shell-header-v2.css';
import {LayoutGrid} from 'lucide-react';
import './enterprise-final.css';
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
import EnterpriseV7 from './EnterpriseV7';
import SecurityV7 from './SecurityV7';
import IntelligenceV7 from './IntelligenceV7';
import ConnectV7 from './ConnectV7';
import IndustrialV7 from './IndustrialV7';
import WorkspaceV7 from './WorkspaceV7';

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
  return <Layout currentPage={page} onPageChange={navigate} inventory={data} tools={data&&<details className="ege-final-tools"><summary title="Kurumsal araçlar" aria-label="Kurumsal araçlar"><LayoutGrid size={20}/><span>Uygulamalar</span></summary><div className="ege-final-grid"><section className="ege-final-group"><h3>Çalışma alanı</h3><WorkspaceV7 data={data} page={page} navigate={navigate}/></section><section className="ege-final-group"><h3>Depo ve endüstri</h3><button onClick={()=>navigate('wms-pro')}>Ege WMS ekranını aç</button></section><section className="ege-final-group" hidden={data.role!=='owner'}><h3>ERP ve entegrasyon</h3><ConnectV7 data={data}/></section><section className="ege-final-group" hidden={data.role==='employee'}><h3>Analiz ve karar destek</h3><IntelligenceV7 data={data}/></section><section className="ege-final-group"><h3>Güvenlik ve mobil</h3><SecurityV7 data={data} navigate={navigate}/></section></div></details>}>
    {data&&<UltimatePro data={data} navigate={navigate} search={query=>{navigate('materials');setInitialSearch(query);}}/>}
    {data&&<EnterprisePro data={data} page={page} navigate={navigate}/>}
    <Enhancements data={data} navigate={navigate}
 searchProduct={query=>{navigate('materials');setInitialSearch(query);}}/>
    <PremiumToasts/>
    {data&&<PremiumPart3 data={data}/>}
    {data&&<PremiumPart2 data={data} navigate={navigate} search={query=>{navigate('materials');setInitialSearch(query);}}/>}
    {data&&<EnterpriseV7 data={data} page={page} navigate={navigate} reload={reload}/>}





    <MotionConfig reducedMotion="user"><AnimatePresence initial={false} mode="wait"><motion.div key={page} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:.22,ease:"easeOut"}}>{data?(page==='wms-pro'?<IndustrialV7 data={data} navigate={navigate} standalone/>:<InventoryPanel initialSearch={initialSearch} key={page+'|'+initialSearch} navigate={navigate} page={page} data={data} reload={reload} task={task} startTask={item=>{setTask(item);setPage('stock-count');}}/>):error?<p role="alert">{error}</p>:<Skeleton/>}</motion.div></AnimatePresence></MotionConfig>
  </Layout>;
}
export default function App(){return <AuthProvider><AppContent/></AuthProvider>;}
