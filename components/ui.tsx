import React from 'react';
import { Play, ExternalLink, AlertTriangle } from 'lucide-react';
import { useAppContext } from '../context';
import { isValidYouTubeVideoId } from '../utils/youtube';

// Lightweight UI primitives with no AI/Firebase dependencies, so the
// landing page bundle stays small. Heavy components live in Shared.tsx.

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


export const VideoPlayerWindow = ({ videoId, title }: { videoId: string, title?: string }) => {
  const { t } = useAppContext();
  // Never interpolate an unvalidated ID (e.g. from stored/AI data) into
  // embed or watch URLs.
  if (!isValidYouTubeVideoId(videoId)) return null;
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
