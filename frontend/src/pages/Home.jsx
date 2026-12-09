import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, Check, Star, Plus, Quote, Flame, Sprout, BrainCircuit, Leaf, Truck, RefreshCw, ChefHat, BarChart3,
  ClipboardList, CalendarCheck, Bike, CookingPot,
} from 'lucide-react';
import MealIcon from '../components/shared/MealIcon';
import { useCartStore } from '../store/cartStore';
import toast from 'react-hot-toast';

const HERO_MEALS = [
  { _id: 'hero-paneer', name: 'Paneer Tikka Bowl', cal: '420 kcal', tag: 'North Indian', price: 299 },
  { _id: 'hero-rajma', name: 'Rajma Brown Rice', cal: '480 kcal', tag: 'Vegan', price: 249 },
  { _id: 'hero-chicken', name: 'Tandoori Chicken', cal: '520 kcal', tag: 'High Protein', price: 349 },
  { _id: 'hero-salad', name: 'Chickpea Salad', cal: '380 kcal', tag: 'Gluten-Free', price: 229 },
];

const FEATURES = [
  { icon: BrainCircuit, title: 'Smart Meal Personalisation', desc: 'Our system learns your dietary needs and taste preferences to curate the perfect Indian meal plan just for you.' },
  { icon: Leaf, title: '100% Fresh Ingredients', desc: 'Every meal is prepared with fresh ingredients sourced from local farms across India. Farm to fork, every day.' },
  { icon: Truck, title: 'Fast Pan-India Delivery', desc: 'Meals delivered across Jaipur, Delhi, Mumbai, Bengaluru, Pune and more. Fresh, hot, guaranteed.' },
  { icon: RefreshCw, title: 'Flexible Subscriptions', desc: 'Pause, skip, or cancel anytime. No lock-in. Your plan, your rules.' },
  { icon: ChefHat, title: 'Expert Indian Chefs', desc: 'Recipes crafted by seasoned Indian chefs. Authentic home-style nutrition at your doorstep.' },
  { icon: BarChart3, title: 'Nutrition Tracking', desc: 'Detailed macro and micronutrient data for every meal. Stay on top of your health goals effortlessly.' },
];

const STEPS = [
  { n: '01', icon: ClipboardList, title: 'Tell us what you like', desc: 'Take a 2-minute quiz about your preferences, allergies, and dietary goals.' },
  { n: '02', icon: CalendarCheck, title: 'Approve your weekly plan', desc: 'We generate a personalised Indian meal plan. Swap meals with one click.' },
  { n: '03', icon: Bike, title: 'Receive your meals', desc: 'Meals delivered daily, right to your door across India. Pause anytime.' },
];

const MEALS = [
  { _id: 'sample-paneer', name: 'Paneer Tikka Bowl', price: 299, cal: '420 kcal', rating: '4.9', reviews: 148, tag: 'North Indian' },
  { _id: 'sample-rajma', name: 'Rajma Brown Rice', price: 249, cal: '480 kcal', rating: '4.8', reviews: 95, tag: 'Vegan', vegan: true },
  { _id: 'sample-khichdi', name: 'Millet Khichdi', price: 219, cal: '360 kcal', rating: '4.7', reviews: 203, tag: 'Gluten-Free', vegan: true },
];

const PLANS = [
  { name: 'Starter', desc: 'Perfect for trying us out', monthlyPrice: 2499, annualPrice: 2124,
    features: ['1 meal per day', 'Order between 11am and 9pm', 'Free delivery', 'Access to latest recipes'] },
  { name: 'Complete', desc: 'Most popular choice', monthlyPrice: 4499, annualPrice: 3824, popular: true,
    features: ['2 meals per day', 'Order 24/7', 'Free delivery', 'Access to latest recipes', 'Free lassi with every order'] },
  { name: 'Premium', desc: 'For the health obsessed', monthlyPrice: 6999, annualPrice: 5949,
    features: ['3 meals per day', 'Order 24/7', 'Free delivery', 'Access to latest recipes', 'Free lassi per order', 'Personal nutrition coaching'] },
];

const TESTIMONIALS = [
  { text: 'Fresh, healthy and delivered on time. Perfect for my busy work schedule.', name: 'Priya Sharma', city: 'Jaipur, Rajasthan', stars: 5 },
  { text: 'Excellent quality meals and very easy subscription process.', name: 'Rahul Verma', city: 'Delhi', stars: 5 },
  { text: 'A great startup with nutritious meals and responsive customer support.', name: 'Neha Gupta', city: 'Mumbai, Maharashtra', stars: 4 },
];

const ease = [0.22, 1, 0.36, 1];
const fadeUp = { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease } } };
const initials = (name) => name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const AVATARS = ['PS', 'RV', 'NG', 'AK', 'SM'];
const reveal = { variants: fadeUp, initial: 'hidden', whileInView: 'visible', viewport: { once: true, margin: '-60px' } };

function SectionHead({ tag, title, sub, center = false }) {
  return (
    <div className={`mb-12 ${center ? 'text-center flex flex-col items-center' : ''}`}>
      <p className="section-tag">{tag}</p>
      <h2 className="section-title">{title}</h2>
      {sub && <p className="section-sub">{sub}</p>}
    </div>
  );
}

// Positions of the four meal chips orbiting the hero plate.
const ORBIT = [
  'top-[4%] left-[2%]',
  'top-[14%] right-0',
  'bottom-[16%] left-0',
  'bottom-[2%] right-[6%]',
];

const plateBg = { background: 'radial-gradient(circle at 50% 60%, rgb(34 197 94 / 0.18), transparent 65%), var(--bg-secondary)' };

export default function Home() {
  const [annualBilling, setAnnualBilling] = useState(false);
  const { addItem } = useCartStore();

  const quickAdd = (m) => {
    addItem({ _id: m._id, name: m.name, price: m.price }, false);
    toast.success(`${m.name} added to cart!`);
  };

  return (
    <div className="text-ink">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-dots [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)] pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full pointer-events-none bg-[radial-gradient(circle,rgb(34_197_94/0.22),transparent_65%)]" />
        <div className="relative max-w-6xl mx-auto px-6 md:px-8 pt-36 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 pl-1.5 pr-4 py-1.5 text-xs font-medium text-brand-400 mb-7">
              <span className="rounded-full bg-brand-500 text-white px-2 py-0.5 text-[10px] font-semibold">NEW</span>
              Healthy meals delivered across India
            </span>
            <h1 className="text-[2.6rem] md:text-[3.6rem] font-bold leading-[1.08] tracking-tight mb-6">
              A healthy Indian meal <span className="gradient-text">delivered to your door</span>, every single day
            </h1>
            <p className="text-base md:text-lg text-slate-400 leading-relaxed max-w-[520px] mb-9">
              The smart 365-days-per-year food subscription delivering authentic, nutritious Indian meals.
              Tailored to your personal tastes and dietary needs.
            </p>
            <div className="flex gap-3 flex-wrap mb-10">
              <Link to="/meals" className="btn-brand !px-7 !py-3.5 !text-[15px]">Start eating well <ArrowRight size={17} /></Link>
              <a href="#how" className="btn-outline !px-7 !py-3.5 !text-[15px]">How it works</a>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex">
                {AVATARS.map((a, i) => (
                  <div key={a} className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 ring-[3px] ring-[var(--bg-primary)] flex items-center justify-center text-[11px] font-bold text-white"
                    style={{ marginLeft: i ? '-10px' : 0, filter: `hue-rotate(${i * 14}deg)` }}>{a}</div>
                ))}
              </div>
              <div className="text-sm">
                <div className="flex items-center gap-1 text-yellow-400">
                  {[...Array(5)].map((_, i) => <Star key={i} size={13} className="fill-yellow-400" />)}
                  <span className="text-ink font-semibold ml-1">4.9/5</span>
                </div>
                <span className="text-slate-400">50,000+ happy eaters across India</span>
              </div>
            </div>
          </motion.div>

          {/* Plate with orbiting meals */}
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15, ease }}
            className="relative w-full max-w-[460px] aspect-square mx-auto">
            <div className="absolute inset-[12%] rounded-full border border-dashed border-brand-500/30 animate-spin-slow" />
            <div className="absolute inset-[22%] rounded-full bg-gradient-to-br from-brand-400/25 to-brand-600/10 border border-brand-500/20 shadow-[0_30px_80px_-30px_rgba(34,197,94,0.6)] flex items-center justify-center">
              <div className="w-[72%] aspect-square rounded-full bg-surface border flex flex-col items-center justify-center shadow-inner">
                <CookingPot className="w-16 h-16 md:w-20 md:h-20 text-brand-400" strokeWidth={1.4} />
                <span className="mt-1 text-[11px] font-semibold text-brand-400 uppercase tracking-widest">Today's thali</span>
              </div>
            </div>
            {HERO_MEALS.map((m, i) => (
              <button key={m.name} onClick={() => quickAdd(m)}
                className={`absolute ${ORBIT[i]} ${i % 2 ? 'animate-float-slow' : 'animate-float'} flex items-center gap-2.5 rounded-2xl border bg-surface/95 will-change-transform pl-2 pr-3 py-2 text-left shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)] hover:border-brand-500/60 transition-colors duration-300 group`}>
                <span className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-400 flex items-center justify-center"><MealIcon meal={m} size={20} /></span>
                <span>
                  <span className="block text-xs font-semibold text-ink leading-tight">{m.name}</span>
                  <span className="flex items-center gap-1.5 text-[10px] text-slate-400">{m.cal}<span className="w-0.5 h-0.5 rounded-full bg-slate-500" />₹{m.price}</span>
                </span>
                <span className="w-6 h-6 rounded-full bg-brand-500/15 text-brand-400 group-hover:bg-brand-500 group-hover:text-white flex items-center justify-center transition-colors">
                  <Plus size={13} />
                </span>
              </button>
            ))}
          </motion.div>
        </div>

        {/* STATS */}
        <div className="relative max-w-6xl mx-auto px-6 md:px-8 pb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 rounded-3xl border overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
            {[['50k+', 'Meals delivered'], ['4.9/5', 'Average rating'], ['365', 'Days per year'], ['7', 'Cities served']].map(([v, l], i) => (
              <div key={l} className={`px-6 py-6 text-center ${i % 2 ? 'border-l' : ''} ${i === 2 ? 'md:border-l' : ''} ${i > 1 ? 'border-t md:border-t-0' : ''}`}>
                <div className="text-3xl font-bold gradient-text">{v}</div>
                <div className="text-sm text-slate-400 mt-1">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES (bento) */}
      <section className="max-w-6xl mx-auto px-6 md:px-8 py-24">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6 items-end mb-12">
          <div>
            <p className="section-tag">Why Omnifood India</p>
            <h2 className="section-title !mb-0">You need more than<br />just great food</h2>
          </div>
          <p className="section-sub lg:justify-self-end">Nutrition, convenience and authentic taste, handled for you every single day of the year.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...reveal}
              className={`group card-glow rounded-3xl p-7 hover:-translate-y-1 ${
                i === 0 ? 'lg:row-span-2 panel-hero flex flex-col justify-end min-h-[220px]'
                : i === FEATURES.length - 1 ? 'md:col-span-2 lg:col-span-3 md:flex md:items-center md:gap-6' : ''
              }`}>
              <div className={`rounded-2xl bg-brand-500/15 text-brand-400 flex items-center justify-center flex-shrink-0 transition-transform duration-500 group-hover:scale-110 ${i === 0 ? 'w-16 h-16 mb-5' : i === FEATURES.length - 1 ? 'w-14 h-14 mb-5 md:mb-0' : 'w-12 h-12 mb-5'}`}>
                <f.icon size={i === 0 ? 30 : i === FEATURES.length - 1 ? 26 : 22} strokeWidth={1.75} />
              </div>
              <div>
                <h3 className={`font-semibold mb-2 ${i === 0 ? 'text-2xl' : 'text-lg'}`}>{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-24" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-6xl mx-auto px-6 md:px-8">
          <SectionHead center tag="How it works" title={<>Your daily dose of health<br />in 3 simple steps</>} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-5 relative">
            <div className="hidden md:block absolute top-[52px] left-[16%] right-[16%] border-t-2 border-dashed border-brand-500/30" />
            {STEPS.map((s) => (
              <motion.div key={s.n} {...reveal} className="relative text-center px-4">
                <div className="relative mx-auto mb-6 w-[104px] h-[104px] rounded-full p-[3px] bg-gradient-to-br from-brand-400 to-brand-600">
                  <div className="w-full h-full rounded-full flex items-center justify-center text-brand-400" style={{ background: 'var(--bg-secondary)' }}><s.icon size={36} strokeWidth={1.6} /></div>
                  <span className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center ring-4 ring-[var(--bg-secondary)]">{s.n}</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed max-w-[260px] mx-auto">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SAMPLE MEALS */}
      <section id="meals" className="max-w-6xl mx-auto px-6 md:px-8 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
          <div>
            <p className="section-tag">Sample meals</p>
            <h2 className="section-title !mb-0">Fresh, authentic<br />Indian meals</h2>
          </div>
          <Link to="/meals" className="btn-outline">See all meals <ArrowRight size={16} /></Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {MEALS.map((m) => (
            <motion.div key={m.name} {...reveal} className="card-glow rounded-[1.75rem] p-2.5 group hover:-translate-y-1">
              <div className="relative h-48 rounded-[1.35rem] flex items-center justify-center" style={plateBg}>
                <div className="w-28 h-28 rounded-full bg-ink/[0.04] border border-ink/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                  <MealIcon meal={m} size={52} strokeWidth={1.5} className="text-brand-400" />
                </div>
                <span className="absolute top-3 left-3 pill bg-surface/90 text-brand-400">{m.vegan ? <><Sprout size={11} /> Vegan</> : m.tag}</span>
                <span className="absolute top-3 right-3 pill bg-surface/90 text-slate-300"><Flame size={11} className="text-orange-400" /> {m.cal}</span>
              </div>
              <div className="px-2.5 pt-4 pb-2">
                <div className="flex items-center gap-1 text-xs text-slate-400 mb-1.5">
                  <Star size={12} className="text-yellow-400 fill-yellow-400" />
                  <span className="font-semibold text-slate-300">{m.rating}</span> ({m.reviews} reviews)
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[15px]">{m.name}</span>
                  <span className="font-bold text-lg">₹{m.price}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-24" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-6xl mx-auto px-6 md:px-8">
          <SectionHead center tag="Pricing" title={<>Eating well without<br />breaking the bank</>} />
          <div className="flex justify-center mb-12 -mt-4">
            <div className="inline-flex p-1 rounded-full border bg-ink/[0.03]">
              {[['Monthly', false], ['Annual', true]].map(([label, val]) => (
                <button key={label} onClick={() => setAnnualBilling(val)}
                  className={`relative px-5 py-2 rounded-full text-sm font-medium transition-colors duration-300 ${
                    annualBilling === val ? 'text-white' : 'text-slate-400 hover:text-ink'
                  }`}>
                  {annualBilling === val && (
                    <motion.span layoutId="home-billing" transition={{ duration: 0.35, ease }}
                      className="absolute inset-0 rounded-full bg-brand-500 shadow-[0_6px_16px_-6px_rgba(34,197,94,0.8)]" />
                  )}
                  <span className="relative flex items-center gap-2">
                    {label}
                    {val && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors duration-300 ${annualBilling ? 'bg-white/25 text-white' : 'bg-brand-500/15 text-brand-400'}`}>Save 15%</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {PLANS.map((p) => (
              <div key={p.name}
                className={`relative rounded-[2rem] ${p.popular ? 'p-[1.5px] bg-gradient-to-b from-brand-400 via-brand-500/60 to-brand-600/20 md:-translate-y-3' : ''}`}>
                <div className={`h-full rounded-[calc(2rem-1.5px)] p-8 flex flex-col ${p.popular ? '' : 'card-glass'}`}
                  style={p.popular ? { background: 'linear-gradient(180deg, rgb(34 197 94 / 0.12), var(--bg-secondary) 45%), var(--bg-secondary)' } : undefined}>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-xl font-semibold">{p.name}</h3>
                    {p.popular && <span className="pill bg-brand-500 text-white"><Star size={11} className="fill-white" /> Most popular</span>}
                  </div>
                  <p className="text-sm text-slate-400 mb-6">{p.desc}</p>
                  <div className="mb-7">
                    <span className="text-[2.6rem] font-bold tracking-tight tabular-nums">
                      ₹{(annualBilling ? p.annualPrice : p.monthlyPrice).toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm text-slate-400">/month</span>
                  </div>
                  <Link to="/signup" className={`${p.popular ? 'btn-brand' : 'btn-outline'} w-full !py-3 mb-7`}>Start eating well</Link>
                  <ul className="space-y-3">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-3 text-sm text-slate-300">
                        <span className="w-5 h-5 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center flex-shrink-0"><Check size={12} strokeWidth={3} /></span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="max-w-6xl mx-auto px-6 md:px-8 py-24">
        <SectionHead center tag="Testimonials" title="What our customers say" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <motion.figure key={t.name} {...reveal} className="card-glow rounded-3xl p-7 relative hover:-translate-y-1">
              <Quote size={40} className="absolute top-5 right-6 text-brand-500/20 fill-brand-500/10" aria-hidden="true" />
              <div className="flex gap-0.5 mb-4">
                {[...Array(5)].map((_, i) => <Star key={i} size={14} className={i < t.stars ? 'text-yellow-400 fill-yellow-400' : 'text-slate-600'} />)}
              </div>
              <blockquote className="text-[15px] text-slate-300 leading-relaxed mb-6">{t.text}</blockquote>
              <figcaption className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-xs font-bold text-white">{initials(t.name)}</div>
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.city}</p>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 md:px-8 pb-20">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-[#16a34a] via-[#22c55e] to-[#4ade80] px-8 py-14 md:p-16 grid md:grid-cols-[1fr_auto] gap-8 items-center">
          <div className="absolute -right-16 -bottom-24 w-80 h-80 rounded-full border-[40px] border-white/10 pointer-events-none" />
          <div className="absolute right-24 -top-16 w-40 h-40 rounded-full bg-white/10 pointer-events-none" />
          <div className="relative">
            <h2 className="text-3xl md:text-[2.6rem] font-bold text-white leading-tight mb-3">Get your first meal free</h2>
            <p className="text-white/85 text-base md:text-lg">Healthy, tasty, and hassle-free. Start your subscription today.</p>
            <p className="text-white/70 text-xs mt-4">Pay via UPI, Google Pay, PhonePe, Paytm, or Card. Cancel anytime.</p>
          </div>
          <div className="relative flex flex-col sm:flex-row md:flex-col xl:flex-row gap-3 md:justify-self-end">
            <Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0f172a] text-white font-semibold px-7 py-3.5 whitespace-nowrap hover:-translate-y-0.5 transition-all">
              Start eating well <ArrowRight size={17} />
            </Link>
            <Link to="/meals" className="inline-flex items-center justify-center rounded-full bg-white/20 backdrop-blur text-white font-semibold px-7 py-3.5 whitespace-nowrap hover:bg-white/30 transition-all">
              See our meals
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
