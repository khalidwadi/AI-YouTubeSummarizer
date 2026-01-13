import React, { useState, useEffect, useRef } from 'react';
import { Modality } from "@google/genai";
import { Loader2, StopCircle, Play, Download, Share2, ExternalLink, AlertTriangle } from 'lucide-react';
import { ai, decodeBase64, pcmToAudioBuffer, createWavBlob } from '../services';
import { useAppContext } from '../context';

export const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, title = '' }: any) => {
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

export const Card = ({ children, className = '' }: any) => (
  <div className={`glass rounded-xl p-6 shadow-sm dark:shadow-none ${className}`}>
    {children}
  </div>
);

export const TTSPlayer = ({ text }: { text: string }) => {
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
            contents: [{ parts: [{ text: text.substring(0, 4000) }] }],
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

export const VideoPlayerWindow = ({ videoId, title }: { videoId: string, title?: string }) => {
  const { t } = useAppContext();
  return (
    <div className="relative bg-gray-900 rounded-xl border border-white/10 shadow-2xl overflow-hidden group w-full mb-6 transition-all duration-500">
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

export const WindowVideoPreview = () => {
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
