import React from 'react';
import { createRoot } from 'react-dom/client';
import { selectAccount, accountStorage } from './utils/accountStorage';
import './index.css';
import './phone.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

const root = createRoot(rootElement);

async function start() {
  const response = await fetch('/api/me', {cache:'no-store'});
  if (!response.ok) { location.replace('/'); return; }
  const member = await response.json();
  selectAccount(member.id);
  const nativeFetch=window.fetch.bind(window);
  window.fetch=async(input,init)=>{
    const url=new URL(input instanceof Request?input.url:input.toString(),location.href);
    if(url.origin!==location.origin||!url.pathname.startsWith('/api/'))return nativeFetch(input,init);
    const headers=new Headers(init?.headers||(input instanceof Request?input.headers:undefined));
    headers.set('X-Ege-Member',member.id);
    const reply=await nativeFetch(input,{...init,headers});
    if(reply.status===401||(reply.status===409&&(await reply.clone().json()).sessionChanged)){
      location.replace('/');throw Error('Etkin hesap değişti.');
    }
    return reply;
  };
  async function sync(){
    if(document.visibilityState==='hidden')return;
    const r=await fetch('/api/me');
    if(r.ok){const current=await r.json();if(current.companyRole!==member.companyRole||current.email!==member.email||current.branch!==member.branch)location.replace('/');}
  }
  window.addEventListener('focus',()=>void sync().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>void sync().catch(()=>{}));
  const { dataService } = await import('./utils/dataService');
  const base = dataService.getUsers().find(u => u.role === member.role);
  const permissions = base?.permissions || {createSession:true,quickCount:true,viewDashboard:true,manageMaterials:true};
  accountStorage.setItem('currentUser', JSON.stringify({...base, ...member, permissions, password:'', isActive:true, username:member.email, department:member.department || '', createdAt: member.createdAt || new Date().toISOString()}));
  const {default:App} = await import('./App');
  root.render(<React.StrictMode><App /></React.StrictMode>);
}
start().catch(() => {rootElement.textContent='Panel yüklenemedi. Lütfen sayfayı yenileyin.';});
