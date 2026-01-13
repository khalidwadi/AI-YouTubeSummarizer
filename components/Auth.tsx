import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, AlertCircle, Chrome, ArrowLeft, UserCircle, ShieldAlert, Camera, Upload, CheckCircle } from 'lucide-react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut
} from "firebase/auth";
import { auth, storage, ref, uploadBytes, getDownloadURL } from '../services';
import { Button, Card } from './Shared';
import { useAppContext } from '../context';

export const AuthView = ({ setView, onLocalLogin }: { setView: (v: any) => void, onLocalLogin: (email: string, name: string) => void }) => {
  const { t } = useAppContext();
  const [isLogin, setIsLogin] = useState(true);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  
  // Verification & Reset State
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState<string | null>(null);
  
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
      
      // Request: Specific error messages
      if (
          err.code === 'auth/invalid-credential' || 
          err.code === 'auth/invalid-login-credentials' || 
          err.code === 'auth/user-not-found' || 
          err.code === 'auth/wrong-password' ||
          err.code === 'auth/invalid-email'
      ) {
          msg = 'Password or Email Incorrect';
      }
      
      if (err.code === 'auth/email-already-in-use') {
          msg = 'User already exists. Sign in?';
      }
      
      if (err.code === 'auth/weak-password') {
          msg = 'Password must be at least 6 characters.';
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
      if (err.code === 'auth/unauthorized-domain') {
          console.warn("Domain not authorized. Falling back to Guest Mode.");
          handleGuestLogin();
          return;
      }
      handleAuthError(err);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          setPhoto(file);
          setPhotoPreview(URL.createObjectURL(file));
      }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email) {
          setError("Please enter your email address.");
          return;
      }
      setLoading(true);
      try {
          await sendPasswordResetEmail(auth, email);
          setResetEmailSent(email);
          setIsForgotPassword(false);
          setError('');
      } catch (err: any) {
          handleAuthError(err);
      } finally {
          setLoading(false);
      }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
        if (!email || !password) return setError("Please fill in all fields");
    } else {
        if (!email || !password || !repeatPassword || !name) return setError("Please fill in all fields");
        if (password !== repeatPassword) return setError("Passwords do not match");
    }

    setLoading(true);

    if (!auth) {
        handleGuestLogin();
        return;
    }

    try {
      if (isLogin) {
        // --- LOGIN FLOW ---
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        if (!user.emailVerified) {
            // If not verified, try sending verification email again and show message
            try {
                await sendEmailVerification(user);
            } catch (e) {
                console.warn("Verification email already sent or rate limited", e);
            }
            await signOut(auth); // Restrict access
            setVerificationEmail(user.email);
            setLoading(false);
            return;
        }

        setView('dashboard');

      } else {
        // --- REGISTRATION FLOW ---
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        let photoURL = '';
        
        // Upload Photo if exists
        if (photo && storage && user) {
            try {
                const storageRef = ref(storage, `profile_photos/${user.uid}`);
                await uploadBytes(storageRef, photo);
                photoURL = await getDownloadURL(storageRef);
            } catch (uploadErr) {
                console.error("Photo upload failed", uploadErr);
            }
        }

        if (user) {
            await updateProfile(user, { 
                displayName: name,
                photoURL: photoURL || undefined
            });
            
            // Send verification email
            try {
                await sendEmailVerification(user);
            } catch (e) {
                console.error("Failed to send verification email", e);
            }

            // Sign out immediately so they can't access dashboard
            await signOut(auth);
            
            setVerificationEmail(user.email);
        }
      }
    } catch (err: any) {
      handleAuthError(err);
    } finally {
        // If we didn't switch views or show verification, ensure loading stops on error
        if (!verificationEmail && !resetEmailSent) setLoading(false);
    }
  };

  // --- Password Reset Success Screen ---
  if (resetEmailSent) {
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
                
                <Card className="!p-8 shadow-xl border-t-4 border-primary text-center">
                    <div className="w-20 h-20 bg-blue-100 dark:bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-blue-600 dark:text-blue-400">
                        <Mail size={40} />
                    </div>
                    <h2 className="text-2xl font-display font-bold text-gray-800 dark:text-white mb-4">
                        Check your inbox
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
                        We have sent you a password change link to <br/>
                        <span className="font-bold text-primary">{resetEmailSent}</span>.
                    </p>
                    <Button 
                        onClick={() => {
                            setResetEmailSent(null);
                            setIsLogin(true);
                            setError('');
                            setLoading(false);
                        }}
                        className="w-full !py-3"
                    >
                        Sign In
                    </Button>
                </Card>
            </div>
        </div>
      );
  }

  // --- Verification Screen ---
  if (verificationEmail) {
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
                
                <Card className="!p-8 shadow-xl border-t-4 border-primary text-center">
                    <div className="w-20 h-20 bg-green-100 dark:bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600 dark:text-green-400">
                        <CheckCircle size={40} />
                    </div>
                    <h2 className="text-2xl font-display font-bold text-gray-800 dark:text-white mb-4">
                        Verify your email
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
                        We have sent you a verification email to <br/>
                        <span className="font-bold text-primary">{verificationEmail}</span>. 
                        <br/><br/>
                        Verify it and log in.
                    </p>
                    <Button 
                        onClick={() => {
                            setVerificationEmail(null);
                            setIsLogin(true);
                            setError('');
                            setLoading(false);
                        }}
                        className="w-full !py-3"
                    >
                        Back to Login
                    </Button>
                </Card>
            </div>
        </div>
      );
  }

  // --- Password Reset Form ---
  if (isForgotPassword) {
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
                    <div className="text-center mb-6">
                        <h1 className="text-3xl font-display font-bold text-gray-800 dark:text-white mb-2">
                            Reset Password
                        </h1>
                        <p className="text-gray-500 text-sm">
                            Enter your email to receive instructions
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg flex items-start gap-3 text-red-600 dark:text-red-400 text-sm">
                            <AlertCircle size={18} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handlePasswordReset} className="space-y-4">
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

                        <Button 
                            type="submit" 
                            className="w-full !py-3 mt-4" 
                            disabled={loading}
                        >
                            {loading ? 'Sending...' : 'Get Reset Link'}
                        </Button>
                    </form>

                    <div className="mt-6 text-center">
                        <Button 
                            variant="ghost"
                            onClick={() => { setIsForgotPassword(false); setError(''); }} 
                            className="text-sm font-medium text-gray-500 hover:text-primary"
                        >
                            Back to Sign In
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
      );
  }

  // --- Main Auth Form ---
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
          <div className="text-center mb-6">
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
                 <div className="flex-grow">
                     <span>{error}</span>
                     {error === 'User already exists. Sign in?' && (
                         <button 
                            onClick={() => { setIsLogin(true); setError(''); }}
                            className="block mt-1 font-bold underline hover:text-red-800 dark:hover:text-red-300"
                         >
                             Click here to Sign In
                         </button>
                     )}
                 </div>
              </div>
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            
            {/* Sign Up Fields */}
            {!isLogin && (
              <>
                 {/* Photo Upload */}
                 <div className="flex justify-center mb-6">
                     <div className="relative group cursor-pointer">
                         <input 
                             type="file" 
                             accept="image/*" 
                             onChange={handlePhotoChange} 
                             className="hidden" 
                             id="photo-upload"
                         />
                         <label htmlFor="photo-upload" className="block relative w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-gray-300 dark:border-white/20 hover:border-primary transition-colors cursor-pointer bg-gray-50 dark:bg-white/5">
                             {photoPreview ? (
                                 <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                             ) : (
                                 <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                                     <Camera size={24} className="mb-1"/>
                                     <span className="text-[10px]">Upload</span>
                                 </div>
                             )}
                             <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                 <Upload size={20} />
                             </div>
                         </label>
                     </div>
                 </div>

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
              </>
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

            {isLogin && (
                <div className="flex justify-end">
                    <button 
                        type="button"
                        onClick={() => { setIsForgotPassword(true); setError(''); }}
                        className="text-xs text-primary font-medium hover:underline"
                    >
                        Forgot password?
                    </button>
                </div>
            )}

            {!isLogin && (
                <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={18} />
                    <input
                        type="password"
                        placeholder="Repeat Password"
                        value={repeatPassword}
                        onChange={(e) => setRepeatPassword(e.target.value)}
                        className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-gray-800 dark:text-white placeholder:text-gray-400"
                    />
                </div>
            )}

            <Button 
                type="submit" 
                className="w-full !py-3 mt-4" 
                disabled={loading}
            >
              {loading ? (
                  <span className="flex items-center gap-2">Processing...</span>
              ) : (
                  <span className="flex items-center gap-2">{isLogin ? 'Sign In' : 'Create Account'} <ArrowRight size={18} /></span>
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