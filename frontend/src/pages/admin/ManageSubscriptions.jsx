import { useEffect, useState } from 'react';
import { RefreshCw, ChevronLeft, ChevronRight, ClipboardList, CircleCheck, CircleX, IndianRupee } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const STATUS_COLORS = {
  active: 'bg-brand-500/15 text-brand-400',
  paused: 'bg-yellow-500/15 text-yellow-400',
  cancelled: 'bg-red-500/15 text-red-400',
};

const PLANS = ['starter', 'complete', 'premium'];
const STATUSES = ['active', 'paused', 'cancelled'];

export default function ManageSubscriptions() {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 15;

  const fetch = () => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: LIMIT });
    if (filterStatus) params.set('status', filterStatus);
    api.get(`/admin/subscriptions?${params}`)
      .then(({ data }) => {
        setSubs(data.data.subscriptions || []);
        setTotal(data.meta?.total || 0);
        setTotalPages(data.meta?.pages || 1);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, [page, filterStatus]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/admin/subscriptions/${id}`, { status });
      toast.success('Status updated');
      fetch();
    } catch (err) { toast.error(errorMessage(err, 'Failed to update')); }
  };

  const PLAN_PRICE = { starter: 2499, complete: 4499, premium: 6999 };
  const monthlyRevenue = subs.filter(s => s.status === 'active').reduce((sum, s) => sum + (s.pricePerMonth || PLAN_PRICE[s.plan] || 0), 0);

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink mb-2">Manage Subscriptions</h1>
      <p className="text-slate-500 text-sm mb-8">{total} total subscriptions</p>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total', value: total, icon: ClipboardList },
          { label: 'Active', value: subs.filter(s => s.status === 'active').length, icon: CircleCheck },
          { label: 'Cancelled', value: subs.filter(s => s.status === 'cancelled').length, icon: CircleX },
          { label: 'Monthly revenue', value: `₹${monthlyRevenue.toLocaleString("en-IN")}`, icon: IndianRupee },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card-glass rounded-2xl p-5">
            <div className="w-10 h-10 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center mb-3"><Icon size={18} /></div>
            <div className="font-display text-2xl font-bold text-ink">{value}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="input-dark w-48">
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={fetch} className="flex items-center gap-2 px-4 py-2.5 card-glass rounded-xl text-sm text-slate-400 hover:text-ink transition-all">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          <div className="card-glass rounded-2xl overflow-hidden mb-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-ink/6">
                    {['User', 'Email', 'Plan', 'Price/mo', 'Status', 'Since', 'Actions'].map(h => (
                      <th key={h} className="px-5 py-4 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {subs.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-12 text-slate-500">No subscriptions found</td></tr>
                  ) : subs.map((sub) => (
                    <tr key={sub._id} className="hover:bg-ink/2 transition-colors">
                      <td className="px-5 py-4 text-slate-200 font-medium">{sub.user?.name || 'Unknown'}</td>
                      <td className="px-5 py-4 text-slate-400 text-xs">{sub.user?.email || 'Not available'}</td>
                      <td className="px-5 py-4">
                        <span className="capitalize text-slate-300 font-medium">{sub.plan}</span>
                      </td>
                      <td className="px-5 py-4 text-ink font-semibold">₹{(sub.pricePerMonth || PLAN_PRICE[sub.plan] || 0).toLocaleString('en-IN')}</td>
                      <td className="px-5 py-4">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${STATUS_COLORS[sub.status] || 'bg-ink/8 text-slate-400'}`}>
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500 whitespace-nowrap">
                        {new Date(sub.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <select value={sub.status} onChange={(e) => updateStatus(sub._id, e.target.value)}
                            className="bg-ink/5 border border-ink/10 text-slate-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-brand-500">
                            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="w-8 h-8 card-glass rounded-lg flex items-center justify-center text-slate-400 hover:text-ink disabled:opacity-40 transition-all">
                  <ChevronLeft size={14} />
                </button>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="w-8 h-8 card-glass rounded-lg flex items-center justify-center text-slate-400 hover:text-ink disabled:opacity-40 transition-all">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
