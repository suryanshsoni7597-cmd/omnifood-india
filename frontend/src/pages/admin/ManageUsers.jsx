import { useCallback, useEffect, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, UserX, UserCheck } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { useAuthStore } from '../../store/authStore';

const ROLE_STYLE = {
  admin: 'bg-brand-500/15 text-brand-400',
  staff: 'bg-blue-500/15 text-blue-400',
  user: 'bg-ink/6 text-slate-400',
};

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const { user: me } = useAuthStore();

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 350); return () => clearTimeout(t); }, [search]);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (debounced) params.set('search', debounced);
    if (role) params.set('role', role);
    api.get(`/admin/users?${params}`)
      .then(({ data }) => { setUsers(data.data.users || []); setMeta(data.meta || { total: 0, pages: 1 }); })
      .finally(() => setLoading(false));
  }, [page, debounced, role]);

  useEffect(() => { load(); }, [load]);

  const update = async (u, changes, msg) => {
    try {
      const { data } = await api.patch(`/admin/users/${u._id}`, changes);
      setUsers((list) => list.map((x) => (x._id === u._id ? data.data.user : x)));
      toast.success(msg);
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Users</h1>
        <p className="text-slate-500 text-sm mt-1">{meta.total} accounts. Changing a role or deactivating an account signs that person out everywhere.</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative w-full max-w-sm">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or email" className="input-dark pl-10 text-sm" />
        </div>
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="input-dark !w-auto text-sm">
          <option value="">All roles</option><option value="user">Customers</option><option value="staff">Staff</option><option value="admin">Admins</option>
        </select>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          <div className="card-glass rounded-2xl overflow-hidden mb-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-ink/6">
                    {['Name', 'Email', 'Role', 'Status', 'Last sign-in', 'Joined', ''].map((h) => <th key={h} className="px-5 py-4 font-semibold whitespace-nowrap">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {users.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-12 text-slate-500">No users found</td></tr>
                  ) : users.map((u) => {
                    const self = u._id === me?._id;
                    return (
                      <tr key={u._id} className="hover:bg-ink/[0.02] transition-colors">
                        <td className="px-5 py-4 text-ink font-medium whitespace-nowrap">{u.name}{self && <span className="text-xs text-slate-500 font-normal"> (you)</span>}</td>
                        <td className="px-5 py-4 text-slate-400 text-xs">{u.email}</td>
                        <td className="px-5 py-4">
                          {self ? <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${ROLE_STYLE[u.role]}`}>{u.role}</span> : (
                            <select value={u.role} onChange={(e) => update(u, { role: e.target.value }, `${u.name} is now ${e.target.value === 'user' ? 'a customer' : e.target.value}`)}
                              className={`text-xs font-semibold px-2 py-1 rounded-lg border-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-500 ${ROLE_STYLE[u.role]}`}>
                              <option value="user">customer</option><option value="staff">staff</option><option value="admin">admin</option>
                            </select>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${u.isActive !== false ? 'text-brand-400' : 'text-red-400'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.isActive !== false ? 'bg-brand-400' : 'bg-red-400'}`} />{u.isActive !== false ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-500 whitespace-nowrap text-xs">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never'}</td>
                        <td className="px-5 py-4 text-slate-500 whitespace-nowrap text-xs">{new Date(u.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
                        <td className="px-5 py-4">
                          {!self && (u.isActive !== false ? (
                            <button onClick={() => window.confirm(`Deactivate ${u.name}? They will be signed out and unable to log in.`) && update(u, { isActive: false }, 'Account deactivated')}
                              title="Deactivate" className="w-8 h-8 bg-red-500/10 text-red-400 rounded-lg flex items-center justify-center hover:bg-red-500/20 transition-all"><UserX size={14} /></button>
                          ) : (
                            <button onClick={() => update(u, { isActive: true }, 'Account reactivated')} title="Reactivate"
                              className="w-8 h-8 bg-brand-500/10 text-brand-400 rounded-lg flex items-center justify-center hover:bg-brand-500/20 transition-all"><UserCheck size={14} /></button>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {meta.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">Page {page} of {meta.pages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page" className="w-8 h-8 card-glass rounded-lg flex items-center justify-center text-slate-400 hover:text-ink disabled:opacity-40"><ChevronLeft size={14} /></button>
                <button onClick={() => setPage((p) => Math.min(meta.pages, p + 1))} disabled={page === meta.pages} aria-label="Next page" className="w-8 h-8 card-glass rounded-lg flex items-center justify-center text-slate-400 hover:text-ink disabled:opacity-40"><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
