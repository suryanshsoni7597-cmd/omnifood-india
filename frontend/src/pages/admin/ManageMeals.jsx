import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, X, Sprout, WheatOff, ImagePlus, Eye, EyeOff, Star, Search, Loader2 } from 'lucide-react';
import MealIcon from '../../components/shared/MealIcon';
import api, { assetUrl, errorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const EMPTY = {
  name: '', description: '', price: '', category: '', tags: '', calories: '', protein: '', carbs: '', fat: '',
  isVegan: false, isGlutenFree: false, isAvailable: true, stock: '',
};
const NUM = ['price', 'calories', 'protein', 'carbs', 'fat'];

export default function ManageMeals() {
  const [meals, setMeals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);

  const load = () => api.get('/meals?limit=60&includeUnavailable=true&sort=newest').then(({ data }) => setMeals(data.data.meals || [])).finally(() => setLoading(false));
  useEffect(() => {
    load();
    api.get('/meals/categories').then(({ data }) => setCategories(data.data.categories || []));
  }, []);
  useEffect(() => () => preview?.startsWith('blob:') && URL.revokeObjectURL(preview), [preview]);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setErrors({}); setFile(null); setPreview(null); setModal(true); };
  const openEdit = (m) => {
    setEditing(m);
    setForm({
      ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, m[k] ?? EMPTY[k]])),
      category: m.category?._id || m.category || '', tags: m.tags?.join(', ') || '', stock: m.stock ?? '',
    });
    setErrors({}); setFile(null); setPreview(m.image ? assetUrl(m.image) : null); setModal(true);
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return toast.error('Use a JPG, PNG or WebP image');
    if (f.size > 2 * 1024 * 1024) return toast.error('Image must be 2 MB or smaller');
    setFile(f); setPreview(URL.createObjectURL(f));
    return undefined;
  };

  const save = async () => {
    setSaving(true); setErrors({});
    const payload = { ...form, tags: form.tags, stock: form.stock === '' ? null : Number(form.stock), category: form.category || undefined };
    NUM.forEach((k) => { payload[k] = form[k] === '' ? undefined : Number(form[k]); });
    try {
      const { data } = editing ? await api.patch(`/meals/${editing._id}`, payload) : await api.post('/meals', payload);
      let meal = data.data.meal;
      if (file) {
        const fd = new FormData();
        fd.append('image', file);
        const up = await api.post(`/meals/${meal._id}/image`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        meal = up.data.data.meal;
      }
      toast.success(editing ? 'Meal updated' : 'Meal created');
      setModal(false); load();
    } catch (err) {
      const fieldErrors = {};
      (err.response?.data?.errors || []).forEach((e) => { fieldErrors[e.field?.replace(/^body\./, '')] = e.message; });
      setErrors(fieldErrors);
      toast.error(errorMessage(err));
    } finally { setSaving(false); }
  };

  const toggleAvailable = async (m) => {
    try {
      await api.patch(`/meals/${m._id}`, { isAvailable: !m.isAvailable });
      setMeals((list) => list.map((x) => (x._id === m._id ? { ...x, isAvailable: !m.isAvailable } : x)));
      toast.success(m.isAvailable ? 'Hidden from the menu' : 'Back on the menu');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete ${m.name}? Meals that have been ordered are hidden instead, so order history stays intact.`)) return;
    try {
      const { data } = await api.delete(`/meals/${m._id}`);
      toast.success(data.message);
      load();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const Err = ({ k }) => (errors[k] ? <p className="text-red-400 text-xs mt-1">{errors[k]}</p> : null);
  const shown = meals.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Meals</h1>
          <p className="text-slate-500 text-sm mt-1">{meals.length} meals, {meals.filter((m) => !m.isAvailable).length} hidden</p>
        </div>
        <button onClick={openCreate} className="btn-brand px-4 py-2.5 text-sm"><Plus size={16} /> Add meal</button>
      </div>

      <div className="relative w-full max-w-sm mb-6">
        <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter meals" className="input-dark pl-10 text-sm" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shown.map((m) => (
          <div key={m._id} className={`card-glass rounded-2xl p-4 flex gap-4 items-start transition-opacity ${m.isAvailable ? '' : 'opacity-60'}`}>
            <div className="w-16 h-16 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center overflow-hidden flex-shrink-0">
              {m.image ? <img src={assetUrl(m.image)} alt="" className="w-full h-full object-cover" /> : <MealIcon meal={m} size={26} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-ink truncate">{m.name}</p>
              <p className="text-brand-400 font-bold text-sm">₹{m.price?.toLocaleString('en-IN')}</p>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                <span className="inline-flex items-center gap-1"><Star size={11} className="text-yellow-400 fill-yellow-400" />{m.reviewCount ? `${m.rating.toFixed(1)} (${m.reviewCount})` : 'No reviews'}</span>
                <span>{m.orderCount || 0} sold</span>
                <span className={typeof m.stock === 'number' && m.stock <= 5 ? 'text-orange-400' : ''}>{typeof m.stock === 'number' ? `${m.stock} in stock` : 'Unlimited'}</span>
                {!m.isAvailable && <span className="text-red-400">Hidden</span>}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <button onClick={() => openEdit(m)} title="Edit" className="w-8 h-8 bg-blue-500/10 text-blue-400 rounded-lg flex items-center justify-center hover:bg-blue-500/20"><Pencil size={13} /></button>
              <button onClick={() => toggleAvailable(m)} title={m.isAvailable ? 'Hide from menu' : 'Show on menu'} className="w-8 h-8 bg-ink/5 text-slate-400 rounded-lg flex items-center justify-center hover:text-ink">{m.isAvailable ? <EyeOff size={13} /> : <Eye size={13} />}</button>
              <button onClick={() => remove(m)} title="Delete" className="w-8 h-8 bg-red-500/10 text-red-400 rounded-lg flex items-center justify-center hover:bg-red-500/20"><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6" onMouseDown={(e) => e.target === e.currentTarget && setModal(false)}>
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="border rounded-3xl p-7 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ background: 'var(--bg-card-solid)' }}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-2xl font-bold text-ink">{editing ? 'Edit meal' : 'Add meal'}</h2>
                <button onClick={() => setModal(false)} aria-label="Close" className="w-8 h-8 bg-ink/8 rounded-lg flex items-center justify-center text-slate-400 hover:text-ink"><X size={16} /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-5 mb-5">
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="aspect-square rounded-2xl border-2 border-dashed border-[var(--border-card)] hover:border-brand-500/60 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-brand-400 overflow-hidden transition-colors">
                  {preview ? <img src={preview} alt="Meal preview" className="w-full h-full object-cover" /> : <><ImagePlus size={26} /><span className="text-xs">Upload photo</span><span className="text-[10px] text-slate-500">JPG, PNG, WebP, 2 MB</span></>}
                </button>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickFile} />
                <div className="space-y-4">
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Name</label><input value={form.name} onChange={set('name')} placeholder="Paneer Tikka Bowl" className="input-dark" /><Err k="name" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Price (₹)</label><input type="number" min="1" value={form.price} onChange={set('price')} placeholder="299" className="input-dark" /><Err k="price" /></div>
                    <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Category</label>
                      <select value={form.category} onChange={set('category')} className="input-dark"><option value="">None</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Description</label><textarea value={form.description} onChange={set('description')} rows={3} placeholder="Describe the meal in a sentence or two" className="input-dark resize-none" /><Err k="description" /></div>
                <div className="grid grid-cols-4 gap-3">
                  {[['calories', 'kcal'], ['protein', 'Protein g'], ['carbs', 'Carbs g'], ['fat', 'Fat g']].map(([k, l]) => (
                    <div key={k}><label className="block text-xs font-semibold text-slate-400 mb-1.5">{l}</label><input type="number" min="0" value={form[k]} onChange={set(k)} className="input-dark" /><Err k={k} /></div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Tags (comma separated)</label><input value={form.tags} onChange={set('tags')} placeholder="North Indian, High Protein" className="input-dark" /></div>
                  <div><label className="block text-xs font-semibold text-slate-400 mb-1.5">Stock today (blank = unlimited)</label><input type="number" min="0" value={form.stock} onChange={set('stock')} placeholder="Unlimited" className="input-dark" /><Err k="stock" /></div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1">
                  {[['isVegan', 'Vegan', Sprout], ['isGlutenFree', 'Gluten-free', WheatOff], ['isAvailable', 'Show on menu', Eye]].map(([k, l, Icon]) => (
                    <label key={k} className="flex items-center gap-2 cursor-pointer text-sm text-slate-300">
                      <input type="checkbox" checked={!!form[k]} onChange={set(k)} className="rounded text-brand-500" /><Icon size={14} className="text-brand-400" /> {l}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 mt-7">
                <button onClick={() => setModal(false)} className="btn-outline flex-1 py-2.5 text-sm">Cancel</button>
                <button onClick={save} disabled={saving} className="btn-brand flex-1 py-2.5 text-sm disabled:opacity-60">{saving && <Loader2 size={14} className="animate-spin" />}{editing ? 'Save changes' : 'Create meal'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
