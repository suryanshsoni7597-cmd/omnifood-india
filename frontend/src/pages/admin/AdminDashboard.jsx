import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, ShoppingBag, UtensilsCrossed, IndianRupee, ArrowRight, CalendarCheck, Receipt, Star, UserPlus } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import api from '../../services/api';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const STATUS_COLORS = {
  pending: 'text-yellow-400', confirmed: 'text-blue-400', preparing: 'text-purple-400',
  delivering: 'text-orange-400', delivered: 'text-brand-400', cancelled: 'text-red-400',
};
const PIE_COLORS = ['#22c55e','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];
const STATUS_HEX = { delivered: '#22c55e', delivering: '#f97316', preparing: '#a855f7', confirmed: '#3b82f6', pending: '#eab308', cancelled: '#ef4444' };

const ease = [0.22, 1, 0.36, 1];

// Card that rises up from below as it enters the viewport.
const Rise = ({ delay = 0, className = '', children }) => (
  <motion.div
    initial={{ opacity: 0, y: 48 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.25 }}
    transition={{ duration: 0.7, delay, ease }}
    className={className}>
    {children}
  </motion.div>
);

// Chart body that grows upward from the bottom edge of its card.
const GrowUp = ({ delay = 0, children }) => (
  <motion.div
    initial={{ clipPath: 'inset(100% 0 0 0)', y: 24, opacity: 0 }}
    whileInView={{ clipPath: 'inset(0% 0 0 0)', y: 0, opacity: 1 }}
    viewport={{ once: true, amount: 0.3 }}
    transition={{ duration: 0.9, delay, ease }}>
    {children}
  </motion.div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl p-3 text-xs shadow-lg" style={{ background: 'var(--bg-card-solid)', border: '1px solid var(--border-card)' }}>
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === 'number' && p.name?.includes('Revenue') ? `₹${p.value.toLocaleString("en-IN")}` : p.value}</p>
      ))}
    </div>
  );
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useThemeStore();
  const gridStroke = theme === 'light' ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)';
  const tickFill = theme === 'light' ? '#64748b' : '#94a3b8';

  useEffect(() => {
    api.get('/admin/dashboard').then(({ data: d }) => setData(d.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data) return <div className="text-slate-500">Failed to load dashboard</div>;

  const { stats, recentOrders = [], monthlyRevenue = [], ordersByStatus = [], topMeals = [] } = data;

  // The last six calendar months, oldest first, filled with zeros where nothing was sold.
  const now = new Date();
  const revenueChart = Array.from({ length: 6 }, (_, k) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + k, 1);
    const found = monthlyRevenue.find((r) => r._id === d.getMonth() + 1 && r.year === d.getFullYear());
    return { month: MONTHS[d.getMonth()], Revenue: found?.revenue || 0, Orders: found?.count || 0 };
  });
  const last = revenueChart[5].Revenue;
  const prev = revenueChart[4].Revenue;
  const mom = prev ? Math.round(((last - prev) / prev) * 100) : null;

  const pieData = ordersByStatus.map((s) => ({ name: s.status, value: s.count }));
  const maxQty = Math.max(1, ...topMeals.map((m) => m.quantity));

  const kpis = [
    { label: 'Revenue collected', value: `₹${(stats.revenue || 0).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-brand-400', bg: 'bg-brand-500/10', sub: mom === null ? 'Successful payments only' : `${mom >= 0 ? '+' : ''}${mom}% vs last month` },
    { label: 'Orders', value: stats.orders, icon: ShoppingBag, color: 'text-purple-400', bg: 'bg-purple-500/10', sub: `Avg ₹${(stats.averageOrderValue || 0).toLocaleString('en-IN')} per paid order` },
    { label: 'Customers', value: stats.users, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10', sub: `${stats.newUsers} joined in 6 months` },
    { label: 'Active plans', value: stats.activeSubscriptions, icon: CalendarCheck, color: 'text-orange-400', bg: 'bg-orange-500/10', sub: `${stats.meals} meals on the menu` },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Live figures from orders, payments and reviews.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map(({ label, value, icon: Icon, color, bg, sub }, i) => (
          <Rise key={label} delay={i * 0.07} className="card-glass rounded-2xl p-5 hover:-translate-y-0.5 transition-transform duration-300">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center`}>
                <Icon size={18} className={color} />
              </div>
            </div>
            <div className="font-display text-2xl font-bold text-ink">{value}</div>
            <div className="text-xs text-slate-400 mt-1">{label}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{sub}</div>
          </Rise>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Revenue Bar Chart */}
        <Rise delay={0.1} className="lg:col-span-2 card-glass rounded-2xl p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-lg font-bold text-ink">Revenue & Orders</h2>
            <span className="text-xs text-slate-500">Last 6 months</span>
          </div>
          <GrowUp delay={0.25}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={revenueChart} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="rev" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v.toLocaleString("en-IN")}`} />
                <YAxis yAxisId="ord" orientation="right" allowDecimals={false} tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} width={28} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(34,197,94,0.06)' }} />
                <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-slate-400">{v}</span>} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Bar yAxisId="rev" dataKey="Revenue" fill="#22c55e" radius={[6,6,0,0]} maxBarSize={28} animationBegin={350} animationDuration={1100} animationEasing="ease-out" />
                <Bar yAxisId="ord" dataKey="Orders" fill="#3b82f6" radius={[6,6,0,0]} maxBarSize={28} animationBegin={450} animationDuration={1100} animationEasing="ease-out" />
              </BarChart>
            </ResponsiveContainer>
          </GrowUp>
        </Rise>

        {/* Orders by Status Pie */}
        <Rise delay={0.18} className="card-glass rounded-2xl p-6 overflow-hidden">
          <h2 className="font-display text-lg font-bold text-ink mb-6">Order Status</h2>
          {pieData.length > 0 ? (
            <GrowUp delay={0.3}>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" stroke="none"
                    animationBegin={400} animationDuration={1100}>
                    {pieData.map((d, i) => <Cell key={d.name} fill={STATUS_HEX[d.name] || PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="capitalize text-slate-400">{v}</span>} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </GrowUp>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-slate-600 text-sm">No data yet</div>
          )}
        </Rise>
      </div>

      {/* Revenue trend line */}
      <Rise delay={0.1} className="card-glass rounded-2xl p-6 mb-6 overflow-hidden">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-lg font-bold text-ink">Best sellers</h2>
          <span className="text-xs text-slate-500 inline-flex items-center gap-1"><Star size={12} className="text-yellow-400 fill-yellow-400" /> Average rating {stats.averageRating || 'not yet rated'}</span>
        </div>
        <div className="space-y-3.5">
          {topMeals.map((m, i) => (
            <div key={m._id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3">
              <span className="text-xs font-bold text-slate-500">{i + 1}</span>
              <div>
                <div className="flex justify-between text-sm mb-1.5"><span className="text-ink font-medium">{m.name}</span><span className="text-slate-400 text-xs">{m.quantity} sold</span></div>
                <div className="h-2 rounded-full bg-ink/6 overflow-hidden">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" initial={{ width: 0 }} whileInView={{ width: `${(m.quantity / maxQty) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.2 + i * 0.08, ease }} />
                </div>
              </div>
              <span className="text-sm font-semibold text-ink w-20 text-right">₹{(m.revenue || 0).toLocaleString('en-IN')}</span>
            </div>
          ))}
          {topMeals.length === 0 && <p className="text-sm text-slate-500">No sales yet</p>}
        </div>
      </Rise>

      {/* Recent Orders Table */}
      <Rise delay={0.1} className="card-glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-bold text-ink">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs text-brand-400 hover:text-brand-300 transition-colors inline-flex items-center gap-1">View all <ArrowRight size={13} /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-ink/6">
                <th className="pb-3 font-semibold">Order</th>
                <th className="pb-3 font-semibold">Customer</th>
                <th className="pb-3 font-semibold">Items</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {recentOrders.slice(0, 8).map((order) => (
                <tr key={order._id} className="hover:bg-ink/2 transition-colors">
                  <td className="py-3 text-slate-400 font-mono text-xs">{order.orderNumber || order._id.slice(-8).toUpperCase()}</td>
                  <td className="py-3 text-slate-300">{order.user?.name || 'Unknown'}</td>
                  <td className="py-3 text-slate-500">{order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</td>
                  <td className="py-3">
                    <span className={`text-xs font-semibold capitalize ${STATUS_COLORS[order.status] || 'text-slate-400'}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3 text-ink font-semibold text-right">₹{order.total?.toLocaleString("en-IN")}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-slate-500">No orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Rise>
    </div>
  );
}
