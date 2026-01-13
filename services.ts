import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";
import * as Firestore from "firebase/firestore";
import { GoogleGenAI } from "@google/genai";

const { getFirestore } = Firestore as any;

// --- Firebase Configuration ---
// We use the provided key as a fallback for apiKey. 
// Note: For Auth to fully work, you must replace the "demo-project" placeholders 
// with your actual Firebase Project ID, Auth Domain, etc. from the Firebase Console.
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || 'AIzaSyABnIX80w5lBxeC04zNuoE0-ehLYGH6-YE',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "ai-youtube-summarizer.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "ai-youtube-summarizer",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "ai-youtube-summarizer.appspot.com",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "00000000000",
  appId: process.env.FIREBASE_APP_ID || "1:00000000000:web:00000000000000"
};

let app, auth, db, analytics;

// Check if we are using the placeholder project ID. 
// If so, we skip Firebase initialization to avoid console errors (403 Permission Denied) 
// because the APIs likely aren't enabled for the Gemini API key's project.
const isPlaceholderProject = firebaseConfig.projectId === "ai-youtube-summarizer";

if (!isPlaceholderProject) {
    try {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);
        // Analytics often throws in dev/sandbox environments if not fully configured
        try { analytics = getAnalytics(app); } catch(e) { console.warn("Analytics failed to init", e); }
    } catch (e) {
        console.error("Firebase initialization failed:", e);
    }
} else {
    console.log("Running in Guest Mode: Firebase not configured with valid Project ID.");
}

// Export Auth functions
export { 
  app, 
  auth, 
  db, 
  analytics,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
};

// --- AI Client ---
// Use the provided Gemini API Key directly
const aiApiKey = process.env.API_KEY || 'AIzaSyABnIX80w5lBxeC04zNuoE0-ehLYGH6-YE';
export const ai = new GoogleGenAI({ apiKey: aiApiKey });

// --- Helpers ---

export const getYouTubeID = (url: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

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

export const fetchTranscriptFromApi = async (videoId: string, token: string) => {
  try {
    const response = await fetch('https://api.youtubetranscript.com/api/transcripts', {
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
    return data[videoId];
  } catch (e) {
    console.error("External API Error", e);
    return null;
  }
};