# Omnifood India API

REST API for Omnifood India, built with Node.js, Express and MongoDB (Mongoose).

## Setup

```bash
cd backend
cp .env.example .env   # fill in MONGODB_URI and JWT_SECRET at minimum
npm install
npm run seed           # demo data: users, meals, orders, reviews, coupons, plans
npm run dev            # http://localhost:5000
```

Demo accounts created by the seed:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@omnifoodindia.in | Admin@123 |
| Staff (kitchen) | staff@omnifoodindia.in | Staff@123 |
| Customer | amit.sharma@gmail.com | User@123 |

With no Razorpay keys set, checkout runs in demo payment mode (switch off with `ALLOW_DEMO_PAYMENTS=false`). With no SMTP settings, emails are written to the log. To deploy, see [../DEPLOYMENT.md](../DEPLOYMENT.md).

## Architecture

```
src/
  config/       env (validated with zod at start-up), db, constants (order flow, pricing rules)
  models/       Mongoose schemas: User, Meal, Category, Cart, Order, Payment, Coupon,
                Review, Subscription, Notification, RefreshToken, Contact
  validators/   zod schemas for every request body, query and route param
  middleware/   auth (protect, authorize by role), validate, errorHandler,
                rateLimiters, requestId, upload (meal images)
  services/     business logic: pricing, coupons, orders, payments, subscriptions,
                reviews, notifications, tokens, analytics, email
  controllers/  thin HTTP handlers that call services
  routes/       one router per resource, mounted at /api/v1 (and /api for older clients)
  utils/        ApiError, ApiResponse, asyncHandler, logger (winston), pagination, seed
```

Request pipeline: request ID, helmet, CORS with credentials, compression, Razorpay webhook (raw body), JSON parser, cookies, NoSQL-injection sanitising, HTTP logging, uploaded images from MongoDB at `/media/:id`, rate limiting, routes, then the built React site (when present), 404 and the central error handler.

Every response uses one envelope:

```json
{ "success": true, "message": "...", "data": { }, "meta": { "page": 1, "limit": 20, "total": 25, "pages": 2 } }
```

Validation errors return `400` with `errors: [{ field, message }]`.

### Key design decisions

- **Auth.** Access tokens (JWT, 15 min) are sent as a Bearer header. Refresh tokens live in an httpOnly cookie, are stored hashed, and rotate on every use. Reusing an old refresh token revokes the whole token family. Roles: `user`, `staff`, `admin`.
- **Server-side pricing.** The client sends only meal IDs and quantities. The server loads prices, checks stock, applies the coupon, adds 5% GST on (subtotal minus discount), and adds ₹49 delivery unless that amount reaches ₹999.
- **Order state machine.** `pending → confirmed → preparing → delivering → delivered`, with cancellation allowed from pending or confirmed. Every change is recorded in `statusHistory` and notifies the customer. Stock is reserved on order and restored on cancel.
- **Coupons.** Percent or flat, with max discount, minimum order, total and per-customer limits, expiry and first-order-only rules.
- **Reviews.** Only customers with a delivered order containing the meal can review it. Meal rating averages update automatically.
- **Subscriptions.** Weekly plans generate a 7-day menu matched to the diet preference. Customers can pause, resume, cancel, skip a day or swap a meal.

## Endpoints

All routes are prefixed with `/api/v1`. "Auth" means a signed-in user of any role.

### Auth `/auth`
| Method | Route | Access |
|---|---|---|
| POST | /register, /login | Public |
| POST | /refresh, /logout | Refresh cookie |
| POST | /logout-all | Auth |
| POST | /forgot-password | Public |
| POST/PUT | /reset-password/:token | Public |
| GET, PATCH | /me | Auth |
| PUT | /change-password | Auth |

### Users `/users`
| Method | Route | Access |
|---|---|---|
| GET, POST | /me/addresses | Auth |
| PATCH, DELETE | /me/addresses/:id | Auth |

### Meals `/meals`
| Method | Route | Access |
|---|---|---|
| GET | / (search, category, diet, price, sort, page) | Public |
| GET | /categories, /:id, /:id/reviews | Public |
| POST | / | Admin |
| PATCH, DELETE | /:id | Admin |
| POST | /:id/image (multipart) | Admin |

### Cart `/cart`
| Method | Route | Access |
|---|---|---|
| GET, POST, PATCH, PUT, DELETE | / | Auth |
| DELETE | /:id | Auth |

### Orders `/orders`
| Method | Route | Access |
|---|---|---|
| POST | /quote | Auth |
| GET, POST | / | Auth (staff and admin see all orders) |
| GET | /:id | Owner, staff, admin |
| POST | /:id/cancel, /:id/reorder | Owner |
| PATCH | /:id/status | Staff, admin |

### Payments `/payments`
| Method | Route | Access |
|---|---|---|
| GET | /config | Public |
| POST | /create-order, /verify, /demo-pay | Auth |
| POST | /webhook | Razorpay (signature checked) |

### Reviews `/reviews`
| Method | Route | Access |
|---|---|---|
| GET | /mine, /pending | Auth |
| POST | / | Auth (verified buyers) |
| PATCH, DELETE | /:id | Owner |
| GET | / | Admin |
| PATCH | /:id/hide, /:id/unhide | Admin |

### Coupons `/coupons`
| Method | Route | Access |
|---|---|---|
| GET | /available | Auth |
| POST | /validate | Auth |
| GET, POST | / | Admin |
| PATCH, DELETE | /:id | Admin |

### Subscriptions `/subscriptions`
| Method | Route | Access |
|---|---|---|
| GET | /plans | Public |
| GET | /me, /mine | Auth |
| POST | / | Auth |
| POST | /:id/pause, /:id/resume, /:id/cancel, /:id/skip, /:id/swap | Owner |

### Notifications `/notifications`
| Method | Route | Access |
|---|---|---|
| GET | /, /unread-count | Auth |
| PATCH | /read-all, /:id/read | Auth |

### Admin `/admin`
| Method | Route | Access |
|---|---|---|
| GET | /dashboard | Admin |
| GET | /users | Admin |
| PATCH | /users/:id (role, active) | Admin |
| GET | /subscriptions | Admin |
| PATCH | /subscriptions/:id | Admin |
| GET | /contacts | Admin |
| PATCH | /contacts/:id | Admin |

### Other
| Method | Route | Access |
|---|---|---|
| GET | /health | Public |
| POST | /contact | Public |
