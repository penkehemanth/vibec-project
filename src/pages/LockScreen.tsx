import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Lock, Stethoscope } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from '../components/ui/toaster';

export default function LockScreen() {
  const [password, setPassword] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/');
    toast({ title: 'Welcome back', description: 'Session unlocked', variant: 'success' });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mb-4">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">RK Health</h1>
          <p className="text-slate-500 mt-1">Session locked for security</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="text-center">
            <p className="text-sm text-slate-600 mb-2">Signed in as</p>
            <p className="font-medium text-slate-900">{user?.email || 'user@example.com'}</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Enter password to unlock</label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="input pr-10"
                placeholder="••••••••"
                required
              />
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <button type="submit" className="btn-primary w-full py-3">Unlock</button>
        </form>
      </motion.div>
    </div>
  );
}