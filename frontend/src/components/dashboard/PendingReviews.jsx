import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Star, MessageSquareText } from 'lucide-react';
import MealIcon from '../shared/MealIcon';
import StarRating from '../shared/StarRating';
import api from '../../services/api';

export default function PendingReviews() {
  const [pending, setPending] = useState(null);
  const [mine, setMine] = useState([]);

  useEffect(() => {
    api.get('/reviews/pending').then(({ data }) => setPending(data.data.meals || [])).catch(() => setPending([]));
    api.get('/reviews/mine').then(({ data }) => setMine(data.data.reviews || [])).catch(() => {});
  }, []);

  if (!pending) return <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-brand-400" /></div>;

  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-display text-lg font-bold mb-3">Waiting for your rating</h3>
        {pending.length === 0 ? <p className="text-sm text-slate-500">Nothing to rate right now. Meals you receive will show up here.</p> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pending.map((m) => (
              <Link key={m._id} to={`/meals/${m._id}#reviews`} className="group card-glass rounded-2xl p-4 flex items-center gap-3 hover:border-brand-500/40 transition-colors">
                <span className="w-11 h-11 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center"><MealIcon meal={m} size={20} /></span>
                <span className="flex-1 text-sm font-medium">{m.name}</span>
                <span className="text-xs text-brand-400 inline-flex items-center gap-1 group-hover:gap-1.5 transition-all"><Star size={13} /> Rate</span>
              </Link>
            ))}
          </div>
        )}
      </section>
      <section>
        <h3 className="font-display text-lg font-bold mb-3">Your reviews</h3>
        {mine.length === 0 ? <p className="text-sm text-slate-500">You have not written any reviews yet.</p> : (
          <div className="space-y-3">
            {mine.map((r) => (
              <div key={r._id} className="card-glass rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <Link to={`/meals/${r.meal?._id}`} className="font-semibold text-sm hover:text-brand-400 transition-colors">{r.meal?.name}</Link>
                  <StarRating value={r.rating} size={14} />
                </div>
                {r.title && <p className="text-sm font-medium">{r.title}</p>}
                {r.comment && <p className="text-sm text-slate-400 mt-0.5 flex gap-1.5"><MessageSquareText size={14} className="mt-0.5 flex-shrink-0 text-slate-500" />{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
