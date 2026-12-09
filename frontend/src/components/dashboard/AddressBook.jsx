import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Plus, Trash2, Star, Loader2 } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import toast from 'react-hot-toast';

const schema = z.object({
  label: z.string().max(30).optional(),
  fullName: z.string().min(2, 'Enter the recipient name'),
  phone: z.string().regex(/^(\+91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}$/, 'Enter a valid 10-digit mobile number'),
  street: z.string().min(5, 'Enter a valid street address'),
  city: z.string().min(2, 'Enter city'),
  state: z.string().min(2, 'Enter state'),
  zip: z.string().regex(/^[0-9]{6}$/, 'PIN code must be 6 digits'),
});

const FIELDS = [
  ['label', 'Label', 'Home'], ['fullName', 'Recipient name', 'Amit Sharma'], ['phone', 'Mobile', '98765 43210'],
  ['street', 'Street address', '42 MG Road'], ['city', 'City', 'Jaipur'], ['state', 'State', 'Rajasthan'], ['zip', 'PIN code', '302001'],
];

export default function AddressBook() {
  const [list, setList] = useState(null);
  const [adding, setAdding] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { label: 'Home' } });

  useEffect(() => { api.get('/users/me/addresses').then(({ data }) => setList(data.data.addresses)).catch(() => setList([])); }, []);

  const save = async (form) => {
    try {
      const { data } = await api.post('/users/me/addresses', form);
      setList(data.data.addresses); setAdding(false); reset({ label: 'Home' });
      toast.success('Address saved');
    } catch (err) { toast.error(errorMessage(err)); }
  };
  const makeDefault = async (id) => {
    try { const { data } = await api.patch(`/users/me/addresses/${id}`, { isDefault: true }); setList(data.data.addresses); } catch (err) { toast.error(errorMessage(err)); }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try { const { data } = await api.delete(`/users/me/addresses/${id}`); setList(data.data.addresses); toast.success('Address deleted'); } catch (err) { toast.error(errorMessage(err)); }
  };

  if (!list) return <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-brand-400" /></div>;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {list.map((a) => (
          <div key={a._id} className={`card-glass rounded-2xl p-5 ${a.isDefault ? 'ring-1 ring-brand-500/50' : ''}`}>
            <div className="flex items-center justify-between mb-2">
              <p className="font-semibold inline-flex items-center gap-2"><MapPin size={15} className="text-brand-400" /> {a.label || 'Address'}</p>
              {a.isDefault && <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-400">Default</span>}
            </div>
            <p className="text-sm text-slate-400">{a.fullName}{a.phone ? `, ${a.phone}` : ''}</p>
            <p className="text-sm text-slate-500">{a.street}, {a.city}, {a.state} {a.zip}</p>
            <div className="flex gap-4 mt-4 text-xs">
              {!a.isDefault && <button onClick={() => makeDefault(a._id)} className="text-slate-400 hover:text-brand-400 inline-flex items-center gap-1 transition-colors"><Star size={13} /> Make default</button>}
              <button onClick={() => remove(a._id)} className="text-slate-400 hover:text-red-400 inline-flex items-center gap-1 transition-colors"><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        ))}
        {!adding && list.length < 10 && (
          <button onClick={() => setAdding(true)} className="rounded-2xl border-2 border-dashed border-[var(--border-card)] hover:border-brand-500/60 text-slate-400 hover:text-brand-400 p-5 flex flex-col items-center justify-center gap-2 min-h-[140px] transition-colors">
            <Plus size={22} /> <span className="text-sm font-medium">Add address</span>
          </button>
        )}
      </div>
      {adding && (
        <form onSubmit={handleSubmit(save)} className="card-glass rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {FIELDS.map(([name, label, ph]) => (
            <div key={name} className={name === 'street' ? 'sm:col-span-3' : ''}>
              <label className="block text-xs font-semibold text-slate-400 mb-2">{label}</label>
              <input {...register(name)} placeholder={ph} className="input-dark" />
              {errors[name] && <p className="text-red-400 text-xs mt-1">{errors[name].message}</p>}
            </div>
          ))}
          <div className="sm:col-span-3 flex gap-3">
            <button disabled={isSubmitting} className="btn-brand px-5 py-2.5 text-sm">Save address</button>
            <button type="button" onClick={() => setAdding(false)} className="btn-outline px-5 py-2.5 text-sm">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
