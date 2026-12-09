import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star, Leaf, Flame, Dumbbell, Wheat, Droplet, ShoppingBag, WheatOff, Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import MealIcon from '../components/shared/MealIcon';
import api, { assetUrl } from '../services/api';
import MealReviews from '../components/shared/MealReviews';
import MealCard from '../components/shared/MealCard';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import toast from 'react-hot-toast';

export default function MealDetail() {
  const { id } = useParams();
  const [meal, setMeal] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const { addItem, openCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();

  const load = useCallback(() => api.get(`/meals/${id}`)
    .then(({ data }) => { setMeal(data.data.meal); setRelated(data.data.related || []); })
    .catch(() => setMeal(null))
    .finally(() => setLoading(false)), [id]);

  useEffect(() => { setLoading(true); setQty(1); load(); window.scrollTo({ top: 0 }); }, [load]);

  // Jump to the reviews when arriving from an order's "rate" link.
  useEffect(() => {
    if (!loading && window.location.hash === '#reviews') setTimeout(() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }), 300);
  }, [loading]);

  const soldOut = meal && (meal.isAvailable === false || meal.stock === 0);
  const maxQty = meal && typeof meal.stock === 'number' ? Math.min(20, meal.stock) : 20;

  const handleAdd = () => {
    if (soldOut) return;
    addItem(meal, isAuthenticated(), qty);
    toast.success(`${meal.name} added to cart`);
    openCart();
  };

  if (loading) return <LoadingSpinner className="min-h-screen" />;
  if (!meal) return <div className="min-h-screen flex items-center justify-center text-slate-400">Meal not found</div>;

  const macros = [
    { label: 'Calories', value: meal.calories, unit: 'kcal', icon: Flame },
    { label: 'Protein', value: meal.protein, unit: 'g', icon: Dumbbell },
    { label: 'Carbs', value: meal.carbs, unit: 'g', icon: Wheat },
    { label: 'Fat', value: meal.fat, unit: 'g', icon: Droplet },
  ];

  return (
    <div className="pt-24 pb-20 px-6 md:px-12 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <Link to="/meals" className="inline-flex items-center gap-2 text-slate-400 hover:text-ink mb-8 transition-colors text-sm">
          <ArrowLeft size={16} /> Back to meals
        </Link>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="card-glass rounded-3xl aspect-square flex items-center justify-center overflow-hidden"
            style={{ background: 'radial-gradient(circle at 50% 55%, rgb(34 197 94 / 0.18), transparent 65%), var(--bg-secondary)' }}>
            {meal.image ? <img src={assetUrl(meal.image)} alt={meal.name} className="w-full h-full object-cover rounded-3xl" /> : (
            <div className="w-56 h-56 rounded-full bg-ink/[0.04] border border-ink/10 flex items-center justify-center">
              <MealIcon meal={meal} size={110} strokeWidth={1.25} className="text-brand-400" />
            </div>
            )}
          </motion.div>
          <div>
            <div className="flex gap-2 mb-4">
              {meal.isVegan && (
                <span className="inline-flex items-center gap-1 bg-brand-500/10 text-brand-400 text-xs font-bold px-3 py-1 rounded-full">
                  <Leaf size={12} /> Vegan
                </span>
              )}
              {meal.isGlutenFree && (
                <span className="inline-flex items-center gap-1 bg-ink/6 text-slate-300 text-xs font-bold px-3 py-1 rounded-full">
                  <WheatOff size={12} /> Gluten free
                </span>
              )}
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-ink mb-3">{meal.name}</h1>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center gap-1 text-sm">
                <Star size={14} className="text-yellow-400 fill-yellow-400" />
                <span className="text-ink font-semibold">{meal.reviewCount ? meal.rating?.toFixed(1) : 'New'}</span>
                <a href="#reviews" className="text-slate-500 hover:text-brand-400 transition-colors">({meal.reviewCount} review{meal.reviewCount === 1 ? '' : 's'})</a>
              </div>
              {meal.category && (
                <span className="text-xs bg-ink/6 text-slate-400 px-2.5 py-1 rounded-lg">
                  {meal.category.name}
                </span>
              )}
            </div>
            <p className="text-slate-400 leading-relaxed mb-6">{meal.description}</p>

            {macros[0].value && (
              <div className="grid grid-cols-4 gap-3 mb-8">
                {macros.map((m) => (
                  <div key={m.label} className="card-glass rounded-xl p-3 text-center">
                    <m.icon size={18} className="text-brand-400 mx-auto mb-1.5" />
                    <div className="font-bold text-ink text-sm">{m.value}{m.unit}</div>
                    <div className="text-[10px] text-slate-500">{m.label}</div>
                  </div>
                ))}
              </div>
            )}

            {meal.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {meal.tags.map((tag) => (
                  <span key={tag} className="text-xs bg-ink/6 text-slate-400 px-2.5 py-1 rounded-lg">{tag}</span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-4 flex-wrap">
              <span className="font-display text-4xl font-bold tracking-tight text-brand-400">₹{meal.price?.toLocaleString("en-IN")}</span>
              {!soldOut && (
                <div className="flex items-center gap-1 card-glass rounded-full p-1">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-ink/5"><Minus size={15} /></button>
                  <span className="w-7 text-center font-semibold" aria-live="polite">{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity" className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-ink/5"><Plus size={15} /></button>
                </div>
              )}
              <button onClick={handleAdd} disabled={soldOut} className="btn-brand flex-1 justify-center py-4 text-base disabled:opacity-50 disabled:cursor-not-allowed">
                <ShoppingBag size={18} /> {soldOut ? 'Sold out' : `Add to cart, ₹${(meal.price * qty).toLocaleString('en-IN')}`}
              </button>
            </div>
            {!soldOut && typeof meal.stock === 'number' && meal.stock <= 5 && <p className="text-xs text-orange-400 mt-3">Only {meal.stock} left today</p>}
          </div>
        </div>

        <MealReviews meal={meal} onChanged={load} />

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="font-display text-2xl font-bold mb-6">You might also like</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {related.map((m) => <MealCard key={m._id} meal={m} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
