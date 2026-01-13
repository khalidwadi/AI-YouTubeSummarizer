import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Crown, Shield, CheckCircle, CreditCard, Lock, Mic, Radio, FileText, 
  Trash2, Loader2, MicOff, History, Key, Layers, Globe, Languages, ArrowRightLeft, Copy,
  Users, Activity, PlusCircle, Database, AlertTriangle, Sparkles, Flame, PlayCircle, ExternalLink,
  Download, Share2, Check
} from 'lucide-react';
import * as Firestore from "firebase/firestore";
const { doc, updateDoc, query, collection, orderBy, onSnapshot, addDoc, deleteDoc, getDoc, increment } = Firestore as any;
import { blobToBase64, db, ai, saveFirebaseConfig, resetFirebaseConfig, getYouTubeID, fetchTranscriptFromApi } from '../services';
import { Button, Card } from './Shared';
import { useAppContext } from '../context';
import { LANGUAGES_LIST } from '../constants';
import { SummaryData, SoundRecord, UserProfile } from '../types';

// --- Subscription View ---
export const SubscriptionView = ({ user, setUser, setView }: any) => {
    const { t } = useAppContext();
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
            await new Promise(resolve => setTimeout(resolve, 1500));
            const planName = priceId === 'price_unlimited_id' ? 'Unlimited' : 'Pro';
            const creditsToAdd = priceId === 'price_unlimited_id' ? 999999 : 1000;
            const isLocalUser = user?.id?.startsWith('local-');

            if (db && !isLocalUser) {
               await updateDoc(doc(db, "users", user.id), {
                   plan: planName,
                   credits: creditsToAdd
               });
               setUser({ ...user, plan: planName, credits: creditsToAdd });
               alert(`Successfully upgraded to ${planName}!`);
               setView('dashboard');
            } else {
                // Local simulation
               setUser({ ...user, plan: planName, credits: creditsToAdd });
               alert(`Successfully upgraded to ${planName}! (Local Mode)`);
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
                <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto mb-8">Unlock the full power of AI summarization with our Pro plan.</p>
                <div className="inline-flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl relative">
                    <button onClick={() => setBillingCycle('monthly')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'monthly' ? 'bg-white dark:bg-white/10 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>{t('billingMonthly')}</button>
                    <button onClick={() => setBillingCycle('yearly')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'yearly' ? 'bg-white dark:bg-white/10 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>{t('billingYearly')}</button>
                </div>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                {plans.map((plan) => (
                    <div key={plan.name} className={`relative rounded-2xl p-8 transition-all duration-300 ${plan.highlight ? 'bg-gradient-to-br from-primary/10 to-accent/10 border-2 border-primary shadow-xl scale-105 z-10' : 'bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10'}`}>
                        {plan.highlight && <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-primary to-accent text-white px-4 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1"><Sparkles size={12}/> {t('mostPopular')}</div>}
                        <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">{plan.name}</h3>
                        <div className="flex items-baseline gap-1 mb-6"><span className="text-4xl font-bold text-gray-900 dark:text-white">${plan.price}</span><span className="text-gray-500">{plan.period}</span></div>
                        <Button onClick={plan.action} disabled={plan.active || processing} variant={plan.highlight ? 'primary' : 'outline'} className="w-full py-4 text-lg">{processing && plan.highlight ? <Loader2 className="animate-spin mr-2"/> : null}{plan.active ? 'Active' : plan.buttonText}</Button>
                    </div>
                ))}
            </div>
        </div>
    );
};

// --- Recorder View ---
export const RecorderView = ({ user }: { user: UserProfile | null }) => {
    const { t } = useAppContext();
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [records, setRecords] = useState<SoundRecord[]>([]);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const saved = localStorage.getItem('yt_sound_records');
            if (saved) setRecords(JSON.parse(saved));
            return;
        }
        const q = query(collection(db, "users", user.id, "records"), orderBy("timestamp", "desc"));
        return onSnapshot(q, (snapshot) => {
            setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SoundRecord)));
        });
    }, [user]);

    const saveRecord = async (text: string) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const updated = [{ id: crypto.randomUUID(), timestamp: Date.now(), text }, ...records];
            setRecords(updated);
            localStorage.setItem('yt_sound_records', JSON.stringify(updated));
            return;
        }
        await addDoc(collection(db, "users", user.id, "records"), { text, timestamp: Date.now() });
    };

    const deleteRecord = async (id: string) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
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
            mediaRecorderRef.current.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
            mediaRecorderRef.current.onstop = async () => {
                setIsTranscribing(true);
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                try {
                    const base64Audio = await blobToBase64(blob);
                    const response = await ai.models.generateContent({
                        model: 'gemini-3-flash-preview',
                        contents: { parts: [{ inlineData: { mimeType: 'audio/webm', data: base64Audio } }, { text: "Transcribe this audio exactly." }] }
                    });
                    if (response.text) saveRecord(response.text);
                } catch (error) { console.error(error); alert("Transcription failed."); } finally { setIsTranscribing(false); stream.getTracks().forEach(t => t.stop()); }
            };
            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (err) { alert("Microphone access required."); }
    };

    const handleCopy = (text: string, id: string) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 2000);
        });
    };

    const handleDownload = (record: SoundRecord) => {
        const element = document.createElement("a");
        const file = new Blob([record.text], {type: 'text/plain'});
        element.href = URL.createObjectURL(file);
        element.download = `transcript_${new Date(record.timestamp).toISOString().slice(0,19).replace(/:/g,'-')}.txt`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    const handleShare = async (record: SoundRecord) => {
        if (navigator.share) {
            try {
                await navigator.share({
                    text: record.text,
                });
            } catch (err) {
                // Share cancelled or failed
            }
        } else {
             handleCopy(record.text, record.id);
             alert("Sharing not supported. Text copied to clipboard.");
        }
    };

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
             <div className="flex items-center gap-3 mb-8"><div className="p-3 bg-red-500/10 rounded-xl text-red-500"><Mic size={32} /></div><div><h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white">{t('recorder')}</h1></div></div>
             <Card className="flex flex-col items-center justify-center py-12 gap-6 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-white/5 dark:to-white/10">
                 {isTranscribing ? <div className="animate-pulse text-primary"><Loader2 size={64} className="animate-spin mb-4"/><p className="text-xl font-bold">{t('transcribing')}</p></div> : <><div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 shadow-xl scale-110' : 'bg-gray-200 dark:bg-gray-700'}`}>{isRecording ? <Mic size={48} className="text-white animate-pulse"/> : <MicOff size={48} className="text-gray-400"/>}</div><Button onClick={isRecording ? () => { if (mediaRecorderRef.current) { mediaRecorderRef.current.stop(); setIsRecording(false); } } : startRecording} variant={isRecording ? "accent" : "primary"} className="w-48 !py-3">{isRecording ? t('stopRecording') : t('startRecording')}</Button></>}
             </Card>
             <div className="grid gap-4">
                <h2 className="text-xl font-bold flex items-center gap-2"><Radio size={20}/> {t('recent')}</h2>
                {records.length === 0 && <p className="text-gray-500 italic text-center py-4">{t('noRecords')}</p>}
                {records.map(record => (
                    <Card key={record.id} className="!p-4 flex flex-col md:flex-row gap-4 group">
                        <div className="p-3 bg-primary/10 rounded-lg text-primary h-fit w-fit">
                            <FileText size={20} />
                        </div>
                        <div className="flex-grow">
                            <div className="text-xs text-gray-400 mb-1">{new Date(record.timestamp).toLocaleString()}</div>
                            <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{record.text}</p>
                        </div>
                        <div className="flex md:flex-col gap-2 border-t md:border-t-0 md:border-l border-gray-100 dark:border-white/5 pt-3 md:pt-0 md:pl-3 justify-end shrink-0">
                             <button 
                                onClick={() => handleCopy(record.text, record.id)} 
                                className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors relative"
                                title="Copy Text"
                             >
                                {copiedId === record.id ? <Check size={16} className="text-green-500"/> : <Copy size={16}/>}
                             </button>
                             <button 
                                onClick={() => handleDownload(record)} 
                                className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                                title="Download Text"
                             >
                                <Download size={16}/>
                             </button>
                             <button 
                                onClick={() => handleShare(record)} 
                                className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                                title="Share"
                             >
                                <Share2 size={16}/>
                             </button>
                             <button 
                                onClick={() => deleteRecord(record.id)} 
                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                title="Delete"
                             >
                                <Trash2 size={16}/>
                             </button>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
};

// --- History View ---
export const HistoryView = ({ onLoadSummary, user }: { onLoadSummary: (data: SummaryData) => void, user: UserProfile | null }) => {
    const { t } = useAppContext();
    const [history, setHistory] = useState<SummaryData[]>([]);

    useEffect(() => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const saved = localStorage.getItem('yt_summary_history');
            if (saved) setHistory(JSON.parse(saved).sort((a: any, b: any) => b.timestamp - a.timestamp));
            return;
        }
        const q = query(collection(db, "users", user.id, "history"), orderBy("timestamp", "desc"));
        return onSnapshot(q, (snapshot) => { setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SummaryData))); });
    }, [user]);

    const handleDelete = async (item: SummaryData) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const newHistory = history.filter(h => h.timestamp !== item.timestamp);
            setHistory(newHistory);
            localStorage.setItem('yt_summary_history', JSON.stringify(newHistory));
            return;
        }
        if (item.id) await deleteDoc(doc(db, "users", user.id, "history", item.id));
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white flex items-center gap-2"><History className="text-primary"/> {t('history')}</h1>
            {history.length === 0 ? <div className="text-center py-20 text-gray-500"><History size={64} className="mx-auto mb-4 opacity-50"/><p>{t('historyEmpty')}</p></div> : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{history.map((item) => <Card key={item.id || item.timestamp} className="flex flex-col h-full"><div className="aspect-video bg-gray-100 dark:bg-black/50 rounded-lg mb-4 overflow-hidden relative"><img src={`https://img.youtube.com/vi/${item.metadata.videoId}/hqdefault.jpg`} className="w-full h-full object-cover opacity-80"/><div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">{item.metadata.length}</div></div><h3 className="font-bold mb-1 line-clamp-2">{item.metadata.title}</h3><p className="text-xs text-gray-500 mb-4">{new Date(item.timestamp).toLocaleDateString()}</p><div className="mt-auto flex gap-2"><Button onClick={() => onLoadSummary(item)} className="flex-1 !py-1.5 !text-xs">{t('load')}</Button><Button variant="ghost" onClick={() => handleDelete(item)} className="!p-2 text-red-500 hover:bg-red-50"><Trash2 size={16}/></Button></div></Card>)}</div>}
        </div>
    );
};

// --- Api Settings View ---
export const ApiSettingsView = () => {
    const { t } = useAppContext();
    const [token, setToken] = useState('');
    
    // Firebase Config State
    const [fbApiKey, setFbApiKey] = useState('');
    const [fbAuthDomain, setFbAuthDomain] = useState('');
    const [fbProjectId, setFbProjectId] = useState('');
    const [fbStorageBucket, setFbStorageBucket] = useState('');
    const [fbMessagingSenderId, setFbMessagingSenderId] = useState('');
    const [fbAppId, setFbAppId] = useState('');

    useEffect(() => { 
        const savedToken = localStorage.getItem('yt_transcript_api_token'); 
        if (savedToken) setToken(savedToken); 
        
        const savedFb = localStorage.getItem('custom_firebase_config');
        if (savedFb) {
            const config = JSON.parse(savedFb);
            setFbApiKey(config.apiKey || '');
            setFbAuthDomain(config.authDomain || '');
            setFbProjectId(config.projectId || '');
            setFbStorageBucket(config.storageBucket || '');
            setFbMessagingSenderId(config.messagingSenderId || '');
            setFbAppId(config.appId || '');
        }
    }, []);

    const handleSaveToken = () => { localStorage.setItem('yt_transcript_api_token', token); alert('YouTube Token Saved!'); };

    const handleSaveFirebase = () => {
        if (!fbApiKey || !fbProjectId) return alert("API Key and Project ID are required minimums.");
        const config = {
            apiKey: fbApiKey,
            authDomain: fbAuthDomain,
            projectId: fbProjectId,
            storageBucket: fbStorageBucket,
            messagingSenderId: fbMessagingSenderId,
            appId: fbAppId
        };
        saveFirebaseConfig(config);
    };

    const handleResetFirebase = () => {
        if(confirm("Reset Firebase config to defaults?")) {
            resetFirebaseConfig();
        }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto space-y-8">
            <h1 className="text-3xl font-display font-bold flex items-center gap-2"><Key className="text-accent"/> {t('apiSettings')}</h1>
            
            <div className="grid md:grid-cols-2 gap-6">
                <Card>
                    <h3 className="font-bold mb-4 flex items-center gap-2"><Globe size={18} className="text-red-500"/> External API Tokens</h3>
                    <div className="mb-4">
                        <label className="block text-xs font-bold mb-2 uppercase text-gray-500">YouTube Transcript API Token</label>
                        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-3 text-sm" placeholder="Enter token..." />
                    </div>
                    <Button onClick={handleSaveToken} className="w-full">{t('saveHistory')}</Button>
                </Card>

                <Card>
                    <h3 className="font-bold mb-4 flex items-center gap-2"><Flame size={18} className="text-orange-500"/> Firebase Configuration</h3>
                    <div className="space-y-3 mb-6">
                        <div>
                            <label className="block text-[10px] font-bold mb-1 uppercase text-gray-500">API Key</label>
                            <input type="text" value={fbApiKey} onChange={(e) => setFbApiKey(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-xs" placeholder="AIza..." />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold mb-1 uppercase text-gray-500">Project ID</label>
                            <input type="text" value={fbProjectId} onChange={(e) => setFbProjectId(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-xs" placeholder="my-project-id" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                             <div>
                                <label className="block text-[10px] font-bold mb-1 uppercase text-gray-500">Auth Domain</label>
                                <input type="text" value={fbAuthDomain} onChange={(e) => setFbAuthDomain(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-xs" placeholder="project.firebaseapp.com" />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold mb-1 uppercase text-gray-500">Storage Bucket</label>
                                <input type="text" value={fbStorageBucket} onChange={(e) => setFbStorageBucket(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-xs" placeholder="project.appspot.com" />
                            </div>
                        </div>
                         <div className="grid grid-cols-2 gap-2">
                             <div>
                                <label className="block text-[10px] font-bold mb-1 uppercase text-gray-500">Sender ID</label>
                                <input type="text" value={fbMessagingSenderId} onChange={(e) => setFbMessagingSenderId(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-xs" />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold mb-1 uppercase text-gray-500">App ID</label>
                                <input type="text" value={fbAppId} onChange={(e) => setFbAppId(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-xs" />
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={handleSaveFirebase} className="flex-grow !py-2">Save & Reload</Button>
                        <Button onClick={handleResetFirebase} variant="outline" className="!py-2 border-red-500/20 text-red-500 hover:bg-red-500/10"><Trash2 size={16}/></Button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

// --- Bulk Extract View ---
export const BulkExtractView = ({ user }: { user: UserProfile | null }) => {
    const { t } = useAppContext();
    const [inputText, setInputText] = useState('');
    const [queue, setQueue] = useState<Array<{
        id: string;
        url: string;
        status: 'idle' | 'processing' | 'completed' | 'error';
        title?: string;
        summary?: string;
        error?: string;
    }>>([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const extractVideoIds = (text: string) => {
        const regExp = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/g;
        const matches = [...text.matchAll(regExp)];
        return [...new Set(matches.map(m => m[1]))];
    };

    const handleAnalyze = async () => {
        if (!inputText.trim()) return;
        setIsAnalyzing(true);
        setQueue([]);

        // Experimental: Playlist AI Extraction
        if (inputText.includes('list=')) {
             try {
                 const prompt = `Extract all individual video URLs from this playlist URL: "${inputText}". 
                 Return ONLY a JSON array of strings, e.g. ["https://www.youtube.com/watch?v=...", ...]. 
                 Do not include any other text.`;
                 
                 const response = await ai.models.generateContent({
                     model: 'gemini-3-flash-preview',
                     contents: prompt,
                     config: { 
                         responseMimeType: 'application/json',
                         tools: [{googleSearch: {}}] 
                     }
                 });
                 
                 const urls = JSON.parse(response.text || '[]');
                 if (Array.isArray(urls) && urls.length > 0) {
                     const newQueue = urls.map((u: string) => {
                         const id = getYouTubeID(u);
                         return id ? { id, url: u, status: 'idle' as const } : null;
                     }).filter(Boolean);
                     setQueue(newQueue as any);
                     setIsAnalyzing(false);
                     return;
                 }
             } catch (e) {
                 console.warn("AI Playlist extraction failed, falling back to regex", e);
             }
        }

        // Fallback to Regex
        const ids = extractVideoIds(inputText);
        if (ids.length > 0) {
            setQueue(ids.map(id => ({ id, url: `https://youtube.com/watch?v=${id}`, status: 'idle' })));
        } else {
            alert("No valid YouTube URLs found.");
        }
        setIsAnalyzing(false);
    };

    const processItem = async (index: number) => {
        const item = queue[index];
        if (!item) return;

        // Check Credits
        if (user && user.credits <= 0) {
             setQueue(prev => {
                const updated = [...prev];
                updated[index] = { ...item, status: 'error', error: "Out of credits" };
                return updated;
             });
             return;
        }

        setQueue(prev => {
            const updated = [...prev];
            updated[index] = { ...item, status: 'processing' };
            return updated;
        });

        try {
            const token = localStorage.getItem('yt_transcript_api_token') || '';
            let transcriptText = '';
            
            if (token) {
               const res = await fetchTranscriptFromApi(item.id, token);
               if (res) transcriptText = res;
            }

            const prompt = `
              Analyze video ID ${item.id}.
              Transcript: "${transcriptText.substring(0, 15000)}"
              If transcript is empty, use Google Search.
              Provide JSON:
              - summary: { short, detailed, explanation, bullets (array), chapters }
              - metadata: { title, channel, views, publishDate, length, videoId: "${item.id}" }
            `;
            
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt,
                config: { 
                    responseMimeType: 'application/json',
                    tools: [{ googleSearch: {} }] 
                }
            });
            
            const result = JSON.parse(response.text || '{}');
            const summaryData: SummaryData = {
                metadata: result.metadata,
                summary: result.summary,
                transcript: transcriptText || "Generated via AI.",
                timestamp: Date.now()
            };

            const isLocalUser = user?.id?.startsWith('local-');

            // Save & Deduct
            if (user && db && !isLocalUser) {
                 await addDoc(collection(db, "users", user.id, "history"), summaryData);
                 const userRef = doc(db, "users", user.id);
                 await updateDoc(userRef, { credits: increment(-1), totalRequests: increment(1) });
            } else {
                 const history = JSON.parse(localStorage.getItem('yt_summary_history') || '[]');
                 history.push(summaryData);
                 localStorage.setItem('yt_summary_history', JSON.stringify(history));
                 user.credits = Math.max(0, user.credits - 1);
            }

            setQueue(prev => {
                const updated = [...prev];
                updated[index] = { ...item, status: 'completed', title: result.metadata.title };
                return updated;
            });

        } catch (e) {
            console.error(e);
            setQueue(prev => {
                const updated = [...prev];
                updated[index] = { ...item, status: 'error', error: "Failed" };
                return updated;
            });
        }
    };

    const handleProcessAll = async () => {
        setIsProcessing(true);
        // Sequential processing to avoid rate limits and better UX control
        for (let i = 0; i < queue.length; i++) {
            if (queue[i].status === 'idle') {
                await processItem(i);
                // Small delay between requests
                await new Promise(r => setTimeout(r, 1000));
            }
        }
        setIsProcessing(false);
    };

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            <h1 className="text-3xl font-display font-bold flex items-center gap-2"><Layers className="text-primary"/> {t('bulkExtract')}</h1>
            
            <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-1 space-y-4">
                    <Card className="!p-4 bg-primary/5 border-primary/20">
                        <h3 className="font-bold text-sm mb-2 text-primary">Instructions</h3>
                        <p className="text-xs text-gray-500 leading-relaxed mb-2">
                            Paste a list of YouTube URLs or a single Playlist URL. 
                            We'll try to extract all videos and summarize them for you.
                        </p>
                        <div className="text-xs font-mono bg-white dark:bg-black/20 p-2 rounded border border-gray-200 dark:border-white/10">
                            https://youtube.com/watch?v=...<br/>
                            https://youtu.be/...<br/>
                            https://youtube.com/playlist?list=...
                        </div>
                    </Card>

                    <Card>
                        <label className="block text-sm font-bold mb-2">Input URLs</label>
                        <textarea 
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            className="w-full h-40 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-3 text-xs font-mono focus:ring-1 focus:ring-primary outline-none resize-none"
                            placeholder="Paste links here..."
                        />
                        <Button 
                            onClick={handleAnalyze} 
                            disabled={isAnalyzing || !inputText} 
                            className="w-full mt-4"
                        >
                            {isAnalyzing ? <Loader2 className="animate-spin mr-2"/> : <Sparkles size={16} className="mr-2"/>}
                            Analyze Content
                        </Button>
                    </Card>

                    {queue.length > 0 && (
                         <div className="bg-white dark:bg-dark-card border border-gray-200 dark:border-white/5 rounded-xl p-4 sticky top-4">
                             <div className="flex justify-between items-center mb-4">
                                 <span className="font-bold text-sm">Queue ({queue.length})</span>
                                 <Button 
                                    onClick={handleProcessAll} 
                                    disabled={isProcessing} 
                                    variant="accent" 
                                    className="!py-1.5 !text-xs"
                                 >
                                    {isProcessing ? <Loader2 className="animate-spin w-3 h-3 mr-1"/> : <PlayCircle size={14} className="mr-1"/>}
                                    Process All
                                 </Button>
                             </div>
                             <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                                 <div className="flex justify-between text-xs text-gray-500">
                                     <span>Idle</span>
                                     <span>{queue.filter(i => i.status === 'idle').length}</span>
                                 </div>
                                 <div className="flex justify-between text-xs text-blue-500">
                                     <span>Processing</span>
                                     <span>{queue.filter(i => i.status === 'processing').length}</span>
                                 </div>
                                 <div className="flex justify-between text-xs text-green-500">
                                     <span>Completed</span>
                                     <span>{queue.filter(i => i.status === 'completed').length}</span>
                                 </div>
                             </div>
                         </div>
                    )}
                </div>

                <div className="md:col-span-2">
                    {queue.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 dark:border-white/10 rounded-xl min-h-[400px]">
                            <Layers size={48} className="mb-4 opacity-50"/>
                            <p>Queue is empty</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {queue.map((item, idx) => (
                                <div key={idx} className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/5 p-3 rounded-lg flex items-center gap-3 transition-all hover:border-primary/30">
                                    <div className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-white/10">
                                        {item.status === 'idle' && <div className="w-2 h-2 bg-gray-400 rounded-full" />}
                                        {item.status === 'processing' && <Loader2 className="animate-spin text-blue-500" size={16} />}
                                        {item.status === 'completed' && <CheckCircle className="text-green-500" size={16} />}
                                        {item.status === 'error' && <AlertTriangle className="text-red-500" size={16} />}
                                    </div>
                                    <div className="flex-grow min-w-0">
                                        <div className="text-xs font-mono text-gray-400 truncate">{item.id}</div>
                                        <div className="text-sm font-bold text-gray-800 dark:text-white truncate">
                                            {item.title || item.url}
                                        </div>
                                        {item.error && <div className="text-xs text-red-500">{item.error}</div>}
                                    </div>
                                    <div className="shrink-0">
                                         <a 
                                            href={item.url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="p-2 text-gray-400 hover:text-primary block"
                                         >
                                             <ExternalLink size={16}/>
                                         </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- Translator View ---
export const TranslatorView = () => {
  const { t } = useAppContext();
  const [sourceText, setSourceText] = useState('');
  const [targetLang, setTargetLang] = useState('English');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    setLoading(true);
    setOutput('');
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Translate to ${targetLang}. Output JSON: { "translation": "text" }. Source: "${sourceText}"`,
        config: { responseMimeType: 'application/json' }
      });
      setOutput(JSON.parse(response.text || '{}').translation);
    } catch (e) { setOutput("Translation failed."); } finally { setLoading(false); }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
       <div className="flex items-center gap-3 mb-8"><div className="p-3 bg-accent/20 rounded-xl text-accent"><Globe size={32} /></div><div><h1 className="text-3xl font-display font-bold">{t('translateTitle')}</h1></div></div>
       <div className="grid md:grid-cols-2 gap-6">
          <Card className="flex flex-col h-[500px]"><textarea className="flex-grow w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-4 resize-none" placeholder={t('pasteUrl')} value={sourceText} onChange={(e) => setSourceText(e.target.value)} /></Card>
          <Card className="flex flex-col h-[500px]"><div className="flex justify-between mb-2"><select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded px-3 py-1">{LANGUAGES_LIST.map(l => <option key={l} value={l}>{l}</option>)}</select></div><div className="flex-grow w-full bg-primary/5 border border-primary/10 rounded-lg p-4 overflow-y-auto">{loading ? <div className="flex items-center justify-center animate-pulse"><Languages className="mr-2"/> {t('translating')}</div> : output}</div><div className="mt-4 flex justify-end gap-2"><Button onClick={() => navigator.clipboard.writeText(output)} variant="ghost"><Copy size={16} /></Button><Button onClick={handleTranslate} disabled={loading}>{t('translateAction')} <ArrowRightLeft size={16} className="ml-2"/></Button></div></Card>
       </div>
    </div>
  );
};

// --- Admin View ---
export const AdminView = ({ user }: { user: UserProfile }) => {
  const { t } = useAppContext();
  const stats = [{ label: t('totalUsers'), value: '1,245', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' }, { label: t('totalSummaries'), value: '45.2K', icon: FileText, color: 'text-purple-500', bg: 'bg-purple-500/10' }];
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
       <div className="flex flex-col md:flex-row justify-between gap-4"><div><h1 className="text-3xl font-display font-bold">{t('adminDashboard')}</h1></div></div>
       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{stats.map((stat, idx) => <Card key={idx} className="flex items-center gap-4 !p-4"><div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}><stat.icon size={24} /></div><div><div className="text-2xl font-bold font-display">{stat.value}</div><div className="text-xs text-gray-500">{stat.label}</div></div></Card>)}</div>
       <div className="grid lg:grid-cols-3 gap-6"><Card className="lg:col-span-2 !p-0"><div className="p-4 border-b flex justify-between"><h3 className="font-bold flex items-center gap-2"><Users size={18}/> {t('recentUsers')}</h3></div><div className="p-4">User Table Placeholder</div></Card><div className="flex flex-col gap-6"><Card><h3 className="font-bold mb-4">{t('quickActions')}</h3><Button variant="outline" className="w-full !justify-start mb-2"><PlusCircle size={16} className="mr-2"/> {t('createUser')}</Button><Button variant="outline" className="w-full !justify-start"><Database size={16} className="mr-2"/> {t('backupData')}</Button></Card></div></div>
    </div>
  );
};