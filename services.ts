import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { GoogleGenAI } from "@google/genai";

// --- Helper for Dynamic Config ---
const getStoredFirebaseConfig = () => {
    try {
        const stored = localStorage.getItem('custom_firebase_config');
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        return {};
    }
};

const storedConfig = getStoredFirebaseConfig();

// --- Firebase Configuration ---
// Priority: 1. Local Storage (User Settings) 2. VITE_FIREBASE_* env vars. No embedded defaults; guest mode when unset.
const firebaseConfig = {
  apiKey: storedConfig.apiKey || import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: storedConfig.authDomain || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: storedConfig.projectId || import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: storedConfig.storageBucket || import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: storedConfig.messagingSenderId || import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: storedConfig.appId || import.meta.env.VITE_FIREBASE_APP_ID
};

let app, auth, db, analytics, storage;

// Check if we are using a placeholder project ID (which would be invalid). 
// The provided config 'ai-summarizer-ab249' is valid, so this check passes.
const isPlaceholderProject = !firebaseConfig.apiKey || !firebaseConfig.projectId || firebaseConfig.projectId === "ai-youtube-summarizer";

if (!isPlaceholderProject) {
    try {
        app = initializeApp(firebaseConfig);
        
        // Initialize Auth
        try {
            auth = getAuth(app);
        } catch (e) {
            console.error("Auth initialization failed:", e);
        }

        // Initialize Firestore
        try {
            db = getFirestore(app);
        } catch (e) {
            console.error("Firestore initialization failed:", e);
        }

        // Initialize Storage
        try {
            storage = getStorage(app);
        } catch (e) {
            console.warn("Storage initialization failed (Service might not be enabled):", e);
        }
        
        // Safely initialize analytics only if supported
        isSupported().then((supported) => {
            if (supported) {
                analytics = getAnalytics(app);
            }
        }).catch((e) => {
             console.warn("Firebase Analytics not supported in this environment:", e.message);
        });

    } catch (e) {
        console.error("Firebase App initialization failed:", e);
    }
} else {
    console.log("Running in Guest Mode: Firebase not configured with valid Project ID.");
}

// Export a function to update config from UI
export const saveFirebaseConfig = (config: any) => {
    localStorage.setItem('custom_firebase_config', JSON.stringify(config));
    window.location.reload(); // Reload to apply new config
};

export const resetFirebaseConfig = () => {
    localStorage.removeItem('custom_firebase_config');
    window.location.reload();
};

// Export Auth functions
export { 
  app, 
  auth, 
  db, 
  analytics,
  storage,
  ref,
  uploadBytes,
  getDownloadURL,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail
};

// --- AI Client ---
// Gemini key is supplied by each user: a key saved in Settings
// (localStorage 'gemini_api_key') takes priority, then the VITE_GEMINI_API_KEY
// environment variable. Never commit a real key. Browser-stored keys are for
// personal/local use only.
const aiApiKey = localStorage.getItem('gemini_api_key') || import.meta.env.VITE_GEMINI_API_KEY; if (!aiApiKey) console.warn('No Gemini API key configured. Save your own key in Settings or set VITE_GEMINI_API_KEY in .env.local (see .env.example).');
export const ai = new GoogleGenAI({ apiKey: aiApiKey || '' });

// --- Helpers ---

// Strict parser lives in utils/youtube.ts; this alias keeps existing imports working.
export { getYouTubeVideoId as getYouTubeID } from './utils/youtube';

export const createWavBlob = (pcmData: Int16Array, sampleRate: number = 24000) => {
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

export const blobToBase64 = (blob: Blob): Promise<string> => {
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

export const decodeBase64 = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

export const pcmToAudioBuffer = (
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

// Fetches a transcript or throws a distinct, user-readable error.
// Callers must NOT fall back to generating a summary without a transcript:
// that would require the model to invent video content/metadata.
export const fetchTranscriptFromApi = async (videoId: string, token: string): Promise<string> => {
  if (!token) {
    throw new Error('Transcript API token is missing. Add your YouTube Transcript API token in Settings.');
  }

  let response: Response;
  try {
    response = await fetch('https://api.youtubetranscript.com/api/transcripts', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ids: [videoId] })
    });
  } catch (e) {
    throw new Error('Could not reach the transcript service (network error). Check your connection and try again.');
  }

  if (response.status === 429) {
    throw new Error('Transcript service rate limit exceeded (429). Please wait and try again.');
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error(`Transcript service rejected the token (${response.status}). Check your YouTube Transcript API token in Settings.`);
  }
  if (!response.ok) {
    throw new Error(`Transcript service error (${response.status}). Please try again later.`);
  }

  let data: any;
  try {
    data = await response.json();
  } catch (e) {
    throw new Error('Transcript service returned an unreadable response.');
  }

  const transcript = data?.[videoId];
  if (typeof transcript !== 'string' || transcript.trim() === '') {
    throw new Error('No transcript is available for this video (it may have no captions).');
  }
  return transcript;
};

export const fetchChannelVideos = async (channelId: string) => {
    // RapidAPI key is supplied by each user via Settings or environment variables; never commit a real key.
    const apiKey = localStorage.getItem('rapid_api_key') || import.meta.env.VITE_RAPIDAPI_KEY; if (!apiKey) throw new Error('RapidAPI key is not configured. Set VITE_RAPIDAPI_KEY in .env.local (see .env.example) or save your own key in Settings.'); 
    
    try {
        const response = await fetch('https://youtube138.p.rapidapi.com/channel/videos/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-rapidapi-host': 'youtube138.p.rapidapi.com',
                'x-rapidapi-key': apiKey
            },
            body: JSON.stringify({
                id: channelId,
                filter: 'videos_latest',
                cursor: '',
                hl: 'en',
                gl: 'US'
            })
        });

        if (!response.ok) {
             const txt = await response.text();
             throw new Error(`RapidAPI Error: ${response.status} ${txt}`);
        }
        
        const data = await response.json();
        // The API returns { contents: [ { video: ... }, ... ] }
        return data.contents || []; 
    } catch (e) {
        console.error("Fetch Channel Videos Error", e);
        throw e;
    }
};

export const handleGeminiError = (error: any): string => {
    console.error("Gemini API Error:", error);
    
    // Check for nested error object (e.g. from GoogleGenAI)
    const errObj = error?.error || error;
    
    // Check for specific error codes/statuses
    if (errObj?.code === 429 || errObj?.status === 'RESOURCE_EXHAUSTED') {
        return "⚠️ API Quota Exceeded. You have reached the request limit. Please try again later.";
    }

    // Check message string
    const msg = error?.message || error?.toString() || '';
    
    // Try to parse stringified JSON in message (common with some fetch wrappers)
    if (typeof msg === 'string' && msg.includes('{')) {
        try {
            const match = msg.match(/\{.*\}/);
            if (match) {
                const json = JSON.parse(match[0]);
                if (json.error?.code === 429 || json.error?.status === 'RESOURCE_EXHAUSTED') {
                    return "⚠️ API Quota Exceeded. You have reached the request limit. Please try again later.";
                }
                if (json.error?.message) {
                     return `AI Error: ${json.error.message}`;
                }
            }
        } catch (e) { /* ignore */ }
    }

    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        return "⚠️ API Quota Exceeded. You have reached the request limit. Please try again later.";
    }
    if (msg.includes('503') || msg.includes('overloaded')) {
        return "⚠️ Model Overloaded. The AI service is busy. Please try again.";
    }
    if (msg.includes('SAFETY')) {
        return "⚠️ Content blocked by safety filters.";
    }
    
    return "An error occurred with the AI service. Please try again.";
};
