import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BadgeCheck, Loader2, Pencil, Trash2, MessageSquareText } from 'lucide-react';
import StarRating from './StarRating';
import api, { errorMessage } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

const ago = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function ReviewForm({ mealId, existing, onSaved, onCancel }) {
  const [rating, setRating] = useState(existing?.rating || 0);
  const [title, setTitle] = useState(existing?.title || '');
  const [comment, setComment] = useState(existing?.comment || '');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error('Choose a star rating');
    setSaving(true);
    try {
      const body = { rating, title: title || undefined, comment: comment || undefined };
      const { data } = existing
        ? await api.patch(`/reviews/${existing._id}`, body)
        : await api.post('/reviews', { mealId, ...body });
      toast.success(data.message);
      onSaved();
    } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
    return undefined;
  };

  return (
    <form onSubmit={submit} className="card-glass rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{existing ? 'Edit your review' : 'Rate this meal'}</p>
        <StarRating value={rating} onChange={setRating} size={22} />
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Headline (optional)" className="input-dark text-sm" />
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={3} placeholder="What did you like? How was the portion and spice level?" className="input-dark text-sm resize-none" />
      <div className="flex gap-2.5">
        <button disabled={saving} className="btn-brand px-5 py-2.5 text-sm disabled:opacity-60">{saving && <Loader2 size={14} className="animate-spin" />} {existing ? 'Save' : 'Post review'}</button>
        {onCancel && <button type="button" onClick={onCancel} className="btn-outline px-5 py-2.5 text-sm">Cancel</button>}
      </div>
    </form>
  );
}

export default function MealReviews({ meal, onChanged }) {
  const { user, isAuthenticated } = useAuthStore();
  const [data, setData] = useState({ reviews: [], myReview: null, meta: null });
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [canReview, setCanReview] = useState(false);

  const load = useCallback(async (p = 1) => {
    const { data: res } = await api.get(`/meals/${meal._id}/reviews?sort=${sort}&page=${p}&limit=5`);
    setData((prev) => ({
      reviews: p === 1 ? res.data.reviews : [...prev.reviews, ...res.data.reviews],
      myReview: res.data.myReview,
      meta: res.meta,
    }));
    setPage(p);
  }, [meal._id, sort]);

  useEffect(() => { load(1); }, [load]);

  // Only customers who received this meal may review it; ask the server which meals qualify.
  useEffect(() => {
    if (!isAuthenticated()) return;
    api.get('/reviews/pending').then(({ data: r }) => setCanReview((r.data.meals || []).some((m) => m._id === meal._id))).catch(() => {});
  }, [meal._id, isAuthenticated]);

  const afterSave = () => { setEditing(false); setCanReview(false); load(1); onChanged?.(); };
  const remove = async () => {
    if (!window.confirm('Delete your review?')) return;
    try { await api.delete(`/reviews/${data.myReview._id}`); toast.success('Review deleted'); afterSave(); } catch (err) { toast.error(errorMessage(err)); }
  };

  const breakdown = meal.ratingBreakdown || {};
  const total = meal.reviewCount || 0;

  return (
    <section id="reviews" className="mt-16 scroll-mt-28">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
        <h2 className="font-display text-2xl font-bold">Ratings and reviews</h2>
        {total > 0 && (
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-dark !w-auto !py-2 text-sm">
            <option value="newest">Newest first</option>
            <option value="highest">Highest rated</option>
            <option value="lowest">Lowest rated</option>
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="card-glass rounded-2xl p-6 h-fit">
          <div className="flex items-end gap-3 mb-1">
            <span className="font-display text-5xl font-bold">{total ? meal.rating.toFixed(1) : '0.0'}</span>
            <span className="text-slate-500 text-sm mb-1.5">out of 5</span>
          </div>
          <StarRating value={meal.rating} size={16} />
          <p className="text-xs text-slate-500 mt-1.5 mb-5">{total} verified review{total === 1 ? '' : 's'}</p>
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((n) => {
              const c = breakdown[n] || 0;
              const pct = total ? Math.round((c / total) * 100) : 0;
              return (
                <div key={n} className="flex items-center gap-2.5 text-xs">
                  <span className="w-3 text-slate-400">{n}</span>
                  <div className="flex-1 h-2 rounded-full bg-ink/8 overflow-hidden">
                    <motion.div className="h-full bg-yellow-400 rounded-full" initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 0.7, delay: (5 - n) * 0.06 }} />
                  </div>
                  <span className="w-8 text-right text-slate-500">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          {data.myReview && !editing && (
            <div className="card-glass rounded-2xl p-5 ring-1 ring-brand-500/40">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-400">Your review</p>
                <div className="flex gap-1">
                  <button onClick={() => setEditing(true)} aria-label="Edit review" className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-brand-400 hover:bg-brand-500/10"><Pencil size={14} /></button>
                  <button onClick={remove} aria-label="Delete review" className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></button>
                </div>
              </div>
              <StarRating value={data.myReview.rating} size={15} />
              {data.myReview.title && <p className="font-semibold text-sm mt-2">{data.myReview.title}</p>}
              {data.myReview.comment && <p className="text-sm text-slate-400 mt-1">{data.myReview.comment}</p>}
            </div>
          )}
          {editing && data.myReview && <ReviewForm mealId={meal._id} existing={data.myReview} onSaved={afterSave} onCancel={() => setEditing(false)} />}
          {!data.myReview && canReview && <ReviewForm mealId={meal._id} onSaved={afterSave} />}
          {!data.myReview && !canReview && (
            <p className="text-sm text-slate-500 flex items-center gap-2"><MessageSquareText size={15} />
              {user ? 'You can review this meal once an order with it has been delivered to you.' : <span><Link to="/login" className="text-brand-400 hover:underline">Sign in</Link> to review meals you have ordered.</span>}
            </p>
          )}

          {data.reviews.filter((r) => r._id !== data.myReview?._id).map((r, i) => (
            <motion.article key={r._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 5) * 0.05 }}
              className="card-glass rounded-2xl p-5">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center text-sm font-bold">{r.user?.name?.[0] || '?'}</span>
                  <div>
                    <p className="text-sm font-semibold leading-tight">{r.user?.name || 'Customer'}</p>
                    <p className="text-[11px] text-slate-500">{ago(r.createdAt)}</p>
                  </div>
                </div>
                <StarRating value={r.rating} size={14} />
              </div>
              {r.title && <p className="font-semibold text-sm">{r.title}</p>}
              {r.comment && <p className="text-sm text-slate-400 mt-1 leading-relaxed">{r.comment}</p>}
              {r.isVerifiedPurchase && <p className="text-[11px] text-brand-400 mt-2.5 inline-flex items-center gap-1"><BadgeCheck size={13} /> Verified purchase</p>}
            </motion.article>
          ))}
          {data.meta && page < data.meta.pages && (
            <button onClick={() => load(page + 1)} className="btn-outline w-full py-2.5 text-sm">Show more reviews</button>
          )}
          {total === 0 && !canReview && <p className="text-sm text-slate-500">No reviews yet.</p>}
        </div>
      </div>
    </section>
  );
}
