# Contributing to AI YouTube Summarizer

Thanks for your interest in contributing. This project is maintained by
Khalid Wadi; please open an issue to discuss larger changes before writing
code, so effort is not wasted.

## Getting started

Prerequisites: Node.js 22 (the version used in CI).

```bash
npm ci
cp .env.example .env.local   # add your own API keys; never commit them
npm run dev
```

You need your own Google Gemini API key (from Google AI Studio) to use the
summarization features. You can set `VITE_GEMINI_API_KEY` in `.env.local`
or save the key in the app Settings instead. Firebase is optional: without
it the app runs in guest mode.

## Before opening a pull request

Run the same checks as CI and make sure they pass:

```bash
npm run typecheck
npm run build
```

## Guidelines

- Keep changes focused: one fix or feature per pull request.
- Describe what changed and how you tested it in the pull request template.
- Never commit API keys, tokens, `.env` files, or Firebase credentials.
  `.env.example` contains placeholders only.
- Do not add payment, plan-upgrade, or admin-grant logic on the client.
  Paid plans stay disabled until a real payment provider is integrated
  server-side, and admin status comes only from the Firestore user document.
- Match the existing code style (React function components, TypeScript,
  Tailwind utility classes) and keep the Arabic/English interface working:
  new user-facing strings should go through the translation table in
  `constants.ts` where practical.
- For security issues, do not open a public issue — see
  [SECURITY.md](SECURITY.md).

## Reporting bugs and requesting features

Use the issue templates under `.github/ISSUE_TEMPLATE`. Include steps to
reproduce, what you expected, and what actually happened. Never paste API
keys or tokens into an issue.
