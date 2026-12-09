import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserRound, KeyRound, LogOut, Sprout, WheatOff } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().regex(/^((\+91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5})?$/, 'Enter a valid 10-digit mobile number'),
});
const pwSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number'),
});

export default function AccountSettings() {
  const { user, setUser, setSession, logout } = useAuthStore();
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState({ vegan: !!user?.preferences?.vegan, glutenFree: !!user?.preferences?.glutenFree });

  const profile = useForm({ resolver: zodResolver(profileSchema), defaultValues: { name: user?.name || '', phone: user?.phone || '' } });
  const pw = useForm({ resolver: zodResolver(pwSchema) });

  const saveProfile = async (form) => {
    try {
      const { data } = await api.patch('/auth/me', { ...form, preferences: prefs });
      setUser(data.data.user);
      toast.success('Profile updated');
    } catch (err) { toast.error(errorMessage(err)); }
  };
  const changePassword = async (form) => {
    try {
      const { data } = await api.put('/auth/change-password', form);
      if (data.data?.accessToken) setSession(data.data);
      pw.reset();
      toast.success('Password changed. Other devices have been signed out.');
    } catch (err) { toast.error(errorMessage(err)); }
  };
  const signOutEverywhere = async () => {
    try { await api.post('/auth/logout-all'); } catch { /* ignore */ }
    navigate('/login', { replace: true });
    await logout();
    toast.success('Signed out on all devices');
  };

  const Err = ({ f, name }) => f.formState.errors[name] ? <p className="text-red-400 text-xs mt-1">{f.formState.errors[name].message}</p> : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <form onSubmit={profile.handleSubmit(saveProfile)} className="card-glass rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold flex items-center gap-2"><UserRound size={18} className="text-brand-400" /> Profile</h3>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2">Name</label>
          <input {...profile.register('name')} className="input-dark" /><Err f={profile} name="name" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2">Email</label>
          <input value={user?.email || ''} readOnly className="input-dark opacity-60 cursor-not-allowed" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2">Mobile</label>
          <input {...profile.register('phone')} placeholder="98765 43210" className="input-dark" /><Err f={profile} name="phone" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-2">Dietary preferences</p>
          <div className="flex gap-2">
            {[['vegan', 'Vegan', Sprout], ['glutenFree', 'Gluten-free', WheatOff]].map(([k, l, Icon]) => (
              <button type="button" key={k} onClick={() => setPrefs((p) => ({ ...p, [k]: !p[k] }))}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm border transition-all ${prefs[k] ? 'bg-brand-500 border-brand-500 text-white' : 'border-[var(--border-card)] text-slate-400 hover:border-brand-500/50'}`}><Icon size={14} /> {l}</button>
            ))}
          </div>
        </div>
        <button disabled={profile.formState.isSubmitting} className="btn-brand px-5 py-2.5 text-sm">Save changes</button>
      </form>

      <div className="space-y-6">
        <form onSubmit={pw.handleSubmit(changePassword)} className="card-glass rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold flex items-center gap-2"><KeyRound size={18} className="text-brand-400" /> Change password</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">Current password</label>
            <input type="password" {...pw.register('currentPassword')} className="input-dark" autoComplete="current-password" /><Err f={pw} name="currentPassword" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">New password</label>
            <input type="password" {...pw.register('newPassword')} className="input-dark" autoComplete="new-password" placeholder="8+ characters, letters and numbers" /><Err f={pw} name="newPassword" />
          </div>
          <button disabled={pw.formState.isSubmitting} className="btn-brand px-5 py-2.5 text-sm">Update password</button>
        </form>
        <div className="card-glass rounded-2xl p-6">
          <h3 className="font-display text-lg font-bold mb-1">Sessions</h3>
          <p className="text-sm text-slate-500 mb-4">Signed in on a shared or lost device? End every session at once.</p>
          <button onClick={signOutEverywhere} className="btn-outline px-5 py-2.5 text-sm !text-red-400 hover:!border-red-400"><LogOut size={15} /> Sign out everywhere</button>
        </div>
      </div>
    </div>
  );
}
