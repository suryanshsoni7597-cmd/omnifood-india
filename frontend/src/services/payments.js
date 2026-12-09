import api from './api';

const loadRazorpay = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve(window.Razorpay);
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => resolve(window.Razorpay);
  s.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
  document.body.appendChild(s);
  return undefined;
});

// Pays for an order the server has already priced. The amount always comes from the server.
// In demo mode (no Razorpay keys configured) the server confirms the payment directly.
export async function payForOrder(order, user) {
  const { data } = await api.post('/payments/create-order', { orderId: order._id });
  const gw = data.data;

  if (gw.mode === 'demo') {
    const res = await api.post('/payments/demo-pay', { orderId: order._id });
    return res.data.data.order;
  }

  const Razorpay = await loadRazorpay();
  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      key: gw.key,
      amount: gw.amount,
      currency: gw.currency,
      order_id: gw.razorpayOrderId,
      name: 'Omnifood India',
      description: `Order ${order.orderNumber}`,
      prefill: { name: user?.name, email: user?.email, contact: user?.phone },
      theme: { color: '#22c55e' },
      handler: async (resp) => {
        try {
          const v = await api.post('/payments/verify', { orderId: order._id, ...resp });
          resolve(v.data.data.order);
        } catch (err) { reject(err); }
      },
      modal: { ondismiss: () => reject(new Error('Payment was cancelled. Your order is saved and you can pay from your orders page.')) },
    });
    rzp.on('payment.failed', (r) => reject(new Error(r.error?.description || 'Payment failed')));
    rzp.open();
  });
}
