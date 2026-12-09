import { motion } from 'framer-motion';
import { ClipboardList, CircleCheck, ChefHat, Bike, PackageCheck, XCircle } from 'lucide-react';

export const STEPS = [
  { key: 'pending', label: 'Order placed', icon: ClipboardList },
  { key: 'confirmed', label: 'Confirmed', icon: CircleCheck },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'delivering', label: 'Out for delivery', icon: Bike },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
];

const time = (d) => new Date(d).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' });

// Vertical progress timeline built from the order's status history.
export default function OrderTimeline({ order }) {
  const history = order.statusHistory || [];
  const at = Object.fromEntries(history.map((h) => [h.status, h]));
  const cancelled = order.status === 'cancelled';
  const steps = cancelled
    ? [...STEPS.filter((s) => at[s.key]), { key: 'cancelled', label: 'Cancelled', icon: XCircle }]
    : STEPS;
  const currentIdx = steps.findIndex((s) => s.key === order.status);

  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const done = i <= currentIdx;
        const current = i === currentIdx;
        const event = at[s.key];
        const bad = s.key === 'cancelled';
        return (
          <motion.li key={s.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex gap-4 pb-7 last:pb-0">
            {i < steps.length - 1 && (
              <span className="absolute left-[19px] top-10 bottom-0 w-0.5 rounded-full bg-ink/10 overflow-hidden">
                <motion.span className="block w-full bg-brand-500 origin-top" initial={{ scaleY: 0 }} animate={{ scaleY: i < currentIdx ? 1 : 0 }}
                  transition={{ delay: 0.2 + i * 0.12, duration: 0.5 }} style={{ height: '100%' }} />
              </span>
            )}
            <span className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-500 ${
              bad ? 'bg-red-500/15 text-red-400' : done ? 'bg-brand-500 text-white' : 'bg-ink/5 text-slate-500'}`}>
              <s.icon size={18} />
              {current && !bad && order.status !== 'delivered' && <span className="absolute inset-0 rounded-full bg-brand-500/40 animate-ping" />}
            </span>
            <div className="pt-1.5">
              <p className={`text-sm font-semibold ${done ? 'text-ink' : 'text-slate-500'}`}>{s.label}</p>
              {event && <p className="text-xs text-slate-500 mt-0.5">{time(event.at)}{event.note ? `, ${event.note}` : ''}</p>}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

export const STATUS_STYLES = {
  pending: 'bg-yellow-500/12 text-yellow-500',
  confirmed: 'bg-blue-500/12 text-blue-400',
  preparing: 'bg-orange-500/12 text-orange-400',
  delivering: 'bg-purple-500/12 text-purple-400',
  delivered: 'bg-brand-500/12 text-brand-400',
  cancelled: 'bg-red-500/12 text-red-400',
};

export const StatusPill = ({ status }) => (
  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${STATUS_STYLES[status] || 'bg-ink/5 text-slate-400'}`}>{status}</span>
);
