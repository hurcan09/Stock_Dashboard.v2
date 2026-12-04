import '../navigation.css';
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
  Search,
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
      </nav>
      <button className="ege-nav-account" aria-label="Kullanıcı bilgileri" aria-expanded={showUserSection} onClick={()=>setShowUserSection(!showUserSection)}>
       <span className="ege-initial">{user?.name?.charAt(0)}</span><span className="ege-caption">{user?.name}<small>{getRoleDisplayName()}</small></span></button>
      {showUserSection&&<div className="ege-account-info ege-caption"><p>{user?.email}</p><button onClick={()=>select('profile')}>Profilimi aç</button></div>}
    </>;
  }
  return <>
    <div className="ege-nav-rail"><aside className="ege-glass-menu ege-nav-desktop">{contents(false)}</aside></div>
    <dialog ref={dialog} id="ege-mobile-navigation" className="ege-glass-menu ege-nav-mobile" aria-label="Gezinme menüsü"
     onCancel={onCloseMobileMenu} onClose={onCloseMobileMenu} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX>r.right||e.clientX<r.left||e.clientY>r.bottom||e.clientY<r.top)onCloseMobileMenu();}}}>{isMobileMenuOpen&&contents(true)}</dialog>
  </>;
};

export default function Layout({ children, currentPage, onPageChange, inventory }: LayoutProps) {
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

  const hasCriticalStock = dashboardStats.criticalStockCount > 0;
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
                
                <div className="flex items-center space-x-3 lg:hidden">
                  <div className="relative">
                    <div className="w-10 h-10 bg-gradient-to-br from-lagoon-500 to-lagoon-600 rounded-lg flex items-center justify-center shadow-lg">
                      <img className="ege-brand-logo" src="/ege-envanter.png" alt="" />
                    </div>
                    {hasCriticalStock && (
                      <div className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full animate-pulse"></div>
                    )}
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-white">Ege Envanter</h1>
                    <p className="text-lagoon-400 text-xs">Stok Takip Sistemi</p>
                  </div>
                </div>
              </div>
              
              {/* Orta: Sayfa Başlığı */}
              <div className="hidden lg:flex flex-1 justify-center">
                <div className="bg-blue-800/50 backdrop-blur-sm px-6 py-2 rounded-full border border-blue-700/50">
                  <h2 className="text-lg font-semibold text-white text-center">
                    {currentPage === 'dashboard' && 'Anasayfa'}
                    {currentPage === 'profile' && 'Profil'}
                    {currentPage === 'activities' && 'Sistem Aktiviteleri'}
                    {currentPage === 'materials' && 'Malzeme Yönetimi'}
                    {currentPage === 'stock-count' && 'Stok Takip'}
                    {catalogPages[currentPage]}{currentPage === 'stock-issues' && 'Stok Çıkışları'}
                    {currentPage === 'count-history' && 'Sayım Geçmişi'}
                    {currentPage === 'invoices' && 'Fatura Yönetimi'}
                    {currentPage === 'reports' && 'Raporlar'}
                    {currentPage === 'company-team' && 'Şirket ve Ekip'}
                    {currentPage === 'users' && 'Kullanıcı Yönetimi'}
                  </h2>
                </div>
              </div>
              
              {/* Sağ Taraf: Kullanıcı ve Bildirimler */}
              <div className="flex items-center space-x-4">
                {/* Mobil Sayfa Başlığı */}
                <div className="hidden sm:block lg:hidden text-center">
                  <h2 className="text-sm font-semibold text-white">
                    {currentPage === 'dashboard' && 'Anasayfa'}
                    {currentPage === 'profile' && 'Profil'}
                    {currentPage === 'activities' && 'Sistem Aktiviteleri'}
                    {currentPage === 'materials' && 'Malzeme'}
                    {currentPage === 'stock-count' && 'Stok'}
                    {catalogPages[currentPage]}{currentPage === 'stock-issues' && 'Stok Çıkışları'}
                    {currentPage === 'count-history' && 'Sayım Geçmişi'}
                    {currentPage === 'invoices' && 'Fatura'}
                    {currentPage === 'reports' && 'Raporlar'}
                    {currentPage === 'company-team' && 'Şirket ve Ekip'}
                    {currentPage === 'users' && 'Kullanıcılar'}
                  </h2>
                </div>
                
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
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200 py-2 z-50">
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
        </header>

        {/* Ana İçerik */}
        <main className="flex-1 overflow-x-auto p-0">
          <div className="bg-white min-h-[calc(100vh-12rem)] p-4 lg:p-6">
            {children}
            {showProfile&&<Dialog title="Profil" close={()=>setShowProfile(false)}><ProfilePage compact/></Dialog>}
          </div>
        </main>

        {/* Footer */}
        <footer className="ege-waves ege-waves-footer text-white p-4 border-t border-blue-800">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="mb-3 md:mb-0">
              <h3 className="text-base font-bold flex items-center text-white">
                <div className="relative mr-2">
                  <div className="w-5 h-5 bg-gradient-to-br from-lagoon-500 to-lagoon-600 rounded-lg flex items-center justify-center">
                    <img className="ege-brand-logo" src="/ege-envanter.png" alt="" />
                  </div>
                  {hasCriticalStock && (
                    <div className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 bg-red-500 rounded-full animate-pulse"></div>
                  )}
                </div>
                Ege Envanter
              </h3>
              <p className="text-lagoon-400 text-xs">Stok takibi ve sayım yönetimi</p>
              <div className="mt-1 flex items-center space-x-2">
                <span className="px-2 py-0.5 bg-blue-800/50 text-lagoon-300 text-xs rounded-full">
                  Kullanıcı: {user?.name}
                </span>
                <span className="px-2 py-0.5 bg-lagoon-900/50 text-lagoon-300 text-xs rounded-full capitalize">
                  Rol: {getRoleDisplayName()}
                </span>
              </div>
            </div>
            
            <div className="text-center md:text-right">
              <p className="text-sm font-medium text-blue-300">© {new Date().getFullYear()} Ege Envanter. Tüm Hakları Saklıdır</p>
              <div className="flex flex-wrap justify-center md:justify-end gap-2 mt-1">
                <div className="flex items-center space-x-1">
                  <Package className="h-3 w-3 text-lagoon-400" />
                  <span className="text-xs text-blue-300">Malzeme: <span className="font-bold text-white">{dashboardStats.totalMaterials}</span></span>
                </div>
                <div className="flex items-center space-x-1">
                  <AlertTriangle className="h-3 w-3 text-red-400" />
                  <span className="text-xs text-blue-300">Kritik: <span className="font-bold text-white">{dashboardStats.criticalStockCount}</span></span>
                </div>
                <div className="flex items-center space-x-1">
                  <Search className="h-3 w-3 text-green-400" />
                  <span className="text-xs text-blue-300">Değer: <span className="font-bold text-white">₺{dashboardStats.totalStockValue.toLocaleString('tr-TR')}</span></span>
                </div>
              </div>
            </div>
          </div>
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