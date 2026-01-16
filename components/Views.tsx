import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Crown, Shield, CheckCircle, CreditCard, Lock, Mic, Radio, FileText, 
  Trash2, Loader2, MicOff, History, Key, Layers, Globe, Languages, ArrowRightLeft, Copy,
  Users, Activity, PlusCircle, Database, AlertTriangle, Sparkles, Flame, PlayCircle, ExternalLink,
  Download, Share2, Check, X, Calendar, Volume2, StopCircle, Play, RotateCcw, Clock,
  Search, Edit3, Save, Power, Megaphone, DollarSign, BarChart3, Tv
} from 'lucide-react';
import { Modality } from "@google/genai";
import { doc, updateDoc, query, collection, orderBy, onSnapshot, addDoc, deleteDoc, getDoc, increment, setDoc, getDocs, where } from "firebase/firestore";
import { blobToBase64, db, ai, saveFirebaseConfig, resetFirebaseConfig, getYouTubeID, fetchTranscriptFromApi, decodeBase64, pcmToAudioBuffer, createWavBlob, handleGeminiError, fetchChannelVideos } from '../services';
import { Button, Card } from './Shared';
import { useAppContext } from '../context';
import { LANGUAGES_LIST, VOICE_OPTIONS } from '../constants';
import { SummaryData, SoundRecord, UserProfile, TTSData } from '../types';

// --- Text To Speech View ---
export const TextToSpeechView = ({ user }: { user: UserProfile | null }) => {
    const { t } = useAppContext();
    const [text, setText] = useState('');
    const [selectedLang, setSelectedLang] = useState('Auto-Detect');
    const [selectedVoice, setSelectedVoice] = useState('Kore');
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
    const [history, setHistory] = useState<TTSData[]>([]);
    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

    // Cleanup audio on unmount
    useEffect(() => {
        return () => {
            if (sourceNodeRef.current) sourceNodeRef.current.stop();
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, []);

    // Fetch History
    useEffect(() => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const saved = localStorage.getItem('tts_history');
            if (saved) setHistory(JSON.parse(saved).sort((a: any, b: any) => b.timestamp - a.timestamp));
            return;
        }
        const q = query(collection(db, "users", user.id, "tts_history"), orderBy("timestamp", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TTSData)));
        }, (error) => {
            console.warn("TTS history sync error (permissions):", error);
            const saved = localStorage.getItem('tts_history');
            if (saved) setHistory(JSON.parse(saved).sort((a: any, b: any) => b.timestamp - a.timestamp));
        });
        return () => unsubscribe();
    }, [user]);

    const addToHistory = async (text: string, voice: string, lang: string) => {
        const newItem: TTSData = {
            id: crypto.randomUUID(),
            text,
            voice,
            language: lang,
            timestamp: Date.now()
        };
        
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const updated = [newItem, ...history];
            setHistory(updated);
            localStorage.setItem('tts_history', JSON.stringify(updated));
            return;
        }
        
        // Remove ID from object before sending to Firestore as doc ID is separate
        const { id, ...data } = newItem;
        try {
            await addDoc(collection(db, "users", user.id, "tts_history"), data);
        } catch (e) {
            // Fallback to local
            const updated = [newItem, ...history];
            setHistory(updated);
            localStorage.setItem('tts_history', JSON.stringify(updated));
        }
    };

    const deleteHistoryItem = async (itemId: string) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const updated = history.filter(h => h.id !== itemId);
            setHistory(updated);
            localStorage.setItem('tts_history', JSON.stringify(updated));
            return;
        }
        try {
            await deleteDoc(doc(db, "users", user.id, "tts_history", itemId));
        } catch (e) {
            const updated = history.filter(h => h.id !== itemId);
            setHistory(updated);
        }
    };

    const handleLoadHistory = (item: TTSData) => {
        setText(item.text);
        setSelectedVoice(item.voice);
        setSelectedLang(item.language);
        // Reset audio state when loading old text
        setAudioBuffer(null);
        setIsPlaying(false);
        if (sourceNodeRef.current) sourceNodeRef.current.stop();
        
        // Fix scrolling: target the main scrollable container
        const mainContainer = document.querySelector('main');
        if (mainContainer) {
            mainContainer.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
             window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleNewProject = () => {
        setText('');
        setAudioBuffer(null);
        setIsPlaying(false);
        if (sourceNodeRef.current) sourceNodeRef.current.stop();
    };

    const handleGenerateAudio = async () => {
        if (!text.trim()) return;
        
        // Reset previous audio
        if (sourceNodeRef.current) sourceNodeRef.current.stop();
        setAudioBuffer(null);
        setIsPlaying(false);
        setIsLoading(true);

        try {
            // If specific language is selected (not auto), explicitly prompt for it
            const prompt = selectedLang === 'Auto-Detect' 
                ? text 
                : `Say the following text in ${selectedLang} language: "${text}"`;

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash-preview-tts",
                contents: [{ parts: [{ text: prompt }] }],
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: selectedVoice },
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

            // Add to history on success
            addToHistory(text, selectedVoice, selectedLang);

        } catch (e) {
            const msg = handleGeminiError(e);
            alert(msg);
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

    const stopPlayback = () => {
        if (sourceNodeRef.current) {
            sourceNodeRef.current.stop();
            setIsPlaying(false);
        }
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
        a.download = `tts_audio_${Date.now()}.wav`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-500">
                        <Volume2 size={32} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white">{t('ttsTitle')}</h1>
                    </div>
                </div>
                <Button onClick={handleNewProject} variant="outline" className="!py-2">
                    <RotateCcw size={16} className="mr-2" /> New Project
                </Button>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
                {/* Controls */}
                <Card className="md:col-span-1 space-y-6 h-fit">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">{t('language')}</label>
                        <select 
                            value={selectedLang} 
                            onChange={(e) => setSelectedLang(e.target.value)}
                            className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-3 text-sm focus:outline-none focus:border-primary"
                        >
                            <option value="Auto-Detect">{t('autoDetect')}</option>
                            {LANGUAGES_LIST.map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">{t('voice')}</label>
                        <div className="space-y-2">
                            {VOICE_OPTIONS.map(v => (
                                <button
                                    key={v.id}
                                    onClick={() => setSelectedVoice(v.id)}
                                    className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${selectedVoice === v.id ? 'bg-primary/10 border-primary text-primary' : 'bg-gray-50 dark:bg-white/5 border-transparent hover:bg-gray-100 dark:hover:bg-white/10'}`}
                                >
                                    <span className="text-sm font-medium">{v.label}</span>
                                    {selectedVoice === v.id && <CheckCircle size={16}/>}
                                </button>
                            ))}
                        </div>
                    </div>

                    <Button onClick={handleGenerateAudio} disabled={isLoading || !text} className="w-full py-3">
                        {isLoading ? <Loader2 className="animate-spin"/> : <Sparkles size={18} className="mr-2"/>}
                        {t('generateAudio')}
                    </Button>
                </Card>

                {/* Input & Player */}
                <Card className="md:col-span-2 flex flex-col min-h-[500px]">
                    <textarea 
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder={t('enterText')}
                        className="flex-grow w-full bg-transparent border-none focus:ring-0 resize-none p-2 text-lg outline-none text-gray-800 dark:text-gray-200 placeholder:text-gray-400"
                    />
                    
                    <div className="border-t border-gray-200 dark:border-white/10 pt-4 mt-4 flex items-center justify-between">
                         <div className="flex items-center gap-4">
                            <button
                                onClick={isPlaying ? stopPlayback : () => { if(audioBuffer) playBuffer(audioBuffer); else handleGenerateAudio(); }}
                                disabled={isLoading || (!audioBuffer && !text)}
                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isPlaying ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30' : 'bg-primary hover:bg-primary-dark text-white shadow-lg shadow-primary/30 disabled:opacity-50 disabled:shadow-none'}`}
                            >
                                {isPlaying ? <StopCircle size={24} fill="currentColor"/> : <Play size={24} fill="currentColor" className="ml-1"/>}
                            </button>
                            {audioBuffer && (
                                <div className="hidden sm:block">
                                    <div className="text-sm font-bold text-gray-800 dark:text-white">Audio Ready</div>
                                    <div className="text-xs text-gray-500">{(audioBuffer.duration).toFixed(1)}s • {selectedVoice}</div>
                                </div>
                            )}
                         </div>

                         {audioBuffer && (
                            <div className="flex gap-2">
                                <Button variant="ghost" onClick={handleDownload} title="Download WAV">
                                    <Download size={20}/>
                                </Button>
                            </div>
                         )}
                    </div>
                </Card>
            </div>
            
            {/* History Section */}
            <div className="mt-8">
                 <h2 className="text-xl font-bold font-display text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                     <Clock size={20} className="text-primary" /> History
                 </h2>
                 {history.length === 0 ? (
                     <div className="text-center py-12 text-gray-500 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-xl">
                         <History size={48} className="mx-auto mb-2 opacity-30" />
                         <p>No generation history yet</p>
                     </div>
                 ) : (
                     <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                         {history.map(item => (
                             <Card key={item.id} className="!p-4 flex flex-col group hover:border-primary/50 transition-colors">
                                 <div className="flex justify-between items-start mb-2">
                                     <div className="flex items-center gap-2">
                                         <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded">{item.voice}</span>
                                         <span className="text-xs text-gray-400">{new Date(item.timestamp).toLocaleDateString()}</span>
                                     </div>
                                     <button 
                                        onClick={(e) => { e.stopPropagation(); deleteHistoryItem(item.id); }}
                                        className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                     >
                                         <Trash2 size={14} />
                                     </button>
                                 </div>
                                 <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-4 flex-grow font-serif">
                                     "{item.text}"
                                 </p>
                                 <Button 
                                    onClick={() => handleLoadHistory(item)} 
                                    variant="ghost" 
                                    className="!py-1.5 !text-xs w-full bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10"
                                 >
                                    Load Project
                                 </Button>
                             </Card>
                         ))}
                     </div>
                 )}
            </div>
        </div>
    );
};

// --- Subscription View ---
export const SubscriptionView = ({ user, setUser, setView }: any) => {
    const { t } = useAppContext();
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [selectedPlan, setSelectedPlan] = useState<any>(null);
    const [paymentMethod, setPaymentMethod] = useState<'card' | 'paypal'>('card');
    const [processing, setProcessing] = useState(false);

    // Form State
    const [cardName, setCardName] = useState('');
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvc, setCvc] = useState('');

    const plans = [
        {
            id: 'free',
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
            id: 'pro',
            name: t('planPro'),
            price: billingCycle === 'monthly' ? 10 : 100,
            credits: 1000,
            period: billingCycle === 'monthly' ? '/mo' : '/yr',
            features: [t('proFeatures').split(',')[0], t('proFeatures').split(',')[1], t('proFeatures').split(',')[2], 'Priority Support', 'API Access'],
            active: user?.plan === 'Pro',
            highlight: true,
            icon: Crown,
            buttonText: 'Upgrade to Pro',
            action: () => initiateCheckout('Pro', 1000)
        },
        {
            id: 'unlimited',
            name: 'Unlimited',
            price: billingCycle === 'monthly' ? 25 : 250,
            credits: 'Unlimited',
            period: billingCycle === 'monthly' ? '/mo' : '/yr',
            features: ['Unlimited Credits', 'Fair usage policy', '24/7 Support', 'Early access to features', 'Commercial License'],
            active: user?.plan === 'Unlimited',
            icon: Shield,
            buttonText: 'Get Unlimited',
            action: () => initiateCheckout('Unlimited', 999999)
        }
    ];

    const initiateCheckout = (planName: string, credits: number | string) => {
        if (!user) return alert("Please login first.");
        const plan = plans.find(p => p.name === planName);
        setSelectedPlan({ ...plan, targetCredits: credits, targetName: planName });
    };

    const handlePayment = async () => {
        if (paymentMethod === 'card') {
            if (!cardNumber || !expiry || !cvc || !cardName) return alert("Please fill in all card details.");
        }

        setProcessing(true);
        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            const planName = selectedPlan.targetName;
            const creditsToAdd = selectedPlan.targetCredits;
            const isLocalUser = user?.id?.startsWith('local-');

            if (db && !isLocalUser) {
               try {
                   await updateDoc(doc(db, "users", user.id), {
                       plan: planName,
                       credits: creditsToAdd
                   });
                   setUser({ ...user, plan: planName, credits: creditsToAdd });
               } catch (e) {
                   // Fallback for permission errors in demo
                   setUser({ ...user, plan: planName, credits: creditsToAdd });
                   alert("Plan updated (Local session only due to permissions)");
                   setSelectedPlan(null);
                   setView('dashboard');
                   return;
               }
            } else {
                // Local simulation
               setUser({ ...user, plan: planName, credits: creditsToAdd });
            }
            
            setSelectedPlan(null);
            alert(`Success! You are now on the ${planName} plan.`);
            setView('dashboard');

        } catch (error) {
            console.error("Payment failed", error);
            alert("Payment failed. Please try again.");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-8 relative">
            <div className="text-center mb-12">
                <h1 className="text-4xl font-display font-bold text-gray-800 dark:text-white mb-4">{t('choosePlan')}</h1>
                <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto mb-8">Unlock the full power of AI summarization with our Pro plan. Start with a 7-day free trial.</p>
                <div className="inline-flex bg-gray-100 dark:bg-white/5 p-1 rounded-xl relative">
                    <button onClick={() => setBillingCycle('monthly')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'monthly' ? 'bg-white dark:bg-white/10 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>{t('billingMonthly')}</button>
                    <button onClick={() => setBillingCycle('yearly')} className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${billingCycle === 'yearly' ? 'bg-white dark:bg-white/10 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>{t('billingYearly')}</button>
                    {billingCycle === 'yearly' && <div className="absolute -right-20 top-1/2 -translate-y-1/2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{t('save20')}</div>}
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                {plans.map((plan) => (
                    <div key={plan.id} className={`relative rounded-2xl p-8 transition-all duration-300 flex flex-col ${plan.highlight ? 'bg-gradient-to-br from-primary/5 to-accent/5 border-2 border-primary shadow-xl scale-105 z-10' : 'bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10'}`}>
                        {plan.highlight && <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-primary to-accent text-white px-4 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1"><Sparkles size={12}/> {t('mostPopular')}</div>}
                        <div className="mb-4">
                             <div className={`p-3 rounded-xl w-fit mb-4 ${plan.highlight ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-white/10 text-gray-500'}`}>
                                 <plan.icon size={24} />
                             </div>
                            <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">{plan.name}</h3>
                            <div className="flex items-baseline gap-1"><span className="text-4xl font-bold text-gray-900 dark:text-white">${plan.price}</span><span className="text-gray-500">{plan.period}</span></div>
                        </div>
                        
                        <ul className="space-y-3 mb-8 flex-grow">
                            {plan.features.map((f, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                                    <CheckCircle size={16} className={`mt-0.5 shrink-0 ${plan.active ? 'text-green-500' : 'text-primary'}`} />
                                    {f}
                                </li>
                            ))}
                        </ul>

                        <Button 
                            onClick={plan.action} 
                            disabled={plan.active} 
                            variant={plan.highlight ? 'primary' : 'outline'} 
                            className="w-full py-3"
                        >
                            {plan.active ? 'Current Plan' : plan.buttonText}
                        </Button>
                    </div>
                ))}
            </div>

            {/* Checkout Modal */}
            {selectedPlan && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <Card className="w-full max-w-2xl !p-0 overflow-hidden shadow-2xl relative">
                        <button 
                            onClick={() => setSelectedPlan(null)}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-800 dark:hover:text-white z-10"
                        >
                            <X size={20} />
                        </button>

                        <div className="grid md:grid-cols-2">
                            {/* Left: Summary */}
                            <div className="bg-gray-50 dark:bg-white/5 p-8 border-r border-gray-200 dark:border-white/5">
                                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                                    <Crown className="text-primary"/> Upgrade Summary
                                </h3>
                                <div className="space-y-4 mb-8">
                                    <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-white/10">
                                        <div>
                                            <div className="font-bold text-lg">{selectedPlan.name} Plan</div>
                                            <div className="text-xs text-gray-500">{billingCycle === 'monthly' ? 'Billed Monthly' : 'Billed Yearly'}</div>
                                        </div>
                                        <div className="font-bold text-xl">${selectedPlan.price}</div>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Subtotal</span>
                                        <span>${selectedPlan.price}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Tax (0%)</span>
                                        <span>$0.00</span>
                                    </div>
                                    <div className="flex justify-between text-lg font-bold pt-4 border-t border-gray-200 dark:border-white/10">
                                        <span>Total</span>
                                        <span>${selectedPlan.price}</span>
                                    </div>
                                </div>
                                <div className="bg-blue-50 dark:bg-blue-500/10 p-4 rounded-lg flex gap-3 text-sm text-blue-700 dark:text-blue-300">
                                    <Shield size={20} className="shrink-0"/>
                                    <p>{t('paymentSecure')}</p>
                                </div>
                            </div>

                            {/* Right: Payment Form */}
                            <div className="p-8">
                                <h3 className="text-xl font-bold mb-6">Payment Method</h3>
                                
                                <div className="flex gap-4 mb-6">
                                    <button 
                                        onClick={() => setPaymentMethod('card')}
                                        className={`flex-1 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 text-sm transition-all ${paymentMethod === 'card' ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                                    >
                                        <CreditCard size={16}/> Card
                                    </button>
                                    <button 
                                        onClick={() => setPaymentMethod('paypal')}
                                        className={`flex-1 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 text-sm transition-all ${paymentMethod === 'paypal' ? 'border-blue-500 bg-blue-500/5 text-blue-500' : 'border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                                    >
                                        <div className="font-bold italic">PayPal</div>
                                    </button>
                                </div>

                                {paymentMethod === 'card' ? (
                                    <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                                        <div className="space-y-1">
                                            <label className="text-[10px] uppercase font-bold text-gray-500">Name on Card</label>
                                            <input value={cardName} onChange={e => setCardName(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2.5 text-sm outline-none focus:border-primary" placeholder="John Doe"/>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] uppercase font-bold text-gray-500">Card Number</label>
                                            <div className="relative">
                                                <input value={cardNumber} onChange={e => setCardNumber(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2.5 pl-10 text-sm outline-none focus:border-primary" placeholder="0000 0000 0000 0000"/>
                                                <CreditCard size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-[10px] uppercase font-bold text-gray-500">Expiry</label>
                                                <input value={expiry} onChange={e => setExpiry(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2.5 text-sm outline-none focus:border-primary" placeholder="MM/YY"/>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-[10px] uppercase font-bold text-gray-500">CVC</label>
                                                <div className="relative">
                                                    <input value={cvc} onChange={e => setCvc(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2.5 text-sm outline-none focus:border-primary" placeholder="123"/>
                                                    <Lock size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="h-48 flex flex-col items-center justify-center bg-gray-100 dark:bg-black/20 rounded-xl border border-gray-200 dark:border-white/10 animate-in slide-in-from-right-4 duration-300">
                                        <p className="text-sm text-gray-500 mb-4 text-center px-4">You will be redirected to PayPal to complete your purchase securely.</p>
                                        <button className="bg-[#0070BA] text-white px-6 py-2 rounded-full font-bold flex items-center gap-2 hover:bg-[#005ea6] transition-colors">
                                            <span className="italic font-serif">Pay</span>Pal
                                        </button>
                                    </div>
                                )}

                                <Button 
                                    onClick={handlePayment} 
                                    disabled={processing} 
                                    className="w-full mt-6 py-3"
                                >
                                    {processing ? <Loader2 className="animate-spin" /> : `${t('startTrial')} & Pay`}
                                </Button>
                                <p className="text-center text-[10px] text-gray-400 mt-3">
                                    7 days free, then ${selectedPlan.price}/{billingCycle === 'monthly' ? 'mo' : 'yr'}. Cancel anytime.
                                </p>
                            </div>
                        </div>
                    </Card>
                </div>
            )}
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
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SoundRecord)));
        }, (error) => {
            console.warn("Recorder history sync error (permissions):", error);
            const saved = localStorage.getItem('yt_sound_records');
            if (saved) setRecords(JSON.parse(saved));
        });
        return () => unsubscribe();
    }, [user]);

    const saveRecord = async (text: string) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const updated = [{ id: crypto.randomUUID(), timestamp: Date.now(), text }, ...records];
            setRecords(updated);
            localStorage.setItem('yt_sound_records', JSON.stringify(updated));
            return;
        }
        try {
            await addDoc(collection(db, "users", user.id, "records"), { text, timestamp: Date.now() });
        } catch (e) {
            // Fallback
            const updated = [{ id: crypto.randomUUID(), timestamp: Date.now(), text }, ...records];
            setRecords(updated);
            localStorage.setItem('yt_sound_records', JSON.stringify(updated));
        }
    };

    const deleteRecord = async (id: string) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const updated = records.filter(r => r.id !== id);
            setRecords(updated);
            localStorage.setItem('yt_sound_records', JSON.stringify(updated));
            return;
        }
        try {
            await deleteDoc(doc(db, "users", user.id, "records", id));
        } catch (e) {
            const updated = records.filter(r => r.id !== id);
            setRecords(updated);
        }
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
                } catch (error) { 
                    const msg = handleGeminiError(error);
                    alert("Transcription failed: " + msg); 
                } finally { 
                    setIsTranscribing(false); stream.getTracks().forEach(t => t.stop()); 
                }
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
        const unsubscribe = onSnapshot(q, (snapshot) => { 
            setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SummaryData))); 
        }, (error) => {
            console.warn("History sync error (permissions):", error);
            const saved = localStorage.getItem('yt_summary_history');
            if (saved) setHistory(JSON.parse(saved).sort((a: any, b: any) => b.timestamp - a.timestamp));
        });
        return () => unsubscribe();
    }, [user]);

    const handleDelete = async (item: SummaryData) => {
        const isLocalUser = user?.id?.startsWith('local-');
        if (!user || !db || isLocalUser) {
            const newHistory = history.filter(h => h.timestamp !== item.timestamp);
            setHistory(newHistory);
            localStorage.setItem('yt_summary_history', JSON.stringify(newHistory));
            return;
        }
        try {
             if (item.id) await deleteDoc(doc(db, "users", user.id, "history", item.id));
        } catch(e) {
             const newHistory = history.filter(h => h.timestamp !== item.timestamp);
             setHistory(newHistory);
        }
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
    const [rapidKey, setRapidKey] = useState('');
    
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
        
        const savedRapid = localStorage.getItem('rapid_api_key');
        if (savedRapid) setRapidKey(savedRapid);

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
    const handleSaveRapidKey = () => { localStorage.setItem('rapid_api_key', rapidKey); alert('RapidAPI Key Saved!'); };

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
                <Card className="space-y-6">
                    <h3 className="font-bold mb-4 flex items-center gap-2"><Globe size={18} className="text-red-500"/> External API Tokens</h3>
                    
                    <div>
                        <label className="block text-xs font-bold mb-2 uppercase text-gray-500">YouTube Transcript API Token</label>
                        <div className="flex gap-2">
                             <input type="password" value={token} onChange={(e) => setToken(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-sm" placeholder="Enter token..." />
                             <Button onClick={handleSaveToken} className="!py-1.5 !text-xs !px-4">Save</Button>
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-xs font-bold mb-2 uppercase text-gray-500">RapidAPI Key (Channel Extract)</label>
                         <div className="flex gap-2">
                            <input type="password" value={rapidKey} onChange={(e) => setRapidKey(e.target.value)} className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2 text-sm" placeholder="Enter RapidAPI key..." />
                            <Button onClick={handleSaveRapidKey} className="!py-1.5 !text-xs !px-4">Save</Button>
                        </div>
                    </div>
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

        // 1. RapidAPI Channel Extraction (Regex Check: Starts with UC, length ~24)
        const channelIdMatch = inputText.trim().match(/^UC[\w-]{21,22}$/);
        if (channelIdMatch) {
            try {
                const videos = await fetchChannelVideos(channelIdMatch[0]);
                const newQueue = videos.map((v: any) => {
                    if (v.video) {
                        return {
                            id: v.video.videoId,
                            url: `https://youtube.com/watch?v=${v.video.videoId}`,
                            title: v.video.title,
                            status: 'idle' as const
                        };
                    }
                    return null;
                }).filter(Boolean);
                
                if (newQueue.length > 0) {
                    // @ts-ignore
                    setQueue(newQueue);
                    setIsAnalyzing(false);
                    return;
                } else {
                     alert("No videos found for this channel.");
                }
            } catch (e) {
                alert("Failed to fetch channel videos: " + (e as any).message);
                setIsAnalyzing(false);
                return;
            }
        }

        // 2. Experimental: Playlist AI Extraction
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

        // 3. Fallback to Regex
        const ids = extractVideoIds(inputText);
        if (ids.length > 0) {
            setQueue(ids.map(id => ({ id, url: `https://youtube.com/watch?v=${id}`, status: 'idle' })));
        } else if (!channelIdMatch) { // Only alert if we didn't already try channel match
            alert("No valid YouTube URLs or Channel ID found.");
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
            const errorMsg = handleGeminiError(e);
            setQueue(prev => {
                const updated = [...prev];
                updated[index] = { ...item, status: 'error', error: errorMsg };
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
                            Paste a list of YouTube URLs, a Playlist URL, or a <b>Channel ID</b>.
                            We'll extract videos and summarize them for you.
                        </p>
                        <div className="text-xs font-mono bg-white dark:bg-black/20 p-2 rounded border border-gray-200 dark:border-white/10">
                            https://youtube.com/watch?v=...<br/>
                            UCJ5v_MCY6GNUBTO8-D3XoAg<br/>
                            https://youtube.com/playlist?list=...
                        </div>
                    </Card>

                    <Card>
                        <label className="block text-sm font-bold mb-2">Input</label>
                        <textarea 
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            className="w-full h-40 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-3 text-xs font-mono focus:ring-1 focus:ring-primary outline-none resize-none"
                            placeholder="Paste links or Channel ID here..."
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
    } catch (e) { 
        const msg = handleGeminiError(e);
        setOutput(msg); 
    } finally { setLoading(false); }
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
  const [activeTab, setActiveTab] = useState<'users' | 'settings'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalRequests: 0, proUsers: 0, revenue: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [editingUser, setEditingUser] = useState<any | null>(null);
  
  // Settings State
  const [globalBanner, setGlobalBanner] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const isLocalUser = user?.id?.startsWith('local-');

  useEffect(() => {
     if (!db || isLocalUser) {
         // Mock Data
         setUsers([
             { id: '1', email: 'user@example.com', plan: 'Free', credits: 5, totalRequests: 12, createdAt: Date.now() },
             { id: '2', email: 'pro@example.com', plan: 'Pro', credits: 500, totalRequests: 150, createdAt: Date.now() }
         ]);
         setStats({ totalUsers: 2, totalRequests: 162, proUsers: 1, revenue: 10 });
         return;
     }

     // Real Firestore Fetch for Users
     const fetchUsers = async () => {
         try {
             const snapshot = await getDocs(collection(db, "users"));
             const userList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
             setUsers(userList);
             
             // Calculate Stats
             const pro = userList.filter((u: any) => u.plan === 'Pro' || u.plan === 'Unlimited').length;
             const reqs = userList.reduce((acc: number, u: any) => acc + (u.totalRequests || 0), 0);
             // Simulated Revenue
             const rev = userList.reduce((acc: number, u: any) => acc + (u.plan === 'Pro' ? 10 : u.plan === 'Unlimited' ? 25 : 0), 0);
             
             setStats({
                 totalUsers: userList.length,
                 totalRequests: reqs,
                 proUsers: pro,
                 revenue: rev
             });
         } catch (e) {
             console.error("Failed to fetch users", e);
             // Use mock data if permission denied (likely security rules issue)
             setUsers([
                 { id: '1', email: 'user@example.com', plan: 'Free', credits: 5, totalRequests: 12, createdAt: Date.now() },
                 { id: '2', email: 'pro@example.com', plan: 'Pro', credits: 500, totalRequests: 150, createdAt: Date.now() }
             ]);
         }
     };

     // Fetch Settings
     const fetchSettings = async () => {
         try {
             const docSnap = await getDoc(doc(db, "settings", "global"));
             if (docSnap.exists()) {
                 const data = docSnap.data();
                 setGlobalBanner(data.banner || '');
                 setMaintenanceMode(data.maintenance || false);
             }
         } catch (e) {
             console.error("Failed to fetch settings", e);
         }
     };

     fetchUsers();
     fetchSettings();
  }, [user]);

  const handleUpdateUser = async () => {
      if (!editingUser) return;
      
      if (db && !isLocalUser) {
          try {
              await updateDoc(doc(db, "users", editingUser.id), {
                  plan: editingUser.plan,
                  credits: parseInt(editingUser.credits)
              });
              
              // Optimistic update
              setUsers(prev => prev.map(u => u.id === editingUser.id ? editingUser : u));
              setEditingUser(null);
          } catch (e) {
              alert("Failed to update user");
          }
      } else {
          setUsers(prev => prev.map(u => u.id === editingUser.id ? editingUser : u));
          setEditingUser(null);
      }
  };

  const handleDeleteUser = async (userId: string) => {
      if (!confirm("Are you sure? This will delete the user's data (credits/history) from Firestore, but not their Auth account.")) return;
      
      if (db && !isLocalUser) {
          try {
              await deleteDoc(doc(db, "users", userId));
              setUsers(prev => prev.filter(u => u.id !== userId));
          } catch (e) {
              alert("Failed to delete user doc");
          }
      } else {
          setUsers(prev => prev.filter(u => u.id !== userId));
      }
  };

  const handleSaveSettings = async () => {
      setSavingSettings(true);
      if (db && !isLocalUser) {
          try {
              await setDoc(doc(db, "settings", "global"), {
                  banner: globalBanner,
                  maintenance: maintenanceMode,
                  updatedAt: Date.now()
              });
              alert("Settings Saved!");
          } catch (e) {
              alert("Failed to save settings");
          }
      } else {
          alert("Settings saved (Local Mode)");
      }
      setSavingSettings(false);
  };

  const handleExportData = () => {
        const dataStr = JSON.stringify(users, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `users_export_${Date.now()}.json`;
        link.click();
        URL.revokeObjectURL(url);
  };

  const handleClearCache = () => {
      if(confirm("Are you sure? This will reset all local application settings and history.")) {
          localStorage.clear();
          window.location.reload();
      }
  };

  const filteredUsers = users.filter(u => u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || u.id.includes(searchTerm));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
       {/* Header */}
       <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
           <div>
               <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white">{t('adminDashboard')}</h1>
               <p className="text-gray-500 text-sm">Manage users, monitor system health, and configure global settings.</p>
           </div>
           <div className="flex gap-2">
               <button onClick={() => setActiveTab('users')} className={`px-4 py-2 rounded-lg font-bold transition-all ${activeTab === 'users' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400'}`}>User Management</button>
               <button onClick={() => setActiveTab('settings')} className={`px-4 py-2 rounded-lg font-bold transition-all ${activeTab === 'settings' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400'}`}>Settings & Controls</button>
           </div>
       </div>

       {/* Stats Overview */}
       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
           <Card className="!p-4 flex items-center gap-4 bg-blue-500/5 border-blue-500/10">
               <div className="p-3 rounded-lg bg-blue-500/10 text-blue-600"><Users size={24} /></div>
               <div><div className="text-2xl font-bold font-display">{stats.totalUsers}</div><div className="text-xs text-gray-500">Total Users</div></div>
           </Card>
           <Card className="!p-4 flex items-center gap-4 bg-green-500/5 border-green-500/10">
               <div className="p-3 rounded-lg bg-green-500/10 text-green-600"><DollarSign size={24} /></div>
               <div><div className="text-2xl font-bold font-display">${stats.revenue}</div><div className="text-xs text-gray-500">Est. Revenue (Mo)</div></div>
           </Card>
           <Card className="!p-4 flex items-center gap-4 bg-purple-500/5 border-purple-500/10">
               <div className="p-3 rounded-lg bg-purple-500/10 text-purple-600"><Activity size={24} /></div>
               <div><div className="text-2xl font-bold font-display">{stats.totalRequests}</div><div className="text-xs text-gray-500">Total API Calls</div></div>
           </Card>
           <Card className="!p-4 flex items-center gap-4 bg-orange-500/5 border-orange-500/10">
               <div className="p-3 rounded-lg bg-orange-500/10 text-orange-600"><Crown size={24} /></div>
               <div><div className="text-2xl font-bold font-display">{stats.proUsers}</div><div className="text-xs text-gray-500">Pro/Unltd Users</div></div>
           </Card>
       </div>

       {/* Main Content Area */}
       {activeTab === 'users' ? (
           <Card className="overflow-hidden">
               <div className="flex justify-between items-center mb-6">
                   <h3 className="font-bold text-lg flex items-center gap-2"><Users size={20}/> User Directory</h3>
                   <div className="relative">
                       <input 
                           value={searchTerm}
                           onChange={(e) => setSearchTerm(e.target.value)}
                           placeholder="Search users..."
                           className="pl-10 pr-4 py-2 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg text-sm focus:outline-none focus:border-primary w-64"
                       />
                       <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                   </div>
               </div>
               
               <div className="overflow-x-auto">
                   <table className="w-full text-sm text-left">
                       <thead className="bg-gray-50 dark:bg-white/5 text-gray-500 uppercase font-bold text-xs">
                           <tr>
                               <th className="px-4 py-3">User</th>
                               <th className="px-4 py-3">Plan</th>
                               <th className="px-4 py-3">Credits</th>
                               <th className="px-4 py-3">Requests</th>
                               <th className="px-4 py-3 text-right">Actions</th>
                           </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-200 dark:divide-white/5">
                           {filteredUsers.map(u => (
                               <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                   <td className="px-4 py-3">
                                       <div className="font-bold text-gray-800 dark:text-white">{u.email}</div>
                                       <div className="text-xs text-gray-500 font-mono">{u.id}</div>
                                   </td>
                                   <td className="px-4 py-3">
                                       <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                           u.plan === 'Unlimited' ? 'bg-purple-100 text-purple-600' :
                                           u.plan === 'Pro' ? 'bg-blue-100 text-blue-600' :
                                           'bg-gray-100 text-gray-600'
                                       }`}>
                                           {u.plan}
                                       </span>
                                   </td>
                                   <td className="px-4 py-3 font-mono">{u.credits}</td>
                                   <td className="px-4 py-3 font-mono">{u.totalRequests}</td>
                                   <td className="px-4 py-3 text-right">
                                       <div className="flex justify-end gap-2">
                                           <button 
                                               onClick={() => setEditingUser(u)} 
                                               className="p-1.5 rounded-lg hover:bg-primary/10 text-gray-400 hover:text-primary transition-colors"
                                               title="Edit User"
                                           >
                                               <Edit3 size={16}/>
                                           </button>
                                           <button 
                                               onClick={() => handleDeleteUser(u.id)}
                                               className="p-1.5 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors"
                                               title="Delete User Data"
                                           >
                                               <Trash2 size={16}/>
                                           </button>
                                       </div>
                                   </td>
                               </tr>
                           ))}
                           {filteredUsers.length === 0 && (
                               <tr><td colSpan={5} className="text-center py-8 text-gray-500">No users found.</td></tr>
                           )}
                       </tbody>
                   </table>
               </div>
           </Card>
       ) : (
           <div className="grid md:grid-cols-2 gap-6">
               <Card>
                   <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><Megaphone size={20}/> Global Announcement</h3>
                   <p className="text-sm text-gray-500 mb-4">Set a banner message that will appear at the top of the user dashboard (e.g., for outages or sales).</p>
                   <div className="space-y-4">
                       <textarea 
                           value={globalBanner}
                           onChange={(e) => setGlobalBanner(e.target.value)}
                           className="w-full h-24 bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-3 text-sm focus:outline-none focus:border-primary"
                           placeholder="Enter announcement text (leave empty to disable)..."
                       />
                       <Button onClick={handleSaveSettings} disabled={savingSettings} className="w-full">
                           {savingSettings ? <Loader2 className="animate-spin"/> : <Save size={18} className="mr-2"/>}
                           Save Announcement
                       </Button>
                   </div>
               </Card>
               
               <Card>
                   <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><Power size={20}/> System Controls</h3>
                   <div className="space-y-6">
                       <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/5">
                           <div>
                               <div className="font-bold text-gray-800 dark:text-white">Maintenance Mode</div>
                               <div className="text-xs text-gray-500">Disable extraction features for non-admins</div>
                           </div>
                           <button 
                               onClick={() => setMaintenanceMode(!maintenanceMode)}
                               className={`w-12 h-6 rounded-full transition-colors relative ${maintenanceMode ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                           >
                               <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${maintenanceMode ? 'left-7' : 'left-1'}`} />
                           </button>
                       </div>

                       <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-700 dark:text-orange-400 text-sm flex gap-3">
                           <AlertTriangle className="shrink-0" size={20}/>
                           <p>Changing these settings affects all users immediately. Proceed with caution.</p>
                       </div>

                       <div className="grid grid-cols-2 gap-4 mt-2">
                           <Button onClick={handleExportData} variant="outline" className="text-xs">
                               <Download size={14} className="mr-2"/> Export Data
                           </Button>
                           <Button onClick={handleClearCache} variant="outline" className="text-xs border-red-500/20 text-red-500 hover:bg-red-500/10">
                               <Trash2 size={14} className="mr-2"/> Reset App
                           </Button>
                       </div>

                       <Button onClick={handleSaveSettings} disabled={savingSettings} variant="primary" className="w-full">
                           Save System State
                       </Button>
                   </div>
               </Card>
           </div>
       )}

       {/* Edit User Modal */}
       {editingUser && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
               <Card className="w-full max-w-md relative">
                   <button onClick={() => setEditingUser(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X size={20}/></button>
                   <h3 className="font-bold text-xl mb-6">Edit User: {editingUser.email}</h3>
                   
                   <div className="space-y-4">
                       <div>
                           <label className="block text-sm font-bold mb-1">Plan</label>
                           <select 
                               value={editingUser.plan}
                               onChange={(e) => setEditingUser({...editingUser, plan: e.target.value})}
                               className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2"
                           >
                               <option value="Free">Free</option>
                               <option value="Pro">Pro</option>
                               <option value="Unlimited">Unlimited</option>
                           </select>
                       </div>
                       
                       <div>
                           <label className="block text-sm font-bold mb-1">Credits</label>
                           <input 
                               type="number"
                               value={editingUser.credits}
                               onChange={(e) => setEditingUser({...editingUser, credits: e.target.value})}
                               className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg p-2"
                           />
                       </div>

                       <div className="pt-4 flex gap-2">
                           <Button onClick={handleUpdateUser} className="flex-1">Update User</Button>
                           <Button onClick={() => setEditingUser(null)} variant="ghost" className="flex-1">Cancel</Button>
                       </div>
                   </div>
               </Card>
           </div>
       )}
    </div>
  );
};