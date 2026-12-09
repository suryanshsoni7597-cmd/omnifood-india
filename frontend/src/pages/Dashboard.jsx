import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, PackageCheck, IndianRupee, UtensilsCrossed, Plus, ArrowRight, ChevronRight, CalendarDays, MapPin, Star, UserRound,
} from 'lucide-react';
import MealIcon from '../components/shared/MealIcon';
import { StatusPill } from '../components/shared/OrderTimeline';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import SubscriptionPanel from '../components/dashboard/SubscriptionPanel';
import AddressBook from '../components/dashboard/AddressBook';
import PendingReviews from '../components/dashboard/PendingReviews';
import AccountSettings from '../components/dashboard/AccountSettings';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';

const ease = [0.22, 1, 0.36, 1];
const TABS = [
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'plan', label: 'Meal plan', icon: CalendarDays },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'account', label: 'Account', icon: UserRound },
];

function Orders({ orders }) {
  if (orders.length === 0) {
    return (
      <div className="text-center py-20 text-slate-500">
        <Package size={56} className="mx-auto mb-4 opacity-20" />
        <p className="text-lg font-medium mb-2 text-ink">No orders yet</p>
        <p className="text-sm mb-8">Your order history will appear here</p>
        <Link to="/meals" className="btn-brand px-8 py-3.5">Order your first meal <ArrowRight size={16} /></Link>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {orders.map((order, i) => (
        <motion.div key={order._id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: Math.min(i, 8) * 0.05, ease }}>
          <Link to={`/orders/${order._id}`} className="group card-glass rounded-2xl p-5 flex items-center gap-4 hover:border-brand-500/40 transition-colors duration-300">
            <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
              {order.items[0] ? <MealIcon meal={order.items[0]} size={22} className="text-brand-400" /> : <Package size={22} className="text-brand-400" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-ink">{order.orderNumber || `Order ${order._id.slice(-8).toUpperCase()}`}</p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                <span className="inline-block w-1 h-1 rounded-full bg-slate-500 mx-2 align-middle" />{order.items.slice(0, 2).map((it) => it.name).join(', ')}{order.items.length > 2 ? ` and ${order.items.length - 2} more` : ''}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <StatusPill status={order.status} />
              <span className="font-bold text-sm text-ink hidden sm:inline">₹{order.total?.toLocaleString('en-IN')}</span>
              <ChevronRight size={16} className="text-slate-500 group-hover:text-brand-400 group-hover:translate-x-0.5 transition-all" />
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'orders';
  const { user } = useAuthStore();

  useEffect(() => {
    api.get('/orders?scope=mine&limit=50').then(({ data }) => setOrders(data.data.orders || [])).finally(() => setLoading(false));
  }, []);

  const counted = orders.filter((o) => o.status !== 'cancelled');
  const totalSpent = counted.reduce((s, o) => s + (o.total || 0), 0);
  const totalMeals = counted.reduce((s, o) => s + o.items.reduce((ss, it) => ss + it.quantity, 0), 0);
  const delivered = orders.filter((o) => o.status === 'delivered').length;

  if (loading) return <LoadingSpinner className="min-h-screen" />;

  return (
    <div className="pt-24 pb-20 px-6 md:px-12 min-h-screen text-ink">
      <div className="max-w-5xl mx-auto">
        <div className="mb-10 flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0]}</h1>
            <p className="text-slate-500 mt-2 text-sm">Track orders, manage your meal plan and your account.</p>
          </div>
          <Link to="/meals" className="btn-brand px-5 py-2.5 text-sm"><Plus size={16} /> Order meals</Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Total orders', value: orders.length, icon: Package },
            { label: 'Delivered', value: delivered, icon: PackageCheck },
            { label: 'Total spent', value: `₹${totalSpent.toLocaleString('en-IN')}`, icon: IndianRupee },
            { label: 'Meals enjoyed', value: totalMeals, icon: UtensilsCrossed },
          ].map(({ label, value, icon: Icon }, i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: i * 0.07, ease }}
              className="card-glass rounded-2xl p-5 hover:-translate-y-0.5 transition-transform duration-300">
              <div className="w-10 h-10 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center mb-3"><Icon size={18} /></div>
              <div className="font-display text-2xl font-bold">{value}</div>
              <div className="text-xs text-slate-500 mt-1">{label}</div>
            </motion.div>
          ))}
        </div>

        <div className="flex gap-1.5 p-1.5 card-glass rounded-full mb-8 overflow-x-auto no-scrollbar w-fit max-w-full" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setParams(t.id === 'orders' ? {} : { tab: t.id }, { replace: true })}
              className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors duration-300 ${tab === t.id ? 'text-white' : 'text-slate-400 hover:text-ink'}`}>
              {tab === t.id && <motion.span layoutId="dash-tab" className="absolute inset-0 bg-brand-500 rounded-full" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <span className="relative inline-flex items-center gap-1.5"><t.icon size={15} /> {t.label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease }}>
            {tab === 'orders' && <Orders orders={orders} />}
            {tab === 'plan' && <SubscriptionPanel />}
            {tab === 'reviews' && <PendingReviews />}
            {tab === 'addresses' && <AddressBook />}
            {tab === 'account' && <AccountSettings />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
