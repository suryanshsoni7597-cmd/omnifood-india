import { useEffect, useMemo, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { useAuthStore } from '../store/authStore';

// Same rules the server applies. Used only as a preview for guests; signed-in users
// always see the server's own quote, which is what they will actually be charged.
export const PRICING = { GST_RATE: 0.05, DELIVERY_FEE: 49, FREE_DELIVERY_ABOVE: 999 };

export const localQuote = (items) => {
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = Math.round(subtotal * PRICING.GST_RATE);
  const deliveryFee = subtotal === 0 || subtotal >= PRICING.FREE_DELIVERY_ABOVE ? 0 : PRICING.DELIVERY_FEE;
  return { subtotal, discount: 0, tax, deliveryFee, total: subtotal + tax + deliveryFee, freeDeliveryAbove: PRICING.FREE_DELIVERY_ABOVE, estimated: true };
};

export default function useQuote(items, couponCode) {
  const isAuthed = useAuthStore((s) => !!s.token);
  const key = useMemo(() => items.map((i) => `${i.meal._id}:${i.quantity}`).join(','), [items]);
  const [state, setState] = useState({ quote: localQuote(items), loading: false, couponError: null });

  useEffect(() => {
    if (!isAuthed || items.length === 0) {
      setState({ quote: localQuote(items), loading: false, couponError: null });
      return undefined;
    }
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    const t = setTimeout(async () => {
      const body = { items: items.map((i) => ({ mealId: i.meal._id, quantity: i.quantity })) };
      try {
        const { data } = await api.post('/orders/quote', couponCode ? { ...body, couponCode } : body);
        if (!cancelled) setState({ quote: data.data.quote, loading: false, couponError: null });
      } catch (err) {
        if (cancelled) return;
        // A bad coupon should not hide the totals: quote again without it.
        if (couponCode) {
          try {
            const { data } = await api.post('/orders/quote', body);
            if (!cancelled) setState({ quote: data.data.quote, loading: false, couponError: errorMessage(err) });
            return;
          } catch { /* fall through */ }
        }
        setState({ quote: localQuote(items), loading: false, couponError: null, error: errorMessage(err) });
      }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, couponCode, isAuthed]);

  return state;
}
