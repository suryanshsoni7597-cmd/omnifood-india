import { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Clock, CreditCard, RotateCcw, XCircle, Star, Loader2, Receipt } from 'lucide-react';
import MealIcon from '../components/shared/MealIcon';
import OrderTimeline, { StatusPill } from '../components/shared/OrderTimeline';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import api, { errorMessage } from '../services/api';
import { payForOrder } from '../services/payments';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const LIVE = ['pending', 'confirmed', 'preparing', 'delivering'];
const ease = [0.22, 1, 0.36, 1];

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addItem, openCart } = useCartStore();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => api.get(`/orders/${id}`)
    .then(({ data }) => setOrder(data.data.order))
    .catch((err) => setError(errorMessage(err, 'Order not found'))), [id]);

  useEffect(() => { load(); }, [load]);

  // Live orders refresh themselves so the timeline moves without a reload.
  useEffect(() => {
    if (!order || !LIVE.includes(order.status)) return undefined;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [order, load]);

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setBusy('cancel');
    try {
      const { data } = await api.post(`/orders/${id}/cancel`, { reason: 'Cancelled by customer' });
      setOrder(data.data.order);
      toast.success(data.message || 'Order cancelled');
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(''); }
  };

  const pay = async () => {
    setBusy('pay');
    try {
      await payForOrder(order, user);
      toast.success('Payment successful');
      load();
    } catch (err) { toast.error(err.response ? errorMessage(err) : err.message); } finally { setBusy(''); }
  };

  const reorder = async () => {
    setBusy('reorder');
    try {
      const { data } = await api.post(`/orders/${id}/reorder`);
      const lines = data.data.quote.items;
      for (const l of lines) await addItem({ _id: l.meal, name: l.name, price: l.price, tags: l.tags, image: l.image }, true, l.quantity);
      toast.success('Items added to your cart');
      openCart();
    } catch (err) { toast.error(errorMessage(err, 'Some items are no longer available')); } finally { setBusy(''); }
  };

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center pt-24 px-6 text-center">
        <p className="text-lg font-semibold text-ink mb-2">{error}</p>
        <Link to="/dashboard" className="btn-brand px-6 py-3 mt-4">Back to dashboard</Link>
      </div>
    );
  }
  if (!order) return <LoadingSpinner />;

  const eta = order.estimatedDeliveryAt && new Date(order.estimatedDeliveryAt);
  const canCancel = ['pending', 'confirmed'].includes(order.status);
  const canPay = order.status === 'pending' && order.paymentStatus === 'pending' && order.paymentMethod !== 'cod';

  return (
    <div className="pt-24 pb-20 px-6 md:px-12 min-h-screen text-ink">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate(-1)} aria-label="Back" className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-ink hover:bg-ink/5 transition-all"><ArrowLeft size={20} /></button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Order {order.orderNumber}</h1>
              <StatusPill status={order.status} />
            </div>
            <p className="text-slate-500 text-sm mt-1">Placed {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="lg:col-span-2 card-glass rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold mb-1">Tracking</h2>
            {LIVE.includes(order.status) && eta && (
              <p className="text-sm text-slate-400 mb-6 inline-flex items-center gap-1.5"><Clock size={14} className="text-brand-400" /> Arriving by <strong className="text-brand-400">{eta.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</strong></p>
            )}
            {order.status === 'delivered' && order.deliveredAt && <p className="text-sm text-slate-400 mb-6">Delivered {new Date(order.deliveredAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
            {order.status === 'cancelled' && <p className="text-sm text-slate-400 mb-6">{order.cancelReason || 'This order was cancelled.'}{order.paymentStatus === 'refunded' ? ' Your payment has been refunded.' : ''}</p>}
            <OrderTimeline order={order} />

            <div className="flex flex-wrap gap-2.5 mt-8">
              {canPay && <button onClick={pay} disabled={!!busy} className="btn-brand px-5 py-2.5 text-sm disabled:opacity-60">{busy === 'pay' ? <Loader2 size={15} className="animate-spin" /> : <CreditCard size={15} />} Pay {inr(order.total)}</button>}
              {canCancel && <button onClick={cancel} disabled={!!busy} className="btn-outline px-5 py-2.5 text-sm !text-red-400 hover:!border-red-400 disabled:opacity-60">{busy === 'cancel' ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />} Cancel order</button>}
              {['delivered', 'cancelled'].includes(order.status) && <button onClick={reorder} disabled={!!busy} className="btn-outline px-5 py-2.5 text-sm disabled:opacity-60">{busy === 'reorder' ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />} Order again</button>}
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.08, ease }} className="lg:col-span-3 space-y-6">
            <div className="card-glass rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold mb-4 flex items-center gap-2"><Receipt size={18} className="text-brand-400" /> Items</h2>
              <div className="space-y-3">
                {order.items.map((it) => (
                  <div key={String(it.meal)} className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center flex-shrink-0"><MealIcon meal={it} size={18} /></span>
                    <div className="flex-1 min-w-0">
                      <Link to={`/meals/${it.meal}`} className="text-sm font-medium hover:text-brand-400 transition-colors truncate block">{it.name}</Link>
                      <p className="text-xs text-slate-500">{inr(it.price)} x {it.quantity}</p>
                    </div>
                    <span className="text-sm font-semibold">{inr(it.lineTotal ?? it.price * it.quantity)}</span>
                    {order.status === 'delivered' && (
                      <Link to={`/meals/${it.meal}#reviews`} title="Rate this meal" className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-yellow-400 hover:bg-yellow-400/10 transition-colors"><Star size={15} /></Link>
                    )}
                  </div>
                ))}
              </div>
              <div className="h-px bg-[var(--border-card)] my-5" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
                {order.discount > 0 && <div className="flex justify-between text-brand-400"><span>Discount{order.coupon?.code ? ` (${order.coupon.code})` : ''}</span><span>-{inr(order.discount)}</span></div>}
                <div className="flex justify-between text-slate-400"><span>GST (5%)</span><span>{inr(order.tax)}</span></div>
                <div className="flex justify-between text-slate-400"><span>Delivery</span><span>{order.deliveryFee ? inr(order.deliveryFee) : 'Free'}</span></div>
                <div className="flex justify-between font-bold text-base pt-2"><span>Total</span><span className="text-brand-400">{inr(order.total)}</span></div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="card-glass rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5"><MapPin size={13} /> Delivering to</p>
                <p className="text-sm font-medium">{order.deliveryAddress?.fullName || user?.name}</p>
                <p className="text-sm text-slate-400 leading-relaxed">{order.deliveryAddress?.street}, {order.deliveryAddress?.city}, {order.deliveryAddress?.state} {order.deliveryAddress?.zip}</p>
                {order.notes && <p className="text-xs text-slate-500 mt-2">Note: {order.notes}</p>}
              </div>
              <div className="card-glass rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5"><CreditCard size={13} /> Payment</p>
                <p className="text-sm font-medium">{order.paymentMethod === 'cod' ? 'Cash on delivery' : order.paymentMethod === 'demo' ? 'Online (demo)' : 'Online'}</p>
                <p className={`text-sm capitalize ${order.paymentStatus === 'paid' ? 'text-brand-400' : order.paymentStatus === 'refunded' ? 'text-blue-400' : 'text-yellow-500'}`}>{order.paymentStatus}</p>
              </div>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
