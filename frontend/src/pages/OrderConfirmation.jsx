import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, Navigation, ArrowRight, MapPin, Clock } from 'lucide-react';
import MealIcon from '../components/shared/MealIcon';
import { motion } from 'framer-motion';
import api from '../services/api';

export default function OrderConfirmation() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 pt-20 pb-10" style={{ color: 'var(--text-primary)' }}>
      <div className="max-w-lg w-full text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
          className="w-24 h-24 bg-brand-500/15 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle size={48} className="text-brand-500" />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h1 className="font-display text-4xl font-bold tracking-tight mb-2" style={{ color: 'var(--text-primary)' }}>{order?.paymentMethod === 'cod' ? 'Order placed' : 'Order confirmed'}</h1>
          <p className="text-slate-400 mb-2">{order?.paymentMethod === 'cod' ? 'Pay when it arrives. Our kitchen has your order.' : 'Payment received. Our kitchen is on it.'}</p>
          <p className="text-slate-500 text-sm mb-8 inline-flex items-center gap-1.5"><Clock size={14} className="text-brand-400" /> Arriving by <strong className="text-brand-400">{order?.estimatedDeliveryAt ? new Date(order.estimatedDeliveryAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : 'about 35 minutes'}</strong></p>
        </motion.div>

        {!loading && order && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="card-glass rounded-2xl p-6 mb-8 text-left">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Order Details</p>
              <p className="text-xs font-mono text-slate-400">{order.orderNumber}</p>
            </div>
            <div className="space-y-2.5 mb-4">
              {order.items?.map((item) => (
                <div key={item._id || item.name} className="flex justify-between text-sm">
                  <span className="text-slate-400 flex items-center gap-2"><MealIcon meal={item} size={15} className="text-brand-400" />{item.name} <span className="text-slate-500">x{item.quantity}</span></span>
                  <span style={{ color: 'var(--text-primary)' }} className="font-medium">
                    ₹{(item.lineTotal ?? item.price * item.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
            <div className="h-px my-3" style={{ background: 'var(--border-card)' }} />
            {order.discount > 0 && <div className="flex justify-between text-sm text-brand-400 mb-1.5"><span>Discount</span><span>-₹{order.discount.toLocaleString('en-IN')}</span></div>}
            <div className="flex justify-between text-sm text-slate-400 mb-1.5"><span>GST and delivery</span><span>₹{(order.tax + order.deliveryFee).toLocaleString('en-IN')}</span></div>
            <div className="flex justify-between font-bold">
              <span style={{ color: 'var(--text-primary)' }}>Total</span>
              <span className="text-brand-400">₹{order.total?.toLocaleString("en-IN")}</span>
            </div>
            {order.deliveryAddress?.street && (
              <div className="mt-4 pt-3 text-xs text-slate-500 flex items-center gap-1.5" style={{ borderTop: '1px solid var(--border-card)' }}>
                <MapPin size={13} className="text-brand-400" /> {order.deliveryAddress.street}, {order.deliveryAddress.city}
              </div>
            )}
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
          className="flex gap-3 justify-center flex-wrap">
          <Link to={`/orders/${id}`} className="btn-brand px-6 py-3">
            <Navigation size={16} /> Track order
          </Link>
          <Link to="/meals" className="btn-outline px-6 py-3">
            Order more <ArrowRight size={16} />
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
