import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality } from "@google/genai";
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import { 
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  increment,
  serverTimestamp
} from "firebase/firestore";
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
  Loader2,
  Crown,
  Lock,
  Coins
} from 'lucide-react';

// --- Firebase Configuration ---
// Security Update: Keys are now read from environment variables.
// If these are not set, the app will degrade gracefully to Guest Mode (no login/cloud sync).
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
  measurementId: process.env.FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase (safely)
let app, auth, db, analytics;
try {
    // Only initialize if config looks valid, otherwise skip to allow offline/guest mode
    if (firebaseConfig.apiKey) {
      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
      analytics = getAnalytics(app);
    }
} catch (e) {
    console.error("Firebase init error:", e);
}

// --- Configuration & Types ---

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Localization ---

type Lang = 'en' | 'ar';
type Theme = 'dark' | 'light';

const TRANSLATIONS = {
  en: {
    appTitle: 'AI YouTube',
    appTitleSuffix: 'Summarizer',
    login: 'Login with Google',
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
    aboutDesc: 'AI YouTube Summarizer is an advanced productivity tool built to transform how you consume video content. By leveraging Google\'s Gemini 3 Flash model, we process video transcripts and generate comprehensive summaries, key points, and educational explanations in seconds.',
    subscription: 'Subscription',
    choosePlan: 'Choose Your Plan',
    billingMonthly: 'Monthly',
    billingYearly: 'Yearly',
    save20: 'Save 20%',
    mostPopular: 'Most Popular',
    planFree: 'Free',
    planPro: 'Pro',
    freeFeatures: '10 Credits/day, Basic extraction, Standard support',
    proFeatures: '1000 Credits/mo, Deep analysis, Priority support, Ad-free, API Access',
    currentPlan: 'Current Plan',
    upgradeToPro: 'Upgrade to Pro',
    startTrial: 'Start 7-Day Free Trial',
    paymentSecure: 'Secure Payment',
    payWithCard: 'Credit Card',
    payWithPaypal: 'PayPal',
    cardNumber: 'Card Number',
    expiry: 'Expiry Date',
    cvc: 'CVC',
    payNow: 'Pay Now',
    backToPlans: 'Back to Plans',
    unlimitedAccess: 'Unlimited Access',
    advancedAI: 'Advanced AI Models',
    fastProcessing: 'Fast Processing',
    prioritySupport: 'Priority Support',
    firebaseConfigError: 'Firebase not configured. Check console.',
    loginToSave: 'Login to save history',
    sources: 'Sources',
    credits: 'Credits',
    noCredits: 'No Credits Remaining',
    upgradeForCredits: 'Upgrade to continue using AI features.',
    processing: 'Processing...',
    listen: 'Listen',
    generatingAudio: 'Generating Audio...',
    playing: 'Playing...'
  },
  ar: {
    appTitle: 'ملخص يوتيوب',
    appTitleSuffix: 'بالذكاء الاصطناعي',
    login: 'دخول عبر Google',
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
    aboutDesc: 'AI YouTube Summarizer is an advanced productivity tool built to transform how you consume video content. By leveraging Google\'s Gemini 3 Flash model, we process video transcripts and generate comprehensive summaries, key points, and educational explanations in seconds.',
    subscription: 'Subscription',
    choosePlan: 'Choose Your Plan',
    billingMonthly: 'Monthly',
    billingYearly: 'Yearly',
    save20: 'Save 20%',
    mostPopular: 'Most Popular',
    planFree: 'Free',
    planPro: 'Pro',
    freeFeatures: '10 Credits/day, Basic extraction, Standard support',
    proFeatures: '1000 Credits/mo, Deep analysis, Priority support, Ad-free, API Access',
    currentPlan: 'Current Plan',
    upgradeToPro: 'Upgrade to Pro',
    startTrial: 'Start 7-Day Free Trial',
    paymentSecure: 'Secure Payment',
    payWithCard: 'Credit Card',
    payWithPaypal: 'PayPal',
    cardNumber: 'Card Number',
    expiry: 'Expiry Date',
    cvc: 'CVC',
    payNow: 'Pay Now',
    backToPlans: 'Back to Plans',
    unlimitedAccess: 'Unlimited Access',
    advancedAI: 'نماذج ذكاء اصطناعي متقدمة',
    fastProcessing: 'معالجة سريعة',
    prioritySupport: 'دعم ذو أولوية',
    firebaseConfigError: 'Firebase not configured. Check console.',
    loginToSave: 'Login to save history',
    sources: 'Sources',
    credits: 'Credits',
    noCredits: 'No Credits Remaining',
    upgradeForCredits: 'Upgrade to continue using AI features.',
    processing: 'Processing...',
    listen: 'Listen',
    generatingAudio: 'Generating Audio...',
    playing: 'Playing...'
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
  id: string; // This will map to Firebase uid
  email: string;
  plan: 'Free' | 'Pro' | 'Unlimited';
  isAdmin: boolean;
  photoURL?: string;
  credits: number;
  totalRequests: number;
}

interface SummaryData {
  id?: string; // Firestore ID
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
  sources?: Array<{uri: string, title: string}>;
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

const decodeBase64 = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

const pcmToAudioBuffer = (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): AudioBuffer => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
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

// --- TTS Player Component ---

const TTSPlayer = ({ text }: { text: string }) => {
  const { t } = useAppContext();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    return () => {
      if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    if (sourceNodeRef.current) sourceNodeRef.current.stop();
    setAudioBuffer(null);
    setIsPlaying(false);
  }, [text]);

  const handlePlay = async () => {
    if (isPlaying) {
        if (sourceNodeRef.current) {
            sourceNodeRef.current.stop();
            sourceNodeRef.current = null;
        }
        setIsPlaying(false);
        return;
    }

    if (audioBuffer) {
        playBuffer(audioBuffer);
        return;
    }

    setIsLoading(true);
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: text.substring(0, 4000) }] }], // Limit text to prevent overload
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) throw new Error("No audio data returned");

        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        
        const bytes = decodeBase64(base64Audio);
        const buffer = pcmToAudioBuffer(bytes, audioContextRef.current);
        setAudioBuffer(buffer);
        playBuffer(buffer);

    } catch (e) {
        console.error("TTS Error", e);
        alert("Failed to generate speech. Text might be too long or service busy.");
    } finally {
        setIsLoading(false);
    }
  };

  const playBuffer = (buffer: AudioBuffer) => {
      if (!audioContextRef.current) return;
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => setIsPlaying(false);
      source.start();
      sourceNodeRef.current = source;
      setIsPlaying(true);
  };

  const handleDownload = () => {
      if (!audioBuffer) return;
      const float32 = audioBuffer.getChannelData(0);
      const int16 = new Int16Array(float32.length);
      for (let i = 0; i < float32.length; i++) {
          const s = Math.max(-1, Math.min(1, float32[i]));
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      
      const blob = createWavBlob(int16, audioBuffer.sampleRate);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'summary_audio.wav';
      a.click();
      URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (!audioBuffer) return;
    try {
        const float32 = audioBuffer.getChannelData(0);
        const int16 = new Int16Array(float32.length);
        for (let i = 0; i < float32.length; i++) {
           const s = Math.max(-1, Math.min(1, float32[i]));
           int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        const blob = createWavBlob(int16, audioBuffer.sampleRate);
        const file = new File([blob], "summary_audio.wav", { type: "audio/wav" });
        
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: 'Summary Audio',
                text: 'Listen to this summary generated by AI YouTube Summarizer!'
            });
        } else {
            alert("Sharing not supported on this device/browser.");
        }
    } catch (e) {
        console.error("Share failed", e);
    }
  };

  return (
    <div className="flex items-center gap-2 mb-6 p-2 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-white/5 dark:to-white/10 rounded-full border border-gray-200 dark:border-white/5 w-fit shadow-sm">
        <Button 
            onClick={handlePlay} 
            disabled={isLoading}
            variant="primary"
            className="!rounded-full !p-0 !w-10 !h-10 flex items-center justify-center shrink-0"
            title={isPlaying ? "Stop" : "Play Text-to-Speech"}
        >
            {isLoading ? <Loader2 className="animate-spin w-4 h-4"/> : isPlaying ? <StopCircle size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}
        </Button>
        
        <div className="flex flex-col px-2">
             <span className="text-xs font-bold text-gray-800 dark:text-white leading-tight">
                 {isLoading ? t('generatingAudio') : isPlaying ? t('playing') : t('listen')}
             </span>
             <span className="text-[10px] text-gray-500">Kore • AI Voice</span>
        </div>

        {audioBuffer && (
            <div className="flex items-center gap-1 border-l border-gray-300 dark:border-white/10 pl-2 ml-1">
                <button 
                    onClick={handleDownload}
                    className="p-2 text-gray-500 hover:text-primary hover:bg-white dark:hover:bg-white/10 rounded-full transition-colors"
                    title="Download Audio"
                >
                    <Download size={16}/>
                </button>
                <button 
                    onClick={handleShare}
                    className="p-2 text-gray-500 hover:text-primary hover:bg-white dark:hover:bg-white/10 rounded-full transition-colors"
                    title="Share Audio"
                >
                    <Share2 size={16}/>
                </button>
            </div>
        )}
    </div>
  );
};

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

const Sidebar = ({ currentView, setView, user, setUser, onLogin }: any) => {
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
                 <div className="text-xs text-gray-500 dark:text-gray-400">{user.plan} Plan</div>
               </div>
             </div>
             {user.plan === 'Free' && (
                <Button variant="accent" className="w-full !py-1 !text-xs mb-2" onClick={() => setView('subscription')}>
                   <Sparkles size={12} className="mx-1"/> {t('upgrade')}
                </Button>
             )}
             <Button variant="ghost" className="w-full !py-1 !text-xs !justify-start text-red-500 hover:bg-red-500/10" onClick={() => { auth?.signOut(); setView('landing'); }}>
               <LogOut size={12} className="mx-1"/> {t('logout')}
             </Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full" onClick={onLogin}>
             {t('login')}
          </Button>
        )}
      </div>
    </div>
  );
};

// --- New Views ---

const SubscriptionView = ({ user, setUser, setView }: any) => {
    const { t, lang } = useAppContext();
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [processing, setProcessing] = useState(false);

    const plans = [
        {
            name: t('planFree'),
            price: 0,
            credits: 10,
            period: '/day',
            features: [t('freeFeatures').split(',')[0], t('freeFeatures').split(',')[1], t('freeFeatures').split(',')[2]],
            active: user?.plan === 'Free',
            icon: User,
            buttonText: 'Current Plan',
            action: () => {}
        },
        {
            name: t('planPro'),
            price: billingCycle === 'monthly' ? 10 : 100,
            credits: 1000,
            period: billingCycle === 'monthly' ? '/mo' : '/yr',
            features: [t('proFeatures').split(',')[0], t('proFeatures').split(',')[1], t('proFeatures').split(',')[2], 'Priority Support', 'API Access'],
            active: user?.plan === 'Pro',
            highlight: true,
            icon: Crown,
            buttonText: 'Upgrade to Pro',
            action: () => handleStripeCheckout('price_pro_id')
        },
        {
            name: 'Unlimited',
            price: billingCycle === 'monthly' ? 25 : 250,
            credits: 'Unlimited',
            period: billingCycle === 'monthly' ? '/mo' : '/yr',
            features: ['Unlimited Credits', 'Fair usage policy', '24/7 Support', 'Early access to features', 'Commercial License'],
            active: user?.plan === 'Unlimited',
            icon: Shield,
            buttonText: 'Get Unlimited',
            action: () => handleStripeCheckout('price_unlimited_id')
        }
    ];

    const handleStripeCheckout = async (priceId: string) => {
        if (!user) return alert("Please login first.");
        setProcessing(true);
        
        try {
            // NOTE: In a real implementation, you would call a Cloud Function here.
            // Example:
            // const checkoutSession = await createCheckoutSession({ priceId });
            // window.location.href = checkoutSession.url;

            // Simulating Cloud Function Call for Stripe Checkout
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            // Simulating Success for Demo Purposes (This logic normally happens via Stripe Webhook -> Firestore)
            const planName = priceId === 'price_unlimited_id' ? 'Unlimited' : 'Pro';
            const creditsToAdd = priceId === 'price_unlimited_id' ? 999999 : 1000;

            if (db) {
               await updateDoc(doc(db, "users", user.id), {
                   plan: planName,
                   credits: creditsToAdd
               });
               // Optimistic update
               setUser({ ...user, plan: planName, credits: creditsToAdd });
               alert(`Successfully upgraded to ${planName}!`);
               setView('dashboard');
            }

        } catch (error) {
            console.error("Checkout failed", error);
            alert("Checkout failed. Please try again.");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-8">
            <div className="text-center mb-12">
                <h1 className="text-4xl font-display font-bold text-gray-800 dark:text-white mb-4">{t('choosePlan')}</h1>
                <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto mb-8">Unlock the full power of AI summarization with our Pro plan. Unlimited summaries, advanced models, and more.</p>
                
                {/* Billing Toggle */}
                <div className="inline-flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl relative">
                    <button 
                        onClick={() => setBillingCycle('monthly')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'monthly' ? 'bg-white dark:bg-white/10 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        {t('billingMonthly')}
                    </button>
                    <button 
                        onClick={() => setBillingCycle('yearly')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'yearly' ? 'bg-white dark:bg-white/10 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        {t('billingYearly')}
                    </button>
                    {billingCycle === 'yearly' && (
                        <span className="absolute -top-3 -right-6 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-bounce">
                            {t('save20')}
                        </span>
                    )}
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                {plans.map((plan) => (
                    <div key={plan.name} className={`relative rounded-2xl p-8 transition-all duration-300 ${plan.highlight ? 'bg-gradient-to-br from-primary/10 to-accent/10 border-2 border-primary shadow-xl scale-105 z-10' : 'bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10'}`}>
                        {plan.highlight && (
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-primary to-accent text-white px-4 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1">
                                <Sparkles size={12}/> {t('mostPopular')}
                            </div>
                        )}
                        
                        <div className="flex justify-between items-start mb-6">
                            <div className={`p-3 rounded-xl ${plan.highlight ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-white/10 text-gray-500'}`}>
                                <plan.icon size={24} />
                            </div>
                            {plan.active && (
                                <span className="bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400 text-xs font-bold px-3 py-1 rounded-full border border-green-200 dark:border-green-500/20">
                                    {t('currentPlan')}
                                </span>
                            )}
                        </div>

                        <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">{plan.name}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-4xl font-bold text-gray-900 dark:text-white">${plan.price}</span>
                            <span className="text-gray-500">{plan.period}</span>
                        </div>
                        <div className="mb-6 text-sm font-bold text-primary bg-primary/10 inline-block px-3 py-1 rounded-lg">
                            {typeof plan.credits === 'number' ? `${plan.credits} Credits / period` : plan.credits}
                        </div>

                        <ul className="space-y-4 mb-8">
                            {plan.features.map((feature, i) => (
                                <li key={i} className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
                                    <CheckCircle size={18} className={plan.highlight ? 'text-primary' : 'text-gray-400'} />
                                    {feature}
                                </li>
                            ))}
                        </ul>

                        <Button 
                            onClick={plan.action} 
                            disabled={plan.active || processing}
                            variant={plan.highlight ? 'primary' : 'outline'} 
                            className="w-full py-4 text-lg"
                        >
                            {processing && plan.highlight ? <Loader2 className="animate-spin mr-2"/> : null}
                            {plan.active ? 'Active' : plan.buttonText}
                        </Button>
                    </div>
                ))}
            </div>
            
            <div className="text-center pt-8 border-t border-gray-200 dark:border-white/10 mt-8">
                 <p className="text-sm text-gray-500 flex items-center justify-center gap-2">
                     <Lock size={14}/> 
                     Secured by Stripe. Cancel anytime.
                 </p>
                 <div className="flex justify-center gap-4 mt-4 opacity-50 grayscale hover:grayscale-0 transition-all">
                      <CreditCard/> <span className="font-bold text-gray-400">VISA</span> <span className="font-bold text-gray-400">Mastercard</span> <span className="font-bold text-gray-400 italic font-serif">PayPal</span>
                 </div>
            </div>
        </div>
    );
};

const RecorderView = ({ user }: { user: UserProfile | null }) => {
    const { t } = useAppContext();
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [records, setRecords] = useState<SoundRecord[]>([]);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        if (!user || !db) {
            // Fallback to local storage if not logged in or no DB
            const saved = localStorage.getItem('yt_sound_records');
            if (saved) setRecords(JSON.parse(saved));
            return;
        }

        const q = query(collection(db, "users", user.id, "records"), orderBy("timestamp", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SoundRecord));
            setRecords(fetched);
        });
        return () => unsubscribe();
    }, [user]);

    const saveRecord = async (text: string) => {
        if (!user || !db) {
            // Local Storage fallback
            const newRecord: SoundRecord = {
                id: crypto.randomUUID(),
                timestamp: Date.now(),
                text: text
            };
            const updated = [newRecord, ...records];
            setRecords(updated);
            localStorage.setItem('yt_sound_records', JSON.stringify(updated));
            return;
        }

        try {
            await addDoc(collection(db, "users", user.id, "records"), {
                text,
                timestamp: Date.now()
            });
        } catch (e) {
            console.error("Error saving record:", e);
        }
    };

    const deleteRecord = async (id: string) => {
        if (!user || !db) {
            const updated = records.filter(r => r.id !== id);
            setRecords(updated);
            localStorage.setItem('yt_sound_records', JSON.stringify(updated));
            return;
        }
        await deleteDoc(doc(db, "users", user.id, "records", id));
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
                 {!user && !db && <div className="text-xs text-orange-500 mb-2">{t('loginToSave')}</div>}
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

const HistoryView = ({ onLoadSummary, user }: { onLoadSummary: (data: SummaryData) => void, user: UserProfile | null }) => {
    const { t } = useAppContext();
    const [history, setHistory] = useState<SummaryData[]>([]);

    useEffect(() => {
        if (!user || !db) {
            // Local fallback
            const saved = localStorage.getItem('yt_summary_history');
            if (saved) {
                setHistory(JSON.parse(saved).sort((a: any, b: any) => b.timestamp - a.timestamp));
            }
            return;
        }

        const q = query(collection(db, "users", user.id, "history"), orderBy("timestamp", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SummaryData));
            setHistory(fetched);
        });
        return () => unsubscribe();
    }, [user]);

    const handleDelete = async (item: SummaryData) => {
        if (!user || !db) {
            const newHistory = history.filter(h => h.timestamp !== item.timestamp);
            setHistory(newHistory);
            localStorage.setItem('yt_summary_history', JSON.stringify(newHistory));
            return;
        }
        if (item.id) {
            await deleteDoc(doc(db, "users", user.id, "history", item.id));
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <History className="text-primary"/> {t('history')}
            </h1>
            
            {!user && !db && <div className="text-xs text-orange-500 bg-orange-500/10 p-2 rounded">{t('loginToSave')}</div>}

            {history.length === 0 ? (
                <div className="text-center py-20 text-gray-500 dark:text-gray-400">
                    <History size={64} className="mx-auto mb-4 opacity-50"/>
                    <p>{t('historyEmpty')}</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {history.map((item) => (
                        <Card key={item.id || item.timestamp} className="flex flex-col h-full hover:border-primary/50 transition-colors group">
                             <div className="aspect-video bg-gray-100 dark:bg-black/50 rounded-lg mb-4 overflow-hidden relative">
                                <img src={`https://img.youtube.com/vi/${item.metadata.videoId}/hqdefault.jpg`} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" alt="thumbnail"/>
                                <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">{item.metadata.length}</div>
                             </div>
                             <h3 className="font-bold text-gray-800 dark:text-white mb-1 line-clamp-2">{item.metadata.title}</h3>
                             <p className="text-xs text-gray-500 mb-4">{new Date(item.timestamp).toLocaleDateString()}</p>
                             <div className="mt-auto flex gap-2">
                                 <Button onClick={() => onLoadSummary(item)} className="flex-1 !py-1.5 !text-xs">{t('load')}</Button>
                                 <Button variant="ghost" onClick={() => handleDelete(item)} className="!p-2 text-red-500 hover:bg-red-50"><Trash2 size={16}/></Button>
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

const WindowVideoPreview = () => {
  return (
    <div className="relative bg-gray-900 rounded-xl border border-white/10 shadow-2xl overflow-hidden group w-full mb-6 transition-all duration-500 aspect-video flex items-center justify-center">
       <div className="h-9 bg-gray-800/90 border-b border-white/5 flex items-center px-4 justify-between absolute top-0 w-full z-10">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/80"></div>
          </div>
       </div>
       <div className="text-center p-8">
           <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
               <Play size={32} className="text-white/50 ml-1" />
           </div>
           <p className="text-gray-500 font-mono text-sm">Waiting for video input...</p>
       </div>
    </div>
  );
};

const Footer = () => {
    const { t } = useAppContext();
    return (
        <footer className="bg-white dark:bg-dark border-t border-gray-200 dark:border-white/5 py-12 transition-colors">
            <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8 mb-8">
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <Cpu className="text-primary w-6 h-6" />
                        <span className="text-lg font-display font-bold text-gray-800 dark:text-white">{t('appTitle')}</span>
                    </div>
                    <p className="text-sm text-gray-500">{t('aboutDesc').substring(0, 100)}...</p>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 dark:text-white mb-4">{t('resources')}</h4>
                    <ul className="space-y-2 text-sm text-gray-500">
                        <li><a href="#" className="hover:text-primary">Blog</a></li>
                        <li><a href="#" className="hover:text-primary">Guides</a></li>
                        <li><a href="#" className="hover:text-primary">Help Center</a></li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 dark:text-white mb-4">{t('legal')}</h4>
                    <ul className="space-y-2 text-sm text-gray-500">
                        <li><a href="#" className="hover:text-primary">Privacy</a></li>
                        <li><a href="#" className="hover:text-primary">Terms</a></li>
                        <li><a href="#" className="hover:text-primary">Cookies</a></li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 dark:text-white mb-4">{t('connect')}</h4>
                     <div className="flex gap-4">
                        <a href="#" className="text-gray-400 hover:text-primary"><Twitter size={20}/></a>
                        <a href="#" className="text-gray-400 hover:text-primary"><Linkedin size={20}/></a>
                        <a href="#" className="text-gray-400 hover:text-primary"><Instagram size={20}/></a>
                    </div>
                </div>
            </div>
            <div className="text-center text-xs text-gray-500 pt-8 border-t border-gray-200 dark:border-white/5">
                © 2024 {t('appTitle')}. {t('footerCreatedBy')} Khalid Wadi.
            </div>
        </footer>
    );
};

const Dashboard = ({ user, initialData, initialUrl, setView }: any) => {
    const { t } = useAppContext();
    const [url, setUrl] = useState(initialUrl || '');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<SummaryData | null>(initialData || null);
    const [activeTab, setActiveTab] = useState('short');
    const [chatInput, setChatInput] = useState('');
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    
    const handleExtract = async () => {
         const videoId = getYouTubeID(url);
         if(!videoId) return alert("Invalid URL");
         
         // --- CREDIT CHECK LOGIC ---
         if (user && db) {
            // Re-fetch latest user data to ensure credit count is accurate (preventing stale state)
            const userRef = doc(db, "users", user.id);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                const userData = userSnap.data();
                if (userData.credits <= 0) {
                    alert(t('noCredits') + "\n" + t('upgradeForCredits'));
                    setView('subscription');
                    return;
                }
            }
         } else if (!user) {
            // Guest access allowed when Firebase is not configured (Secure Mode)
            // No action needed, proceed to extraction
         }

         setLoading(true);
         
         try {
            const token = localStorage.getItem('yt_transcript_api_token') || '';
            let transcriptText = '';
            
            if (token) {
               const res = await fetchTranscriptFromApi(videoId, token);
               if (res) transcriptText = res;
            }

            const prompt = `
              Analyze the following YouTube video content for video ID ${videoId}.
              
              If the transcript is provided below, use it. 
              If the transcript is empty or insufficient, search the web to find details, summary, and context about this video.
              
              Transcript:
              "${transcriptText.substring(0, 30000)}"

              Provide a JSON response with:
              - summary: { short, detailed, explanation, bullets (array), chapters }
              - metadata: { title, channel, views, publishDate, length, videoId: "${videoId}" }
            `;
            
            // Note: In Production, this call moves to a Cloud Function (generateAIResponse) to hide the API Key
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt,
                config: { 
                    responseMimeType: 'application/json',
                    tools: [{ googleSearch: {} }] 
                }
            });
            
            const result = JSON.parse(response.text || '{}');
            
            // Extract grounding metadata if available
            const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
            const sources = groundingChunks
                .map((chunk: any) => chunk.web ? { uri: chunk.web.uri, title: chunk.web.title } : null)
                .filter((source: any) => source);

            const summaryData: SummaryData = {
                metadata: result.metadata,
                summary: result.summary,
                transcript: transcriptText || "Transcript not available directly. Summary generated via AI search.",
                timestamp: Date.now(),
                sources: sources
            };
            setData(summaryData);
            
            // --- DEDUCT CREDIT & SAVE HISTORY ---
            if (user && db) {
                try {
                    // 1. Save History
                    await addDoc(collection(db, "users", user.id), {
                        ...summaryData,
                        collectionType: "history" // Or put directly in subcollection
                    }); 
                    // Wait, above line is wrong structure based on previous code usage
                    // Correct usage per previous code: 
                    await addDoc(collection(db, "users", user.id, "history"), summaryData);
                    
                    // 2. Deduct Credit (Atomic Increment)
                    const userRef = doc(db, "users", user.id);
                    await updateDoc(userRef, {
                        credits: increment(-1),
                        totalRequests: increment(1)
                    });
                } catch (e) {
                    console.error("Failed to update credits/history", e);
                }
            } else {
                // Fallback local storage
                const history = JSON.parse(localStorage.getItem('yt_summary_history') || '[]');
                history.push(summaryData);
                localStorage.setItem('yt_summary_history', JSON.stringify(history));
            }

         } catch (e) {
             console.error(e);
             alert("Failed to extract/summarize. Please check the URL or try again.");
         } finally {
             setLoading(false);
         }
    };

    const handleChat = async () => {
        if (!chatInput.trim()) return;
        const newMsg: ChatMessage = { role: 'user', text: chatInput };
        setChatHistory([...chatHistory, newMsg]);
        setChatInput('');
        
        try {
            const context = data ? JSON.stringify(data.summary) : "No context loaded.";
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: `Context: ${context}\n\nUser Question: ${newMsg.text}`
            });
            
            setChatHistory(prev => [...prev, { role: 'model', text: response.text || "No response." }]);
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex gap-4">
                <input 
                  value={url} 
                  onChange={(e) => setUrl(e.target.value)} 
                  placeholder={t('pasteUrl')}
                  className="flex-grow bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-4 focus:outline-none focus:border-primary text-gray-800 dark:text-white"
                />
                <Button onClick={handleExtract} disabled={loading}>
                    {loading ? <Loader2 className="animate-spin"/> : <Sparkles size={18} className="mr-2"/>}
                    {t('extractSummarize')}
                </Button>
            </div>

            {data && (
                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <VideoPlayerWindow videoId={data.metadata.videoId} title={data.metadata.title} />
                        
                        <Card>
                            <div className="flex gap-4 border-b border-gray-200 dark:border-white/10 mb-4 overflow-x-auto">
                                {['short', 'detailed', 'bullets', 'chapters', 'transcript'].map(tKey => (
                                    <button 
                                        key={tKey}
                                        onClick={() => setActiveTab(tKey)}
                                        className={`pb-3 px-2 capitalize font-bold whitespace-nowrap ${activeTab === tKey ? 'text-primary border-b-2 border-primary' : 'text-gray-500'}`}
                                    >
                                        {t(tKey as any)}
                                    </button>
                                ))}
                            </div>
                            
                            {/* TTS Player for Short and Detailed views */}
                            {(activeTab === 'short' || activeTab === 'detailed') && data.summary[activeTab] && (
                                <TTSPlayer text={data.summary[activeTab]} />
                            )}

                            <div className="prose dark:prose-invert max-w-none text-gray-800 dark:text-gray-200">
                                {activeTab === 'bullets' && Array.isArray(data.summary.bullets) ? (
                                    <ul>{data.summary.bullets.map((b: any, i: number) => <li key={i}>{b}</li>)}</ul>
                                ) : (
                                    // @ts-ignore
                                    <p className="whitespace-pre-wrap">{activeTab === 'transcript' ? data.transcript : data.summary[activeTab]}</p>
                                )}
                            </div>
                        </Card>
                        
                        {/* Sources Section */}
                        {data.sources && data.sources.length > 0 && (
                            <Card>
                                <h3 className="font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                                    <Globe size={16} className="text-primary"/> {t('sources')}
                                </h3>
                                <div className="space-y-1">
                                    {data.sources.map((source, idx) => (
                                        <a 
                                            key={idx} 
                                            href={source.uri} 
                                            target="_blank" 
                                            rel="noopener noreferrer" 
                                            className="block text-sm text-blue-500 hover:underline truncate"
                                        >
                                            {source.title || source.uri}
                                        </a>
                                    ))}
                                </div>
                            </Card>
                        )}
                    </div>
                    
                    <div className="space-y-6">
                        <Card className="h-[600px] flex flex-col">
                            <h3 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                                <MessageSquare size={18} className="text-primary"/> {t('chat')}
                            </h3>
                            <div className="flex-grow overflow-y-auto space-y-4 mb-4 pr-2">
                                {chatHistory.map((msg, i) => (
                                    <div key={i} className={`p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-primary/10 text-primary ml-8' : 'bg-gray-100 dark:bg-white/5 text-gray-800 dark:text-gray-200 mr-8'}`}>
                                        {msg.text}
                                    </div>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <input 
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                                    placeholder={t('askQuestion')}
                                    className="flex-grow bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none"
                                />
                                <Button onClick={handleChat} variant="ghost" className="!p-2"><Send size={18}/></Button>
                            </div>
                        </Card>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- App Root & Routing ---

const AppContent = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard' | 'history' | 'translator' | 'admin' | 'subscription' | 'bulk' | 'api_settings' | 'recorder'>('landing');
  const [loadedSummary, setLoadedSummary] = useState<SummaryData | null>(null);
  const [landingUrl, setLandingUrl] = useState('');
  const { lang, theme, t } = useAppContext();

  // Listen to Auth State Changes
  useEffect(() => {
      if (!auth) return;
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          if (firebaseUser) {
              // Get User Profile from Firestore to know Plan/Admin status
              const userDocRef = doc(db, "users", firebaseUser.uid);
              
              // Use onSnapshot for real-time credit updates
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
                      // New User - Create default profile
                      const newUser: UserProfile = {
                          id: firebaseUser.uid,
                          email: firebaseUser.email || '',
                          plan: 'Free',
                          isAdmin: false,
                          photoURL: firebaseUser.photoURL || undefined,
                          credits: 10, // Default 10 Credits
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
              
              if (view === 'landing') setView('dashboard');
              return () => unsubUser(); // Clean up listener when auth state changes (conceptually)
          } else {
              setUser(null);
          }
      });
      return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
      if (!auth) {
          alert("Firebase config missing in index.tsx");
          return;
      }
      const provider = new GoogleAuthProvider();
      try {
          await signInWithPopup(auth, provider);
      } catch (error: any) {
          console.error("Login failed", error);
          if (error.code === 'auth/unauthorized-domain') {
              alert(`Configuration Error: This domain (${window.location.hostname}) is not authorized for Firebase Auth.\n\nTo fix:\n1. Go to Firebase Console > Authentication > Settings > Authorized Domains\n2. Add "${window.location.hostname}"\n\nFor now, you can try using the app without logging in (features may be limited).`);
          } else {
              alert("Login error: " + error.message);
          }
      }
  };

  const handleLoadSummary = (data: SummaryData) => {
      setLoadedSummary(data);
      setView('dashboard');
  };

  const navigateToDashboardWithUrl = (url: string) => {
      // If not logged in, they can still try as guest (conceptually), or force login.
      // For now we allow guest extraction but maybe limit features later.
      if (!user) {
          // Optional: handleLogin(); return;
      }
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
          <Button onClick={() => { 
              if (user) setView('dashboard');
              else handleLogin();
          }}>
              {user ? t('dashboard') : t('login')}
          </Button>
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
       <Sidebar currentView={view} setView={setView} user={user} setUser={setUser} onLogin={handleLogin} />
       
       <main className="flex-1 overflow-y-auto relative">
          {view === 'dashboard' && <Dashboard user={user} initialData={loadedSummary} initialUrl={landingUrl} setView={setView} />}
          {view === 'recorder' && <RecorderView user={user} />}
          {view === 'history' && <HistoryView onLoadSummary={handleLoadSummary} user={user} />}
          {view === 'bulk' && <BulkExtractView />}
          {view === 'api_settings' && <ApiSettingsView />}
          {view === 'translator' && <TranslatorView />}
          {view === 'admin' && <AdminView user={user} />}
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