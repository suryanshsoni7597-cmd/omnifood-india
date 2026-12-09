# 🇮🇳 Omnifood India

**Healthy Meals Delivered Across India**

A full-stack food delivery subscription platform — React + Vite frontend, Node.js + Express backend, MongoDB, JWT auth, Razorpay payments.

---

## 👥 Team

| Name | Role |
|------|------|
| Gaurav Saini | Founder & Frontend Developer |
| Suryansh Soni | Database & Documentation |
| Dhruv Kumawat | Backend & API Development |

📍 **HQ:** Jaipur, Rajasthan, India  
📧 **Email:** support@omnifoodindia.in  
📞 **Phone:** +91 96107 68239  
⏰ **Hours:** Monday–Saturday, 9:00 AM – 8:00 PM IST

---

## 🚀 Quick Start

```bash
# Backend (http://localhost:5000)
cd backend
cp .env.example .env   # set MONGODB_URI and JWT_SECRET
npm install
npm run seed           # demo users, meals, orders, reviews, coupons, plans
npm run dev

# Frontend (http://localhost:5173, forwards /api to the backend)
cd frontend
npm install
npm run dev
```

**Demo accounts:**
- Admin: `admin@omnifoodindia.in` / `Admin@123`
- Staff (kitchen): `staff@omnifoodindia.in` / `Staff@123`
- Customer: `amit.sharma@gmail.com` / `User@123`

API reference and architecture: [backend/README.md](backend/README.md)

---

## 💳 Payment Gateway — Razorpay (Primary)

1. Create account at [razorpay.com](https://razorpay.com)
2. Get your Key ID and Key Secret from Dashboard → Settings → API Keys
3. Add to `backend/.env`:

```env
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=your_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

4. Add to `frontend/.env`:

```env
VITE_RAZORPAY_KEY_ID=rzp_live_...
```

**Supported methods:** UPI · Google Pay · PhonePe · Paytm · Debit/Credit Card · Net Banking

### Stripe (Optional Fallback)

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

---

## 🍛 Indian Meals

| Meal | Price | Type |
|------|-------|------|
| Paneer Tikka Bowl | ₹299 | Non-Veg |
| Rajma Brown Rice | ₹249 | Vegan |
| Millet Khichdi | ₹219 | Vegan, GF |
| Grilled Tandoori Chicken | ₹349 | Non-Veg |
| Palak Corn Quinoa Bowl | ₹279 | Vegan, GF |
| Oats Upma | ₹179 | Vegan |
| Moong Dal Chilla | ₹199 | Vegetarian |
| Chickpea Salad | ₹229 | Vegan, GF |

---

## 💰 Subscription Plans (₹ INR)

| Plan | Monthly | Annual |
|------|---------|--------|
| Starter | ₹2,499 | ₹2,124 |
| Complete | ₹4,499 | ₹3,824 |
| Premium | ₹6,999 | ₹5,949 |

---

## 🏙️ Delivery Cities

Jaipur · Delhi · Mumbai · Bengaluru · Pune · Chandigarh · Gurugram

---

## 🧪 Tests

```bash
cd backend
npm test
```

Covers: Auth · Meals API · Cart · Orders · Subscriptions · Payments

---

## 🚢 Deployment

The site and API deploy together as **one Node service**, so it works from any device and browser. Free setup: MongoDB Atlas for the database plus Render for hosting (`render.yaml` included). A `Dockerfile` is included for any other host.

```bash
npm run build   # install both apps and build the site
npm start       # serve site + API on $PORT
```

Step-by-step guide and all settings: [DEPLOYMENT.md](DEPLOYMENT.md)

---

*Proudly built in India 🇮🇳 — Omnifood India, Jaipur, Rajasthan*
