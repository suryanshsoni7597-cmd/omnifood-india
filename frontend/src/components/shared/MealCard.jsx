import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Plus, Check, Flame, Sprout, WheatOff } from 'lucide-react';
import MealIcon from './MealIcon';
import { motion } from 'framer-motion';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { assetUrl } from '../../services/api';
import toast from 'react-hot-toast';

export default function MealCard({ meal }) {
  const [added, setAdded] = useState(false);
  const { addItem } = useCartStore();
  const { isAuthenticated } = useAuthStore();

  const soldOut = meal.isAvailable === false || meal.stock === 0;
  const lowStock = !soldOut && typeof meal.stock === 'number' && meal.stock <= 5;

  const handleAdd = (e) => {
    e.preventDefault();
    if (soldOut) return;
    addItem(meal, isAuthenticated());
    setAdded(true);
    toast.success(`${meal.name} added to cart!`);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="card-glow rounded-[1.75rem] p-2.5 group flex flex-col hover:-translate-y-1">
      {/* Plate */}
      <Link to={`/meals/${meal._id}`}
        className="relative block h-48 rounded-[1.35rem] overflow-hidden"
        style={{ background: 'radial-gradient(circle at 50% 60%, rgb(34 197 94 / 0.18), transparent 65%), var(--bg-secondary)' }}>
        {meal.image ? (
          <img src={assetUrl(meal.image)} alt={meal.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-28 h-28 rounded-full bg-ink/[0.04] border border-ink/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
            <MealIcon meal={meal} size={52} strokeWidth={1.5} className="text-brand-400" />
          </div>
        </div>
        )}
        {(soldOut || lowStock) && (
          <span className={`absolute bottom-3 left-3 pill backdrop-blur ${soldOut ? 'bg-red-500/90 text-white' : 'bg-surface/90 text-orange-400'}`}>{soldOut ? 'Sold out' : `Only ${meal.stock} left`}</span>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {meal.isVegan && <span className="pill bg-surface/90 text-brand-400 backdrop-blur"><Sprout size={11} /> Vegan</span>}
          {meal.isGlutenFree && <span className="pill bg-surface/90 text-slate-300 backdrop-blur"><WheatOff size={11} /> GF</span>}
        </div>
        {meal.calories && (
          <span className="absolute top-3 right-3 pill bg-surface/90 text-slate-300 backdrop-blur">
            <Flame size={11} className="text-orange-400" /> {meal.calories} kcal
          </span>
        )}
      </Link>

      <div className="px-2.5 pt-4 pb-2 flex flex-col flex-1">
        <div className="flex items-center gap-1 text-xs text-slate-400 mb-1.5">
          <Star size={12} className="text-yellow-400 fill-yellow-400" />
          {meal.reviewCount > 0 ? <><span className="font-semibold text-slate-300">{meal.rating?.toFixed(1)}</span>
          <span>({meal.reviewCount} review{meal.reviewCount === 1 ? '' : 's'})</span></> : <span>New on the menu</span>}
        </div>
        <Link to={`/meals/${meal._id}`} className="font-semibold text-[15px] text-ink leading-snug hover:text-brand-400 transition-colors mb-1">
          {meal.name}
        </Link>
        <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 flex-1 mb-4">{meal.description}</p>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 block leading-none mb-1">Price</span>
            <span className="font-bold text-lg text-ink">₹{meal.price?.toLocaleString('en-IN')}</span>
          </div>
          <button onClick={handleAdd} disabled={soldOut} aria-label={`Add ${meal.name} to cart`}
            className={`flex items-center gap-1.5 h-10 rounded-full text-sm font-semibold transition-all ${
              soldOut ? 'px-4 bg-ink/5 text-slate-500 cursor-not-allowed'
              : added
                ? 'px-4 bg-brand-500 text-white'
                : 'px-4 bg-brand-500/15 text-brand-400 hover:bg-brand-500 hover:text-white'
            }`}>
            {added ? <Check size={15} /> : <Plus size={15} />}
            {added ? 'Added' : 'Add'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
