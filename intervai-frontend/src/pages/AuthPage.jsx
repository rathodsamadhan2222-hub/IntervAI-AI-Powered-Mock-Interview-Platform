import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Mail, Lock, User, Eye, EyeOff, ArrowRight, Zap, CheckCircle, AlertCircle, Sparkles, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import GlassPanel from '../components/GlassPanel';
import CustomCursor from '../components/CustomCursor';
import GoogleButton from '../components/GoogleButton';

function validateLogin({ email, password }) {
  const errs = {};
  if (!email.trim()) errs.email = 'Email is required.';
  else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Enter a valid email address.';
  if (!password) errs.password = 'Password is required.';
  return errs;
}

function validateRegister({ name, email, password, confirmPassword }) {
  const errs = {};
  if (!name.trim()) errs.name = 'Full name is required.';
  if (!email.trim()) errs.email = 'Email is required.';
  else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Enter a valid email address.';
  if (!password) errs.password = 'Password is required.';
  else if (password.length < 8) errs.password = 'At least 8 characters required.';
  if (password && confirmPassword !== password) errs.confirmPassword = 'Passwords do not match.';
  return errs;
}

function Field({ label, name, type = 'text', value, onChange, placeholder, icon: Icon, error }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div className="space-y-2">
      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">{label}</label>
      <div className="relative group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">
          <Icon size={18} />
        </div>
        <input
          name={name} type={isPassword && show ? 'text' : type}
          value={value} onChange={onChange}
          placeholder={placeholder} required
          data-testid={`${name}-input`}
          className={`w-full pl-12 pr-12 py-4 bg-white border rounded-2xl text-sm font-medium transition-all duration-300
            focus:outline-none focus:ring-4 focus:ring-primary/5
            ${error ? 'border-red-200 focus:border-red-300' : 'border-slate-100 focus:border-primary/30 shadow-sm'}
          `}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(!show)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && <p className="text-[10px] font-bold text-red-500 ml-1 flex items-center gap-1"><AlertCircle size={10} />{error}</p>}
    </div>
  );
}

export default function AuthPage({ mode = 'login' }) {
  const [isLogin, setIsLogin] = useState(mode === 'login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { login, loginWithGoogle, register, isAuthed, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const handleGoogleSuccess = useCallback(async (idToken) => {
    setSubmitting(true);
    try {
      await loginWithGoogle(idToken);
      toast.success("Welcome!");
    } catch (err) {
      toast.error(err.message || "Google authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }, [loginWithGoogle, toast]);

  const handleGoogleError = useCallback(() => {
    console.warn("Google Sign-In button failed to render.");
  }, []);

  useEffect(() => {
    if (isAuthed) {
      const from = location.state?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    }
  }, [isAuthed, navigate, location]);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (fieldErrors[e.target.name]) setFieldErrors(prev => ({ ...prev, [e.target.name]: '' }));
    clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = isLogin ? validateLogin(form) : validateRegister(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      if (isLogin) {
        await login(form.email, form.password);
        toast.success("Welcome back!");
      } else {
        await register({ name: form.name.trim(), email: form.email, password: form.password });
        toast.success("Account created successfully!");
      }
    } catch (err) {
      toast.error(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-surface font-sans overflow-hidden">
      <CustomCursor />
      
      {/* Visual Side */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-20 bg-gradient-premium">
        <div className="absolute inset-0 bg-mesh-premium opacity-30" />
        
        <div className="relative space-y-12 text-white z-10">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/20">
              <Sparkles className="text-white w-7 h-7" />
            </div>
            <span className="text-3xl font-display font-bold tracking-tighter">IntervAI</span>
          </Link>
          
          <div className="space-y-6 max-w-lg">
            <h1 className="text-6xl font-display font-black leading-[0.9] tracking-tighter">
              The future of <br /> career prep is <br /> <span className="text-white/60">spatial.</span>
            </h1>
            <p className="text-lg font-medium text-white/70 leading-relaxed">
              Join the next generation of software engineers preparing for top-tier roles with AI-driven depth analysis.
            </p>
          </div>
          
          <div className="flex gap-12">
            {[
              { label: 'Users', val: '10k+' },
              { label: 'Interviews', val: '50k+' },
              { label: 'Rating', val: '4.9/5' },
            ].map(s => (
              <div key={s.label}>
                <p className="text-3xl font-black">{s.val}</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
        
        {/* Ambient shapes */}
        <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-primary/20 blur-[100px] rounded-full animate-float" />
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-secondary/20 blur-[100px] rounded-full animate-float" style={{ animationDelay: '-3s' }} />
      </div>

      {/* Form Side */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-8 md:p-24 relative">
        <div className="w-full max-w-md space-y-10">
          <div className="space-y-4">
            <h2 className="text-4xl font-display font-bold text-slate-900 tracking-tight">
              {isLogin ? "Welcome back" : "Create an account"}
            </h2>
            <p className="text-slate-500 font-medium">
              {isLogin ? "Sign in to continue your spatial prep sessions." : "Start your journey towards your dream role today."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <Field label="Full Name" name="name" value={form.name} onChange={handleChange} placeholder="Samadhan Patil" icon={User} error={fieldErrors.name} />
                </motion.div>
              )}
            </AnimatePresence>
            
            <Field label="Email Address" name="email" type="email" value={form.email} onChange={handleChange} placeholder="sam@interv.ai" icon={Mail} error={fieldErrors.email} />
            <Field label="Password" name="password" type="password" value={form.password} onChange={handleChange} placeholder="••••••••" icon={Lock} error={fieldErrors.password} />
            
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <Field label="Confirm Password" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} placeholder="••••••••" icon={Lock} error={fieldErrors.confirmPassword} />
                </motion.div>
              )}
            </AnimatePresence>
            
            <button 
              type="submit" 
              disabled={submitting}
              data-testid={isLogin ? 'login-button' : 'register-button'}
              className="w-full btn-primary py-5 text-lg shadow-glow-primary rounded-2xl group relative overflow-hidden"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                {submitting ? "Processing..." : (isLogin ? "Sign In" : "Get Started")}
                {!submitting && <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />}
              </span>
            </button>
          </form>

          <div className="relative flex items-center justify-center my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <span className="relative px-4 text-[10px] font-black text-slate-400 bg-white uppercase tracking-widest">
              Or continue with
            </span>
          </div>

          <GoogleButton 
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
          />

          <div className="text-center space-y-6">
            <p className="text-sm font-bold text-slate-400">
              {isLogin ? "New to IntervAI?" : "Already have an account?"}{' '}
              <button 
                onClick={() => { setIsLogin(!isLogin); setFieldErrors({}); }}
                className="text-primary hover:underline ml-2"
              >
                {isLogin ? "Create account" : "Sign in here"}
              </button>
            </p>
            
            <div className="flex items-center gap-4 py-2">
              <div className="flex-1 h-[1px] bg-slate-100" />
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Premium Platform</span>
              <div className="flex-1 h-[1px] bg-slate-100" />
            </div>
            
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-900 transition-colors">
              <ChevronLeft size={14} /> Back to explore
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
