import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Package, CalendarDays, TicketPercent, Info, CheckCheck } from 'lucide-react';
import api from '../../services/api';

const ICONS = { order: Package, subscription: CalendarDays, promo: TicketPercent, system: Info, review: Info };
const POLL_MS = 30000;

const ago = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

// Bell with unread count. Polls lightly while the tab is visible.
export default function NotificationBell({ className }) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState([]);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      api.get('/notifications/unread-count').then(({ data }) => setUnread(data.data.unread)).catch(() => {});
    };
    tick();
    const t = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    api.get('/notifications?limit=8').then(({ data }) => { setItems(data.data.notifications); setUnread(data.data.unread); }).catch(() => {});
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.isRead) {
      setUnread((u) => Math.max(0, u - 1));
      api.patch(`/notifications/${n._id}/read`).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    await api.patch('/notifications/read-all').catch(() => {});
    setUnread(0);
    setItems((list) => list.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className={className} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}>
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-[var(--bg-primary)]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-12 w-[340px] max-w-[calc(100vw-2rem)] rounded-3xl border bg-surface shadow-2xl overflow-hidden z-50 origin-top-right">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-card)]">
              <p className="font-semibold text-sm text-ink">Notifications</p>
              {unread > 0 && <button onClick={readAll} className="text-xs text-brand-400 hover:text-brand-300 inline-flex items-center gap-1"><CheckCheck size={13} /> Mark all read</button>}
            </div>
            <div className="max-h-[360px] overflow-y-auto">
              {items.length === 0 ? <p className="text-sm text-slate-500 text-center py-10">You are all caught up</p> : items.map((n) => {
                const Icon = ICONS[n.type] || Info;
                return (
                  <button key={n._id} onClick={() => openItem(n)} className={`w-full text-left flex gap-3 px-5 py-3.5 hover:bg-ink/[0.04] transition-colors ${n.isRead ? '' : 'bg-brand-500/[0.05]'}`}>
                    <span className="w-9 h-9 rounded-xl bg-brand-500/12 text-brand-400 flex items-center justify-center flex-shrink-0"><Icon size={16} /></span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ink truncate">{n.title}</span>
                        {!n.isRead && <span className="w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />}
                      </span>
                      <span className="block text-xs text-slate-400 mt-0.5 line-clamp-2">{n.message}</span>
                      <span className="block text-[11px] text-slate-500 mt-1">{ago(n.createdAt)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
