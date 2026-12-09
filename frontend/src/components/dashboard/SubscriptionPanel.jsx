import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Pause, Play, XCircle, Repeat, SkipForward, Undo2, Loader2, ArrowRight } from 'lucide-react';
import MealIcon from '../shared/MealIcon';
import api, { errorMessage } from '../../services/api';
import toast from 'react-hot-toast';

const day = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const isTomorrowOrLater = (d) => {
  const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + 1);
  return new Date(d) >= t;
};

export default function SubscriptionPanel() {
  const [sub, setSub] = useState(undefined);
  const [meals, setMeals] = useState([]);
  const [swapping, setSwapping] = useState(null); // { date, fromMealId }
  const [busy, setBusy] = useState('');

  useEffect(() => {
    api.get('/subscriptions/me').then(({ data }) => setSub(data.data.subscription)).catch(() => setSub(null));
    api.get('/meals?limit=50').then(({ data }) => setMeals(data.data.meals || [])).catch(() => {});
  }, []);

  const act = async (key, fn, msg) => {
    setBusy(key);
    try {
      const { data } = await fn();
      setSub(data.data.subscription);
      toast.success(msg || data.message);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(''); setSwapping(null); }
  };

  if (sub === undefined) return <div className="py-16 flex justify-center"><Loader2 className="animate-spin text-brand-400" /></div>;

  if (!sub) {
    return (
      <div className="card-glass rounded-3xl p-10 text-center">
        <div className="w-14 h-14 rounded-2xl bg-brand-500/12 text-brand-400 flex items-center justify-center mx-auto mb-4"><CalendarDays size={26} /></div>
        <h3 className="font-display text-2xl font-bold mb-2">No active meal plan</h3>
        <p className="text-slate-500 mb-6 max-w-md mx-auto">Subscribe to get a chef-planned menu delivered every day. Swap any meal or skip a day whenever you like.</p>
        <Link to="/pricing" className="btn-brand px-6 py-3">See plans <ArrowRight size={16} /></Link>
      </div>
    );
  }

  const paused = sub.status === 'paused';
  const pauseUntil = () => {
    const d = new Date(); d.setDate(d.getDate() + 7);
    act('pause', () => api.post(`/subscriptions/${sub._id}/pause`, { until: d.toISOString() }), 'Paused for 7 days');
  };
  const veg = sub.preferences?.vegan;

  return (
    <div className="space-y-6">
      <div className="card-glass rounded-3xl p-6 flex flex-wrap items-center gap-5 justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h3 className="font-display text-2xl font-bold capitalize">{sub.plan} plan</h3>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${paused ? 'bg-yellow-500/12 text-yellow-500' : 'bg-brand-500/12 text-brand-400'}`}>{sub.status}</span>
          </div>
          <p className="text-sm text-slate-400">
            {sub.mealsPerDay} meal{sub.mealsPerDay > 1 ? 's' : ''} a day, ₹{sub.pricePerMonth.toLocaleString('en-IN')} a month, billed {sub.billingCycle}
            {paused && sub.pausedUntil ? `. Resumes ${day(sub.pausedUntil)}` : sub.currentPeriodEnd ? `. Renews ${day(sub.currentPeriodEnd)}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {paused
            ? <button onClick={() => act('resume', () => api.post(`/subscriptions/${sub._id}/resume`))} disabled={!!busy} className="btn-brand px-4 py-2 text-sm">{busy === 'resume' ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} Resume</button>
            : <button onClick={pauseUntil} disabled={!!busy} className="btn-outline px-4 py-2 text-sm">{busy === 'pause' ? <Loader2 size={15} className="animate-spin" /> : <Pause size={15} />} Pause a week</button>}
          <button onClick={() => window.confirm('Cancel your meal plan? You can subscribe again any time.') && act('cancel', () => api.post(`/subscriptions/${sub._id}/cancel`, { reason: 'Cancelled from dashboard' }), 'Subscription cancelled')}
            disabled={!!busy} className="btn-outline px-4 py-2 text-sm !text-red-400 hover:!border-red-400"><XCircle size={15} /> Cancel</button>
        </div>
      </div>

      {sub.status !== 'cancelled' && (
        <div>
          <h4 className="font-display text-lg font-bold mb-3">This week's menu</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sub.weeklyPlan.map((d) => {
              const editable = isTomorrowOrLater(d.date) && !paused;
              return (
                <div key={d.date} className={`card-glass rounded-2xl p-4 transition-opacity duration-300 ${d.skipped ? 'opacity-55' : ''}`}>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold">{day(d.date)}</p>
                    {editable && (
                      <button onClick={() => act(`skip-${d.date}`, () => api.post(`/subscriptions/${sub._id}/skip`, { date: d.date, skipped: !d.skipped }))}
                        className="text-xs text-slate-400 hover:text-brand-400 inline-flex items-center gap-1 transition-colors">
                        {d.skipped ? <><Undo2 size={13} /> Restore</> : <><SkipForward size={13} /> Skip day</>}
                      </button>
                    )}
                  </div>
                  {d.skipped ? <p className="text-xs text-slate-500">No delivery this day</p> : (
                    <ul className="space-y-2">
                      {d.meals.map((m) => (
                        <li key={m._id} className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-brand-500/10 text-brand-400 flex items-center justify-center flex-shrink-0"><MealIcon meal={m} size={15} /></span>
                          <span className="text-sm flex-1 truncate">{m.name}</span>
                          {editable && (
                            <button title="Swap meal" aria-label={`Swap ${m.name}`} onClick={() => setSwapping(swapping?.date === d.date && swapping?.from === m._id ? null : { date: d.date, from: m._id })}
                              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 hover:text-brand-400 hover:bg-brand-500/10 transition-colors"><Repeat size={13} /></button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {swapping?.date === d.date && (
                    <select autoFocus defaultValue="" className="input-dark text-sm mt-3 !py-2"
                      onChange={(e) => e.target.value && act(`swap-${d.date}`, () => api.post(`/subscriptions/${sub._id}/swap`, { date: d.date, fromMealId: swapping.from, toMealId: e.target.value }), 'Meal swapped')}>
                      <option value="" disabled>Choose a replacement</option>
                      {meals.filter((m) => !d.meals.some((x) => x._id === m._id) && (!veg || m.isVegan)).map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 mt-3">Changes can be made up to the day before delivery.</p>
        </div>
      )}
    </div>
  );
}
