import React, { useState, useEffect } from 'react';
import { Loader2, Sparkles, Globe, MessageSquare, Send, AlertTriangle, Info, Search } from 'lucide-react';
import { getYouTubeID, fetchTranscriptFromApi, ai, db, handleGeminiError } from '../services';
import { Button, Card, TTSPlayer, VideoPlayerWindow } from './Shared';
import { useAppContext } from '../context';
import { SummaryData, ChatMessage } from '../types';
import { doc, getDoc, addDoc, collection, updateDoc, increment } from "firebase/firestore";

export const Dashboard = ({ user, initialData, initialUrl, setView }: any) => {
    const { t } = useAppContext();
    const [url, setUrl] = useState(initialUrl || '');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<SummaryData | null>(initialData || null);
    const [activeTab, setActiveTab] = useState('short');
    const [chatInput, setChatInput] = useState('');
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [globalBanner, setGlobalBanner] = useState<string | null>(null);
    const [transcriptSearch, setTranscriptSearch] = useState('');
    
    // Fetch Global Announcement
    useEffect(() => {
        if (!db) return;
        const fetchSettings = async () => {
             try {
                 const docRef = doc(db, "settings", "global");
                 const docSnap = await getDoc(docRef);
                 if (docSnap.exists() && docSnap.data().banner) {
                     setGlobalBanner(docSnap.data().banner);
                 }
             } catch (e) { console.error(e); }
        };
        fetchSettings();
    }, []);

    const handleExtract = async () => {
         const videoId = getYouTubeID(url);
         if(!videoId) {
             setError(t('pasteUrl') + " - Invalid URL");
             return;
         }
         
         const isLocalUser = user?.id?.startsWith('local-');

         // --- CREDIT CHECK LOGIC ---
         if (user && db && !isLocalUser) {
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
         }

         setLoading(true);
         setError(null);
         setData(null); // Clear previous data
         setTranscriptSearch(''); // Reset search
         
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
            
            // Optimize: Only use Google Search if we don't have a transcript
            const tools = !transcriptText ? [{ googleSearch: {} }] : [];

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: prompt,
                config: { 
                    responseMimeType: 'application/json',
                    tools: tools
                }
            });
            
            const responseText = response.text;
            if (!responseText) throw new Error("No response content from AI. It may have been blocked.");

            const result = JSON.parse(responseText);
            
            if (!result.metadata || !result.summary) {
                throw new Error("Incomplete data returned from AI.");
            }
            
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
            if (user && db && !isLocalUser) {
                try {
                    await addDoc(collection(db, "users", user.id, "history"), summaryData);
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
                // Update local user credits (in memory/context only as we don't persist reduced credits to localstorage deeply here for simplicity, or we could)
                user.credits = Math.max(0, user.credits - 1);
            }

         } catch (e) {
             const errorMsg = handleGeminiError(e);
             setError(errorMsg);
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
            const errorMsg = handleGeminiError(e);
            setChatHistory(prev => [...prev, { role: 'model', text: errorMsg }]);
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {globalBanner && (
                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 p-4 rounded-lg flex items-start gap-3 text-blue-700 dark:text-blue-300">
                    <Info className="shrink-0 mt-0.5" size={20} />
                    <span>{globalBanner}</span>
                </div>
            )}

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

            {error && (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 p-4 rounded-lg flex items-center gap-3 text-red-700 dark:text-red-400">
                    <AlertTriangle className="shrink-0" size={20} />
                    <span>{error}</span>
                </div>
            )}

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
                            
                            {/* Transcript Search Bar */}
                            {activeTab === 'transcript' && (
                                <div className="mb-4 relative animate-in fade-in slide-in-from-top-2">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                    <input 
                                        type="text" 
                                        placeholder={t('searchPlaceholder') || "Search in transcript..."}
                                        value={transcriptSearch}
                                        onChange={(e) => setTranscriptSearch(e.target.value)}
                                        className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-primary transition-colors"
                                    />
                                </div>
                            )}
                            
                            {(activeTab === 'short' || activeTab === 'detailed') && data.summary[activeTab as keyof typeof data.summary] && (
                                <TTSPlayer text={data.summary[activeTab as keyof typeof data.summary] as string} />
                            )}

                            <div className="prose dark:prose-invert max-w-none text-gray-800 dark:text-gray-200">
                                {activeTab === 'bullets' && Array.isArray(data.summary.bullets) ? (
                                    <ul>{data.summary.bullets.map((b: any, i: number) => <li key={i}>{b}</li>)}</ul>
                                ) : activeTab === 'transcript' ? (
                                     <div className="whitespace-pre-wrap font-mono text-sm leading-relaxed max-h-[600px] overflow-y-auto">
                                        {transcriptSearch ? (
                                            (() => {
                                                const parts = data.transcript.split(new RegExp(`(${transcriptSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
                                                return parts.map((part: string, i: number) => 
                                                    part.toLowerCase() === transcriptSearch.toLowerCase() ? 
                                                    <span key={i} className="bg-yellow-200 dark:bg-yellow-500/30 text-black dark:text-white font-bold rounded px-0.5">{part}</span> : 
                                                    part
                                                );
                                            })()
                                        ) : data.transcript}
                                     </div>
                                ) : (
                                    // @ts-ignore
                                    <p className="whitespace-pre-wrap">{data.summary[activeTab]}</p>
                                )}
                            </div>
                        </Card>
                        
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