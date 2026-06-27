import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Stethoscope, ArrowLeft } from 'lucide-react';
import { toast } from '../components/ui/toaster';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      toast({ title: 'Reset link sent', description: 'Check your email for password reset instructions', variant: 'success' });
      navigate('/login');
      setIsLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-primary-50 via-white to-secondary-50">
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-secondary-600 p-12 flex-col justify-between text-white relative overflow-hidden"
      >
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur">
              <Stethoscope className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-bold">RK Health</h1>
          </div>
        </div>
        <div className="relative">
          <h2 className="text-4xl font-bold leading-tight">Reset your password</h2>
          <p className="text-lg text-white/80 max-w-md mt-4">We'll send you a link to reset your password.</p>
        </div>
        <p className="relative text-white/60 text-sm">© 2025 RK Health. All rights reserved.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full lg:w-1/2 flex items-center justify-center p-8"
      >
        <div className="w-full max-w-md space-y-8">
          <Link to="/login" className="flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm">
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </Link>

          <div>
            <h2 className="text-3xl font-bold text-slate-900">Forgot password</h2>
            <p className="mt-2 text-slate-500">Enter your email to reset password</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Email address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input" placeholder="you@example.com" required />
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3">
              {isLoading ? 'Sending...' : <span className="flex items-center gap-2"><Mail className="w-4 h-4" /> Send Reset Link</span>}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}