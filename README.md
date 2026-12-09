# Omnifood India

**Healthy Indian meals delivered to your door, every single day.**

A full-stack food delivery and meal subscription platform: a React website and an Express + MongoDB API, deployed together as one service.

**Live demo:** https://omnifood-india-4jbc.onrender.com

> Hosted on Render's free plan: if nobody has visited for 15 minutes, the first visit takes about a minute while the site wakes up.

---

## Contents

1. [Demo accounts](#demo-accounts)
2. [Architecture](#architecture)
3. [Demo walkthrough (for the presentation)](#demo-walkthrough-for-the-presentation)
4. [Team](#team)
5. [Features](#features)
6. [Tech stack](#tech-stack)
7. [Run it on your computer](#run-it-on-your-computer)
8. [Put it online (free)](#put-it-online-free)
9. [Settings (environment variables)](#settings-environment-variables)
10. [Project structure](#project-structure)
11. [How the backend works](#how-the-backend-works)
12. [API reference](#api-reference)
13. [Tests](#tests)
14. [Meals, plans and coupons](#meals-plans-and-coupons)
15. [Troubleshooting](#troubleshooting)
16. [Contact](#contact)

---

## Demo accounts

Use these to sign in on the [live demo](https://omnifood-india-4jbc.onrender.com/login). They are created automatically whenever the site starts with an empty database, so they always work, even after the site restarts.

| Role | Name | Email | Password | What they can do |
|------|------|-------|----------|------------------|
| Admin | Gaurav Saini | `admin@omnifoodindia.in` | `Admin@123` | Everything: dashboard and charts, meals, orders, coupons, users, subscriptions, contact messages |
| Kitchen staff | Kitchen Desk | `staff@omnifoodindia.in` | `Staff@123` | Order queue: move orders through preparing, out for delivery, delivered |
| Customer | Amit Sharma (Jaipur) | `amit.sharma@gmail.com` | `User@123` | Has past orders, saved address, reviews and an active meal plan |
| Customer | Sneha Gupta (New Delhi) | `sneha.gupta@gmail.com` | `User@123` | Customer with orders and reviews |
| Customer | Rohan Mehta (Pune) | `rohan.mehta@gmail.com` | `User@123` | Customer with orders and reviews |
| Customer | Pooja Verma (Bengaluru) | `pooja.verma@gmail.com` | `User@123` | Customer with orders, reviews and a meal plan |
| Customer | Arjun Singh (Chandigarh) | `arjun.singh@gmail.com` | `User@123` | Customer with orders and reviews |

After signing in, admins land on the admin dashboard and kitchen staff on the order queue. Logging out returns you to the sign-in page, so switching between accounts is quick. You can also create a new customer account with **Sign up**; first-time customers can use coupon **WELCOME50**.

**Coupons to try:** `FLAT100` (₹100 off above ₹799), `HEALTHY20` (20% off above ₹599), `WELCOME50` (first order only), `MONSOON25` (expired, shows the error).

---

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>(phone or computer)"] -->|HTTPS, one address| S

    subgraph S["Render web service (Node.js)"]
        direction TB
        W["React website<br/>(built with Vite)"]
        A["Express API<br/>/api/v1"]
        M[("MongoDB<br/>built-in, or Atlas<br/>when MONGODB_URI is set")]
        A --> M
    end

    A -.->|optional| R["Razorpay<br/>payments"]
    A -.->|optional| E["SMTP<br/>emails"]
```

A request to `/api/...` goes to the API; every other address returns the React website, which then calls the API from the same address. Inside the API each request passes through:

```mermaid
flowchart LR
    R[Route] --> V["Validator<br/>(Zod)"] --> C[Controller] --> S["Service<br/>(business rules)"] --> M["Model<br/>(Mongoose)"]
    MW["Middleware: security headers, rate limits,<br/>login and role checks"] -.-> R
    S -.->|errors| EH["Error handler<br/>(one JSON shape)"]
```

---

## Demo walkthrough (for the presentation)

Open the live site a minute early so it is awake. The whole flow takes about 5 minutes. All logins are in [Demo accounts](#demo-accounts).

1. **Browse:** open **Meals**, pick a category, search "paneer", open a meal to show nutrition and reviews. Toggle light and dark mode.
2. **Sign in as a customer:** `amit.sharma@gmail.com` / `User@123`. Add two meals to the cart.
3. **Checkout:** the saved address is selected. Type coupon **FLAT100** (orders above ₹799) and show the discount, 5% GST and delivery fee, all calculated by the server. Choose **Pay online** and complete the demo payment.
4. **Track the order:** the order page shows the timeline (*placed*, *confirmed*). Note the notification bell.
5. **Kitchen view:** log out, sign in as staff `staff@omnifoodindia.in` / `Staff@123`, open **Orders** and move the order to *preparing*, then *out for delivery*, then *delivered*. Trying to skip a step is refused.
6. **Customer again:** the timeline is complete, and the meal can now be reviewed with stars.
7. **Meal plan:** in the customer dashboard open **Meal plan**, skip a day or swap a meal.
8. **Admin:** sign in as `admin@omnifoodindia.in` / `Admin@123`. Show the dashboard charts, add or edit a meal (with image upload), create a coupon, and look at users and subscriptions.
9. **Behind the scenes:** show `/api/v1/health` on the live site, the [tests](#tests), and the [how the backend works](#how-the-backend-works) section.

**Points worth mentioning:** prices can't be changed from the browser; refresh tokens rotate and a stolen one signs out every session; every input is validated; the same code runs on a phone and a computer from one link.

---

## Team

| Name | Role |
|------|------|
| Gaurav Saini | Founder & Frontend Developer |
| Suryansh Soni | Database & Documentation |
| Dhruv Kumawat | Backend & API Development |

---

## Features

**For customers**
- Browse, search, filter and sort 12 healthy Indian meals across 6 categories
- Meal pages with nutrition, ratings, reviews and related meals
- Cart that syncs between devices once signed in
- Checkout with saved addresses, coupons, GST and delivery fee worked out on the server
- Online payment through Razorpay (UPI, cards, net banking), or a demo payment when no keys are set
- Order tracking with a live timeline: placed, confirmed, preparing, out for delivery, delivered
- Cancel or reorder past orders
- Weekly meal subscriptions: see the plan for each day, skip a day, swap a meal
- Reviews and star ratings for delivered meals
- Notifications bell for order updates
- Account settings, password change, forgot and reset password
- Light and dark mode, works on phones, tablets and desktops

**For the kitchen (staff)**
- Order queue to move orders through each step

**For admins**
- Dashboard with revenue, orders, top meals and monthly charts
- Manage meals (with image upload), orders, coupons, users, subscriptions and contact messages

---

## Tech stack

| Part | Technology |
|------|------------|
| Website | React 18, Vite, Tailwind CSS, Framer Motion, Zustand, React Router |
| API | Node.js, Express 4, Zod validation |
| Database | MongoDB with Mongoose 8 (images stored in MongoDB too); built-in MongoDB when no database link is set |
| Login | JWT access tokens (15 min) + rotating refresh tokens in an httpOnly cookie |
| Payments | Razorpay, with a demo mode for testing |
| Security | Helmet (CSP), rate limits, NoSQL-injection filtering, bcrypt passwords |
| Tests | Jest + Supertest with an in-memory MongoDB |
| Hosting | Render (one service, no database account needed); optional MongoDB Atlas; Dockerfile |

---

-|-------|----------|
| Admin | `admin@omnifoodindia.in` | `Admin@123` |
| Kitchen staff | `staff@omnifoodindia.in` | `Staff@123` |
| Customer | `amit.sharma@gmail.com` | `User@123` |

Try a full order: add meals to the cart, use coupon **FLAT100** at checkout (orders above ₹799), pay with the demo payment, then sign in as staff and move the order to *delivered*.

---

## Run it on your computer

**You need:** [Node.js 20](https://nodejs.org). A database is optional: without `MONGODB_URI` the server starts a built-in one with the demo data.

```bash
git clone https://github.com/suryanshsoni7597-cmd/omnifood-india.git
cd omnifood-india
```

**1. Backend (API) on http://localhost:5000**

```bash
cd backend
cp .env.example .env      # on Windows: copy .env.example .env
# optional: set MONGODB_URI in .env to use your own database
npm install
npm run seed              # only with your own MONGODB_URI: loads the demo data
npm run dev
```

**2. Website on http://localhost:5173** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The website forwards `/api` requests to the backend automatically.

**Or run it exactly like the live site** (one server for both):

```bash
npm run build             # from the project root: installs both and builds the website
npm start                 # site + API together on http://localhost:5000
```

---

## Put it online (free)

The website and the API run as **one** service, so there is only one link. **No database account is needed:** when no database link is set, the server runs its own built-in MongoDB and loads the demo data automatically.

### Step 1: Deploy on Render

1. Sign in at [render.com](https://render.com) (GitHub sign-in is easiest), then click **New** > **Blueprint** and choose this repository (or paste its GitHub link).
2. Enter a Blueprint name (for example `omnifood-india`) and click **Deploy Blueprint**. There is nothing else to fill in.
3. The first build takes about 5 minutes. When the log says `Listening on port ...`, open the `.onrender.com` link.

**Updating the live site:** if Render's GitHub app has access to the repository ([install it here](https://github.com/apps/render/installations/new), choose **Only select repositories** > `omnifood-india`), every push to `main` redeploys automatically. Otherwise open the service in Render and click **Manual Deploy** > **Deploy latest commit**.

> **About the built-in database:** it starts fresh with the full demo data every time the service starts. The free Render plan sleeps after 15 minutes without visitors and takes about a minute to wake up, so changes made during a demo (new orders, sign-ups) are lost after that. Open the site a minute before a demo.

### Step 2: Show the link on GitHub

On this repository's page, click the gear next to **About**, paste the `.onrender.com` link into **Website**, and save.

### Optional: keep data permanently (MongoDB Atlas)

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster (region: Mumbai).
2. **Database Access** > Add user. Use a password with **letters and numbers only**.
3. **Network Access** > Add IP Address > **Allow access from anywhere** (`0.0.0.0/0`). Wait until it shows *Active*.
4. **Connect** > **Drivers** > copy the connection string. Replace `<db_password>` with the password (remove the `< >`) and add `omnifood_india` before the `?`:

```
mongodb+srv://omnifood:YourPass123@cluster0.xxxxx.mongodb.net/omnifood_india?retryWrites=true&w=majority
```

5. In Render, open the service > **Environment** > add `MONGODB_URI` with that link > **Save, rebuild and deploy**. The demo data is loaded into Atlas once, and from then on data is kept.

More detail, Docker and other hosts: [DEPLOYMENT.md](DEPLOYMENT.md)

---

## Settings (environment variables)

Only `JWT_SECRET` is required, and Render generates it. Everything else is optional.

| Name | Required | What it does |
|------|----------|--------------|
| `MONGODB_URI` | | Database connection string. Leave empty to use the built-in database (demo data, resets on restart) |
| `JWT_SECRET` | Yes | Long random text used to sign logins (Render generates it) |
| `NODE_ENV` | | `development`, `test` or `production` |
| `PORT` | | Port to listen on (hosts set this) |
| `SEED_IF_EMPTY` | | `true` loads demo data when the database has no users |
| `FRONTEND_URL` | | Site address(es), comma-separated; used for links in emails and CORS. Render sets it automatically |
| `COOKIE_SAME_SITE` | | `lax` (default) or `none` when the website and API are on different domains |
| `ALLOW_DEMO_PAYMENTS` | | `true` (default) allows demo payment when Razorpay is not set up |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | | Turn on real online payments |
| `RAZORPAY_WEBHOOK_SECRET` | | Confirms payments from Razorpay's webhook |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | | Send real emails (password reset, order updates). Without them, emails are written to the log |
| `JWT_ACCESS_EXPIRES_IN` / `REFRESH_TOKEN_DAYS` | | Login lifetimes (default 15m and 7 days) |
| `VITE_API_URL` (frontend) | | Only when the API is hosted on a different address from the website |

---

## Project structure

```
omnifood-india/
├── package.json            build/start scripts for the single deployed service
├── render.yaml             Render Blueprint (one-click deploy)
├── Dockerfile              container image for any other host
├── DEPLOYMENT.md           detailed hosting guide
├── backend/
│   ├── scripts/            build step that downloads the built-in database
│   └── src/
│       ├── server.js       starts the server, connects the database, seeds if empty
│       ├── app.js          middleware, routes, serves the built website
│       ├── config/         environment checks, database connection (Atlas or built-in), constants
│       ├── routes/         URL → controller mapping
│       ├── validators/     Zod schemas for every request body and query
│       ├── controllers/    read the request, call a service, send the response
│       ├── services/       business rules: pricing, orders, payments, coupons...
│       ├── models/         Mongoose schemas (User, Meal, Order, Payment...)
│       ├── middleware/     auth, roles, validation, rate limits, uploads, errors
│       ├── utils/          seed data, logger, errors, pagination
│       └── tests/          Jest + Supertest tests
└── frontend/
    └── src/
        ├── pages/          Home, Meals, MealDetail, Cart, Checkout, Dashboard, admin/...
        ├── components/     layout, dashboard panels, shared UI
        ├── layouts/        site and admin layouts
        ├── store/          Zustand stores (auth, cart, theme)
        ├── services/       API client with automatic token refresh
        └── hooks/          shared React hooks
```

---

## How the backend works

- **Layers:** route → validator → controller → service → model. Business rules live in services, so they are easy to test and reuse.
- **Prices are calculated on the server.** The browser never sends the final price. Subtotal, coupon discount, 5% GST and delivery fee (₹49, free above ₹999) are computed from the database.
- **Order state machine.** Orders can only move one legal step at a time (for example *preparing* cannot jump to *delivered*). Every change is stored in the order's timeline and sends the customer a notification. Cancelling restores stock.
- **Login security.** Short-lived access tokens plus refresh tokens that rotate on every use. Reusing an old refresh token signs out every session in that family (theft detection).
- **Roles:** customer, staff (kitchen) and admin, checked on every protected route.
- **Payments.** Razorpay orders are verified by signature and by webhook. Without keys, a demo payment confirms the order so the full flow can be shown.
- **Errors** go through one handler that returns a consistent JSON shape with a request ID, and clear messages for bad input.
- **Database connection problems** are explained in plain language in the logs (wrong password, blocked IP, placeholder left in the link).

Full architecture notes: [backend/README.md](backend/README.md)

---

## API reference

Base path: `/api/v1` (the older `/api` path still works).

| Area | Endpoints |
|------|-----------|
| Health | `GET /health`, `GET /healthz` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/logout-all`, `GET/PATCH /auth/me`, `PUT /auth/change-password`, `POST /auth/forgot-password`, `POST /auth/reset-password/:token` |
| Meals | `GET /meals` (search, filter, sort, pages), `GET /meals/categories`, `GET /meals/:id`, `GET /meals/:id/reviews`; admin: `POST /meals`, `PATCH /meals/:id`, `DELETE /meals/:id`, `POST /meals/:id/image` |
| Cart | `GET /cart`, `POST /cart`, `PATCH /cart`, `DELETE /cart`, `DELETE /cart/:id` |
| Orders | `POST /orders/quote`, `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`, `POST /orders/:id/reorder`; staff: `PATCH /orders/:id/status` |
| Payments | `GET /payments/config`, `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/demo-pay`, webhook `POST /api/payments/webhook` |
| Coupons | `GET /coupons/available`, `POST /coupons/validate`; admin: `GET/POST /coupons`, `PATCH/DELETE /coupons/:id` |
| Reviews | `GET /reviews/mine`, `GET /reviews/pending`, `POST /reviews`, `PATCH/DELETE /reviews/:id`; admin: `GET /reviews`, `PATCH /reviews/:id/hide`, `PATCH /reviews/:id/unhide` |
| Subscriptions | `GET /subscriptions/plans`, `GET /subscriptions/me`, `POST /subscriptions`, `POST /subscriptions/:id/pause`, `/resume`, `/cancel`, `/skip`, `/swap` |
| Users | `GET/POST/PATCH/DELETE /users/me/addresses` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` |
| Admin | `GET /admin/dashboard`, `GET/PATCH /admin/users/:id`, `GET/PATCH /admin/subscriptions/:id`, `GET/PATCH /admin/contacts/:id` |
| Contact | `POST /contact` |
| Images | `GET /media/:id` |

---

## Tests

```bash
cd backend
npm test
```

33 automated tests start their own temporary in-memory database (no setup needed, real data is never touched) and cover: login, refresh-token rotation and theft detection, sign-up rules, meals and search, server-side pricing, coupons, the full order lifecycle with payment, role permissions, subscriptions, admin tools, NoSQL-injection blocking and health checks.

---

## Meals, plans and coupons

**Meals**

| Meal | Price | Category |
|------|-------|----------|
| Paneer Tikka Bowl | ₹299 | High Protein |
| Rajma Brown Rice | ₹249 | Lunch |
| Millet Khichdi | ₹219 | Comfort Food |
| Grilled Tandoori Chicken | ₹349 | Dinner |
| Palak Corn Quinoa Bowl | ₹279 | Vegan |
| Oats Upma | ₹179 | Breakfast |
| Moong Dal Chilla | ₹199 | Breakfast |
| Chickpea Salad | ₹229 | Vegan |
| Egg Bhurji Multigrain Wrap | ₹209 | Breakfast |
| Fish Curry with Red Rice | ₹379 | Dinner |
| Soya Keema Pav | ₹239 | Comfort Food |
| Sprouts Poha | ₹169 | Breakfast |

**Subscription plans**

| Plan | Meals per day | Monthly | Annual (per month) |
|------|---------------|---------|--------------------|
| Starter | 1 | ₹2,499 | ₹2,124 |
| Complete | 2 | ₹4,499 | ₹3,824 |
| Premium | 3 | ₹6,999 | ₹5,949 |

**Coupons**

| Code | Offer |
|------|-------|
| `WELCOME50` | 50% off your first order, up to ₹150 (orders above ₹199) |
| `HEALTHY20` | 20% off orders above ₹599, up to ₹200 |
| `FLAT100` | ₹100 off orders above ₹799 |
| `MONSOON25` | Expired, included to show that expired codes are refused |

**Delivery cities:** Jaipur, Delhi, Mumbai, Bengaluru, Pune, Chandigarh, Gurugram

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| (Only with Atlas) Render log shows `MONGODB_URI problem:` or `Likely fix:` | Follow the message. Usually: allow `0.0.0.0/0` in Atlas Network Access, replace `<db_password>`, or use a password without `@ # / :` |
| `Atlas rejected the username or password` | Use the **database user's** password (Database Access), not your Atlas login |
| Site takes a minute to open | Free Render plan was asleep; it wakes on the first visit |
| Logged out after refresh, or login fails on the live site | Website and API must be on the same Render service (use the Blueprint), not split across Render and Vercel |
| Orders or accounts disappeared | Expected with the built-in database: it resets when the free service sleeps or redeploys. Add `MONGODB_URI` (Atlas) to keep data |
| `npm run build` fails locally | Use Node.js 20 and run it from the project root |
| Port 5000 already in use | Stop the other program or set `PORT=5050` in `backend/.env` |
| Payment button does nothing | Without Razorpay keys, choose the demo payment; with keys, check they are test keys for testing |

More: [DEPLOYMENT.md](DEPLOYMENT.md)

---

## Contact

**Omnifood India**, Jaipur, Rajasthan, India
Email: support@omnifoodindia.in
Phone: +91 96107 68239
Hours: Monday to Saturday, 9:00 AM to 8:00 PM IST

*Built in India by Gaurav Saini, Suryansh Soni and Dhruv Kumawat.*
