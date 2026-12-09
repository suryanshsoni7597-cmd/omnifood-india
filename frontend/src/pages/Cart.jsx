import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight, ArrowLeft } from 'lucide-react';
import MealIcon from '../components/shared/MealIcon';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { localQuote } from '../hooks/useQuote';
import api from '../services/api';

export default function Cart() {
  const { items, updateItem, removeItem, getTotal, clearCart } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const loggedIn = isAuthenticated();
  const { subtotal, tax, deliveryFee: delivery, total, freeDeliveryAbove } = localQuote(items);
  const toFree = freeDeliveryAbove - subtotal;

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-24 px-6">
        <ShoppingCart size={64} className="text-slate-600 mb-6" />
        <h2 className="font-display text-3xl font-bold tracking-tight text-ink mb-2">Your cart is empty</h2>
        <p className="text-slate-500 mb-8">Add some delicious meals to get started</p>
        <Link to="/meals" className="btn-brand px-8 py-3.5">Browse meals <ArrowRight size={16} /></Link>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-6 md:px-12 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink mb-10">Your Cart</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => (
              <div key={item.meal._id} className="card-glass rounded-2xl p-4 flex gap-4 items-center">
                <div className="w-16 h-16 bg-brand-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MealIcon meal={item.meal} size={28} className="text-brand-400" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-200">{item.meal.name}</p>
                  <p className="text-brand-400 font-bold text-sm">₹{(item.price * item.quantity).toLocaleString("en-IN")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateItem(item.meal._id, item.quantity - 1, loggedIn)}
                    className="w-8 h-8 rounded-lg border border-ink/10 text-slate-400 hover:border-brand-500 flex items-center justify-center transition-all">
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center font-semibold text-ink">{item.quantity}</span>
                  <button onClick={() => updateItem(item.meal._id, item.quantity + 1, loggedIn)}
                    className="w-8 h-8 rounded-lg border border-ink/10 text-slate-400 hover:border-brand-500 flex items-center justify-center transition-all">
                    <Plus size={14} />
                  </button>
                </div>
                <button onClick={() => removeItem(item.meal._id, loggedIn)} className="text-slate-500 hover:text-red-400 transition-colors ml-2">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button onClick={() => { clearCart(); if (loggedIn) api.delete('/cart').catch(() => {}); }} className="text-xs text-slate-500 hover:text-red-400 transition-colors mt-2">
              Clear cart
            </button>
          </div>
          <div className="card-glass rounded-2xl p-6 h-fit">
            <h3 className="font-display text-xl font-bold text-ink mb-6">Order Summary</h3>
            <div className="space-y-3 text-sm mb-6">
              <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>₹{subtotal.toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between text-slate-400"><span>GST (5%)</span><span>₹{tax.toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between text-slate-400"><span>Delivery</span><span>{delivery ? `₹${delivery}` : <span className="text-brand-400">Free</span>}</span></div>
              {toFree > 0 && <p className="text-xs text-slate-500">Add ₹{toFree.toLocaleString('en-IN')} more for free delivery</p>}
              <div className="h-px bg-ink/6 my-3" />
              <div className="flex justify-between font-bold text-ink text-base">
                <span>Total</span><span>₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-4">Coupons can be applied at checkout.</p>
            <Link to={loggedIn ? '/checkout' : '/login?next=/checkout'}
              className="btn-brand w-full block text-center py-3.5 rounded-xl font-semibold">
              {loggedIn ? 'Checkout' : 'Login to Checkout'} <ArrowRight className="inline ml-1" size={16} />
            </Link>
            <Link to="/meals" className="block text-center text-sm text-slate-500 hover:text-ink mt-4 transition-colors">
              <ArrowLeft size={14} className="inline mr-1 -mt-0.5" /> Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
