# Security Policy

## Reporting a vulnerability

Please report security issues privately through GitHub Security Advisories:
open the repository's **Security** tab and choose
**Report a vulnerability**
(<https://github.com/khalidwadi/AI-YouTubeSummarizer/security/advisories/new>).

Do not open a public issue for a vulnerability, and never paste API keys,
tokens, passwords, or other credentials into an issue, pull request, or
advisory. If a key has been exposed, revoke/rotate it with the provider
first, then report where it was exposed without including the value.

## Supported versions

Only the latest release on the `main` branch is supported with security
fixes.

## Security model notes

- This is a client-side app. API keys saved in Settings are stored in the
  browser's local storage, and `VITE_` environment variables are embedded
  in the built bundle. Both are for personal/local use; a public deployment
  should use a server-side proxy so keys never reach visitors.
- Paid plans and checkout are disabled until a real payment provider is
  integrated server-side. The client never collects card details and never
  grants plans or credits.
- Admin status comes only from the `isAdmin` field of the user's Firestore
  document, never from a typed email address. Local/guest sessions are
  always Free and non-admin.
- Before deploying publicly with Firebase, configure Firebase API key
  restrictions and strict Firestore/Storage security rules so users can
  only access their own data.
