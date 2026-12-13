import '../navigation.css';
import '../enterprise-design.css';
import '../unified-workspace.css';
import {Warehouse,Wallet,Smartphone,Building2,BrainCircuit,Layers,Star,Search,CalendarDays,Zap,Palette,HelpCircle,Columns3,Pencil} from 'lucide-react';
import {accountStorage} from '../utils/accountStorage';
const dispatchWorkspace=(kind:string,id:string)=>window.dispatchEvent(new CustomEvent('ege:'+kind,{detail:id}));

import {catalogPages} from '../CatalogPage';
// src/components/Layout.tsx - GÜNCELLENMİŞ VERSİYON (Mobil menü düzeltmesi)
import React, { ReactNode, useState, useEffect, useCallback } from 'react';
import { 
  Home as AnaSayfaIcon,
  Package, 
  Users, 
  FileText, 
  ClipboardList, 
  BarChart3, 
  LogOut, 
  Bell, 
  AlertTriangle,
  CheckSquare,
  Menu,
  X,
  User,
  Coins,
  ChevronDown,
  UserCheck,
  Clock,
  Power,
  Settings,
  Shield,
  Activity,
  Stethoscope,
  Calendar,
  Utensils
} from 'lucide-react';
import { Dialog, ProfilePage } from '../Operations';
import type { Inventory } from '../InventoryPanel';
import { DashboardStats, User as UserType, MaterialStatus, SystemLog } from '../types';
import { useAuth } from '../components/AuthContext.tsx';

interface LayoutProps {
  currentPage: string;
  onPageChange: (page: string) => void;
  children: ReactNode;
  inventory?: Inventory;
}

// Statü kartı component'ı
const StatusCard: React.FC<{
  status: MaterialStatus;
  count: number;
}> = ({ status, count }) => {
  const statusConfig = {
    normal: {
      label: 'Normal Malzemeler',
      icon: 'N',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      borderColor: 'border-green-200',
      iconBg: 'bg-green-100',
      iconText: 'text-green-700'
    },
    konsinye: {
      label: 'Konsinye Malzemeler',
      icon: 'K',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-700',
      borderColor: 'border-blue-200',
      iconBg: 'bg-blue-100',
      iconText: 'text-blue-700'
    },
    iade: {
      label: 'İade Malzemeler',
      icon: 'İ',
      bgColor: 'bg-red-50',
      textColor: 'text-red-700',
      borderColor: 'border-red-200',
      iconBg: 'bg-red-100',
      iconText: 'text-red-700'
    },
    faturalı: {
      label: 'Faturalı Malzemeler',
      icon: 'F',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      borderColor: 'border-purple-200',
      iconBg: 'bg-purple-100',
      iconText: 'text-purple-700'
    }
  };

  const config = statusConfig[status];

  return (
    <div 
      className={`${config.bgColor} rounded-xl shadow-sm border ${config.borderColor} p-4 transition-all duration-300 hover:shadow-md hover:border-${config.borderColor.split('-')[1]}-300`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-medium ${config.textColor}`}>
            {config.label}
          </p>
          <p className={`text-2xl font-bold mt-1 text-gray-900`}>
            {count}
          </p>
        </div>
        <div className={`h-10 w-10 rounded-full ${config.iconBg} flex items-center justify-center`}>
          <span className={`text-sm font-bold ${config.iconText}`}>
            {config.icon}
          </span>
        </div>
      </div>
    </div>
  );
};

// Sol Menü Component'i (Mobil için Overlay)
const SideMenu: React.FC<{
  currentPage: string;
  onPageChange: (page: string) => void;
  isMobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
}> = ({ currentPage, onPageChange, isMobileMenuOpen, onCloseMobileMenu }) => {
  const [showUserSection, setShowUserSection] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(
    () => localStorage.getItem('ege-sidebar-pinned') === 'true'
  );

  useEffect(() => {
    localStorage.setItem('ege-sidebar-pinned', String(sidebarPinned));
  }, [sidebarPinned]);
  const { user, canViewPage, getRoleDisplayName } = useAuth();
  
  // MENÜ ÖĞELERİ - Yetkilere göre filtrelenecek
  const allMenuItems = [
    { id: 'dashboard', label: 'Anasayfa', icon: <AnaSayfaIcon className="h-5 w-5" /> },
    { id: 'materials', label: 'Malzeme', icon: <Package className="h-5 w-5" /> },
    ...Object.entries(catalogPages).map(([id,label])=>({id,label,icon:<Package className="h-5 w-5"/>})),
    { id: 'stock-count', label: 'Stok Sayımı', icon: <ClipboardList className="h-5 w-5" /> },
    { id: 'stock-issues', label: 'Stok Çıkışları', icon: <Package className="h-5 w-5" /> },
    { id: 'count-history', label: 'Sayım Geçmişi', icon: <Clock className="h-5 w-5" /> },
    { id: 'invoices', label: 'Fatura', icon: <FileText className="h-5 w-5" /> },
    { id: 'reports', label: 'Raporlar', icon: <BarChart3 className="h-5 w-5" /> },
    { id: 'company-team', label: 'Şirket ve Ekip', icon: <UserCheck className="h-5 w-5" /> },
    { id:'activities', label:'Sistem Aktiviteleri', icon:<Clock className="h-5 w-5"/> },
    { id: 'users', label: 'Kullanıcılar', icon: <UserCheck className="h-5 w-5" /> },
  ];

  // Kullanıcının yetkisine göre menüyü filtrele
  const filteredMenuItems = allMenuItems.filter(item => 
    [...Object.keys(catalogPages),'company-team','activities','stock-issues'].includes(item.id) || (item.id==='users'?user?.role==='admin':item.id==='reports'?true:canViewPage(item.id))
  );

  const groups = [
    {name:'Malzemeler',icon:Package,ids:['materials','groups','warehouses']},
    {name:'Stok hareketleri',icon:ClipboardList,ids:['stock-count','count-history','stock-issues','transfers']},
    {name:'Cari ve faturalar',icon:FileText,ids:['ledger','contacts','invoices']},
    {name:'Şirket yönetimi',icon:Users,ids:['company-team','units','users','activities']}
  ];
  const [expanded,setExpanded]=useState('');
  const advanced=[{id:'Inventory',label:'Envanter Yönetimi',Icon:Package},{id:'Warehouse',label:'Depo Yönetimi',Icon:Warehouse},{id:'Finance',label:'Finans Yönetimi',Icon:Wallet},{id:'Security',label:'Güvenlik Yönetimi',Icon:Shield},{id:'Mobile',label:'Mobil İşlemler',Icon:Smartphone},{id:'SaaS',label:'Abonelik Yönetimi',Icon:Building2},{id:'AI',label:'Akıllı Stok Analizi',Icon:BrainCircuit}];
  useEffect(()=>{setExpanded(groups.find(g=>g.ids.includes(currentPage))?.name||'');},[currentPage]);
  const dialog=React.useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    if(isMobileMenuOpen)dialog.current?.showModal();
    else dialog.current?.close();
  },[isMobileMenuOpen]);
  useEffect(()=>{
    const desktop=matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
    const resize=()=>{if(desktop.matches)onCloseMobileMenu();};
    desktop.addEventListener('change',resize);
    return ()=>desktop.removeEventListener('change',resize);
  },[onCloseMobileMenu]);
  function select(id:string){onPageChange(id);onCloseMobileMenu();}
  function contents(mobile:boolean){
    const itemButton=(id:string,child=false)=>{
      const item=filteredMenuItems.find(i=>i.id===id);
      return item&&<button key={id} className={child?'ege-child':'ege-item'} title={item.label} aria-label={item.label}
        aria-current={currentPage===id?'page':undefined} onClick={()=>select(id)}>
        {child?<i aria-hidden="true"/>:item.icon}<span className="ege-caption">{item.label}</span>
      </button>;
    };
    return <>
      <div className="ege-nav-brand"><img src="/ege-envanter.png" alt=""/><strong className="ege-caption">Ege Envanter</strong>
       {!mobile && (
  <button
    className="ege-pin ege-caption"
    title={sidebarPinned ? 'Sabitlemeyi kaldır' : 'Menüyü sabitle'}
    aria-label={sidebarPinned ? 'Sabitlemeyi kaldır' : 'Menüyü sabitle'}
    aria-pressed={sidebarPinned}
    onClick={() => setSidebarPinned(!sidebarPinned)}
  >
    <Menu size={17}/>
  </button>
)}
{mobile&&<button className="ege-dismiss" aria-label="Menüyü kapat" onClick={onCloseMobileMenu}><X size={20}/></button>}</div>
      <nav aria-label="Ana menü" className="ege-nav-list">
       {itemButton('dashboard')}
       {groups.map(g=>{
         const items=g.ids.filter(id=>filteredMenuItems.some(i=>i.id===id));
         if(!items.length)return null;
         const open=expanded===g.name;
         const panel=(mobile?'mobile':'desktop')+'-group-'+items[0];
         return <div key={g.name}><button className="ege-item" title={g.name} aria-label={g.name}
          aria-expanded={open} aria-controls={panel} data-current={items.includes(currentPage)} onClick={()=>setExpanded(open?'':g.name)}>
          <g.icon size={20}/><span className="ege-caption">{g.name}</span><ChevronDown size={15} className="ege-chevron"/></button>
          <div id={panel} className="ege-children" hidden={!open}>{items.map(id=>itemButton(id,true))}</div></div>;
       })}
       {itemButton('reports')}
       <div><button className="ege-item" title="Gelişmiş Yönetim" aria-expanded={expanded==='Gelişmiş Yönetim'} onClick={()=>setExpanded(expanded==='Gelişmiş Yönetim'?'':'Gelişmiş Yönetim')}><Layers size={20}/><span className="ege-caption">Gelişmiş Yönetim</span><ChevronDown size={15} className="ege-chevron"/></button><div className="ege-children" hidden={expanded!=='Gelişmiş Yönetim'}>{advanced.map(({id,label,Icon})=><button key={id} className="ege-child unified-module" onClick={()=>{onCloseMobileMenu();dispatchWorkspace('ultimate',id);}}><Icon size={17}/><span className="ege-caption">{label}</span></button>)}</div></div>
      </nav>
      <button className="ege-nav-account" aria-label="Kullanıcı bilgileri" aria-expanded={showUserSection} onClick={()=>setShowUserSection(!showUserSection)}>
       <span className="ege-initial">{user?.name?.charAt(0)}</span><span className="ege-caption">{user?.name}<small>{getRoleDisplayName()}</small></span></button>
      {showUserSection&&<div className="ege-account-info ege-caption"><p>{user?.email}</p><button onClick={()=>select('profile')}>Profilimi aç</button></div>}
    </>;
  }
  return <>
    <div className="ege-nav-rail" data-pinned={sidebarPinned}><aside className="ege-glass-menu ege-nav-desktop">{contents(false)}</aside></div>
    <dialog ref={dialog} id="ege-mobile-navigation" className="ege-glass-menu ege-nav-mobile" aria-label="Gezinme menüsü"
     onCancel={onCloseMobileMenu} onClose={onCloseMobileMenu} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX>r.right||e.clientX<r.left||e.clientY>r.bottom||e.clientY<r.top)onCloseMobileMenu();}}}>{isMobileMenuOpen&&contents(true)}</dialog>
  </>;
};

export default function Layout({ children, currentPage, onPageChange, inventory }: LayoutProps) {
  const company=inventory?.company||'';
  const [shortName,setShortName]=useState('');
  const [editName,setEditName]=useState(false);
  const [draft,setDraft]=useState('');
  useEffect(()=>{try{setShortName(accountStorage.getItem('workspace-name:'+company)||company);}catch{setShortName(company);}},[company]);
  const products=inventory?.products||[];
  const dashboardStats={
    totalMaterials:products.length,
    criticalStockCount:products.filter(p=>p.quantity<=p.minimum).length,
    totalStockValue:products.reduce((total,p)=>total+p.quantity*p.price/100,0)
  };

  const [showProfile,setShowProfile]=useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  const { user, logout, getRoleDisplayName } = useAuth();

  useEffect(()=>{
    const pending=(inventory?.transfers||[]).filter(t=>t.canReview).map(t=>({id:t.id,title:'Transfer onayı bekliyor',message:t.name+' · '+t.quantity+' '+t.unit,time:new Date(t.date).toLocaleDateString('tr-TR'),read:false,type:'warning',link:'transfers'}));
    setNotifications([...pending,...(inventory?.counts||[]).slice(0,5).map(count=>({
      id:count.id,title:'Sayım tamamlandı',message:count.title,
      time:new Date(count.date).toLocaleDateString('tr-TR'),read:false,
      type:'info',link:'count-history'
    }))]);
  },[inventory]);

  useEffect(()=>{if(showProfile)void fetch('/api/activities',{method:'POST',headers:{'X-Ege-Request':'1','Content-Type':'application/json'},body:JSON.stringify({page:'profile'})}).catch(()=>{});},[showProfile]);

  const unreadNotifications = notifications.filter(n => !n.read).length;

  const markNotificationAsRead = (id: string) => {
    setNotifications(notifications.map(notif => 
      notif.id === id ? { ...notif, read: true } : notif
    ));
  };

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications(notifications.map(notif => ({ ...notif, read: true })));
  }, [notifications]);

  const handleNotificationClick = (id: string, link: string) => {
    markNotificationAsRead(id);
    onPageChange(link);
    setShowNotifications(false);
  };

  const getStatusCount = (status: MaterialStatus) => {
    return dashboardStats.statusSummary?.[status] || 0;
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="stock-shell min-h-screen text-gray-900 flex" data-home={currentPage==='dashboard'}>
      {/* SideMenu Component'i (hem desktop hem mobile) */}
      <SideMenu 
        currentPage={currentPage}
        onPageChange={onPageChange}
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobileMenu={closeMobileMenu}
      />

      {/* Ana İçerik Alanı */}
      <div className="min-w-0 flex-1 flex flex-col min-h-screen">
        {/* Modern Header */}
        <header className="ege-topbar bg-gradient-to-r from-[#103854] to-[#135369] text-white shadow-lg sticky top-0 z-40 border-b border-blue-800">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              {/* Sol Taraf: Hamburger Menü ve Logo (Mobil) */}
              <div className="flex items-center space-x-4">
                <button 
                  onClick={toggleMobileMenu}
                  aria-controls="ege-mobile-navigation" className="ege-menu-trigger p-2 rounded-lg"
                  aria-expanded={isMobileMenuOpen}
                  aria-label="Menüyü aç/kapat"
                >
                  {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </button>
                
                <button className="workspace-brand" aria-label="Ege Envanter anasayfa" onClick={()=>onPageChange('dashboard')}>
                  <img src="/ege-envanter.png" alt=""/><strong>Ege Envanter</strong>
                </button>
                <span className="unified-company"><span aria-hidden="true">/</span><strong>{shortName||company}</strong>{company&&<button title="Görünen firma adını düzenle" aria-label="Görünen firma adını düzenle" onClick={()=>{setDraft(shortName||company);setEditName(true);}}><Pencil size={14}/></button>}</span>
                <span className="workspace-location">{catalogPages[currentPage] || ({
                  dashboard:'Anasayfa',profile:'Profil',activities:'Sistem Aktiviteleri',materials:'Malzeme Yönetimi',
                  'stock-count':'Stok Sayımı','stock-issues':'Stok Çıkışları','count-history':'Sayım Geçmişi',
                  invoices:'Fatura Yönetimi',reports:'Raporlar','company-team':'Şirket ve Ekip',users:'Kullanıcı Yönetimi'
                } as Record<string,string>)[currentPage]}</span>
              </div>
              <div className="flex items-center space-x-4 workspace-controls">
                <button className="unified-search" aria-label="Hızlı arama" title="Hızlı arama · Ctrl+K" onClick={()=>{setShowUserMenu(false);setShowNotifications(false);dispatchWorkspace('enhance','search');}}><Search size={20}/></button>
                {/* Bildirimler */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      setShowUserMenu(false);
                    }}
                    className="relative p-2 rounded-full bg-blue-800 hover:bg-blue-700 transition-colors shadow-lg"
                    title="Bildirimler"
                    aria-label="Bildirimler"
                  >
                    <Bell className="h-6 w-6 text-blue-200" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-lagoon-500 text-xs font-bold text-white">
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                      </span>
                    )}
                  </button>
                  
                  {/* Bildirimler Paneli */}
                  {showNotifications && (
                    <div className="fixed lg:absolute right-4 top-20 lg:top-full lg:mt-2 w-96 max-w-[90vw] bg-white backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200 py-2 z-50">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                        <h3 className="font-bold text-lg text-gray-900">Bildirimler</h3>
                        <div className="flex items-center space-x-2">
                          {unreadNotifications > 0 && (
                            <button
                              onClick={markAllNotificationsAsRead}
                              className="text-sm text-lagoon-600 hover:text-lagoon-700 font-medium"
                            >
                              Tümünü okundu işaretle
                            </button>
                          )}
                          <button
                            onClick={() => setShowNotifications(false)}
                            className="text-gray-400 hover:text-lagoon-600"
                            aria-label="Bildirimleri kapat"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="max-h-[60vh] overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((notification) => (
                            <div
                              key={notification.id}
                              onClick={() => handleNotificationClick(notification.id, notification.link)}
                              className={`px-4 py-3 border-b border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors ${
                                notification.read ? 'opacity-70' : 'bg-blue-50'
                              }`}
                            >
                              <div className="flex items-start space-x-3">
                                <div className={`p-2 rounded-full ${
                                  notification.type === 'warning' ? 'bg-amber-100 text-amber-700' :
                                  notification.type === 'success' ? 'bg-green-100 text-green-600' :
                                  notification.type === 'error' ? 'bg-red-100 text-red-600' :
                                  'bg-blue-100 text-blue-600'
                                }`}>
                                  {notification.type === 'warning' ? <AlertTriangle className="h-5 w-5" /> :
                                   notification.type === 'success' ? <CheckSquare className="h-5 w-5" /> :
                                   notification.type === 'error' ? <AlertTriangle className="h-5 w-5" /> :
                                   <Bell className="h-5 w-5" />}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <p className="font-semibold text-gray-900">
                                      {notification.title}
                                    </p>
                                    {!notification.read && (
                                      <div className="h-2 w-2 rounded-full bg-lagoon-500"></div>
                                    )}
                                  </div>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.message}
                                  </p>
                                  <p className="text-xs text-gray-500 mt-2">
                                    {notification.time}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="px-4 py-8 text-center">
                            <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">Bildirim bulunmuyor</p>
                            <p className="text-sm text-gray-400 mt-1">Tüm işlemleriniz güncel</p>
                          </div>
                        )}
                      </div>
                      
                      <div className="px-4 py-3 border-t border-gray-200">
                        <button
                          onClick={() => {
                            setShowNotifications(false);
                            onPageChange('reports');
                          }}
                          className="w-full text-center font-medium text-lagoon-600 hover:text-lagoon-700 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          Tüm bildirimleri görüntüle →
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Kullanıcı Menüsü */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowUserMenu(!showUserMenu);
                      setShowNotifications(false);
                    }}
                    className="flex items-center space-x-3 px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-700 transition-colors shadow-lg"
                    aria-label="Kullanıcı menüsü"
                  >
                    <div className="flex items-center justify-center h-9 w-9 rounded-full bg-gradient-to-br from-lagoon-500 to-lagoon-600 text-white font-bold shadow-lg">
                      {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="text-left hidden lg:block">
                      <p className="text-sm font-semibold text-white">{user?.name}</p>
                      <p className="text-xs text-lagoon-300">{getRoleDisplayName()}</p>
                    </div>
                  </button>
                  
                  {showUserMenu && (
                    <div className="unified-user-menu absolute right-0 top-full mt-2 w-56 bg-white backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200 py-2 z-50">
                      <div className="px-4 py-3 border-b border-gray-200">
                        <p className="font-semibold text-gray-900">{user?.name}</p>
                        <p className="text-sm text-gray-600">{user?.email}</p>
                        <div className="mt-2 flex items-center space-x-2">
                          <span className="px-2 py-1 bg-lagoon-100 text-lagoon-700 text-xs rounded-full capitalize">
                            {getRoleDisplayName()}
                          </span>
                        </div>
                      </div>
                      <div className="py-2">
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onPageChange('dashboard');
                          }}
                          className="w-full px-4 py-2 text-left text-gray-700 hover:text-gray-900 hover:bg-gray-50 transition-colors flex items-center space-x-3"
                        >
                          <AnaSayfaIcon className="h-4 w-4 text-gray-500" />
                          <span>Anasayfa</span>
                        </button>
                        <button className="block w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50" onClick={()=>{setShowUserMenu(false);setShowProfile(true);}}>Profil</button>
                        {inventory&&([{id:'workspace',label:'Çalışma sekmeleri ve favori ekle',Icon:Layers},{id:'favorites',label:'Favoriler',Icon:Star},{id:'board',label:'Kanban',Icon:Columns3},{id:'calendar',label:'Takvim',Icon:CalendarDays},{id:'rules',label:'Otomasyon',Icon:Zap},{id:'settings',label:'Görünüm',Icon:Palette},{id:'health',label:'Sistem sağlığı',Icon:Activity},{id:'help',label:'Yardım merkezi',Icon:HelpCircle}]).map(({id,label,Icon})=><button key={id} className="unified-user-item" onClick={()=>{setShowUserMenu(false);dispatchWorkspace('enterprise',id);}}><Icon size={17}/>{label}</button>)}
                        <button className="unified-user-item" onClick={()=>{setShowUserMenu(false);window.dispatchEvent(new CustomEvent("ege:part2",{detail:"home"}));}}><Layers size={17}/>Premium çalışma merkezi</button><button className="unified-user-item" onClick={()=>{setShowUserMenu(false);window.dispatchEvent(new CustomEvent("ege:part3"));}}><Layers size={17}/>Premium yönetim</button><button className="unified-user-item" onClick={()=>{setShowUserMenu(false);dispatchWorkspace('enhance','theme');}}><Palette size={17}/>Tema</button>
                        <button className="unified-user-item" onClick={()=>{setShowUserMenu(false);dispatchWorkspace('enhance','alerts');}}><Bell size={17}/>Stok bildirimleri</button>
                        <div className="border-t border-gray-200 my-2"></div>
                        <button
                          onClick={logout}
                          className="w-full px-4 py-2 text-left font-medium text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors flex items-center space-x-3"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Çıkış Yap</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="unified-context"><span>{inventory?.branches.length===1?inventory.branches[0].name:(inventory?.branches.length||0)+' yetkili şube'}</span><span><CalendarDays size={14}/>{new Intl.DateTimeFormat('tr-TR',{dateStyle:'full',timeZone:'Europe/Istanbul'}).format(new Date())}</span></div>
        </header>

        {/* Ana İçerik */}
        <main className="flex-1 overflow-x-auto p-0">
          <div className="bg-white min-h-[calc(100vh-12rem)] p-4 lg:p-6">
            {children}
            {editName&&<Dialog title="Görünen firma adı" close={()=>setEditName(false)}><form className="unified-name-form" onSubmit={e=>{e.preventDefault();const value=draft.trim()||company;try{accountStorage.setItem('workspace-name:'+company,value);setShortName(value);setEditName(false);}catch{setEditName(false);}}}><label>Firma kısa adı<input className="ege-form-field" value={draft} maxLength={60} onChange={e=>setDraft(e.target.value)}/></label><small>Yalnızca bu tarayıcıdaki görünümü değiştirir.</small><button className="ege-btn-primary">Kaydet</button></form></Dialog>}
            {showProfile&&<Dialog title="Profil" close={()=>setShowProfile(false)}><ProfilePage compact/></Dialog>}
          </div>
        </main>

        {/* Footer */}
        <footer className="labs-footer">
          <div className="labs-signature">
            <img src="/ege-envanter.png" width="40" height="40" alt="" />
            <div><strong>Ege <span>Labs</span></strong><small>© {new Date().getFullYear()} Ege Labs</small></div>
          </div>
          <dl className="labs-metrics" aria-label="Stok bilgileri">
            <div><dt><Package size={15}/>Malzeme</dt><dd>{dashboardStats.totalMaterials}</dd></div>
            <div data-alert={dashboardStats.criticalStockCount > 0}><dt><AlertTriangle size={15}/>Kritik stok</dt><dd>{dashboardStats.criticalStockCount}</dd></div>
            <div><dt><Coins size={15}/>Stok değeri</dt><dd>{dashboardStats.totalStockValue.toLocaleString('tr-TR',{style:'currency',currency:'TRY'})}</dd></div>
          </dl>
          <div className="labs-account"><strong>{user?.name}</strong><small>{getRoleDisplayName()}</small></div>
        </footer>
      </div>

      {/* Genel Overlay'ler */}
      {(showNotifications || showUserMenu) && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => {
            setShowNotifications(false);
            setShowUserMenu(false);
          }}
        />
      )}
    </div>
  );
}