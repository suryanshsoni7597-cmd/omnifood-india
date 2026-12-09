import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Check, ArrowRight, Smartphone, CreditCard, Landmark, Wallet, Loader2 } from 'lucide-react';

const PLANS = [
  { name: 'Starter', desc: 'Perfect for trying us out', monthlyPrice: 2499, annualPrice: 2124, features: ['1 meal per day', 'Order 11 AM to 9 PM', 'Free delivery', 'Latest recipes'] },
  { name: 'Complete', desc: 'Our most popular plan', monthlyPrice: 4499, annualPrice: 3824, popular: true, features: ['2 meals per day', 'Order 24/7', 'Free delivery', 'Latest recipes', 'Free lassi per order'] },
  { name: 'Premium', desc: 'For the health obsessed', monthlyPrice: 6999, annualPrice: 5949, features: ['3 meals per day', 'Order 24/7', 'Free delivery', 'Latest recipes', 'Free lassi per order', 'Personal nutrition coach'] },
];

const PAY = [
  { icon: Smartphone, label: 'UPI' },
  { icon: Wallet, label: 'Wallets' },
  { icon: CreditCard, label: 'Cards' },
  { icon: Landmark, label: 'Net Banking' },
];

const ease = [0.22, 1, 0.36, 1];

export default function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [current, setCurrent] = useState(null);
  const [busy, setBusy] = useState('');
  const { user, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated()) api.get('/subscriptions/me').then(({ data }) => setCurrent(data.data.subscription)).catch(() => {});
  }, [isAuthenticated]);

  const subscribe = async (planName) => {
    if (!isAuthenticated()) return navigate('/signup', { state: { from: '/pricing' } });
    const plan = planName.toLowerCase();
    setBusy(plan);
    try {
      await api.post('/subscriptions', { plan, billingCycle: annual ? 'annual' : 'monthly', preferences: user?.preferences });
      toast.success(`Welcome to ${planName}. Your first week's menu is ready.`);
      navigate('/dashboard?tab=plan');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(''); }
    return undefined;
  };
  return (
    <div className="pt-32 pb-20 px-6 md:px-12 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <p className="section-tag justify-center">Pricing</p>
          <h1 className="section-title mb-3">Choose your plan</h1>
          <p className="text-slate-500">All plans include a 7-day free trial. Cancel anytime.</p>
          <div className="flex items-center justify-center gap-2 flex-wrap mt-4">
            {PAY.map(({ icon: Icon, label }) => (
              <span key={label} className="pill pill-muted"><Icon size={12} /> {label}</span>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 mt-8 rounded-full border bg-surface/60">
            {[['Monthly', false], ['Annual', true]].map(([label, val]) => (
              <button key={label} onClick={() => setAnnual(val)}
                className={`relative px-5 py-2 rounded-full text-sm font-semibold transition-colors duration-300 ${annual === val ? 'text-white' : 'text-slate-400 hover:text-ink'}`}>
                {annual === val && (
                  <motion.span layoutId="pricing-toggle" transition={{ duration: 0.35, ease }}
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-brand-500 to-brand-600" />
                )}
                <span className="relative flex items-center gap-2">
                  {label}
                  {val && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${annual ? 'bg-white/20' : 'bg-brand-500/15 text-brand-400'}`}>Save 15%</span>}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-16 items-stretch">
          {PLANS.map((plan, i) => (
            <motion.div key={plan.name}
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: i * 0.08, ease }}
              className={`relative rounded-[1.75rem] p-8 flex flex-col transition-all duration-300 hover:-translate-y-1 ${plan.popular ? 'card-glass border-brand-500/60 shadow-[0_24px_60px_-28px_rgba(34,197,94,0.6)]' : 'card-glass'}`}>
              {plan.popular && <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-br from-brand-500 to-brand-600 text-white text-xs font-bold px-4 py-1 rounded-full whitespace-nowrap">Most popular</span>}
              <h3 className="font-display text-2xl font-bold text-ink mb-1">{plan.name}</h3>
              <p className="text-xs text-slate-500 mb-6">{plan.desc}</p>
              <div className="mb-6">
                <span className="font-display text-5xl font-bold tracking-tight text-ink tabular-nums">₹{(annual ? plan.annualPrice : plan.monthlyPrice).toLocaleString('en-IN')}</span>
                <span className="text-sm text-slate-500"> /mo</span>
                <p className={`text-xs text-brand-400 mt-1 transition-opacity duration-300 ${annual ? 'opacity-100' : 'opacity-0'}`}>
                  Save ₹{((plan.monthlyPrice - plan.annualPrice) * 12).toLocaleString('en-IN')} a year
                </p>
              </div>
              {current?.plan === plan.name.toLowerCase() ? (
                <Link to="/dashboard?tab=plan" className="btn-outline w-full py-3 mb-6">Your current plan</Link>
              ) : (
                <button onClick={() => subscribe(plan.name)} disabled={!!busy || !!current}
                  title={current ? 'Cancel your current plan from the dashboard to switch' : undefined}
                  className={`${plan.popular ? 'btn-brand' : 'btn-outline'} w-full py-3 mb-6 disabled:opacity-60`}>
                  {busy === plan.name.toLowerCase() ? <Loader2 size={16} className="animate-spin" /> : null}
                  {current ? 'Switch from dashboard' : 'Start eating well'}
                </button>
              )}
              <ul className="space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-slate-400">
                    <span className="w-5 h-5 rounded-full bg-brand-500/12 flex items-center justify-center flex-shrink-0">
                      <Check size={12} className="text-brand-400" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <div className="text-center">
          <p className="text-slate-400 mb-2">Questions? We're here to help.</p>
          <Link to="/contact" className="text-brand-400 hover:text-brand-300 font-medium inline-flex items-center gap-1.5">
            Contact us <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
