import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Menu, X, Sun, Moon, Salad } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useThemeStore } from '../../store/themeStore';
import NotificationBell from './NotificationBell';

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 flex-shrink-0">
      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white shadow-[0_6px_18px_-6px_rgba(34,197,94,0.8)]"><Salad size={18} strokeWidth={2.25} /></div>
      <span className="font-bold text-lg tracking-tight text-ink">
        omnifood<span className="text-brand-500">.</span>
      </span>
    </Link>
  );
}

const roundBtn =
  'relative flex items-center justify-center w-10 h-10 rounded-full text-slate-400 hover:text-ink hover:bg-ink/5 transition-all';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout, isAdmin, isStaff } = useAuthStore();
  const { getCount, toggleCart } = useCartStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const count = getCount();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Go to the sign-in page first, so the page being left never flashes a redirect.
  const handleLogout = async () => { navigate('/login', { replace: true }); await logout(); };

  const navLinks = [
    { to: '/meals', label: 'Meals' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ];

  const isDark = theme === 'dark';
  const cartBadge = count > 0 && (
    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-brand-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-[var(--bg-primary)]">
      {count > 9 ? '9+' : count}
    </span>
  );

  return (
    <>
      {/* Floating pill navigation */}
      <header className="fixed top-0 inset-x-0 z-50 px-4 md:px-8 pt-3">
        <nav className={`max-w-6xl mx-auto h-[60px] pl-4 pr-2 flex items-center justify-between rounded-full border transition-all duration-300 backdrop-blur-xl ${
          scrolled ? 'bg-surface/85 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.45)]' : 'bg-surface/50'
        }`}>
          <Logo />

          <div className="hidden md:flex items-center gap-1 p-1 rounded-full bg-ink/[0.04]">
            {navLinks.map(({ to, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) =>
                  `px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    isActive ? 'bg-brand-500 text-white shadow-[0_6px_16px_-6px_rgba(34,197,94,0.8)]' : 'text-slate-400 hover:text-ink'
                  }`
                }>
                {label}
              </NavLink>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-1">
            <button onClick={toggleTheme} className={roundBtn} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={toggleCart} className={roundBtn} aria-label="Open cart">
              <ShoppingBag size={18} />
              {cartBadge}
            </button>
            {isAuthenticated() && <NotificationBell className={roundBtn} />}
            {isAuthenticated() ? (
              <>
                {isStaff() && (
                  <Link to={isAdmin() ? '/admin' : '/admin/orders'} className="px-3 py-2 text-sm font-medium text-slate-400 hover:text-ink transition-colors">{isAdmin() ? 'Admin' : 'Kitchen'}</Link>
                )}
                <Link to="/dashboard" className="flex items-center gap-2 pl-1 pr-4 py-1 rounded-full border hover:border-brand-500/50 transition-all ml-1">
                  <span className="w-8 h-8 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center text-sm font-bold">
                    {user?.name?.[0] || '?'}
                  </span>
                  <span className="text-sm font-medium text-ink">{user?.name?.split(' ')[0]}</span>
                </Link>
                <button onClick={handleLogout} className="px-3 py-2 text-sm text-slate-400 hover:text-red-400 transition-colors">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-ink transition-colors">Log in</Link>
                <Link to="/signup" className="btn-brand !py-2.5">Get started</Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-1">
            {isAuthenticated() && <NotificationBell className={roundBtn} />}
            <button onClick={toggleCart} className={roundBtn} aria-label="Open cart">
              <ShoppingBag size={18} />
              {cartBadge}
            </button>
            <button className={roundBtn} onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </header>

      {mobileOpen && (
        <div className="fixed inset-x-4 top-[84px] z-40 md:hidden rounded-3xl border p-3 bg-surface shadow-2xl">
          {navLinks.map(({ to, label }) => (
            <NavLink key={to} to={to} onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `block py-3 px-4 rounded-2xl text-base font-medium ${isActive ? 'bg-brand-500/15 text-brand-400' : 'text-ink hover:bg-ink/5'}`}>
              {label}
            </NavLink>
          ))}
          <button onClick={() => { toggleTheme(); setMobileOpen(false); }}
            className="w-full flex items-center gap-2 py-3 px-4 rounded-2xl text-base text-slate-400 hover:bg-ink/5">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
            {isDark ? 'Light mode' : 'Dark mode'}
          </button>
          <div className="h-px bg-ink/10 my-2" />
          {isAuthenticated() ? (
            <>
              <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="block py-3 px-4 text-ink">Dashboard</Link>
              {isStaff() && <Link to={isAdmin() ? '/admin' : '/admin/orders'} onClick={() => setMobileOpen(false)} className="block py-3 px-4 text-ink">{isAdmin() ? 'Admin' : 'Kitchen'}</Link>}
              <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="py-3 px-4 text-left text-red-400">Logout</button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 p-1">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-outline">Log in</Link>
              <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn-brand">Get started</Link>
            </div>
          )}
        </div>
      )}
    </>
  );
}
