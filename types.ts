export type Lang = 'en' | 'ar';
export type Theme = 'dark' | 'light';

export interface UserProfile {
  id: string; // This will map to Firebase uid
  email: string;
  plan: 'Free' | 'Pro' | 'Unlimited';
  isAdmin: boolean;
  photoURL?: string;
  credits: number;
  totalRequests: number;
}

export interface SummaryData {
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

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface SoundRecord {
  id: string;
  timestamp: number;
  text: string;
  summary?: string;
}

export interface TTSData {
  id: string;
  text: string;
  voice: string;
  language: string;
  timestamp: number;
}