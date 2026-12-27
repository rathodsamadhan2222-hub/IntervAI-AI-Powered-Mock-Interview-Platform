import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  FileText,
  Mic,
  Code2,
  ChevronLeft,
} from 'lucide-react';
import { useAuth } from '../context/authContext';
import { useToast } from '../hooks/useToast';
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
      <label className="block text-xs font-medium text-slate-600">{label}</label>
      <div className="relative group">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors">
          <Icon size={18} />
        </div>
        <input
          name={name} type={isPassword && show ? 'text' : type}
          value={value} onChange={onChange}
          placeholder={placeholder} required
          data-testid={`${name}-input`}
          className={`w-full pl-12 pr-12 py-4 bg-white border rounded-lg text-sm font-medium transition-colors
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
        toast.success('Signed in successfully.');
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
    <div className="min-h-screen flex bg-slate-50 font-sans">
      
      {/* Product context */}
      <aside className="hidden min-h-screen w-[46%] flex-col justify-between bg-[#172A3B] p-12 text-white lg:flex xl:p-16">
        <Link to="/" className="text-xl font-semibold tracking-tight text-white">IntervAI</Link>
        <div className="max-w-lg space-y-6">
          <p className="font-mono text-xs text-slate-300">INTERVIEW PRACTICE WORKSPACE</p>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight">Prepare for the technical interview, not just the questions</h1>
          <p className="max-w-md text-base leading-7 text-slate-300">Practice spoken answers, work through coding problems, and review the feedback recorded in each session.</p>
          <div className="space-y-4 border-t border-white/15 pt-6">
            <div className="flex items-center gap-3 text-sm text-slate-200"><FileText size={18} className="text-slate-300" /> Resume-based preparation</div>
            <div className="flex items-center gap-3 text-sm text-slate-200"><Mic size={18} className="text-slate-300" /> Live spoken interviews</div>
            <div className="flex items-center gap-3 text-sm text-slate-200"><Code2 size={18} className="text-slate-300" /> Coding assessments</div>
          </div>
        </div>
        <p className="text-xs text-slate-400">A structured place to practise and track your interview work</p>
      </aside>

      {/* Form Side */}
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 sm:px-10 lg:w-[54%] lg:px-16">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl font-semibold text-slate-900 tracking-tight">
              {isLogin ? "Sign in" : "Create your account"}
            </h2>
            <p className="text-slate-500 font-medium">
              {isLogin ? "Continue to your interview workspace." : "Create an account to start practising."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <Field label="Full Name" name="name" value={form.name} onChange={handleChange} placeholder="Your full name" icon={User} error={fieldErrors.name} />
                </motion.div>
              )}
            </AnimatePresence>
            
            <Field label="Email Address" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" icon={Mail} error={fieldErrors.email} />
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
              className="w-full btn-primary py-3.5 text-sm rounded-lg group relative overflow-hidden"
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
            <span className="relative px-4 text-xs font-medium text-slate-500 bg-white">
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
              <span className="text-xs font-medium text-slate-400">Interview practice workspace</span>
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
