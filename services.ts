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
// Note: In a real app, these values come from process.env.
// If process.env is missing (e.g. some CodeSandbox environments), fallback logic is handled below.
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
  measurementId: process.env.FIREBASE_MEASUREMENT_ID
};

let app, auth, db, analytics;

try {
    // Check if apiKey is present and looks valid (not undefined or empty string)
    if (firebaseConfig.apiKey && firebaseConfig.apiKey.length > 0) {
      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
      analytics = getAnalytics(app);
    } else {
      console.warn("Firebase configuration is missing or invalid. The app will run in Guest Mode (Authentication disabled).");
    }
} catch (e) {
    console.error("Firebase initialization failed:", e);
}

// Export Auth functions so components don't import directly from firebase/auth 
// (keeps dependency management cleaner if we swap SDKs later)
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
// Ensure API key is present
const aiApiKey = process.env.API_KEY || '';
if (!aiApiKey) console.warn("Gemini API Key is missing.");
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