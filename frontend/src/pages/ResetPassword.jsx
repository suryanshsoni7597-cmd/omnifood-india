import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { Logo } from '../components/layout/Navbar';
import api, { errorMessage } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters').regex(/[A-Za-z]/, 'Include at least one letter').regex(/[0-9]/, 'Include at least one number'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match', path: ['confirmPassword'],
});

export default function ResetPassword() {
  const [showPass, setShowPass] = useState(false);
  const { token } = useParams();
  const navigate = useNavigate();
  const { setSession } = useAuthStore();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ password }) => {
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      // The server signs the user in after a successful reset.
      setSession(data.data);
      toast.success('Password updated. You are now signed in.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(errorMessage(err, 'This reset link is invalid or has expired.'));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-20">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6"><Logo /></div>
          <h1 className="font-display text-3xl font-bold tracking-tight mb-2" style={{ color: 'var(--text-primary)' }}>Set new password</h1>
          <p className="text-slate-500 text-sm">Choose a strong password for your account.</p>
        </div>
        <div className="card-glass rounded-3xl p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">New Password</label>
              <div className="relative">
                <input {...register('password')} type={showPass ? 'text' : 'password'} placeholder="Min 6 characters" className="input-dark pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-ink">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Confirm Password</label>
              <input {...register('confirmPassword')} type="password" placeholder="Repeat your password" className="input-dark" />
              {errors.confirmPassword && <p className="text-red-400 text-xs mt-1">{errors.confirmPassword.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting}
              className="btn-brand w-full py-3.5 font-semibold disabled:opacity-60">
              {isSubmitting ? 'Resetting' : <>Reset password <ArrowRight size={16} /></>}
            </button>
          </form>
        </div>
        <p className="text-center text-sm text-slate-500 mt-6">
          <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium inline-flex items-center gap-1.5"><ArrowLeft size={14} /> Back to login</Link>
        </p>
      </div>
    </div>
  );
}
