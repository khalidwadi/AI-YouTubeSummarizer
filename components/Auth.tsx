import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, AlertCircle, Chrome, ArrowLeft, UserCircle, ShieldAlert } from 'lucide-react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  updateProfile
} from "firebase/auth";
import { auth } from '../services';
import { Button, Card } from './Shared';
import { useAppContext } from '../context';

export const AuthView = ({ setView, onLocalLogin }: { setView: (v: any) => void, onLocalLogin: (email: string, name: string) => void }) => {
  const { t } = useAppContext();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGuestLogin = () => {
      setLoading(true);
      setError('');
      setTimeout(() => {
          onLocalLogin("guest@example.com", "Guest User");
          setLoading(false);
      }, 800);
  };

  const handleAuthError = (err: any) => {
      console.error("Auth Error:", err);
      let msg = err.message;
      if (err.code === 'auth/email-already-in-use') msg = 'Email is already registered.';
      if (err.code === 'auth/invalid-email') msg = 'Invalid email address.';
      if (err.code === 'auth/weak-password') msg = 'Password must be at least 6 characters.';
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') msg = 'Invalid email or password.';
      
      if (err.code === 'auth/unauthorized-domain') {
          // Fallback logic handled in caller, but if it reaches here:
          msg = "Domain not authorized. Please use Guest Mode or update Firebase Console.";
      }
      if (err.code === 'auth/operation-not-allowed') {
          msg = "Email/Password provider is not enabled in Firebase Console.";
      }
      if (err.code === 'auth/popup-closed-by-user') {
          msg = "Sign in popup was closed.";
      }

      setError(msg);
      setLoading(false);
  };

  const handleGoogleLogin = async () => {
    // If Firebase isn't configured, we simulate a Google login with a default user
    if (!auth) {
        handleGuestLogin();
        return;
    }

    setLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      setView('dashboard');
    } catch (err: any) {
      // Auto-fallback for unauthorized domains (common in preview environments)
      if (err.code === 'auth/unauthorized-domain') {
          console.warn("Domain not authorized. Falling back to Guest Mode.");
          handleGuestLogin();
          return;
      }
      handleAuthError(err);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return setError("Please fill in all fields");
    if (!isLogin && !name) return setError("Please enter your name");

    setLoading(true);
    setError('');

    // If Firebase Auth is not available, we use Local Auth fallback
    if (!auth) {
        handleGuestLogin();
        return;
    }

    // Normal Firebase Flow
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        if (userCredential.user) {
            await updateProfile(userCredential.user, { displayName: name });
        }
      }
      setView('dashboard');
    } catch (err: any) {
      handleAuthError(err);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50 dark:bg-dark transition-colors duration-300">
      <div className="w-full max-w-md">
        <Button 
            variant="ghost" 
            onClick={() => setView('landing')} 
            className="mb-8 !p-0 hover:bg-transparent text-gray-500 hover:text-primary"
        >
            <ArrowLeft size={16} /> Back to Home
        </Button>

        <Card className="!p-8 shadow-xl border-t-4 border-primary">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white mb-2">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-gray-500 text-sm">
              {isLogin ? 'Enter your credentials to access your account' : 'Start summarizing videos with AI today'}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg flex flex-col gap-2 text-red-600 dark:text-red-400 text-sm">
              <div className="flex items-start gap-3">
                 <AlertCircle size={18} className="shrink-0 mt-0.5" />
                 <span>{error}</span>
              </div>
              {(error.includes("authorized") || error.includes("configured") || error.includes("provider")) && (
                  <button 
                    onClick={handleGuestLogin}
                    className="text-left underline font-bold hover:text-red-700 dark:hover:text-red-300 mt-1"
                  >
                    Ignore and continue as Guest &rarr;
                  </button>
              )}
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {!isLogin && (
              <div className="relative group">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={18} />
                <input
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-gray-800 dark:text-white placeholder:text-gray-400"
                />
              </div>
            )}
            
            <div className="relative group">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={18} />
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-gray-800 dark:text-white placeholder:text-gray-400"
              />
            </div>

            <div className="relative group">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={18} />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-gray-800 dark:text-white placeholder:text-gray-400"
              />
            </div>

            <Button 
                type="submit" 
                className="w-full !py-3 mt-2" 
                disabled={loading}
            >
              {loading ? (
                  <span className="flex items-center gap-2">Processing...</span>
              ) : (
                  <span className="flex items-center gap-2">{isLogin ? 'Sign In' : 'Sign Up'} <ArrowRight size={18} /></span>
              )}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <div className="h-px bg-gray-200 dark:bg-white/10 flex-1" />
            <span className="text-xs text-gray-400 font-bold uppercase">Or continue with</span>
            <div className="h-px bg-gray-200 dark:bg-white/10 flex-1" />
          </div>

          <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10 text-gray-700 dark:text-white font-medium py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Chrome size={20} className="text-gray-900 dark:text-white" />
                Google
              </button>
              
              <button
                type="button"
                onClick={handleGuestLogin}
                disabled={loading}
                className="w-full bg-transparent border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5 text-gray-500 dark:text-gray-400 font-medium py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                <UserCircle size={18} />
                Continue as Guest
              </button>
          </div>

          <div className="mt-8 text-center text-sm text-gray-500">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
                onClick={() => { setIsLogin(!isLogin); setError(''); }} 
                className="text-primary font-bold hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Sign In'}
            </button>
          </div>

          {!auth && (
             <div className="mt-4 text-center">
                 <p className="text-[10px] text-gray-400">
                    Configuration Missing. <button onClick={() => setView('api_settings')} className="underline hover:text-primary">Setup Keys</button>
                 </p>
             </div>
          )}
        </Card>
      </div>
    </div>
  );
};