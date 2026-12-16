# AI YouTube Summarizer

A web app that summarizes YouTube videos with Google Gemini: paste a video, fetch its transcript, and get an AI-generated summary you can read or listen to. It also supports browsing a channel's videos, saving summaries, and signing in to sync your library.

## Features

- Summarize YouTube videos from their transcripts using Google Gemini (`@google/genai`)
- Fetch channel videos via the RapidAPI YouTube138 API
- Text-to-speech playback of summaries
- Firebase Authentication and Firestore for accounts and saved summaries, with a guest mode
- Bilingual interface (Arabic / English) with dashboard, sidebar, and settings views
- Bring your own API keys: keys are read from environment variables or saved locally in your browser settings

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
   | `VITE_GEMINI_API_KEY` | Your Google Gemini API key (from Google AI Studio) |
   | `VITE_RAPIDAPI_KEY` | Your RapidAPI key for the YouTube138 API (or save it in the app Settings instead) |

3. Run the app:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   ```

## Security notes

- You must supply your own API keys. Never commit real keys to this repository; `.env*` files are git-ignored except `.env.example`, which contains placeholders only.
- `VITE_` variables are embedded in the client bundle at build time, so any key used in a public deployment is visible to visitors. For a public deployment, prefer a server-side proxy that keeps keys on the server, or let each user enter their own key in Settings.
- Firebase: the web config in `services.ts` identifies the Firebase project. Before deploying publicly, configure Firebase API key restrictions (HTTP referrer / API restrictions in Google Cloud Console) and strict Firestore and Storage security rules so users can only access their own data.

## License

MIT - see [LICENSE](LICENSE). Copyright (c) 2026 Khalid Wadi.
