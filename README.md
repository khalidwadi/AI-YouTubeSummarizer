# AI YouTube Summarizer

A web app that summarizes YouTube videos with Google Gemini: paste a video, fetch its transcript, and get an AI-generated summary you can read or listen to. It also supports browsing a channel's videos, saving summaries, and signing in to sync your library.

## Features

- Summarize YouTube videos from their transcripts using Google Gemini (`@google/genai`)
- Fetch channel videos via the RapidAPI YouTube138 API
- Text-to-speech playback of summaries
- Firebase Authentication and Firestore for accounts and saved summaries, with a guest mode
- Bilingual interface (Arabic / English) with dashboard, sidebar, and settings views
- Bring your own API keys: the Gemini, RapidAPI, and YouTube Transcript keys can be saved in the app Settings (stored only in your browser) or provided via environment variables

## Tech stack

- React 19 + TypeScript, built with Vite 6
- Google Gemini API (`@google/genai`)
- Firebase (Auth + Firestore)
- RapidAPI (YouTube138)

## Local setup

Prerequisites: Node.js

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure your own API keys. Copy `.env.example` to `.env.local` and fill in your keys:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Purpose |
   | --- | --- |
   | `VITE_GEMINI_API_KEY` | Your Google Gemini API key (from Google AI Studio), or save it in the app Settings instead |
   | `VITE_RAPIDAPI_KEY` | Your RapidAPI key for the YouTube138 API (or save it in the app Settings instead) |
   | `VITE_FIREBASE_API_KEY` | Firebase web config: API key (optional, see below) |
   | `VITE_FIREBASE_AUTH_DOMAIN` | Firebase web config: auth domain |
   | `VITE_FIREBASE_PROJECT_ID` | Firebase web config: project ID |
   | `VITE_FIREBASE_STORAGE_BUCKET` | Firebase web config: storage bucket |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase web config: messaging sender ID |
   | `VITE_FIREBASE_APP_ID` | Firebase web config: app ID |

   Firebase variables are optional: you can instead save a custom Firebase config in the app Settings, and without either the app runs in guest mode without Firebase Auth/Firestore.

3. Run the app:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   ```

## Limitations

- Paid plans are not yet available: checkout is disabled until a real payment provider is integrated, so the Subscription view is a plan comparison only and no payment is collected. Everyone currently uses the Free plan.
- Client-side bring-your-own-key: keys saved in Settings live in your browser's local storage, and `VITE_` keys are embedded in the built bundle. Both are suitable for personal/local use only; do not deploy publicly with your own keys embedded.
- Firebase is optional (guest mode works without it), but before any public deployment with Firebase you must configure API key restrictions and strict Firestore/Storage security rules (see Security notes).
- Summaries are generated only from a real fetched transcript. If no transcript is available (no captions, missing/invalid transcript token, or rate limit), the app shows an explicit error and generates no summary, rather than asking the AI to guess the video's content or metadata. AI responses are validated before display, and the video ID always comes from your URL, never from the model.

## Security notes

- You must supply your own API keys. Never commit real keys to this repository; `.env*` files are git-ignored except `.env.example`, which contains placeholders only. No API keys or Firebase config values are hardcoded in the source.
- `VITE_` variables are embedded in the client bundle at build time, so any key used in a public deployment is visible to visitors. For a public deployment, prefer a server-side proxy that keeps keys on the server, or let each user enter their own key in Settings.
- Firebase: the `VITE_FIREBASE_*` values identify your Firebase project. Before deploying publicly, configure Firebase API key restrictions (HTTP referrer / API restrictions in Google Cloud Console) and strict Firestore and Storage security rules so users can only access their own data.

## License

MIT - see [LICENSE](LICENSE). Copyright (c) 2026 Khalid Wadi.
