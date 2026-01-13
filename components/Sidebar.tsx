import React from 'react';
import { 
  LayoutDashboard, 
  Mic, 
  History, 
  Layers, 
  Key, 
  Languages, 
  Home, 
  Settings, 
  Cpu, 
  Coins, 
  PlusCircle, 
  Sun, 
  Moon, 
  Sparkles, 
  LogOut,
  Volume2,
  Shield
} from 'lucide-react';
import { useAppContext } from '../context';
import { Button } from './Shared';

export const Sidebar = ({ currentView, setView, user, setUser, onLogin, onLogout }: any) => {
  const { t, lang, theme, toggleTheme, setLang } = useAppContext();
  
  const menuItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'recorder', label: t('recorder'), icon: Mic },
    { id: 'tts', label: t('textToSpeech'), icon: Volume2 },
    { id: 'history', label: t('history'), icon: History },
    { id: 'bulk', label: t('bulkExtract'), icon: Layers },
    { id: 'api_settings', label: t('apiSettings'), icon: Key },
    { id: 'translator', label: t('translator'), icon: Languages },
    { id: 'landing', label: t('home'), icon: Home },
  ];

  if (user?.isAdmin) {
    menuItems.push({ id: 'admin', label: t('admin'), icon: Settings });
  }

  return (
    <div className="w-64 flex-shrink-0 h-screen sticky top-0 bg-white dark:bg-dark border-e border-gray-200 dark:border-white/5 flex flex-col transition-colors duration-300 z-40 sidebar-scroll overflow-y-auto">
      {/* Brand */}
      <div className="p-6 border-b border-gray-200 dark:border-white/5 flex items-center gap-2">
        <Cpu className="text-primary w-8 h-8" />
        <span className="text-lg font-display font-bold text-gray-800 dark:text-white">
          {t('appTitle')}<span className="text-primary">{t('appTitleSuffix')}</span>
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-grow p-4 space-y-2">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
              currentView === item.id 
                ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-white' 
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <item.icon size={20} />
            {item.label}
          </button>
        ))}
      </nav>

      {/* User & Settings */}
      <div className="p-4 border-t border-gray-200 dark:border-white/5 space-y-4">
        
        {/* Credits Badge */}
        {user && (
           <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 flex justify-between items-center group cursor-default">
              <div className="flex items-center gap-2">
                  <Coins className="text-yellow-500 w-5 h-5 drop-shadow-sm" />
                  <div>
                      <div className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{t('credits')}</div>
                      <div className="text-lg font-display font-bold text-gray-800 dark:text-white">{user.credits}</div>
                  </div>
              </div>
              <Button variant="ghost" onClick={() => setView('subscription')} className="!p-1.5 hover:bg-primary/10 rounded-full" title={t('upgrade')}>
                  <PlusCircle size={16} className="text-primary"/>
              </Button>
           </div>
        )}

        {/* Toggles */}
        <div className="flex gap-2">
          <button 
            onClick={toggleTheme} 
            className="flex-1 p-2 rounded-lg bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:text-primary transition-colors flex justify-center items-center"
            title={theme === 'dark' ? t('lightMode') : t('darkMode')}
          >
            {theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}
          </button>
          
          <button 
            onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} 
            className="flex-1 p-2 rounded-lg bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:text-primary transition-colors font-bold text-sm flex justify-center items-center"
            title="Toggle Language"
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>
        </div>

        {user ? (
          <div className="bg-gray-100 dark:bg-white/5 rounded-xl p-3">
             <div className="flex items-center gap-3 mb-3">
               {user.photoURL ? (
                   <img src={user.photoURL} alt="profile" className="w-10 h-10 rounded-full border border-gray-200 dark:border-white/10" />
               ) : (
                   <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center font-bold text-white">
                      {user.email?.[0]?.toUpperCase() || 'U'}
                   </div>
               )}
               <div className="overflow-hidden">
                 <div className="text-sm font-bold text-gray-800 dark:text-white truncate" title={user.email}>{user.email?.split('@')[0]}</div>
                 <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    {user.isAdmin ? <><Shield size={10} className="text-accent"/> <span className="text-accent font-bold">Admin</span></> : `${user.plan} Plan`}
                 </div>
               </div>
             </div>
             {user.plan === 'Free' && (
                <Button variant="accent" className="w-full !py-1 !text-xs mb-2" onClick={() => setView('subscription')}>
                   <Sparkles size={12} className="mx-1"/> {t('upgrade')}
                </Button>
             )}
             <Button variant="ghost" className="w-full !py-1 !text-xs !justify-start text-red-500 hover:bg-red-500/10" onClick={onLogout}>
               <LogOut size={12} className="mx-1"/> {t('logout')}
             </Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full" onClick={() => setView('auth')}>
             {t('login')}
          </Button>
        )}
      </div>
    </div>
  );
};