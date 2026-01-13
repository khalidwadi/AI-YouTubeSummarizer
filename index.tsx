import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { onAuthStateChanged } from "firebase/auth";
import * as Firestore from "firebase/firestore";
const { doc, onSnapshot, setDoc, serverTimestamp } = Firestore as any;
import { Cpu, Sparkles, CheckCircle, User, Shield, Zap, FileText, Download, Globe, FileJson, Mic, Volume2, Languages } from 'lucide-react';

import { auth, db } from './services';
import { AppContext } from './context';
import { TRANSLATIONS } from './constants';
import { UserProfile, SummaryData, Lang, Theme } from './types';
import { Button, Card, WindowVideoPreview, VideoPlayerWindow } from './components/Shared';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { Dashboard } from './components/Dashboard';
import { AuthView } from './components/Auth';
import { 
  SubscriptionView, RecorderView, HistoryView, ApiSettingsView, 
  BulkExtractView, TranslatorView, AdminView 
} from './components/Views';
import { getYouTubeID } from './services';

// --- App Content ---

const AppContent = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard' | 'history' | 'translator' | 'admin' | 'subscription' | 'bulk' | 'api_settings' | 'recorder' | 'auth'>('landing');
  const [loadedSummary, setLoadedSummary] = useState<SummaryData | null>(null);
  const [landingUrl, setLandingUrl] = useState('');
  const { lang, theme, t } = React.useContext(AppContext);

  useEffect(() => {
      if (!auth) return;
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          if (firebaseUser && db) {
              const userDocRef = doc(db, "users", firebaseUser.uid);
              const unsubUser = onSnapshot(userDocRef, async (docSnap) => {
                  if (docSnap.exists()) {
                      const userData = docSnap.data();
                      setUser({
                          id: firebaseUser.uid,
                          email: firebaseUser.email || '',
                          plan: userData.plan || 'Free',
                          isAdmin: userData.isAdmin || false,
                          photoURL: firebaseUser.photoURL || undefined,
                          credits: userData.credits ?? 10,
                          totalRequests: userData.totalRequests ?? 0
                      });
                  } else {
                      const newUser: UserProfile = {
                          id: firebaseUser.uid,
                          email: firebaseUser.email || '',
                          plan: 'Free',
                          isAdmin: false,
                          photoURL: firebaseUser.photoURL || undefined,
                          credits: 10,
                          totalRequests: 0
                      };
                      await setDoc(userDocRef, {
                          email: newUser.email,
                          plan: newUser.plan,
                          isAdmin: newUser.isAdmin,
                          credits: newUser.credits,
                          totalRequests: newUser.totalRequests,
                          createdAt: serverTimestamp()
                      });
                      setUser(newUser);
                  }
              });
              
              // Only redirect to dashboard if explicitly on auth or landing page
              if (view === 'auth' || view === 'landing') setView('dashboard');
              
              return () => unsubUser();
          } else {
              setUser(null);
          }
      });
      return () => unsubscribe();
  }, []);

  const handleLogin = () => {
      setView('auth');
  };

  const handleLoadSummary = (data: SummaryData) => {
      setLoadedSummary(data);
      setView('dashboard');
  };

  const navigateToDashboardWithUrl = (url: string) => {
      setLandingUrl(url);
      setView('dashboard');
  };

  // Inline Landing Page
  const LandingPage = () => {
     const { t } = React.useContext(AppContext);
     const [inputUrl, setInputUrl] = useState('');
     const [previewVideoId, setPreviewVideoId] = useState<string|null>(null);

     useEffect(() => {
        const id = getYouTubeID(inputUrl);
        if (id) setPreviewVideoId(id); else setPreviewVideoId(null);
     }, [inputUrl]);

     return (
    <div className="min-h-screen bg-white dark:bg-dark text-gray-900 dark:text-white flex flex-col transition-colors duration-300">
       <nav className="absolute top-0 w-full z-50 p-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
             <Cpu className="text-primary w-8 h-8" />
             <span className="text-xl font-display font-bold tracking-tight">{t('appTitle')}<span className="text-primary">{t('appTitleSuffix')}</span></span>
          </div>
          <Button onClick={() => { if (user) setView('dashboard'); else setView('auth'); }}>{user ? t('dashboard') : t('login')}</Button>
       </nav>
      <div className="relative pt-32 pb-20 px-6 flex flex-col items-center justify-center overflow-hidden text-center min-h-[90vh]">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-mono text-accent mb-6"><Sparkles size={12} /> Powered by Gemini 3 Flash</div>
        <h1 className="text-5xl md:text-7xl font-display font-bold leading-tight mb-8 animate-float text-gray-900 dark:text-white">Turn YouTube Videos into <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Transcripts Instantly</span></h1>
        <p className="text-xl text-gray-500 dark:text-gray-300 font-light max-w-2xl mb-12 leading-relaxed">Easily convert a YouTube video to transcript, copy and download the generated YouTube transcript in one click.</p>
        <div className="w-full max-w-xl mx-auto mb-12 relative group"><div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div><div className="relative bg-white dark:bg-gray-900 rounded-xl p-2 flex shadow-xl"><input type="text" placeholder={t('pasteUrl')} className="flex-grow bg-transparent border-none focus:ring-0 text-gray-800 dark:text-white px-4 py-3 outline-none" value={inputUrl} onChange={(e) => setInputUrl(e.target.value)} /><Button onClick={() => navigateToDashboardWithUrl(inputUrl)} className="!py-3 !rounded-lg whitespace-nowrap">{t('extractSummarize')}</Button></div></div>
        <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-500 dark:text-gray-400 font-mono mb-16"><div className="flex items-center gap-2"><CheckCircle className="text-green-500" size={16}/> Scamadviser Verified</div><div className="flex items-center gap-2"><User className="text-blue-500" size={16}/> Trusted by 1.7M+ users</div><div className="flex items-center gap-2"><Shield className="text-primary" size={16}/> SSL Encrypted</div></div>
        <div className="w-full max-w-4xl mx-auto mt-16 perspective-1000">{previewVideoId ? <VideoPlayerWindow videoId={previewVideoId} title={t('previewVideo')} /> : <WindowVideoPreview />}</div>
      </div>
      <div className="py-20 bg-gray-50 dark:bg-white/5"><div className="max-w-7xl mx-auto px-6"><div className="text-center mb-16"><h2 className="text-3xl font-display font-bold mb-4">{t('features')}</h2></div><div className="grid md:grid-cols-3 gap-8">{[{ icon: Zap, title: "Fast & Reliable", desc: "Get accurate transcripts in seconds." }, { icon: FileText, title: "Summarize with AI", desc: "Turn long transcripts into summaries." }, { icon: Download, title: "Easy Copy & Download", desc: "Quickly copy or download." }].map((f, i) => <Card key={i}><div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4"><f.icon size={24} /></div><h3 className="text-xl font-bold mb-2">{f.title}</h3><p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p></Card>)}</div></div></div>
      <Footer />
    </div>
  )};

  if (view === 'landing') return <LandingPage />;
  if (view === 'auth') return <AuthView setView={setView} />;

  return (
    <div className={`flex h-screen bg-white dark:bg-dark transition-colors duration-300 overflow-hidden ${lang === 'ar' ? 'rtl' : 'ltr'}`}>
       <Sidebar currentView={view} setView={setView} user={user} setUser={setUser} onLogin={handleLogin} />
       <main className="flex-1 overflow-y-auto relative">
          {view === 'dashboard' && <Dashboard user={user} initialData={loadedSummary} initialUrl={landingUrl} setView={setView} />}
          {view === 'recorder' && <RecorderView user={user} />}
          {view === 'history' && <HistoryView onLoadSummary={handleLoadSummary} user={user} />}
          {view === 'bulk' && <BulkExtractView />}
          {view === 'api_settings' && <ApiSettingsView />}
          {view === 'translator' && <TranslatorView />}
          {view === 'admin' && user && <AdminView user={user} />}
          {view === 'subscription' && <SubscriptionView user={user} setUser={setUser} setView={setView} />}
       </main>
    </div>
  );
};

const App = () => {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState<Theme>('dark');

  const toggleTheme = () => {
     setTheme(prev => {
        const newTheme = prev === 'dark' ? 'light' : 'dark';
        if (newTheme === 'dark') document.documentElement.classList.add('dark');
        else document.documentElement.classList.remove('dark');
        return newTheme;
     });
  };

  const t = (key: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][key] || TRANSLATIONS['en'][key] || key;

  return (
    <AppContext.Provider value={{ lang, setLang, theme, toggleTheme, t }}>
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen">
         <AppContent />
      </div>
    </AppContext.Provider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);