import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, ShoppingBag, ArrowLeft, ArrowRight, Wallet, Banknote, MapPin, Info, ShieldCheck, Plus, Check, TicketPercent, X, Loader2, Truck,
} from 'lucide-react';
import MealIcon from '../components/shared/MealIcon';
import api, { errorMessage } from '../services/api';
import { payForOrder } from '../services/payments';
import useQuote from '../hooks/useQuote';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const addressSchema = z.object({
  label: z.string().max(30).optional(),
  fullName: z.string().min(2, 'Enter the recipient name'),
  phone: z.string().regex(/^(\+91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}$/, 'Enter a valid 10-digit mobile number'),
  street: z.string().min(5, 'Enter a valid street address'),
  city: z.string().min(2, 'Enter city'),
  state: z.string().min(2, 'Enter state'),
  zip: z.string().regex(/^[0-9]{6}$/, 'PIN code must be 6 digits'),
});

const Field = ({ register, errors, name, label, placeholder, maxLength }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-400 mb-2">{label}</label>
    <input {...register(name)} placeholder={placeholder} maxLength={maxLength} className="input-dark" />
    {errors[name] && <p className="text-red-400 text-xs mt-1">{errors[name].message}</p>}
  </div>
);

const PAYMENT_METHODS = [
  { id: 'razorpay', label: 'Pay online', desc: 'UPI, cards, net banking and wallets via Razorpay', icon: Wallet },
  { id: 'cod', label: 'Cash on delivery', desc: 'Pay in cash or UPI when your order arrives', icon: Banknote },
];

const AddressCard = ({ a, selected, onSelect }) => (
  <button type="button" onClick={onSelect}
    className={`text-left p-4 rounded-2xl border transition-all duration-300 ${selected ? 'border-brand-500 bg-brand-500/8' : 'border-[var(--border-card)] hover:border-brand-500/50'}`}>
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-sm font-semibold text-ink">{a.label || 'Address'}</span>
      {selected ? <span className="w-5 h-5 rounded-full bg-brand-500 text-white flex items-center justify-center"><Check size={12} /></span>
        : a.isDefault && <span className="text-[10px] uppercase tracking-wider text-slate-500">Default</span>}
    </div>
    <p className="text-xs text-slate-400 leading-relaxed">{a.fullName}{a.phone ? `, ${a.phone}` : ''}</p>
    <p className="text-xs text-slate-500 leading-relaxed">{a.street}, {a.city}, {a.state} {a.zip}</p>
  </button>
);

export default function Checkout() {
  const { items, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [notes, setNotes] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState('');
  const [offers, setOffers] = useState([]);
  const [placing, setPlacing] = useState(false);
  const [demoMode, setDemoMode] = useState(true);

  const { quote, loading: quoting, couponError } = useQuote(items, coupon);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: 'Home', fullName: user?.name || '', phone: user?.phone || '' },
  });

  useEffect(() => {
    api.get('/users/me/addresses').then(({ data }) => {
      const list = data.data.addresses || [];
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setAddressId(def._id); else setShowNew(true);
    }).catch(() => setShowNew(true));
    api.get('/coupons/available').then(({ data }) => setOffers(data.data.coupons || [])).catch(() => {});
    api.get('/payments/config').then(({ data }) => setDemoMode(data.data.demoMode)).catch(() => {});
  }, []);

  useEffect(() => { if (couponError) toast.error(couponError); }, [couponError]);

  const saveAddress = async (form) => {
    try {
      const { data } = await api.post('/users/me/addresses', { ...form, isDefault: addresses.length === 0 });
      const list = data.data.addresses;
      setAddresses(list);
      setAddressId(list[list.length - 1]._id);
      setShowNew(false);
      reset({ label: 'Home', fullName: user?.name || '', phone: user?.phone || '' });
      toast.success('Address saved');
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const applyCoupon = (code) => {
    const c = (code ?? couponInput).trim().toUpperCase();
    if (!c) return;
    setCouponInput(c);
    setCoupon(c);
  };

  const placeOrder = async () => {
    if (!addressId) return toast.error('Choose or add a delivery address');
    setPlacing(true);
    let order;
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({ mealId: i.meal._id, quantity: i.quantity })),
        couponCode: coupon && !couponError ? coupon : undefined,
        addressId, paymentMethod, notes: notes || undefined,
      });
      order = data.data.order;
    } catch (err) {
      setPlacing(false);
      return toast.error(errorMessage(err, 'Could not place your order'));
    }

    clearCart();
    if (paymentMethod === 'cod') {
      toast.success('Order placed');
      return navigate(`/order-confirmation/${order._id}`);
    }
    try {
      await payForOrder(order, user);
      toast.success('Payment successful');
      navigate(`/order-confirmation/${order._id}`);
    } catch (err) {
      toast.error(err.response ? errorMessage(err) : err.message);
      navigate(`/orders/${order._id}`);
    }
    return undefined;
  };

  if (items.length === 0 && !placing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-24 px-6 text-center">
        <ShoppingBag size={56} className="text-slate-600 mb-6" />
        <h2 className="font-display text-3xl font-bold tracking-tight mb-2 text-ink">Your cart is empty</h2>
        <p className="text-slate-500 mb-8">Add some meals before checking out</p>
        <Link to="/meals" className="btn-brand px-8 py-3.5">Browse meals <ArrowRight size={16} /></Link>
      </div>
    );
  }

  const toFree = quote.freeDeliveryAbove ? quote.freeDeliveryAbove - (quote.subtotal - (quote.discount || 0)) : 0;

  return (
    <div className="pt-24 pb-20 px-6 md:px-12 min-h-screen text-ink">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-10">
          <Link to="/cart" aria-label="Back to cart" className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-ink hover:bg-ink/5 transition-all"><ArrowLeft size={20} /></Link>
          <div>
            <h1 className="font-display text-4xl font-bold tracking-tight">Checkout</h1>
            <p className="text-slate-500 text-sm mt-1 inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-brand-400" /> Prices are confirmed by our server before you pay</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery address */}
            <section className="card-glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-xl font-bold flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center"><MapPin size={18} /></span>
                  Delivery address
                </h2>
                {addresses.length > 0 && !showNew && (
                  <button type="button" onClick={() => setShowNew(true)} className="text-sm text-brand-400 hover:text-brand-300 inline-flex items-center gap-1"><Plus size={15} /> New address</button>
                )}
              </div>

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((a) => <AddressCard key={a._id} a={a} selected={addressId === a._id && !showNew} onSelect={() => { setAddressId(a._id); setShowNew(false); }} />)}
                </div>
              )}

              <AnimatePresence initial={false}>
                {showNew && (
                  <motion.form key="new" onSubmit={handleSubmit(saveAddress)} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                    <div className={`space-y-4 ${addresses.length ? 'mt-5 pt-5 border-t border-[var(--border-card)]' : ''}`}>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Field register={register} errors={errors} name="label" label="Label" placeholder="Home, Office" maxLength={30} />
                        <Field register={register} errors={errors} name="fullName" label="Recipient name" placeholder="Amit Sharma" />
                        <Field register={register} errors={errors} name="phone" label="Mobile number" placeholder="98765 43210" />
                      </div>
                      <Field register={register} errors={errors} name="street" label="Street address" placeholder="42 MG Road, Aravali Nagar" />
                      <div className="grid grid-cols-3 gap-4">
                        <Field register={register} errors={errors} name="city" label="City" placeholder="Jaipur" />
                        <Field register={register} errors={errors} name="state" label="State" placeholder="Rajasthan" />
                        <Field register={register} errors={errors} name="zip" label="PIN code" placeholder="302001" maxLength={6} />
                      </div>
                      <div className="flex gap-3">
                        <button type="submit" disabled={isSubmitting} className="btn-brand px-5 py-2.5 text-sm disabled:opacity-60">Save address</button>
                        {addresses.length > 0 && <button type="button" onClick={() => setShowNew(false)} className="btn-outline px-5 py-2.5 text-sm">Cancel</button>}
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </section>

            {/* Payment */}
            <section className="card-glass rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-5">
                <h2 className="font-display text-xl font-bold flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center"><Wallet size={18} /></span>
                  Payment method
                </h2>
                <Lock size={14} className="text-brand-400 ml-auto" />
                <span className="text-xs text-slate-500">Encrypted</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYMENT_METHODS.map((m) => (
                  <button type="button" key={m.id} onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all duration-300 ${paymentMethod === m.id ? 'border-brand-500 bg-brand-500/8' : 'border-[var(--border-card)] hover:border-brand-500/50'}`}>
                    <span className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${paymentMethod === m.id ? 'bg-brand-500 text-white' : 'bg-ink/5 text-slate-400'}`}><m.icon size={17} /></span>
                    <span>
                      <span className="block text-sm font-semibold">{m.label}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">{m.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
              {paymentMethod === 'razorpay' && demoMode && (
                <div className="mt-4 p-3 bg-yellow-500/8 border border-yellow-500/20 rounded-xl text-xs text-yellow-500 flex items-start gap-2">
                  <Info size={14} className="mt-0.5 flex-shrink-0" />
                  <span>Demo mode: payment is simulated by the server. Add Razorpay keys to the backend .env to take real payments.</span>
                </div>
              )}
              <div className="mt-5">
                <label className="block text-xs font-semibold text-slate-400 mb-2">Delivery notes (optional)</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="Ring the bell, leave at the gate" className="input-dark" />
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="card-glass rounded-2xl p-6 h-fit lg:sticky lg:top-28">
            <h3 className="font-display text-xl font-bold mb-5">Order summary</h3>
            <div className="space-y-2.5 mb-4 max-h-52 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.meal._id} className="flex justify-between text-sm">
                  <span className="text-slate-400 truncate flex-1 mr-2">
                    <MealIcon meal={item.meal} size={14} className="inline -mt-0.5 mr-1.5 text-brand-400" />{item.meal.name} <span className="text-slate-500">x{item.quantity}</span>
                  </span>
                  <span className="font-medium whitespace-nowrap">{inr(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="mb-4">
              {coupon && !couponError ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-brand-500/10 border border-brand-500/30 text-sm">
                  <span className="inline-flex items-center gap-2 text-brand-400 font-semibold"><TicketPercent size={16} /> {coupon}</span>
                  <button type="button" aria-label="Remove coupon" onClick={() => { setCoupon(''); setCouponInput(''); }} className="text-slate-400 hover:text-red-400"><X size={16} /></button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
                    placeholder="Coupon code" className="input-dark !py-2.5 text-sm uppercase" maxLength={20} />
                  <button type="button" onClick={() => applyCoupon()} className="btn-outline px-4 text-sm">Apply</button>
                </div>
              )}
              {!coupon && offers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {offers.slice(0, 3).map((o) => (
                    <button type="button" key={o.code} title={o.description} onClick={() => applyCoupon(o.code)}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-dashed border-brand-500/50 text-brand-400 hover:bg-brand-500/10 transition-colors">{o.code}</button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-px bg-ink/6 my-4" />
            <div className={`space-y-2 text-sm mb-5 transition-opacity ${quoting ? 'opacity-60' : ''}`}>
              <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{inr(quote.subtotal)}</span></div>
              {quote.discount > 0 && <div className="flex justify-between text-brand-400"><span>Discount{quote.coupon?.code ? ` (${quote.coupon.code})` : ''}</span><span>-{inr(quote.discount)}</span></div>}
              <div className="flex justify-between text-slate-400"><span>GST (5%)</span><span>{inr(quote.tax)}</span></div>
              <div className="flex justify-between text-slate-400"><span>Delivery</span><span>{quote.deliveryFee ? inr(quote.deliveryFee) : <span className="text-brand-400">Free</span>}</span></div>
              <div className="flex justify-between font-bold text-base pt-3 border-t border-[var(--border-card)]">
                <span>Total</span><span className="text-brand-400 inline-flex items-center gap-2">{quoting && <Loader2 size={14} className="animate-spin" />}{inr(quote.total)}</span>
              </div>
            </div>
            {quote.deliveryFee > 0 && toFree > 0 && (
              <p className="text-xs text-slate-500 mb-4 inline-flex items-center gap-1.5"><Truck size={13} className="text-brand-400" /> Add {inr(toFree)} more for free delivery</p>
            )}
            <button type="button" onClick={placeOrder} disabled={placing || quoting || showNew}
              className="btn-brand w-full py-4 font-semibold text-base disabled:opacity-60 disabled:cursor-not-allowed">
              {placing ? <><Loader2 size={16} className="animate-spin" /> Processing</>
                : paymentMethod === 'cod' ? <>Place order, {inr(quote.total)}</> : <><Lock size={16} /> Pay {inr(quote.total)}</>}
            </button>
            {showNew && <p className="text-xs text-slate-500 text-center mt-3">Save the new address to continue</p>}
          </aside>
        </div>
      </div>
    </div>
  );
}
