import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality } from "@google/genai";
import { 
  Play, 
  MessageSquare, 
  FileText, 
  List, 
  User, 
  Settings, 
  LogOut, 
  Cpu, 
  Shield, 
  Search, 
  CreditCard,
  Volume2,
  StopCircle,
  Menu,
  X,
  History,
  Sparkles,
  Youtube,
  ExternalLink,
  Captions,
  CheckCircle,
  Briefcase,
  GraduationCap,
  Download,
  Share2,
  Copy,
  ChevronDown,
  Heart,
  Phone,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Globe,
  Send,
  Mic,
  MicOff,
  Check,
  Zap,
  Star,
  Moon,
  Sun,
  Languages,
  ArrowRightLeft,
  LayoutDashboard,
  Home,
  Users,
  Activity,
  Trash2,
  PlusCircle,
  Database,
  AlertTriangle,
  BarChart3,
  FileDown,
  Info,
  Eye,
  Calendar,
  Clock,
  BookOpen,
  Type,
  Layers,
  Key,
  HelpCircle,
  FileJson,
  Radio,
  Loader2
} from 'lucide-react';

// --- Configuration & Types ---

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// --- Localization ---

type Lang = 'en' | 'ar';
type Theme = 'dark' | 'light';

const TRANSLATIONS = {
  en: {
    appTitle: 'AI YouTube',
    appTitleSuffix: 'Summarizer',
    login: 'Login',
    dashboard: 'Dashboard',
    admin: 'Admin',
    upgrade: 'Upgrade',
    logout: 'Logout',
    extractSummarize: 'Extract & Summarize',
    pasteUrl: 'Paste YouTube URL here...',
    searchPlaceholder: 'Search...',
    home: 'Home',
    translator: 'Translator',
    settings: 'Settings',
    history: 'Your History',
    short: 'Short',
    detailed: 'Detailed',
    bullets: 'Key Points',
    chapters: 'Chapters',
    transcript: 'Transcript',
    askQuestion: 'Ask a question...',
    chat: 'AI Chat',
    readSummary: 'Read Summary',
    stopReading: 'Stop Reading',
    recent: 'Recent',
    contextLoaded: 'Context Loaded',
    waitingVideo: 'Waiting for Video',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    translateTitle: 'Universal Translator',
    translateDesc: 'Auto-detect and translate text to any language.',
    sourceText: 'Source Text',
    targetLang: 'Target Language',
    translateAction: 'Translate',
    translating: 'Translating...',
    detectedLang: 'Detected Language',
    copy: 'Copy',
    copied: 'Copied!',
    voiceInput: 'Voice Input',
    footerCreatedBy: 'Created by',
    connect: 'Connect',
    socialMedia: 'Social Media',
    supportProject: 'Support the Project',
    donatePaypal: 'Donate via PayPal',
    bankTransfer: 'Bank Transfer (Kuwait)',
    adminDashboard: 'Admin Dashboard',
    systemOverview: 'System Overview & Management',
    totalUsers: 'Total Users',
    totalSummaries: 'Total Summaries',
    activeSubs: 'Active Subs',
    apiHealth: 'API Health',
    recentUsers: 'Recent Users',
    quickActions: 'Quick Actions',
    systemLog: 'System Log',
    createUser: 'Create User',
    backupData: 'Backup Data',
    maintenanceMode: 'Maintenance Mode',
    downloadText: 'Download Text',
    share: 'Share',
    analysis: 'Analysis',
    videoDetails: 'Video Details',
    channel: 'Channel',
    views: 'Views',
    published: 'Published',
    duration: 'Duration',
    watchOnYoutube: 'Watch on YouTube',
    textSize: 'Text Size',
    playbackError: 'Playback Error (153)? Click here to watch on YouTube',
    bulkExtract: 'Bulk/Channel',
    apiSettings: 'API Keys',
    saveHistory: 'Save to History',
    historyEmpty: 'No history found. Summarize a video to get started!',
    delete: 'Delete',
    load: 'Load',
    resources: 'Resources',
    legal: 'Legal',
    howToUse: 'How to Use',
    features: 'Features',
    useCases: 'Use Cases',
    recorder: 'Recorder',
    startRecording: 'Start Recording',
    stopRecording: 'Stop Recording',
    transcribing: 'Transcribing Audio...',
    soundRecords: 'Sound Records',
    noRecords: 'No sound records yet.',
    saveRecord: 'Save Record',
    deleteRecord: 'Delete Record',
    previewVideo: 'Preview Video',
    aboutApp: 'About the App',
    toolsAndIntegrations: 'Tools & Integrations',
    voiceRecorderDesc: 'Record and transcribe meetings or voice notes instantly.',
    videoSummarizerDesc: 'Get short & detailed summaries with metadata extraction.',
    translatorDesc: 'Translate any text between 15+ languages instantly.',
    ttsDesc: "Listen to summaries with the lifelike 'Kore' voice.",
    aboutDesc: 'AI YouTube Summarizer is an advanced productivity tool built to transform how you consume video content. By leveraging Google\'s Gemini 3 Flash model, we process video transcripts and generate comprehensive summaries, key points, and educational explanations in seconds.'
  },
  ar: {
    appTitle: 'ملخص يوتيوب',
    appTitleSuffix: 'بالذكاء الاصطناعي',
    login: 'تسجيل الدخول',
    dashboard: 'لوحة التحكم',
    admin: 'الإدارة',
    upgrade: 'ترقية',
    logout: 'خروج',
    extractSummarize: 'استخراج وتلخيص',
    pasteUrl: 'ضع رابط يوتيوب هنا...',
    searchPlaceholder: 'بحث...',
    home: 'الرئيسية',
    translator: 'المترجم الشامل',
    settings: 'الإعدادات',
    history: 'سجلك',
    short: 'مختصر',
    detailed: 'مفصل',
    bullets: 'نقاط رئيسية',
    chapters: 'فصول',
    transcript: 'النص الكامل',
    askQuestion: 'اطرح سؤالاً...',
    chat: 'محادثة الذكاء الاصطناعي',
    readSummary: 'قراءة الملخص',
    stopReading: 'إيقاف القراءة',
    recent: 'الأخيرة',
    contextLoaded: 'تم تحميل المحتوى',
    waitingVideo: 'بانتظار الفيديو',
    lightMode: 'الوضع الفاتح',
    darkMode: 'الوضع الداكن',
    translateTitle: 'المترجم الشامل',
    translateDesc: 'كشف تلقائي للغة وترجمة النصوص لأي لغة في العالم.',
    sourceText: 'النص الأصلي',
    targetLang: 'اللغة الهدف',
    translateAction: 'ترجمة',
    translating: 'جاري الترجمة...',
    detectedLang: 'اللغة المكتشفة',
    copy: 'نسخ',
    copied: 'تم النسخ!',
    voiceInput: 'إدخال صوتي',
    footerCreatedBy: 'تم الإنشاء بواسطة',
    connect: 'تواصل معنا',
    socialMedia: 'وسائل التواصل',
    supportProject: 'دعم المشروع',
    donatePaypal: 'تبرع عبر PayPal',
    bankTransfer: 'تحويل بنكي (الكويت)',
    adminDashboard: 'لوحة الإدارة',
    systemOverview: 'نظرة عامة على النظام',
    totalUsers: 'إجمالي المستخدمين',
    totalSummaries: 'إجمالي الملخصات',
    activeSubs: 'اشتراكات نشطة',
    apiHealth: 'حالة النظام',
    recentUsers: 'أحدث المستخدمين',
    quickActions: 'إجراءات سريعة',
    systemLog: 'سجل النظام',
    createUser: 'إضافة مستخدم',
    backupData: 'نسخ احتياطي',
    maintenanceMode: 'وضع الصيانة',
    downloadText: 'تحميل النص',
    share: 'مشاركة',
    analysis: 'تحليل وشرح',
    videoDetails: 'تفاصيل الفيديو',
    channel: 'القناة',
    views: 'المشاهدات',
    published: 'تاريخ النشر',
    duration: 'المدة',
    watchOnYoutube: 'مشاهدة على YouTube',
    textSize: 'حجم الخط',
    playbackError: 'مشاهدة الفيديو على YouTube\nالخطأ 153\nخطأ في إعدادات مشغّل الفيديو',
    bulkExtract: 'استخراج جماعي',
    apiSettings: 'مفاتيح API',
    saveHistory: 'حفظ في السجل',
    historyEmpty: 'السجل فارغ. قم بتلخيص فيديو للبدء!',
    delete: 'حذف',
    load: 'تحميل',
    resources: 'الموارد',
    legal: 'قانوني',
    howToUse: 'كيفية الاستخدام',
    features: 'المميزات',
    useCases: 'حالات الاستخدام',
    recorder: 'مسجل الصوت',
    startRecording: 'بدء التسجيل',
    stopRecording: 'إيقاف التسجيل',
    transcribing: 'جاري تحويل الصوت...',
    soundRecords: 'سجلات الصوت',
    noRecords: 'لا توجد سجلات صوتية.',
    saveRecord: 'حفظ السجل',
    deleteRecord: 'حذف السجل',
    previewVideo: 'معاينة الفيديو',
    aboutApp: 'عن التطبيق',
    toolsAndIntegrations: 'الأدوات والتكامل',
    voiceRecorderDesc: 'سجل وحول الاجتماعات أو الملاحظات الصوتية إلى نص فوراً.',
    videoSummarizerDesc: 'احصل على ملخصات مختصرة ومفصلة مع استخراج البيانات الوصفية.',
    translatorDesc: 'ترجم أي نص بين أكثر من 15 لغة فوراً.',
    ttsDesc: "استمع إلى الملخصات بصوت 'Kore' الطبيعي.",
    aboutDesc: 'ملخص يوتيوب بالذكاء الاصطناعي هو أداة إنتاجية متقدمة مصممة لتحويل كيفية استهلاك محتوى الفيديو. من خلال الاستفادة من نموذج Gemini 3 Flash من Google، نقوم بمعالجة نصوص الفيديو وإنشاء ملخصات شاملة ونقاط رئيسية وشروحات تعليمية في ثوانٍ.'
  }
};

const LANGUAGES_LIST = [
  "Arabic", "English", "Spanish", "French", "German", "Chinese", "Japanese", "Russian", "Hindi", "Portuguese", "Italian", "Turkish", "Korean", "Indonesian", "Urdu", "Persian"
];

// --- Contexts ---

const AppContext = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  t: (key: keyof typeof TRANSLATIONS['en']) => string;
}>({
  lang: 'en',
  setLang: () => {},
  theme: 'dark',
  toggleTheme: () => {},
  t: (k) => k,
});

const useAppContext = () => useContext(AppContext);

// --- Interfaces ---

interface UserProfile {
  id: string;
  email: string;
  plan: 'Free' | 'Pro';
  isAdmin: boolean;
}

interface SummaryData {
  metadata: {
    title: string;
    channel: string;
    views: string;
    publishDate: string;
    length: string;
    videoId: string; 
  };
  summary: {
    short: string;
    detailed: string;
    explanation: string;
    bullets: string[];
    chapters: string;
  };
  transcript: string;
  timestamp: number;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface SoundRecord {
  id: string;
  timestamp: number;
  text: string;
  summary?: string;
}

const VOICES = ['Kore', 'Puck', 'Fenrir', 'Charon'];

// --- Helpers ---

const getYouTubeID = (url: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

const createWavBlob = (pcmData: Int16Array, sampleRate: number = 24000) => {
  const numChannels = 1;
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;
  const dataSize = pcmData.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  view.setUint32(0, 0x52494646, false);
  view.setUint32(4, 36 + dataSize, true);
  view.setUint32(8, 0x57415645, false);
  view.setUint32(12, 0x666d7420, false);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false);
  view.setUint32(40, dataSize, true);

  const pcmBytes = new Uint8Array(pcmData.buffer);
  const targetBytes = new Uint8Array(buffer, 44);
  targetBytes.set(pcmBytes);

  return new Blob([buffer], { type: 'audio/wav' });
};

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// --- External API Helpers ---

const fetchTranscriptFromApi = async (videoId: string, token: string) => {
  try {
    const response = await fetch('https://api.youtubetranscript.com/api/transcripts', { // Example Endpoint based on prompt
      method: 'POST',
      headers: {
        'Authorization': `Basic ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ids: [videoId] })
    });
    
    if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please wait.');
    }
    
    if (!response.ok) return null;
    const data = await response.json();
    return data[videoId]; // Assuming structure
  } catch (e) {
    console.error("External API Error", e);
    return null;
  }
};

// --- UI Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, title = '' }: any) => {
  const base = "px-6 py-2 rounded-lg font-display font-bold transition-all duration-200 flex items-center gap-2 justify-center disabled:opacity-50 disabled:cursor-not-allowed active:scale-95";
  
  const variants = {
    primary: "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-indigo-500/20",
    accent: "bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-lg shadow-pink-500/20",
    outline: "border-2 border-primary text-primary dark:text-primary hover:bg-primary/5 dark:hover:bg-primary/10",
    ghost: "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5"
  };
  
  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      title={title}
      className={`${base} ${variants[variant as keyof typeof variants]} ${className}`}
    >
      {children}
    </button>
  );
};

const Card = ({ children, className = '' }: any) => (
  <div className={`glass rounded-xl p-6 shadow-sm dark:shadow-none ${className}`}>
    {children}
  </div>
);

// --- Custom Player Window ---

const VideoPlayerWindow = ({ videoId, title }: { videoId: string, title?: string }) => {
  const { t } = useAppContext();
  return (
    <div className="relative bg-gray-900 rounded-xl border border-white/10 shadow-2xl overflow-hidden group w-full mb-6 transition-all duration-500">
        {/* Window Header */}
        <div className="h-9 bg-gray-800/90 border-b border-white/5 flex items-center px-4 justify-between backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/80"></div>
          </div>
          <div className="text-[10px] text-gray-500 font-mono absolute left-1/2 -translate-x-1/2 max-w-[50%] truncate">
              {title || `player_${videoId}.exe`}
          </div>
          <a 
             href={`https://www.youtube.com/watch?v=${videoId}`} 
             target="_blank" 
             rel="noopener noreferrer"
             className="flex items-center gap-1.5 text-[10px] font-bold text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded transition-colors"
          >
             {t('watchOnYoutube')} <ExternalLink size={10} />
          </a>
        </div>
        {/* Video Iframe */}
        <div className="aspect-video bg-black relative">
          <iframe 
              width="100%" 
              height="100%" 
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0`} 
              title="YouTube video player" 
              frameBorder="0" 
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
              allowFullScreen
              className="relative z-10"
          ></iframe>
        </div>
        {/* Fallback Footer with specific Error 153 styling/text */}
        <div className="bg-gray-800/90 border-t border-white/5 py-2 px-4 flex justify-center text-center">
            <a 
               href={`https://www.youtube.com/watch?v=${videoId}`} 
               target="_blank" 
               rel="noopener noreferrer"
               className="text-[10px] text-gray-400 hover:text-white transition-colors flex items-center gap-2 whitespace-pre-wrap leading-tight"
            >
               <AlertTriangle size={12} className="text-yellow-500 flex-shrink-0" /> 
               {t('playbackError')}
            </a>
        </div>
    </div>
  );
};

// --- Sub-Views ---

const Sidebar = ({ currentView, setView, user, setUser }: any) => {
  const { t, lang, theme, toggleTheme, setLang } = useAppContext();
  
  const menuItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'recorder', label: t('recorder'), icon: Mic },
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
               <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center font-bold text-white">
                  {user.email[0].toUpperCase()}
               </div>
               <div className="overflow-hidden">
                 <div className="text-sm font-bold text-gray-800 dark:text-white truncate">{user.email.split('@')[0]}</div>
                 <div className="text-xs text-gray-500 dark:text-gray-400">{user.plan} Plan</div>
               </div>
             </div>
             {user.plan === 'Free' && (
                <Button variant="accent" className="w-full !py-1 !text-xs mb-2" onClick={() => setView('subscription')}>
                   <Sparkles size={12} className="mx-1"/> {t('upgrade')}
                </Button>
             )}
             <Button variant="ghost" className="w-full !py-1 !text-xs !justify-start text-red-500 hover:bg-red-500/10" onClick={() => { setUser(null); setView('landing'); }}>
               <LogOut size={12} className="mx-1"/> {t('logout')}
             </Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full" onClick={() => setUser({ id: '1', email: 'khalidwad46@gmail.com', plan: 'Pro', isAdmin: true })}>
             {t('login')}
          </Button>
        )}
      </div>
    </div>
  );
};

// --- New Views ---

const RecorderView = () => {
    const { t } = useAppContext();
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [records, setRecords] = useState<SoundRecord[]>([]);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        const saved = localStorage.getItem('yt_sound_records');
        if (saved) setRecords(JSON.parse(saved));
    }, []);

    const saveRecord = (text: string) => {
        const newRecord: SoundRecord = {
            id: crypto.randomUUID(),
            timestamp: Date.now(),
            text: text
        };
        const updated = [newRecord, ...records];
        setRecords(updated);
        localStorage.setItem('yt_sound_records', JSON.stringify(updated));
    };

    const deleteRecord = (id: string) => {
        const updated = records.filter(r => r.id !== id);
        setRecords(updated);
        localStorage.setItem('yt_sound_records', JSON.stringify(updated));
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            chunksRef.current = [];
            
            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            mediaRecorderRef.current.onstop = async () => {
                setIsTranscribing(true);
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' }); // Browsers often record in webm
                try {
                    const base64Audio = await blobToBase64(blob);
                    
                    const response = await ai.models.generateContent({
                        model: 'gemini-3-flash-preview',
                        contents: {
                            parts: [
                                { inlineData: { mimeType: 'audio/webm', data: base64Audio } },
                                { text: "Transcribe this audio exactly. If it is speech, write it down. If it is silence, say [Silence]." }
                            ]
                        }
                    });
                    
                    if (response.text) {
                        saveRecord(response.text);
                    }
                } catch (error) {
                    console.error("Transcription failed", error);
                    alert("Transcription failed. Please try again.");
                } finally {
                    setIsTranscribing(false);
                    stream.getTracks().forEach(track => track.stop());
                }
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Mic access denied", err);
            alert("Microphone access is required.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
             <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-red-500/10 rounded-xl text-red-500">
                    <Mic size={32} />
                </div>
                <div>
                    <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white">{t('recorder')}</h1>
                    <p className="text-gray-500 dark:text-gray-400">{t('soundRecords')}</p>
                </div>
             </div>

             <Card className="flex flex-col items-center justify-center py-12 gap-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-white/5 dark:to-white/10">
                 {isTranscribing ? (
                     <div className="flex flex-col items-center animate-pulse text-primary">
                         <Loader2 size={64} className="animate-spin mb-4"/>
                         <p className="text-xl font-bold">{t('transcribing')}</p>
                     </div>
                 ) : (
                     <>
                        <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${isRecording ? 'bg-red-500 shadow-[0_0_50px_rgba(239,68,68,0.5)] scale-110' : 'bg-gray-200 dark:bg-gray-700 shadow-xl'}`}>
                            {isRecording ? <Mic size={48} className="text-white animate-pulse"/> : <MicOff size={48} className="text-gray-400"/>}
                        </div>
                        <Button 
                            onClick={isRecording ? stopRecording : startRecording} 
                            variant={isRecording ? "accent" : "primary"}
                            className="w-48 !py-3"
                        >
                            {isRecording ? t('stopRecording') : t('startRecording')}
                        </Button>
                     </>
                 )}
             </Card>

             <div className="grid gap-4">
                 <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2"><Radio size={20}/> {t('recent')}</h2>
                 {records.length === 0 ? (
                     <div className="text-center py-8 text-gray-500 italic">{t('noRecords')}</div>
                 ) : (
                     records.map(record => (
                         <Card key={record.id} className="!p-4 flex gap-4 hover:border-primary/50 transition-colors">
                             <div className="p-3 bg-primary/10 rounded-lg text-primary flex-shrink-0 h-fit">
                                 <FileText size={20} />
                             </div>
                             <div className="flex-grow min-w-0">
                                 <div className="text-xs text-gray-400 mb-1">{new Date(record.timestamp).toLocaleString()}</div>
                                 <p className="text-gray-800 dark:text-gray-200 text-sm whitespace-pre-wrap leading-relaxed">{record.text}</p>
                             </div>
                             <button onClick={() => deleteRecord(record.id)} className="text-gray-400 hover:text-red-500 transition-colors self-start">
                                 <Trash2 size={16} />
                             </button>
                         </Card>
                     ))
                 )}
             </div>
        </div>
    );
};

const HistoryView = ({ onLoadSummary }: { onLoadSummary: (data: SummaryData) => void }) => {
    const { t } = useAppContext();
    const [history, setHistory] = useState<SummaryData[]>([]);

    useEffect(() => {
        const saved = localStorage.getItem('yt_summary_history');
        if (saved) {
            setHistory(JSON.parse(saved).sort((a: any, b: any) => b.timestamp - a.timestamp));
        }
    }, []);

    const handleDelete = (timestamp: number) => {
        const newHistory = history.filter(h => h.timestamp !== timestamp);
        setHistory(newHistory);
        localStorage.setItem('yt_summary_history', JSON.stringify(newHistory));
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <History className="text-primary"/> {t('history')}
            </h1>
            
            {history.length === 0 ? (
                <div className="text-center py-20 text-gray-500 dark:text-gray-400">
                    <History size={64} className="mx-auto mb-4 opacity-50"/>
                    <p>{t('historyEmpty')}</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {history.map((item) => (
                        <Card key={item.timestamp} className="flex flex-col h-full hover:border-primary/50 transition-colors group">
                             <div className="aspect-video bg-gray-100 dark:bg-black/50 rounded-lg mb-4 overflow-hidden relative">
                                <img src={`https://img.youtube.com/vi/${item.metadata.videoId}/hqdefault.jpg`} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" alt="thumbnail"/>
                                <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">{item.metadata.length}</div>
                             </div>
                             <h3 className="font-bold text-gray-800 dark:text-white mb-1 line-clamp-2">{item.metadata.title}</h3>
                             <p className="text-xs text-gray-500 mb-4">{new Date(item.timestamp).toLocaleDateString()}</p>
                             <div className="mt-auto flex gap-2">
                                 <Button onClick={() => onLoadSummary(item)} className="flex-1 !py-1.5 !text-xs">{t('load')}</Button>
                                 <Button variant="ghost" onClick={() => handleDelete(item.timestamp)} className="!p-2 text-red-500 hover:bg-red-50"><Trash2 size={16}/></Button>
                             </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};

const ApiSettingsView = () => {
    const { t } = useAppContext();
    const [token, setToken] = useState('');

    useEffect(() => {
        const saved = localStorage.getItem('yt_transcript_api_token');
        if (saved) setToken(saved);
    }, []);

    const handleSave = () => {
        localStorage.setItem('yt_transcript_api_token', token);
        alert('Token Saved!');
    };

    return (
        <div className="p-6 max-w-3xl mx-auto space-y-6">
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <Key className="text-accent"/> {t('apiSettings')}
            </h1>
            <Card>
                <div className="mb-4">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">YouTube Transcript API Token</label>
                    <p className="text-xs text-gray-500 mb-4">
                        Generate a Basic API token in your profile to use the official API for faster, proxy-free extraction. 
                        If not provided, the app uses AI-based reconstruction.
                    </p>
                    <input 
                        type="password" 
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="Enter your API token..."
                        className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-3 focus:outline-none focus:border-primary text-gray-800 dark:text-white"
                    />
                </div>
                <Button onClick={handleSave}>{t('saveHistory')}</Button>
            </Card>
        </div>
    );
};

const BulkExtractView = () => {
    const { t } = useAppContext();
    const [activeTab, setActiveTab] = useState<'playlist' | 'channel'>('playlist');

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <Layers className="text-primary"/> {t('bulkExtract')}
            </h1>
            
            <div className="flex gap-4 mb-6 border-b border-gray-200 dark:border-white/10">
                <button onClick={() => setActiveTab('playlist')} className={`pb-3 px-1 ${activeTab === 'playlist' ? 'border-b-2 border-primary text-primary font-bold' : 'text-gray-500'}`}>Extract From Playlist</button>
                <button onClick={() => setActiveTab('channel')} className={`pb-3 px-1 ${activeTab === 'channel' ? 'border-b-2 border-primary text-primary font-bold' : 'text-gray-500'}`}>Channel Info</button>
            </div>

            <Card className="text-center py-12">
                <Layers size={64} className="mx-auto mb-4 text-gray-300 dark:text-gray-600"/>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Coming Soon</h3>
                <p className="text-gray-500">Bulk extraction features are currently being upgraded to support larger datasets.</p>
                <Button className="mt-6 mx-auto" disabled>Extract (Coming Soon)</Button>
            </Card>
        </div>
    );
};

const TranslatorView = () => {
  const { t } = useAppContext();
  const [sourceText, setSourceText] = useState('');
  const [targetLang, setTargetLang] = useState('English');
  const [output, setOutput] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    setLoading(true);
    setDetectedLang('');
    setOutput('');

    try {
      const prompt = `
        Task: Identify the language of the source text and translate it to ${targetLang}.
        
        Source Text:
        "${sourceText}"

        Output JSON format:
        {
          "detected_language": "Language Name",
          "translation": "Translated text..."
        }
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const json = JSON.parse(response.text || '{}');
      setDetectedLang(json.detected_language);
      setOutput(json.translation);
    } catch (e) {
      console.error(e);
      setOutput("Translation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
       <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-accent/20 rounded-xl text-accent">
            <Globe size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white">{t('translateTitle')}</h1>
            <p className="text-gray-500 dark:text-gray-400">{t('translateDesc')}</p>
          </div>
       </div>

       <div className="grid md:grid-cols-2 gap-6">
          {/* Source */}
          <Card className="flex flex-col h-[500px]">
             <label className="text-sm font-bold text-gray-500 mb-2 uppercase">{t('sourceText')}</label>
             <textarea 
               className="flex-grow w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-4 resize-none focus:outline-none focus:border-primary text-gray-800 dark:text-white"
               placeholder={t('pasteUrl')} 
               value={sourceText}
               onChange={(e) => setSourceText(e.target.value)}
             />
             <div className="mt-4 flex justify-between items-center text-sm text-gray-500">
               <span>{sourceText.length} chars</span>
               {detectedLang && <span className="text-primary font-bold">{t('detectedLang')}: {detectedLang}</span>}
             </div>
          </Card>

          {/* Target */}
          <Card className="flex flex-col h-[500px]">
             <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-bold text-gray-500 uppercase">{t('targetLang')}</label>
                <div className="relative">
                   <select 
                     value={targetLang} 
                     onChange={(e) => setTargetLang(e.target.value)}
                     className="bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded px-3 py-1 text-sm text-gray-800 dark:text-white focus:outline-none"
                   >
                     {LANGUAGES_LIST.map(l => <option key={l} value={l}>{l}</option>)}
                   </select>
                </div>
             </div>
             <div className="flex-grow w-full bg-primary/5 border border-primary/10 rounded-lg p-4 overflow-y-auto text-gray-800 dark:text-white relative">
                {loading ? (
                   <div className="absolute inset-0 flex items-center justify-center text-primary animate-pulse">
                      <Languages className="mr-2"/> {t('translating')}
                   </div>
                ) : output ? output : <span className="text-gray-400 italic">Translation will appear here...</span>}
             </div>
             <div className="mt-4 flex justify-end gap-2">
                <Button onClick={() => navigator.clipboard.writeText(output)} variant="ghost" disabled={!output} className="!py-1">
                   <Copy size={16} />
                </Button>
                <Button onClick={handleTranslate} disabled={loading || !sourceText}>
                   {t('translateAction')} <ArrowRightLeft size={16} className="ml-2"/>
                </Button>
             </div>
          </Card>
       </div>
    </div>
  );
};

const AdminView = ({ user }: { user: UserProfile }) => {
  const { t } = useAppContext();
  
  // Mock Stats
  const stats = [
    { label: t('totalUsers'), value: '1,245', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: t('totalSummaries'), value: '45.2K', icon: FileText, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { label: t('activeSubs'), value: '856', icon: CreditCard, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: t('apiHealth'), value: '99.9%', icon: Activity, color: 'text-red-500', bg: 'bg-red-500/10' },
  ];

  // Mock Users
  const users = [
    { id: 1, name: 'Ahmed Ali', email: 'ahmed@example.com', plan: 'Pro', status: 'Active', date: '2024-03-15' },
    { id: 2, name: 'Sarah Smith', email: 'sarah@test.com', plan: 'Free', status: 'Active', date: '2024-03-14' },
    { id: 3, name: 'John Doe', email: 'john@doe.com', plan: 'Pro', status: 'Pending', date: '2024-03-12' },
    { id: 4, name: 'Mona Zaki', email: 'mona@zaki.com', plan: 'Free', status: 'Inactive', date: '2024-02-28' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
       {/* Header & Profile */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white">{t('adminDashboard')}</h1>
            <p className="text-gray-500 dark:text-gray-400">{t('systemOverview')}</p>
          </div>
          <Card className="!p-3 flex items-center gap-4 bg-white/50 dark:bg-white/5 border border-primary/20">
             <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-lg shadow-lg">
                KW
             </div>
             <div>
                <div className="font-bold text-gray-800 dark:text-white">Khalid Wadi</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">khalidwad46@gmail.com</div>
                <div className="text-[10px] uppercase tracking-wider font-bold text-primary mt-1">Super Admin</div>
             </div>
          </Card>
       </div>

       {/* Stats Grid */}
       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, idx) => (
             <Card key={idx} className="flex items-center gap-4 !p-4">
                <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                   <stat.icon size={24} />
                </div>
                <div>
                   <div className="text-2xl font-bold font-display text-gray-800 dark:text-white">{stat.value}</div>
                   <div className="text-xs text-gray-500 dark:text-gray-400">{stat.label}</div>
                </div>
             </Card>
          ))}
       </div>

       {/* Main Content Area */}
       <div className="grid lg:grid-cols-3 gap-6">
          {/* User Table */}
          <Card className="lg:col-span-2 !p-0 overflow-hidden flex flex-col">
             <div className="p-4 border-b border-gray-200 dark:border-white/10 flex justify-between items-center bg-gray-50/50 dark:bg-white/5">
                <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                   <Users size={18} className="text-primary"/> {t('recentUsers')}
                </h3>
                <Button variant="ghost" className="!py-1 !text-xs">View All</Button>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                   <thead className="bg-gray-100 dark:bg-black/20 text-gray-500 font-medium">
                      <tr>
                         <th className="px-4 py-3">User</th>
                         <th className="px-4 py-3">Plan</th>
                         <th className="px-4 py-3">Status</th>
                         <th className="px-4 py-3">Date</th>
                         <th className="px-4 py-3 text-end">Action</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-200 dark:divide-white/5">
                      {users.map(u => (
                         <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                            <td className="px-4 py-3">
                               <div className="font-medium text-gray-800 dark:text-white">{u.name}</div>
                               <div className="text-xs text-gray-500">{u.email}</div>
                            </td>
                            <td className="px-4 py-3">
                               <span className={`px-2 py-1 rounded text-xs font-bold ${u.plan === 'Pro' ? 'bg-primary/10 text-primary' : 'bg-gray-100 dark:bg-white/10 text-gray-500'}`}>
                                  {u.plan}
                               </span>
                            </td>
                            <td className="px-4 py-3">
                               <span className={`flex items-center gap-1 text-xs ${u.status === 'Active' ? 'text-green-500' : 'text-yellow-500'}`}>
                                  <div className={`w-1.5 h-1.5 rounded-full ${u.status === 'Active' ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                                  {u.status}
                               </span>
                            </td>
                            <td className="px-4 py-3 text-gray-500">{u.date}</td>
                            <td className="px-4 py-3 text-end">
                               <button className="text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                            </td>
                         </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </Card>

          {/* Quick Actions / System Log */}
          <div className="flex flex-col gap-6">
             <Card>
                <h3 className="font-bold text-gray-800 dark:text-white mb-4">{t('quickActions')}</h3>
                <div className="space-y-2">
                   <Button variant="outline" className="w-full !justify-start"><PlusCircle size={16} className="mr-2"/> {t('createUser')}</Button>
                   <Button variant="outline" className="w-full !justify-start"><Database size={16} className="mr-2"/> {t('backupData')}</Button>
                   <Button variant="outline" className="w-full !justify-start"><AlertTriangle size={16} className="mr-2"/> {t('maintenanceMode')}</Button>
                </div>
             </Card>

             <Card className="flex-grow">
                <h3 className="font-bold text-gray-800 dark:text-white mb-4">{t('systemLog')}</h3>
                <div className="space-y-4 text-xs font-mono">
                   <div className="flex gap-2">
                      <span className="text-green-500">[10:42:01]</span>
                      <span className="text-gray-600 dark:text-gray-400">System backup completed successfully.</span>
                   </div>
                   <div className="flex gap-2">
                      <span className="text-blue-500">[10:30:15]</span>
                      <span className="text-gray-600 dark:text-gray-400">New user registration: ahmed@example.com</span>
                   </div>
                   <div className="flex gap-2">
                      <span className="text-yellow-500">[09:15:00]</span>
                      <span className="text-gray-600 dark:text-gray-400">High API latency detected (1500ms).</span>
                   </div>
                   <div className="flex gap-2">
                      <span className="text-red-500">[04:00:00]</span>
                      <span className="text-gray-600 dark:text-gray-400">Failed login attempt IP: 192.168.1.1</span>
                   </div>
                </div>
             </Card>
          </div>
       </div>
    </div>
  );
};

const Dashboard = ({ user, initialData, initialUrl }: any) => {
  const { t, lang } = useAppContext();
  // App State
  const [url, setUrl] = useState(initialUrl || '');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [sources, setSources] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('Short');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [copied, setCopied] = useState(false);
  const [textSize, setTextSize] = useState<'text-sm' | 'text-base' | 'text-lg'>('text-base');
  
  // Audio State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Auto-start if initialUrl is present
  useEffect(() => {
      if (initialUrl) {
          generateSummary(initialUrl);
      }
  }, [initialUrl]);

  useEffect(() => {
      if (initialData) {
          setSummary(initialData);
          setVideoId(initialData.metadata.videoId);
      }
  }, [initialData]);

  // Update videoId when url changes
  useEffect(() => {
    const id = getYouTubeID(url);
    if (id) setVideoId(id);
  }, [url]);

  const saveToHistory = (data: SummaryData) => {
      const saved = localStorage.getItem('yt_summary_history');
      let history = saved ? JSON.parse(saved) : [];
      // Prevent duplicates based on videoId
      history = history.filter((h: any) => h.metadata.videoId !== data.metadata.videoId);
      history.push(data);
      // Limit to 50 items
      if (history.length > 50) history.shift();
      localStorage.setItem('yt_summary_history', JSON.stringify(history));
  };

  // --- Functions ---
  const generateSummary = async (videoUrl: string) => {
    const id = getYouTubeID(videoUrl);
    if (!videoUrl || !id) return;
    
    setLoading(true);
    setSummary(null);
    setSources([]);
    setChatHistory([]);
    setAudioBlobUrl(null);
    if (audioSourceRef.current) {
        try { audioSourceRef.current.stop(); } catch(e) {}
        setIsPlayingAudio(false);
    }

    let transcriptText = "";
    
    // 1. Try Custom API if Token Exists
    const apiToken = localStorage.getItem('yt_transcript_api_token');
    if (apiToken) {
        const apiData = await fetchTranscriptFromApi(id, apiToken);
        if (apiData) transcriptText = apiData; // Assuming API returns just text or similar structure
    }
    
    // Updated Prompt to get Metadata and Detailed Explanation
    const prompt = `
      You are an AI specialized in analyzing YouTube videos.
      TARGET VIDEO URL: ${videoUrl}
      TRANSCRIPT CONTEXT (If available): ${transcriptText ? transcriptText.substring(0, 10000) : "Not available, please search."}
      
      TASK:
      1. Use Google Search to find this EXACT video and extract metadata (channel, views, date, length).
      2. Reconstruct the full transcript.
      3. Create a comprehensive educational explanation/analysis.
      4. Summarize the content.

      OUTPUT JSON FORMAT:
      {
        "metadata": {
          "title": "Exact Title",
          "channel": "Channel Name",
          "views": "View Count (approx)",
          "publishDate": "Publish Date",
          "length": "Duration"
        },
        "summary": {
          "short": "2-3 sentences.",
          "detailed": "3 paragraphs.",
          "explanation": "Deep dive explanation and analysis of the video content, explaining complex terms if any.",
          "bullets": ["Point 1", "Point 2"],
          "chapters": "00:00 Intro..."
        },
        "transcript": "Full text transcript..."
      }
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: 'application/json', tools: [{ googleSearch: {} }] }
      });
      
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const extractedSources = chunks
        .map((chunk: any) => chunk.web?.uri ? { title: chunk.web.title, uri: chunk.web.uri } : null)
        .filter(Boolean);
      setSources(extractedSources);

      if (response.text) {
        const data = JSON.parse(response.text);
        const fullData = { ...data, metadata: { ...data.metadata, videoId: id }, timestamp: Date.now() };
        setSummary(fullData);
        saveToHistory(fullData);
        setChatHistory([{ role: 'model', text: `${t('contextLoaded')}: "${data.metadata?.title || 'Video'}".` }]);
        setActiveTab('Short');
      }
    } catch (error) {
      console.error(error);
      alert("Error generating summary.");
    } finally {
      setLoading(false);
    }
  };

  const playText = async (text: string, voiceName: string = 'Kore') => {
    if (!text) return;
    // Stop any existing playback
    if (audioSourceRef.current) {
        try { audioSourceRef.current.stop(); } catch (e) {}
        setIsPlayingAudio(false);
    }
    
    try {
      setIsPlayingAudio(true);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: { parts: [{ text: text }] },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } } }
        }
      });
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
         if (!audioContextRef.current) {
             audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
         }
         const ctx = audioContextRef.current;
         if (ctx.state === 'suspended') await ctx.resume();

         const bytes = Uint8Array.from(atob(base64Audio), c => c.charCodeAt(0));
         const pcm16 = new Int16Array(bytes.buffer);
         
         const audioBuffer = ctx.createBuffer(1, pcm16.length, 24000);
         const channelData = audioBuffer.getChannelData(0);
         for (let i = 0; i < pcm16.length; i++) channelData[i] = pcm16[i] / 32768.0;
         
         const source = ctx.createBufferSource();
         source.buffer = audioBuffer;
         source.connect(ctx.destination);
         source.start(0);
         audioSourceRef.current = source;
         source.onended = () => setIsPlayingAudio(false);
         return pcm16;
      }
    } catch (error) {
      console.error(error);
      setIsPlayingAudio(false);
    }
  };

  const playSummaryAudio = async () => {
    // Prioritize Short and Detailed summary outputs for TTS as requested
    let textToRead = '';
    
    if (activeTab === 'Detailed') {
        textToRead = summary?.summary.detailed || '';
    } else if (activeTab === 'Short') {
        textToRead = summary?.summary.short || '';
    } else {
        // Fallback to Short summary if on other tabs, or stick to current tab if it was short/detailed
        textToRead = summary?.summary.short || '';
    }

    if (!textToRead) return;

    if (isPlayingAudio) {
      if (audioSourceRef.current) {
          try { audioSourceRef.current.stop(); } catch(e) {}
      }
      setIsPlayingAudio(false);
      return;
    }

    if (audioBlobUrl) { URL.revokeObjectURL(audioBlobUrl); setAudioBlobUrl(null); }
    
    const pcmData = await playText(textToRead, selectedVoice);
    if (pcmData) {
        const wavBlob = createWavBlob(pcmData, 24000);
        setAudioBlobUrl(URL.createObjectURL(wavBlob));
    }
  };

  const sendChatMessage = async (msg: string, autoSpeak: boolean = false) => {
    if (!msg.trim()) return;
    const newHistory = [...chatHistory, { role: 'user', text: msg } as ChatMessage];
    setChatHistory(newHistory);
    setChatInput('');
    
    try {
      const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        history: newHistory.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
        config: { tools: [{ googleSearch: {} }] }
      });
      const contextMsg = summary ? `Video: ${summary.metadata.title}\nSummary: ${summary.summary.short}\nUser: ${msg}` : msg;
      const result = await chat.sendMessage({ message: contextMsg });
      const responseText = result.text || "No response.";
      setChatHistory([...newHistory, { role: 'model', text: responseText }]);
      if (autoSpeak) playText(responseText, 'Kore');
    } catch (error) {
      setChatHistory([...newHistory, { role: 'model', text: "Error." }]);
    }
  };

  const toggleVoiceInput = () => {
    if (isListening) { setIsListening(false); return; }
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) return alert("Browser not supported");
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
    recognition.continuous = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      if (transcript) { setChatInput(transcript); sendChatMessage(transcript, true); }
    };
    recognition.start();
  };

  const getCurrentContent = () => {
    if (!summary) return '';
    switch (activeTab) {
      case 'Short': return summary.summary.short || '';
      case 'Detailed': return summary.summary.detailed || '';
      case 'Analysis': return summary.summary.explanation || '';
      case 'Bullets': return Array.isArray(summary.summary.bullets) ? summary.summary.bullets.join('\n• ') : summary.summary.bullets || '';
      case 'Chapters': return summary.summary.chapters || '';
      case 'Transcript': return summary.transcript || '';
      default: return '';
    }
  };

  const handleCopy = async () => {
    const text = getCurrentContent();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleShare = async () => {
    // Attempt to share audio file if available
    if (audioBlobUrl && navigator.canShare) {
        try {
            const response = await fetch(audioBlobUrl);
            const blob = await response.blob();
            const file = new File([blob], `${summary?.metadata.title.slice(0, 20) || 'summary'}.wav`, { type: 'audio/wav' });
            
            if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: summary?.metadata.title || 'Audio Summary',
                    text: 'Listen to this AI summary!',
                });
                return;
            }
        } catch (e) {
            console.warn("Audio sharing failed, falling back to text.", e);
        }
    }

    // Fallback to text sharing
    const text = getCurrentContent();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: summary?.metadata.title || 'Summary',
          text: text.substring(0, 10000), // Limits usually apply
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      handleCopy();
    }
  };

  const handleDownloadText = () => {
    const text = getCurrentContent();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(summary?.metadata.title || 'summary').substring(0, 20)}_content.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'Short', label: t('short') },
    { id: 'Detailed', label: t('detailed') },
    { id: 'Analysis', label: t('analysis') },
    { id: 'Bullets', label: t('bullets') },
    { id: 'Chapters', label: t('chapters') },
    { id: 'Transcript', label: t('transcript') },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-full">
      <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-6rem)]">
        
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6 flex flex-col h-full">
          {videoId && (
             <VideoPlayerWindow videoId={videoId} title={summary?.metadata.title} />
          )}

          <Card className="flex-shrink-0">
            <div className="flex gap-4">
              <div className="relative flex-grow">
                <Search className={`absolute top-1/2 -translate-y-1/2 text-gray-400 ${lang === 'ar' ? 'right-4' : 'left-4'}`} size={20} />
                <input 
                  type="text" 
                  placeholder={t('pasteUrl')}
                  className={`w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg py-3 focus:outline-none focus:border-primary transition-colors text-gray-800 dark:text-white ${lang === 'ar' ? 'pr-12 pl-4' : 'pl-12 pr-4'}`}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
              <Button onClick={() => generateSummary(url)} disabled={loading}>
                {loading ? <span className="animate-spin">⟳</span> : t('extractSummarize')}
              </Button>
            </div>
          </Card>

          {summary ? (
            <div className="flex-grow flex flex-col gap-6 overflow-hidden">
               <div className="flex-grow glass rounded-xl overflow-hidden flex flex-col shadow-sm dark:shadow-none">
                  {/* Header */}
                  <div className="flex flex-col md:flex-row md:items-center border-b border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-black/20">
                    <div className="flex overflow-x-auto flex-grow no-scrollbar">
                      {tabs.map((tab) => (
                        <button 
                          key={tab.id} 
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-6 py-4 font-display text-sm font-medium transition-colors border-e border-gray-200 dark:border-white/10 whitespace-nowrap
                            ${activeTab === tab.id 
                                ? 'bg-white dark:bg-white/10 text-primary dark:text-white border-b-2 border-b-primary dark:border-b-transparent' 
                                : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-500 dark:text-gray-400'}`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    
                    {/* Controls */}
                    <div className="p-2 flex items-center gap-2">
                       {/* Text Size Controls */}
                       <div className="flex items-center bg-gray-100 dark:bg-white/5 rounded-lg overflow-hidden border border-gray-200 dark:border-white/10">
                          <button onClick={() => setTextSize('text-sm')} className={`px-2 py-1.5 hover:bg-white dark:hover:bg-white/10 transition-colors ${textSize === 'text-sm' ? 'text-primary font-bold bg-white dark:bg-white/10' : 'text-gray-500'}`} title="Small Text">A-</button>
                          <button onClick={() => setTextSize('text-base')} className={`px-2 py-1.5 hover:bg-white dark:hover:bg-white/10 transition-colors ${textSize === 'text-base' ? 'text-primary font-bold bg-white dark:bg-white/10' : 'text-gray-500'}`} title="Medium Text">A</button>
                          <button onClick={() => setTextSize('text-lg')} className={`px-2 py-1.5 hover:bg-white dark:hover:bg-white/10 transition-colors ${textSize === 'text-lg' ? 'text-primary font-bold bg-white dark:bg-white/10' : 'text-gray-500'}`} title="Large Text">A+</button>
                       </div>

                       <div className="w-px h-6 bg-gray-200 dark:bg-white/10 mx-1"></div>

                       <div className="relative group">
                          <button className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white px-2 py-1 rounded">
                             {selectedVoice} <ChevronDown size={12}/>
                          </button>
                          <div className="absolute end-0 top-full mt-1 glass bg-white dark:bg-dark border border-gray-200 dark:border-white/10 rounded-lg overflow-hidden hidden group-hover:block z-20 w-24 shadow-lg">
                             {VOICES.map(voice => (
                               <button key={voice} onClick={() => setSelectedVoice(voice)} className="w-full text-start px-3 py-2 text-xs hover:bg-gray-100 dark:hover:bg-white/10 text-gray-800 dark:text-gray-300">
                                 {voice}
                               </button>
                             ))}
                          </div>
                       </div>
                       
                       <Button variant="ghost" className={`!p-2 h-9 flex gap-2 border border-gray-200 dark:border-white/10 ${isPlayingAudio ? 'text-red-500 bg-red-50' : ''}`} onClick={playSummaryAudio} title={t('readSummary')}>
                         {isPlayingAudio ? <StopCircle size={16} /> : <Volume2 size={16} />}
                       </Button>
                       
                       {audioBlobUrl && (
                         <a href={audioBlobUrl} download="summary.wav" className="!p-2 flex border border-gray-200 dark:border-white/10 rounded-lg h-9 w-9 items-center justify-center text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10" title="Download Audio"><Download size={16} /></a>
                       )}

                       <Button variant="ghost" className="!p-2 h-9 w-9 border border-gray-200 dark:border-white/10" onClick={handleDownloadText} title={t('downloadText')}>
                         <FileDown size={16} />
                       </Button>

                       <Button variant="ghost" className="!p-2 h-9 w-9 border border-gray-200 dark:border-white/10 relative" onClick={handleCopy} title={t('copy')}>
                          {copied ? <Check size={16} className="text-green-500"/> : <Copy size={16} />}
                       </Button>

                       <Button variant="ghost" className="!p-2 h-9 w-9 border border-gray-200 dark:border-white/10" onClick={handleShare} title={t('share')}>
                         <Share2 size={16} />
                       </Button>
                    </div>
                  </div>
                  
                  <div className="p-6 overflow-y-auto custom-scrollbar flex-grow relative text-gray-800 dark:text-gray-200">
                    <h2 className="text-2xl font-bold font-display mb-2">{summary.metadata.title}</h2>
                    
                    {/* Metadata Bar */}
                    <div className="flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400 mb-6 pb-6 border-b border-gray-200 dark:border-white/10">
                        <span className="flex items-center gap-1"><User size={14} className="text-primary"/> {summary.metadata.channel}</span>
                        <span className="flex items-center gap-1"><Eye size={14}/> {summary.metadata.views}</span>
                        <span className="flex items-center gap-1"><Calendar size={14}/> {summary.metadata.publishDate}</span>
                        <span className="flex items-center gap-1"><Clock size={14}/> {summary.metadata.length}</span>
                    </div>

                    <div className={`prose prose-zinc dark:prose-invert max-w-none ${textSize}`}>
                      {activeTab === 'Short' && <p className="leading-relaxed whitespace-pre-line border-s-4 border-accent ps-4">{summary.summary.short}</p>}
                      {activeTab === 'Detailed' && <p className="leading-relaxed whitespace-pre-line">{summary.summary.detailed}</p>}
                      {activeTab === 'Analysis' && (
                         <div className="bg-primary/5 dark:bg-primary/10 p-4 rounded-lg border border-primary/10">
                            <h3 className="flex items-center gap-2 font-bold text-primary mb-3"><BookOpen size={18}/> {t('analysis')}</h3>
                            <p className="whitespace-pre-line leading-relaxed">{summary.summary.explanation}</p>
                         </div>
                      )}
                      {activeTab === 'Bullets' && (
                        <ul className="space-y-3">
                            {summary.summary.bullets.map((point, i) => <li key={i} className="flex gap-2"><span className="text-accent">•</span> {point}</li>)}
                        </ul>
                      )}
                      {activeTab === 'Chapters' && <div className="font-mono whitespace-pre-wrap bg-gray-50 dark:bg-black/20 p-4 rounded-lg">{summary.summary.chapters}</div>}
                      {activeTab === 'Transcript' && (
                        <div className="space-y-4">
                            <div className="flex justify-between items-center bg-gray-50 dark:bg-black/20 p-2 rounded-lg">
                              <div className="text-xs flex items-center gap-1 text-green-600 dark:text-green-400"><CheckCircle size={14}/> Auto-generated transcript</div>
                              <Button variant="outline" className="!py-1 !text-xs !bg-transparent" onClick={handleCopy}>{copied ? <Check size={12}/> : <Copy size={12}/>} {t('copy')}</Button>
                            </div>
                            <div className="font-mono whitespace-pre-wrap p-4 bg-gray-50 dark:bg-black/20 rounded-lg max-h-[500px] overflow-y-auto leading-relaxed border border-gray-200 dark:border-white/5">{summary.transcript}</div>
                        </div>
                      )}
                      {sources.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-gray-200 dark:border-white/10">
                            <h4 className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Sources</h4>
                            <div className="flex flex-wrap gap-2">{sources.map((src, i) => <a key={i} href={src.uri} target="_blank" className="flex items-center gap-1 text-[10px] bg-gray-100 dark:bg-white/5 text-primary px-2 py-1 rounded border border-gray-200 dark:border-white/5">{src.title} <ExternalLink size={10}/></a>)}</div>
                        </div>
                      )}
                    </div>
                  </div>
               </div>
            </div>
          ) : (
            <div className="flex-grow flex items-center justify-center opacity-50">
               {!videoId && (
                 <div className="text-center space-y-4 text-gray-400">
                    <Youtube size={64} className="mx-auto"/>
                    <p className="font-mono">{t('waitingVideo')}</p>
                 </div>
               )}
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6 h-full">
           <Card className="flex-grow flex flex-col overflow-hidden !p-0">
             <div className="p-4 border-b border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/5 flex justify-between items-center">
               <h3 className="font-display font-bold flex items-center gap-2 text-gray-800 dark:text-white">
                 <MessageSquare size={18} className="text-accent"/> {t('chat')}
               </h3>
               <span className="text-xs text-gray-500 bg-gray-200 dark:bg-black/20 px-2 py-1 rounded">
                 {summary ? t('contextLoaded') : t('waitingVideo')}
               </span>
             </div>
             
             <div className="flex-grow overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {chatHistory.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-lg p-3 text-sm ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-gray-200'}`}>
                      {msg.text}
                      {msg.role === 'model' && <button onClick={() => playText(msg.text, 'Kore')} className="block mt-2 text-xs opacity-50 hover:opacity-100 flex items-center gap-1"><Volume2 size={12}/> Listen</button>}
                    </div>
                  </div>
                ))}
             </div>

             <div className="p-4 border-t border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-black/20">
               <div className="flex gap-2 relative">
                 <input 
                   className={`w-full bg-white dark:bg-dark border border-gray-200 dark:border-white/10 rounded-lg py-2 text-sm focus:outline-none focus:border-accent text-gray-800 dark:text-white ${lang === 'ar' ? 'pr-3 pl-10' : 'pl-3 pr-10'}`}
                   placeholder={t('askQuestion')}
                   value={chatInput}
                   onChange={(e) => setChatInput(e.target.value)}
                   onKeyDown={(e) => e.key === 'Enter' && sendChatMessage(chatInput)}
                 />
                 <button 
                    onClick={toggleVoiceInput}
                    className={`absolute top-1/2 -translate-y-1/2 p-1 rounded-full transition-colors ${lang === 'ar' ? 'left-2' : 'right-2'} ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:text-gray-800 dark:hover:text-white'}`}
                 >
                    {isListening ? <MicOff size={16}/> : <Mic size={16}/>}
                 </button>
               </div>
             </div>
           </Card>
           
           <Card className="h-1/3 flex flex-col">
              <h3 className="font-display font-bold mb-4 flex items-center gap-2 text-gray-500 text-sm uppercase tracking-wider">
                <History size={14}/> {t('recent')}
              </h3>
              <div className="space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                {[{ title: "DeepSeek R1 Explained", date: "Just now" }, { title: "The Future of AI", date: "2 days ago" }].map((item, i) => (
                  <div key={i} className="group flex items-center gap-3 p-2 rounded hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer transition-colors">
                    <div className="w-16 h-10 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden relative flex items-center justify-center">
                       <Youtube size={16} className="text-gray-500"/>
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="text-sm font-medium truncate text-gray-800 dark:text-gray-200">{item.title}</div>
                      <div className="text-xs text-gray-500">{item.date}</div>
                    </div>
                  </div>
                ))}
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
};

// --- Decorative Video Window for Landing Page ---

const WindowVideoPreview = () => {
    const { t } = useAppContext();
    return (
        <div className="w-full max-w-4xl mx-auto mt-16 perspective-1000">
            <div className="relative bg-gray-900 rounded-xl border border-white/10 shadow-2xl overflow-hidden transform rotate-x-12 hover:rotate-0 transition-transform duration-700 ease-out group">
                {/* Window Header */}
                <div className="h-10 bg-gray-800/50 border-b border-white/5 flex items-center px-4 gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                    <div className="ml-4 text-xs text-gray-500 font-mono flex-grow text-center">gemini_analysis_preview.mp4</div>
                </div>
            
                {/* Video Content Placeholder */}
                <div className="aspect-video bg-gradient-to-br from-gray-800 to-black relative flex items-center justify-center overflow-hidden">
                    {/* Animated Background Elements */}
                    <div className="absolute inset-0 opacity-20">
                        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary blur-3xl rounded-full animate-pulse"></div>
                        <div className="absolute bottom-1/4 right-1/4 w-32 h-32 bg-accent blur-3xl rounded-full animate-pulse delay-1000"></div>
                    </div>
                    
                    {/* Grid overlay */}
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px]"></div>

                    {/* Center Content */}
                    <div className="relative z-10 flex flex-col items-center gap-4">
                        <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-[0_0_30px_rgba(103,58,183,0.3)] group-hover:scale-110 transition-transform duration-300 cursor-pointer">
                            <Play size={32} className="text-white fill-white ml-1" />
                        </div>
                        <div className="glass px-4 py-2 rounded-full text-xs font-mono text-gray-300 border border-white/10">
                            AI Analysis in Progress...
                        </div>
                    </div>

                    {/* Fake Player Controls */}
                    <div className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-black/80 to-transparent flex items-end px-6 py-4">
                        <div className="w-full space-y-2">
                            <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                                <div className="h-full w-1/3 bg-primary rounded-full relative">
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full shadow"></div>
                                </div>
                            </div>
                            <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                                <span>02:14</span>
                                <span>10:35</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Footer ---

const Footer = () => {
  const { t } = useAppContext();
  return (
    <footer className="bg-white dark:bg-black/40 border-t border-gray-200 dark:border-white/5 pt-16 pb-8 mt-auto text-gray-800 dark:text-white transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8 mb-12">
        {/* Brand & Creator */}
        <div className="col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="text-primary w-6 h-6" />
            <span className="text-lg font-display font-bold">{t('appTitle')}<span className="text-primary">{t('appTitleSuffix')}</span></span>
          </div>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 leading-relaxed">
            Turn YouTube videos into concise summaries and transcripts instantly with the power of Gemini AI.
          </p>
          <div className="flex gap-3">
               <a href="https://khalidwadipharma.blogspot.com/" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-gray-100 dark:bg-white/5 hover:bg-primary/20 hover:text-primary transition-colors border border-gray-200 dark:border-white/5" title="Blog"><Globe size={18}/></a>
               <a href="https://maximum-dane.10web.site/#9BJpkY1R" target="_blank" rel="noopener noreferrer" className="p-2 rounded-full bg-gray-100 dark:bg-white/5 hover:bg-primary/20 hover:text-primary transition-colors border border-gray-200 dark:border-white/5" title="Website"><ExternalLink size={18}/></a>
          </div>
        </div>

        {/* Resources */}
        <div>
           <h3 className="font-bold mb-6 font-display">{t('resources')}</h3>
           <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
               <li><a href="#" className="hover:text-primary transition-colors">Integrations</a></li>
               <li><a href="#" className="hover:text-primary transition-colors">Extract From Channel</a></li>
               <li><a href="#" className="hover:text-primary transition-colors">Extract From Playlist</a></li>
               <li><a href="#" className="hover:text-primary transition-colors">Best Free Tools</a></li>
           </ul>
        </div>

        {/* Legal */}
        <div>
           <h3 className="font-bold mb-6 font-display">{t('legal')}</h3>
           <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
               <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
               <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
               <li><a href="#" className="hover:text-primary transition-colors">Refund Policy</a></li>
               <li><a href="#" className="hover:text-primary transition-colors">FAQ</a></li>
           </ul>
        </div>

        {/* Contact/Support */}
        <div>
          <h3 className="font-bold mb-6 flex items-center gap-2 font-display">
              {t('supportProject')} <Heart size={16} className="text-red-500 fill-red-500 animate-pulse" />
          </h3>
          <div className="space-y-4">
              <a 
                  href="https://www.paypal.com/donate/?hosted_button_id=R6H9VWC7TT57L" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block w-full text-center bg-[#0070BA] hover:bg-[#003087] text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20"
              >
                  <CreditCard size={18} /> {t('donatePaypal')}
              </a>
              
              <div className="bg-gray-100 dark:bg-white/5 p-4 rounded-lg border border-gray-200 dark:border-white/5 text-sm hover:border-gray-300 dark:hover:border-white/10 transition-colors">
                  <p className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2 font-bold flex items-center gap-2">
                      <Briefcase size={12}/> {t('bankTransfer')}
                  </p>
                  <div className="space-y-1 text-gray-800 dark:text-white">
                      <p className="font-medium">Gulf Bank</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Name: Khaled Ali Eissa</p>
                      <div className="flex items-center gap-2 mt-2 bg-white dark:bg-black/20 p-2 rounded border border-gray-200 dark:border-white/5 group">
                          <code className="text-xs text-accent break-all font-mono">KW93GULB0000000000000037502306</code>
                          <button 
                              className="text-gray-400 hover:text-gray-800 dark:hover:text-white ms-auto" 
                              onClick={() => {
                                  navigator.clipboard.writeText('KW93GULB0000000000000037502306');
                                  alert(t('copied'));
                              }}
                              title="Copy IBAN"
                          >
                              <Copy size={14}/>
                          </button>
                      </div>
                  </div>
              </div>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-6 mt-8 pt-8 border-t border-gray-200 dark:border-white/5 text-center text-xs text-gray-500 flex flex-col md:flex-row justify-between items-center gap-4">
          <span>&copy; {new Date().getFullYear()} AI YouTubeSummarizer. All rights reserved.</span>
          <span className="flex items-center gap-2">{t('footerCreatedBy')} <span className="text-primary">Khalid Ali Eissa Wadi</span></span>
      </div>
    </footer>
  );
};

// --- App Root & Routing ---

const AppContent = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard' | 'history' | 'translator' | 'admin' | 'subscription' | 'bulk' | 'api_settings' | 'recorder'>('landing');
  const [loadedSummary, setLoadedSummary] = useState<SummaryData | null>(null);
  const [landingUrl, setLandingUrl] = useState('');
  const { lang, theme, t } = useAppContext();

  const handleLoadSummary = (data: SummaryData) => {
      setLoadedSummary(data);
      setView('dashboard');
  };

  const navigateToDashboardWithUrl = (url: string) => {
      setUser({ id: '1', email: 'guest@user.com', plan: 'Free', isAdmin: false });
      setLandingUrl(url);
      setView('dashboard');
  };

  // Landing Page View
  const LandingPage = () => {
     const { t } = useAppContext();
     const [inputUrl, setInputUrl] = useState('');
     const [previewVideoId, setPreviewVideoId] = useState<string|null>(null);

     useEffect(() => {
        const id = getYouTubeID(inputUrl);
        if (id) setPreviewVideoId(id);
        else setPreviewVideoId(null);
     }, [inputUrl]);

     return (
    <div className="min-h-screen bg-white dark:bg-dark text-gray-900 dark:text-white flex flex-col transition-colors duration-300">
       {/* Simple Navbar for Landing */}
       <nav className="absolute top-0 w-full z-50 p-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
             <Cpu className="text-primary w-8 h-8" />
             <span className="text-xl font-display font-bold tracking-tight">{t('appTitle')}<span className="text-primary">{t('appTitleSuffix')}</span></span>
          </div>
          <Button onClick={() => { setUser({ id: '1', email: 'khalidwad46@gmail.com', plan: 'Pro', isAdmin: true }); setView('dashboard'); }}>{t('login')}</Button>
       </nav>

       {/* Hero Section */}
      <div className="relative pt-32 pb-20 px-6 flex flex-col items-center justify-center overflow-hidden text-center min-h-[90vh]">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 opacity-30 pointer-events-none">
             <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/40 rounded-full blur-[100px] animate-pulse"></div>
             <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/40 rounded-full blur-[100px] animate-pulse delay-700"></div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-mono text-accent mb-6">
            <Sparkles size={12} /> Powered by Gemini 3 Flash
        </div>
        
        <h1 className="text-5xl md:text-7xl font-display font-bold leading-tight mb-8 animate-float text-gray-900 dark:text-white">
          Turn YouTube Videos into <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Transcripts Instantly</span>
        </h1>
        
        <p className="text-xl text-gray-500 dark:text-gray-300 font-light max-w-2xl mb-12 leading-relaxed">
          Easily convert a YouTube video to transcript, copy and download the generated YouTube transcript in one click. 
          Get started for free with AI-powered analysis.
        </p>
        
        {/* Interactive Input Area */}
        <div className="w-full max-w-xl mx-auto mb-12 relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
            <div className="relative bg-white dark:bg-gray-900 rounded-xl p-2 flex shadow-xl">
                <input 
                    type="text" 
                    placeholder={t('pasteUrl')} 
                    className="flex-grow bg-transparent border-none focus:ring-0 text-gray-800 dark:text-white px-4 py-3 outline-none"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                />
                <Button onClick={() => navigateToDashboardWithUrl(inputUrl)} className="!py-3 !rounded-lg whitespace-nowrap">
                   {t('extractSummarize')}
                </Button>
            </div>
        </div>

        {/* Social Proof */}
        <div className="flex flex-wrap justify-center gap-8 text-sm text-gray-500 dark:text-gray-400 font-mono mb-16">
           <div className="flex items-center gap-2"><CheckCircle className="text-green-500" size={16}/> Scamadviser Verified</div>
           <div className="flex items-center gap-2"><User className="text-blue-500" size={16}/> Trusted by 1.7M+ users</div>
           <div className="flex items-center gap-2"><Shield className="text-primary" size={16}/> SSL Encrypted</div>
        </div>

        {/* Window Video Preview - Functional if Link provided */}
        <div className="w-full max-w-4xl mx-auto mt-16 perspective-1000">
           {previewVideoId ? (
               <VideoPlayerWindow videoId={previewVideoId} title={t('previewVideo')} />
           ) : (
               <WindowVideoPreview />
           )}
        </div>

      </div>

      {/* About App Section */}
      <div className="py-20 bg-white dark:bg-dark border-t border-gray-200 dark:border-white/5" id="about">
          <div className="max-w-4xl mx-auto px-6 text-center">
              <h2 className="text-3xl font-display font-bold mb-8">{t('aboutApp')}</h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed mb-6">
                 {t('aboutDesc')}
              </p>
          </div>
      </div>

      {/* Features Grid */}
      <div className="py-20 bg-gray-50 dark:bg-white/5">
        <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16">
               <h2 className="text-3xl font-display font-bold mb-4">{t('features')}</h2>
               <p className="text-gray-500 max-w-2xl mx-auto">Everything you need to turn YouTube videos into actionable content.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
                {[
                    { icon: Zap, title: "Fast & Reliable", desc: "Get accurate transcripts in seconds. Our tool delivers fast, reliable results so you can move from video to text without any hassle." },
                    { icon: FileText, title: "Summarize with AI", desc: "Turn long YouTube transcripts into clear, concise summaries instantly with AI—perfect for creating quick notes or blogs." },
                    { icon: Download, title: "Easy Copy & Download", desc: "Quickly copy or download your YouTube transcript with one click—making it simple to save, share, or repurpose content." },
                    { icon: CheckCircle, title: "Clean Output", desc: "Get neatly formatted transcripts that are easy to read, edit, or repurpose into other content." },
                    { icon: History, title: "Saveable History", desc: "Automatically save your summaries and transcripts to your history for easy access later." },
                    { icon: Globe, title: "Universal Access", desc: "Easily extract transcripts from any publicly available YouTube video, no matter the channel or topic." }
                ].map((f, i) => (
                    <Card key={i} className="hover:border-primary/30 transition-colors">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                            <f.icon size={24} />
                        </div>
                        <h3 className="text-xl font-bold mb-2">{f.title}</h3>
                        <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                    </Card>
                ))}
            </div>
        </div>
      </div>

      {/* Tools & Integrations Section */}
      <div className="py-20 bg-white dark:bg-dark border-t border-gray-200 dark:border-white/5" id="tools">
          <div className="max-w-7xl mx-auto px-6">
              <div className="text-center mb-16">
                  <h2 className="text-3xl font-display font-bold mb-4">{t('toolsAndIntegrations')}</h2>
                  <p className="text-gray-500">A suite of powerful AI tools at your fingertips.</p>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Card className="text-center hover:scale-105 transition-transform cursor-pointer hover:border-primary/50">
                      <FileText size={40} className="mx-auto text-primary mb-4"/>
                      <h3 className="font-bold mb-2">Video Summarizer</h3>
                      <p className="text-xs text-gray-500">{t('videoSummarizerDesc')}</p>
                  </Card>
                  <Card className="text-center hover:scale-105 transition-transform cursor-pointer hover:border-accent/50">
                      <Languages size={40} className="mx-auto text-accent mb-4"/>
                      <h3 className="font-bold mb-2">Universal Translator</h3>
                      <p className="text-xs text-gray-500">{t('translatorDesc')}</p>
                  </Card>
                  <Card className="text-center hover:scale-105 transition-transform cursor-pointer hover:border-red-500/50">
                      <Mic size={40} className="mx-auto text-red-500 mb-4"/>
                      <h3 className="font-bold mb-2">Voice Recorder</h3>
                      <p className="text-xs text-gray-500">{t('voiceRecorderDesc')}</p>
                  </Card>
                   <Card className="text-center hover:scale-105 transition-transform cursor-pointer hover:border-green-500/50">
                      <Volume2 size={40} className="mx-auto text-green-500 mb-4"/>
                      <h3 className="font-bold mb-2">Text-to-Speech</h3>
                      <p className="text-xs text-gray-500">{t('ttsDesc')}</p>
                  </Card>
              </div>
          </div>
      </div>

      {/* How To Use */}
      <div className="py-20 bg-gray-50 dark:bg-white/5">
          <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
              <div>
                  <h2 className="text-3xl font-display font-bold mb-6">{t('howToUse')}</h2>
                  <div className="space-y-6">
                      <div className="flex gap-4">
                          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold flex-shrink-0">1</div>
                          <div>
                              <h3 className="font-bold mb-1">Paste URL</h3>
                              <p className="text-gray-500 text-sm">Copy the link of the YouTube video you want to analyze and paste it into the search bar.</p>
                          </div>
                      </div>
                      <div className="flex gap-4">
                          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold flex-shrink-0">2</div>
                          <div>
                              <h3 className="font-bold mb-1">Click Extract</h3>
                              <p className="text-gray-500 text-sm">Hit the extract button. Our AI will process the video, fetch transcripts, and generate insights.</p>
                          </div>
                      </div>
                      <div className="flex gap-4">
                          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold flex-shrink-0">3</div>
                          <div>
                              <h3 className="font-bold mb-1">View & Export</h3>
                              <p className="text-gray-500 text-sm">Read the summary, copy the transcript, or download the results as a text file.</p>
                          </div>
                      </div>
                  </div>
              </div>
              <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl p-8 border border-white/10 relative overflow-hidden">
                  <div className="absolute inset-0 bg-grid-white/[0.05] bg-[length:20px_20px]"></div>
                  <FileJson size={120} className="mx-auto text-primary/50 relative z-10" />
              </div>
          </div>
      </div>

      {/* Use Cases */}
      <div className="py-20 bg-white dark:bg-dark">
          <div className="max-w-4xl mx-auto px-6 text-center">
              <h2 className="text-3xl font-display font-bold mb-12">{t('useCases')}</h2>
              <div className="grid md:grid-cols-2 gap-6">
                 <Card className="text-start">
                    <h3 className="font-bold text-primary mb-2">For Marketers</h3>
                    <p className="text-sm text-gray-500">Analyze competitor content and extract insights from industry thought leaders for market research. Identify emerging trends and customer pain points.</p>
                 </Card>
                 <Card className="text-start">
                    <h3 className="font-bold text-primary mb-2">For Students</h3>
                    <p className="text-sm text-gray-500">Quickly summarize educational videos and lectures. Get key points and chapters to study more efficiently.</p>
                 </Card>
                 <Card className="text-start">
                    <h3 className="font-bold text-primary mb-2">For Content Creators</h3>
                    <p className="text-sm text-gray-500">Repurpose video content into blog posts, social media snippets, and newsletters. Extract transcripts for better SEO.</p>
                 </Card>
                 <Card className="text-start">
                    <h3 className="font-bold text-primary mb-2">For Researchers</h3>
                    <p className="text-sm text-gray-500">Sift through hours of video interviews and documentaries to find specific quotes and data points without watching the whole thing.</p>
                 </Card>
              </div>
          </div>
      </div>

      <Footer />
    </div>
  )};

  // If on landing page and not logged in (simulated by view state for navigation flow)
  if (view === 'landing') return <LandingPage />;

  // App Layout with Sidebar
  return (
    <div className={`flex h-screen bg-white dark:bg-dark transition-colors duration-300 overflow-hidden ${lang === 'ar' ? 'rtl' : 'ltr'}`}>
       <Sidebar currentView={view} setView={setView} user={user} setUser={setUser} />
       
       <main className="flex-1 overflow-y-auto relative">
          {view === 'dashboard' && <Dashboard user={user} initialData={loadedSummary} initialUrl={landingUrl} />}
          {view === 'recorder' && <RecorderView />}
          {view === 'history' && <HistoryView onLoadSummary={handleLoadSummary} />}
          {view === 'bulk' && <BulkExtractView />}
          {view === 'api_settings' && <ApiSettingsView />}
          {view === 'translator' && <TranslatorView />}
          {view === 'admin' && <AdminView user={user} />}
          
          {view === 'subscription' && (
             <div className="p-12 text-center text-gray-800 dark:text-white">
                <h1 className="text-4xl font-bold mb-4">{t('upgrade')}</h1>
                <p>Pro plan features...</p>
                <Button onClick={() => setView('dashboard')} variant="outline" className="mt-4">Back</Button>
             </div>
          )}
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
        if (newTheme === 'dark') {
           document.documentElement.classList.add('dark');
        } else {
           document.documentElement.classList.remove('dark');
        }
        return newTheme;
     });
  };

  const t = (key: keyof typeof TRANSLATIONS['en']) => {
     return TRANSLATIONS[lang][key] || TRANSLATIONS['en'][key] || key;
  };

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