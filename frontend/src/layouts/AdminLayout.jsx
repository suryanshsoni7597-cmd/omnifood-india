import { useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation, Link } from 'react-router-dom';
import AnimatedOutlet from '../components/shared/PageTransition';
import { LayoutDashboard, Users, UtensilsCrossed, ShoppingBag, LogOut, CreditCard, Salad, TicketPercent, Store, Menu, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

// Staff run the kitchen board only; everything else is for admins.
const links = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/orders', icon: ShoppingBag, label: 'Orders', staff: true },
  { to: '/admin/meals', icon: UtensilsCrossed, label: 'Meals' },
  { to: '/admin/coupons', icon: TicketPercent, label: 'Coupons' },
  { to: '/admin/users', icon: Users, label: 'Users' },
  { to: '/admin/subscriptions', icon: CreditCard, label: 'Subscriptions' },
];

const Brand = ({ isAdmin }) => (
  <div className="flex items-center gap-2.5">
    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white flex items-center justify-center shadow-[0_6px_18px_-6px_rgba(34,197,94,0.8)]"><Salad size={18} strokeWidth={2.25} /></div>
    <span className="font-display font-bold text-ink">{isAdmin ? 'Admin panel' : 'Kitchen desk'}</span>
  </div>
);

export default function AdminLayout() {
  const { logout, user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  // Go to the sign-in page first, so the page being left never flashes a redirect.
  const handleLogout = async () => { navigate('/login', { replace: true }); await logout(); };

  // On phones the sidebar slides in; close it after navigating or on Escape.
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Phone top bar */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-30 h-16 px-4 flex items-center justify-between bg-surface border-b">
        <Brand isAdmin={isAdmin} />
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}
          className="w-10 h-10 rounded-full bg-ink/5 text-ink flex items-center justify-center"><Menu size={18} /></button>
      </header>

      {/* Backdrop on phones */}
      <div onClick={() => setOpen(false)} aria-hidden="true"
        className={`lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} />

      <aside className={`w-64 lg:w-60 bg-surface border-r flex flex-col fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b flex items-center justify-between">
          <Brand isAdmin={isAdmin} />
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="lg:hidden w-8 h-8 rounded-lg bg-ink/5 text-slate-400 flex items-center justify-center"><X size={16} /></button>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {links.filter((l) => isAdmin || l.staff).map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  isActive ? 'bg-brand-500 text-white shadow-[0_6px_16px_-6px_rgba(34,197,94,0.8)]' : 'text-slate-400 hover:text-ink hover:bg-ink/5'
                }`
              }>
              <Icon size={16} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t">
          <div className="flex items-center gap-3 mb-3 px-3">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-400 to-brand-600 text-white rounded-full flex items-center justify-center text-xs font-bold">{user?.name?.[0]?.toUpperCase() || 'A'}</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate">{user?.name}</p>
              <p className="text-xs text-slate-500">{isAdmin ? 'Administrator' : 'Staff'}</p>
            </div>
          </div>
          <Link to="/" className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-ink rounded-xl hover:bg-ink/5 transition-all mb-1">
            <Store size={14} /> View store
          </Link>
          <button onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-red-400 rounded-xl hover:bg-red-400/5 transition-all">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>
      <div className="lg:ml-60 flex-1 min-w-0 px-4 pt-24 pb-8 sm:px-6 lg:p-8 min-h-screen" style={{ background: 'var(--bg-primary)' }}>
        <AnimatedOutlet />
      </div>
    </div>
  );
}
