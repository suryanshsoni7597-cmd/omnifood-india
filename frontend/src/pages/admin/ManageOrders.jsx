import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, RefreshCw, ChevronLeft, ChevronRight, CircleCheck, ChefHat, Bike, PackageCheck, XCircle, Loader2, ChevronDown, MapPin } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import OrderTimeline, { StatusPill } from '../../components/shared/OrderTimeline';

// The next step the kitchen can take from each status. Mirrors ORDER_FLOW on the server.
const NEXT = {
  pending: [{ to: 'confirmed', label: 'Confirm', icon: CircleCheck }, { to: 'cancelled', label: 'Reject', icon: XCircle, danger: true }],
  confirmed: [{ to: 'preparing', label: 'Start preparing', icon: ChefHat }, { to: 'cancelled', label: 'Cancel', icon: XCircle, danger: true }],
  preparing: [{ to: 'delivering', label: 'Out for delivery', icon: Bike }],
  delivering: [{ to: 'delivered', label: 'Mark delivered', icon: PackageCheck }],
};
const FILTERS = ['', 'pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled'];
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function ManageOrders() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState('');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 350); return () => clearTimeout(t); }, [search]);

  const load = useCallback((quiet) => {
    if (!quiet) setLoading(true);
    const params = new URLSearchParams({ page, limit: 20 });
    if (status) params.set('status', status);
    if (debounced) params.set('search', debounced);
    return api.get(`/orders?${params}`)
      .then(({ data }) => { setOrders(data.data.orders || []); setMeta(data.meta || { total: 0, pages: 1 }); })
      .finally(() => setLoading(false));
  }, [page, status, debounced]);

  useEffect(() => { load(); }, [load]);
  // Keep the board fresh for the kitchen.
  useEffect(() => { const t = setInterval(() => load(true), 20000); return () => clearInterval(t); }, [load]);

  const move = async (order, to) => {
    let note;
    if (to === 'cancelled') {
      note = window.prompt('Reason for cancelling (shown to the customer)', 'Item unavailable');
      if (note === null) return;
    }
    setBusy(`${order._id}:${to}`);
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status: to, note: note || undefined });
      setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, ...data.data.order, user: o.user } : o)));
      toast.success(data.message);
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(''); }
  };

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Orders</h1>
          <p className="text-slate-500 text-sm mt-1">{meta.total} orders. Each order can only move one step forward, and every change is recorded.</p>
        </div>
        <button onClick={() => load()} className="btn-outline px-4 py-2 text-sm"><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative w-full max-w-xs">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order number" className="input-dark pl-10 text-sm" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {FILTERS.map((f) => (
            <button key={f || 'all'} onClick={() => { setStatus(f); setPage(1); }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition-all ${status === f ? 'bg-brand-500 border-brand-500 text-white' : 'border-[var(--border-card)] text-slate-400 hover:text-ink'}`}>{f || 'All'}</button>
          ))}
        </div>
      </div>

      {loading ? <LoadingSpinner /> : orders.length === 0 ? (
        <div className="card-glass rounded-2xl text-center py-16 text-slate-500">No orders match these filters</div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const open = expanded === o._id;
            return (
              <div key={o._id} className="card-glass rounded-2xl overflow-hidden">
                <div className="p-4 flex flex-wrap items-center gap-4">
                  <button onClick={() => setExpanded(open ? null : o._id)} className="flex items-center gap-3 flex-1 min-w-[240px] text-left" aria-expanded={open}>
                    <ChevronDown size={16} className={`text-slate-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                    <div>
                      <p className="font-mono text-xs text-slate-400">{o.orderNumber}</p>
                      <p className="text-sm font-semibold text-ink">{o.user?.name || 'Customer'} <span className="text-slate-500 font-normal">, {o.items.reduce((s, i) => s + i.quantity, 0)} items</span></p>
                    </div>
                  </button>
                  <div className="text-xs text-slate-500 whitespace-nowrap">{new Date(o.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                  <div className="text-sm font-semibold text-ink w-20 text-right">{inr(o.total)}</div>
                  <div className="w-24 flex flex-col items-start gap-1">
                    <StatusPill status={o.status} />
                    <span className={`text-[10px] uppercase tracking-wider ${o.paymentStatus === 'paid' ? 'text-brand-400' : o.paymentStatus === 'refunded' ? 'text-blue-400' : 'text-yellow-500'}`}>{o.paymentMethod === 'cod' ? 'COD' : 'Online'}, {o.paymentStatus}</span>
                  </div>
                  <div className="flex gap-2 min-w-[220px] justify-end">
                    {(NEXT[o.status] || []).map((n) => (
                      <button key={n.to} onClick={() => move(o, n.to)} disabled={!!busy}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all disabled:opacity-50 ${n.danger ? 'text-red-400 hover:bg-red-500/10' : 'bg-brand-500 text-white hover:bg-brand-600'}`}>
                        {busy === `${o._id}:${n.to}` ? <Loader2 size={13} className="animate-spin" /> : <n.icon size={13} />} {n.label}
                      </button>
                    ))}
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                      <div className="px-6 pb-6 pt-2 grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[var(--border-card)]">
                        <div className="md:col-span-2 pt-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Items</p>
                          {o.items.map((it) => (
                            <div key={String(it.meal)} className="flex justify-between text-sm py-1">
                              <span className="text-slate-300">{it.quantity} x {it.name}</span><span className="text-slate-400">{inr(it.lineTotal ?? it.price * it.quantity)}</span>
                            </div>
                          ))}
                          {o.discount > 0 && <div className="flex justify-between text-sm py-1 text-brand-400"><span>Coupon {o.coupon?.code}</span><span>-{inr(o.discount)}</span></div>}
                          <p className="text-xs text-slate-500 mt-4 flex items-start gap-1.5"><MapPin size={13} className="mt-0.5 text-brand-400" />{o.deliveryAddress?.fullName ? `${o.deliveryAddress.fullName}, ` : ''}{o.deliveryAddress?.street}, {o.deliveryAddress?.city} {o.deliveryAddress?.zip}{o.deliveryAddress?.phone ? `, ${o.deliveryAddress.phone}` : ''}</p>
                          {o.notes && <p className="text-xs text-yellow-500 mt-2">Customer note: {o.notes}</p>}
                          <Link to={`/orders/${o._id}`} className="text-xs text-brand-400 hover:underline mt-3 inline-block">Open customer view</Link>
                        </div>
                        <div className="pt-4"><OrderTimeline order={o} /></div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {meta.pages > 1 && (
        <div className="flex items-center justify-between mt-5">
          <p className="text-xs text-slate-500">Page {page} of {meta.pages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page" className="w-8 h-8 card-glass rounded-lg flex items-center justify-center text-slate-400 hover:text-ink disabled:opacity-40"><ChevronLeft size={14} /></button>
            <button onClick={() => setPage((p) => Math.min(meta.pages, p + 1))} disabled={page === meta.pages} aria-label="Next page" className="w-8 h-8 card-glass rounded-lg flex items-center justify-center text-slate-400 hover:text-ink disabled:opacity-40"><ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
