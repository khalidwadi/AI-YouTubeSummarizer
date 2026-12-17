import React, { useState, useEffect, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { Cpu, Sparkles, CheckCircle, Shield, Zap, FileText, Download, Globe, FileJson, Mic, Volume2, Languages, Copy, Layers } from 'lucide-react';

import { auth, db } from './services';
import { AppContext } from './context';
import { TRANSLATIONS } from './constants';
import { UserProfile, SummaryData, Lang, Theme } from './types';
import { Button, Card, WindowVideoPreview, VideoPlayerWindow } from './components/ui';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
// Heavy views are code-split and loaded on demand.
const Dashboard = React.lazy(() => import('./components/Dashboard').then(m => ({ default: m.Dashboard })));
const AuthView = React.lazy(() => import('./components/Auth').then(m => ({ default: m.AuthView })));
const SubscriptionView = React.lazy(() => import('./components/Views').then(m => ({ default: m.SubscriptionView })));
const RecorderView = React.lazy(() => import('./components/Views').then(m => ({ default: m.RecorderView })));
const HistoryView = React.lazy(() => import('./components/Views').then(m => ({ default: m.HistoryView })));
const ApiSettingsView = React.lazy(() => import('./components/Views').then(m => ({ default: m.ApiSettingsView })));
const BulkExtractView = React.lazy(() => import('./components/Views').then(m => ({ default: m.BulkExtractView })));
const TranslatorView = React.lazy(() => import('./components/Views').then(m => ({ default: m.TranslatorView })));
const TextToSpeechView = React.lazy(() => import('./components/Views').then(m => ({ default: m.TextToSpeechView })));
const AdminView = React.lazy(() => import('./components/Views').then(m => ({ default: m.AdminView })));

const ViewFallback = () => (
  <div className="flex items-center justify-center p-12 text-gray-500">Loading…</div>
);
import { getYouTubeVideoId as getYouTubeID } from './utils/youtube';

// --- App Content ---

const AppContent = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard' | 'history' | 'translator' | 'tts' | 'admin' | 'subscription' | 'bulk' | 'api_settings' | 'recorder' | 'auth'>('landing');
  const [loadedSummary, setLoadedSummary] = useState<SummaryData | null>(null);
  const [landingUrl, setLandingUrl] = useState('');
  const { lang, theme, t } = React.useContext(AppContext);

  useEffect(() => {
      // 1. Try Firebase Auth
      if (auth && db) {
          const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
              if (firebaseUser) {
                  const userDocRef = doc(db, "users", firebaseUser.uid);
                  // Added error callback to handle permission denied errors
                  const unsubUser = onSnapshot(userDocRef, async (docSnap: any) => {
                      if (docSnap.exists()) {
                          const userData = docSnap.data();
                          
                          setUser({
                              id: firebaseUser.uid,
                              email: firebaseUser.email || '',
                              plan: userData.plan || 'Free',
                              isAdmin: userData.isAdmin === true,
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
                          
                          try {
                              await setDoc(userDocRef, {
                                  email: newUser.email,
                                  plan: newUser.plan,
                                  isAdmin: newUser.isAdmin,
                                  credits: newUser.credits,
                                  totalRequests: newUser.totalRequests,
                                  createdAt: serverTimestamp()
                              });
                          } catch (e) {
                              console.warn("Failed to create user doc (likely permissions):", e);
                          }
                          setUser(newUser);
                      }
                  }, (error) => {
                      console.warn("Firestore read failed (permissions):", error);
                      // Fallback for when we can't read the user doc due to security rules.
                      // Admin status is never inferred from an email address.
                      setUser({
                          id: firebaseUser.uid,
                          email: firebaseUser.email || '',
                          plan: 'Free',
                          isAdmin: false,
                          photoURL: firebaseUser.photoURL || undefined,
                          credits: 10, // Fallback default
                          totalRequests: 0
                      });
                  });
                  
                  // Only redirect if verified
                  if (firebaseUser.emailVerified) {
                      if (view === 'auth' || view === 'landing') setView('dashboard');
                  }
                  
                  return () => unsubUser();
              } else {
                  // Restore a local/guest session if present. Local sessions are
                  // always Free, non-admin, and capped at 10 credits, even if an
                  // older stored session claims otherwise.
                  const localUser = localStorage.getItem('local_user_session');
                  if (localUser) {
                      try {
                          const parsedUser = JSON.parse(localUser);
                          setUser({
                              ...parsedUser,
                              plan: 'Free',
                              isAdmin: false,
                              credits: typeof parsedUser.credits === 'number'
                                  ? Math.min(Math.max(parsedUser.credits, 0), 10)
                                  : 10
                          });
                      } catch (e) {
                          localStorage.removeItem('local_user_session');
                          setUser(null);
                      }
                  } else {
                      setUser(null);
                  }
              }
          });
          return () => unsubscribe();
      } else {
          // 2. Fallback: Local Storage Auth Check (for demo/offline mode)
          const savedUser = localStorage.getItem('local_user_session');
          if (savedUser) {
              try {
                  const parsedUser = JSON.parse(savedUser);
                  setUser({
                      ...parsedUser,
                      plan: 'Free',
                      isAdmin: false,
                      credits: typeof parsedUser.credits === 'number'
                          ? Math.min(Math.max(parsedUser.credits, 0), 10)
                          : 10
                  });
                  if (view === 'landing' || view === 'auth') setView('dashboard');
              } catch (e) {
                  console.error("Failed to parse local user", e);
                  localStorage.removeItem('local_user_session');
              }
          }
      }
  }, []);

  const handleLogin = () => {
      setView('auth');
  };

  const handleLogout = () => {
      if (auth) {
          auth.signOut();
      }
      // Clear local session
      localStorage.removeItem('local_user_session');
      setUser(null);
      setView('landing');
  };

  const handleLocalLogin = (email: string, name: string) => {
      // Create a mock user profile for local mode
      const newUser: UserProfile = {
          id: 'local-' + Date.now(),
          email: email,
          plan: 'Free',
          isAdmin: false,
          credits: 10,
          totalRequests: 0,
          photoURL: undefined
      };
      
      setUser(newUser);
      localStorage.setItem('local_user_session', JSON.stringify(newUser));
      setView('dashboard');
  };

  const handleLoadSummary = (data: SummaryData) => {
      setLoadedSummary(data);
      setView('dashboard');
  };

  const navigateToDashboardWithUrl = (url: string) => {
      setLandingUrl(url);
      if (user) {
          setView('dashboard');
      } else {
          setView('auth');
      }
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
     
     const features = [
        { 
          icon: Zap, 
          title: "Fast & Reliable", 
          desc: "Get accurate transcripts in seconds.",
          color: "text-amber-500",
          bg: "bg-amber-500/10"
        },
        { 
          icon: Sparkles, 
          title: "Summarize with AI", 
          desc: "Turn long transcripts into summaries.",
          color: "text-violet-500",
          bg: "bg-violet-500/10"
        }, 
        { 
          icon: Download, 
          title: "Easy Copy & Download", 
          desc: "Quickly copy or download.",
          color: "text-emerald-500",
          bg: "bg-emerald-500/10"
        },
        { 
          icon: Globe, 
          title: "Universal Translator", 
          desc: "Translate content to 15+ languages.",
          color: "text-blue-500",
          bg: "bg-blue-500/10"
        },
        { 
          icon: Volume2, 
          title: "Text to Speech", 
          desc: "Listen with lifelike AI voices.",
          color: "text-pink-500",
          bg: "bg-pink-500/10"
        },
        { 
          icon: Mic, 
          title: "Voice Recorder", 
          desc: "Transcribe voice notes instantly.",
          color: "text-red-500",
          bg: "bg-red-500/10"
        },
        { 
          icon: Layers, 
          title: "Bulk Analysis", 
          desc: "Process playlists & multiple videos.",
          color: "text-indigo-500",
          bg: "bg-indigo-500/10"
        }
     ];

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
        <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-500 dark:text-gray-400 font-mono mb-16"><div className="flex items-center gap-2"><CheckCircle className="text-green-500" size={16}/> Summaries from video transcripts</div><div className="flex items-center gap-2"><Globe className="text-blue-500" size={16}/> Arabic / English interface</div><div className="flex items-center gap-2"><Shield className="text-primary" size={16}/> Bring your own API keys</div></div>
        <div className="w-full max-w-4xl mx-auto mt-16 perspective-1000">{previewVideoId ? <VideoPlayerWindow videoId={previewVideoId} title={t('previewVideo')} /> : <WindowVideoPreview />}</div>
      </div>
      <div className="py-20 bg-gray-50 dark:bg-white/5">
          <div className="max-w-7xl mx-auto px-6">
              <div className="text-center mb-16">
                  <h2 className="text-3xl font-display font-bold mb-4">{t('features')}</h2>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {features.map((f, i) => (
                      <Card key={i} className="hover:-translate-y-1 transition-transform duration-300 flex flex-col items-center text-center">
                          <div className={`w-14 h-14 rounded-2xl ${f.bg} flex items-center justify-center ${f.color} mb-6`}>
                              <f.icon size={28} />
                          </div>
                          <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                          <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                      </Card>
                  ))}
              </div>
          </div>
      </div>
      <Footer />
    </div>
  )};

  if (view === 'landing') return <LandingPage />;
  if (view === 'auth') return <Suspense fallback={<ViewFallback />}><AuthView setView={setView} onLocalLogin={handleLocalLogin} /></Suspense>;

  return (
    <div className={`flex h-screen bg-white dark:bg-dark transition-colors duration-300 overflow-hidden ${lang === 'ar' ? 'rtl' : 'ltr'}`}>
       <Sidebar currentView={view} setView={setView} user={user} setUser={setUser} onLogout={handleLogout} />
       <main className="flex-1 overflow-y-auto relative">
          <Suspense fallback={<ViewFallback />}>
          {view === 'dashboard' && <Dashboard user={user} initialData={loadedSummary} initialUrl={landingUrl} setView={setView} />}
          {view === 'recorder' && <RecorderView user={user} />}
          {view === 'tts' && <TextToSpeechView user={user} />}
          {view === 'history' && <HistoryView onLoadSummary={handleLoadSummary} user={user} />}
          {view === 'bulk' && <BulkExtractView user={user} />}
          {view === 'api_settings' && <ApiSettingsView />}
          {view === 'translator' && <TranslatorView />}
          {view === 'admin' && (user?.isAdmin ? <AdminView user={user} /> : <Dashboard user={user} initialData={loadedSummary} initialUrl={landingUrl} setView={setView} />)}
          {view === 'subscription' && <SubscriptionView user={user} />}
          </Suspense>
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