import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, TicketPercent, Pencil, Trash2, Loader2, Power } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const EMPTY = { code: '', description: '', type: 'percent', value: '', maxDiscount: '', minOrderValue: '', usageLimit: '', perUserLimit: '1', validUntil: '', firstOrderOnly: false, isActive: true };
const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const state = (c) => {
  if (!c.isActive) return ['Inactive', 'bg-ink/6 text-slate-400'];
  if (c.validUntil && new Date(c.validUntil) < new Date()) return ['Expired', 'bg-red-500/12 text-red-400'];
  if (c.usageLimit && c.usedCount >= c.usageLimit) return ['Used up', 'bg-yellow-500/12 text-yellow-500'];
  return ['Live', 'bg-brand-500/12 text-brand-400'];
};

export default function ManageCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/coupons').then(({ data }) => setCoupons(data.data.coupons || [])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const open = (c) => {
    setEditing(c || null);
    setForm(c ? { ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, c[k] ?? EMPTY[k]])), validUntil: toDateInput(c.validUntil) } : EMPTY);
    setModal(true);
  };

  const save = async () => {
    setSaving(true);
    const body = {
      code: form.code, description: form.description || undefined, type: form.type, value: Number(form.value),
      maxDiscount: form.maxDiscount === '' ? undefined : Number(form.maxDiscount),
      minOrderValue: form.minOrderValue === '' ? undefined : Number(form.minOrderValue),
      usageLimit: form.usageLimit === '' ? undefined : Number(form.usageLimit),
      perUserLimit: form.perUserLimit === '' ? undefined : Number(form.perUserLimit),
      validUntil: form.validUntil ? new Date(`${form.validUntil}T23:59:59`).toISOString() : undefined,
      firstOrderOnly: form.firstOrderOnly, isActive: form.isActive,
    };
    try {
      if (editing) await api.patch(`/coupons/${editing._id}`, body); else await api.post('/coupons', body);
      toast.success(editing ? 'Coupon updated' : 'Coupon created');
      setModal(false); load();
    } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };

  const toggle = async (c) => {
    try { await api.patch(`/coupons/${c._id}`, { isActive: !c.isActive }); load(); } catch (err) { toast.error(errorMessage(err)); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.code}?`)) return;
    try { const { data } = await api.delete(`/coupons/${c._id}`); toast.success(data.message); load(); } catch (err) { toast.error(errorMessage(err)); }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : k === 'code' ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : e.target.value });

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Coupons</h1>
          <p className="text-slate-500 text-sm mt-1">Discounts are checked and applied by the server at checkout.</p>
        </div>
        <button onClick={() => open()} className="btn-brand px-4 py-2.5 text-sm"><Plus size={16} /> New coupon</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {coupons.map((c) => {
          const [label, cls] = state(c);
          return (
            <div key={c._id} className="card-glass rounded-2xl p-5 relative overflow-hidden">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center"><TicketPercent size={20} /></span>
                  <div>
                    <p className="font-mono font-bold text-ink tracking-wide">{c.code}</p>
                    <p className="text-sm text-brand-400 font-semibold">{c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`}{c.maxDiscount ? `, up to ₹${c.maxDiscount}` : ''}</p>
                  </div>
                </div>
                <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${cls}`}>{label}</span>
              </div>
              {c.description && <p className="text-xs text-slate-400 mb-3">{c.description}</p>}
              <div className="grid grid-cols-2 gap-y-1.5 text-xs text-slate-500">
                <span>Min order: {c.minOrderValue ? `₹${c.minOrderValue}` : 'None'}</span>
                <span>Used: {c.usedCount}{c.usageLimit ? ` of ${c.usageLimit}` : ''}</span>
                <span>Per customer: {c.perUserLimit}</span>
                <span>Ends: {c.validUntil ? new Date(c.validUntil).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'Never'}</span>
                {c.firstOrderOnly && <span className="col-span-2 text-blue-400">First order only</span>}
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => open(c)} className="w-8 h-8 bg-blue-500/10 text-blue-400 rounded-lg flex items-center justify-center hover:bg-blue-500/20" title="Edit"><Pencil size={13} /></button>
                <button onClick={() => toggle(c)} className="w-8 h-8 bg-ink/5 text-slate-400 rounded-lg flex items-center justify-center hover:text-ink" title={c.isActive ? 'Deactivate' : 'Activate'}><Power size={13} /></button>
                <button onClick={() => remove(c)} className="w-8 h-8 bg-red-500/10 text-red-400 rounded-lg flex items-center justify-center hover:bg-red-500/20" title="Delete"><Trash2 size={13} /></button>
              </div>
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6" onMouseDown={(e) => e.target === e.currentTarget && setModal(false)}>
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="border rounded-3xl p-7 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" style={{ background: 'var(--bg-card-solid)' }}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-bold text-ink">{editing ? `Edit ${editing.code}` : 'New coupon'}</h2>
                <button onClick={() => setModal(false)} aria-label="Close" className="w-8 h-8 bg-ink/8 rounded-lg flex items-center justify-center text-slate-400 hover:text-ink"><X size={16} /></button>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Code</label><input value={form.code} onChange={set('code')} maxLength={20} placeholder="DIWALI25" className="input-dark font-mono uppercase" /></div>
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Type</label>
                    <select value={form.type} onChange={set('type')} className="input-dark"><option value="percent">Percent off</option><option value="flat">Flat amount off</option></select></div>
                </div>
                <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Description</label><input value={form.description} onChange={set('description')} maxLength={200} placeholder="Shown to customers at checkout" className="input-dark" /></div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">{form.type === 'percent' ? 'Percent' : 'Amount (₹)'}</label><input type="number" min="1" max={form.type === 'percent' ? 90 : undefined} value={form.value} onChange={set('value')} className="input-dark" /></div>
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Max discount (₹)</label><input type="number" min="0" value={form.maxDiscount} onChange={set('maxDiscount')} disabled={form.type === 'flat'} className="input-dark disabled:opacity-50" /></div>
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Min order (₹)</label><input type="number" min="0" value={form.minOrderValue} onChange={set('minOrderValue')} className="input-dark" /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Total uses</label><input type="number" min="1" value={form.usageLimit} onChange={set('usageLimit')} placeholder="Unlimited" className="input-dark" /></div>
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Per customer</label><input type="number" min="1" value={form.perUserLimit} onChange={set('perUserLimit')} className="input-dark" /></div>
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Ends on</label><input type="date" value={form.validUntil} onChange={set('validUntil')} className="input-dark" /></div>
                </div>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" checked={form.firstOrderOnly} onChange={set('firstOrderOnly')} className="rounded text-brand-500" /> First order only</label>
                  <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="rounded text-brand-500" /> Active</label>
                </div>
              </div>
              <div className="flex gap-3 mt-7">
                <button onClick={() => setModal(false)} className="btn-outline flex-1 py-2.5 text-sm">Cancel</button>
                <button onClick={save} disabled={saving} className="btn-brand flex-1 py-2.5 text-sm disabled:opacity-60">{saving && <Loader2 size={14} className="animate-spin" />}{editing ? 'Save changes' : 'Create coupon'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
