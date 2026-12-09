# Deploying Omnifood India

The app runs as **one Node service**: the Express server builds and serves the React site and the API from the same address. That keeps the login cookie first-party in every browser (including Safari and Chrome with third-party cookies blocked) and means there is only one thing to deploy.

**Quickest way (no database account):** in Render click **New** > **Blueprint**, choose this repository, enter a Blueprint name and click **Deploy Blueprint**. Without `MONGODB_URI` the server runs a built-in MongoDB and loads the demo data on every start. Changes are lost when the service restarts or sleeps, which is fine for demos.

**To keep data permanently** you need:

1. **A MongoDB database** that is reachable from the internet. MongoDB Atlas has a free tier (Step 1 below); add its link as `MONGODB_URI` in Render > Environment.
2. **A Node host.** Render's free tier works with the included `render.yaml`. The `Dockerfile` needs `MONGODB_URI`, because its small Alpine image cannot run the built-in database.

---

## Step 1: Create the database (MongoDB Atlas, free, optional)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster (pick the Mumbai region for India).
2. **Database Access:** add a database user with a password.
3. **Network Access:** add `0.0.0.0/0` (allow from anywhere), because free hosts do not have fixed IP addresses.
4. **Connect → Drivers:** copy the connection string and add a database name before the `?`, for example:
   `mongodb+srv://omnifood:<password>@cluster0.abcde.mongodb.net/omnifood_india?retryWrites=true&w=majority`

## Step 2: Put the code on GitHub

Push this folder (the one containing `package.json`, `render.yaml`, `backend/` and `frontend/`) to a GitHub repository. The `.gitignore` already keeps out `node_modules`, `.env` files and build output.

## Step 3: Deploy on Render (free)

1. Sign in at https://render.com with GitHub.
2. **New → Blueprint**, pick the repository. Render reads `render.yaml`.
3. When asked, paste the Atlas connection string into `MONGODB_URI`. Leave the Razorpay keys empty to use demo payments.
4. Click **Apply**. The first build takes 3 to 5 minutes.

Your site is live at `https://omnifood-india.onrender.com` (or similar). On the first start the server sees an empty database and loads the demo data, so you can sign in straight away with the accounts below.

Free Render services sleep after 15 minutes without visitors; the first visit after that takes about 30 seconds to wake up.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@omnifoodindia.in | Admin@123 |
| Staff (kitchen) | staff@omnifoodindia.in | Staff@123 |
| Customer | amit.sharma@gmail.com | User@123 |

Change these passwords (Dashboard → Account) if the site will be public for long.

---

## "Cannot connect to MongoDB" on Render

Open the service's **Logs** tab on Render. The server prints a line starting with `MONGODB_URI problem:` or `Likely fix:` that names the cause. The usual ones:

| Log says | Fix |
|---|---|
| still contains a placeholder such as `<db_password>` | Replace `<db_password>` (brackets included) with the real password. |
| password contains a character such as @ # / : ? | In Atlas > Database Access, edit the user and set a password of letters and numbers only. Update `MONGODB_URI`. |
| Atlas rejected the username or password | The user name or password is wrong. Reset the password in Atlas > Database Access and paste the new string. Note: this is the **database user**, not your Atlas login. |
| could not reach the cluster / timed out | Atlas > Network Access > Add IP Address > **Allow access from anywhere** (`0.0.0.0/0`). Wait until it shows Active. Check the cluster is not paused. |
| cluster address could not be found | Copy the connection string again from Atlas > Connect > Drivers. |
| points at localhost | `MONGODB_URI` must be the Atlas string, not `mongodb://localhost...`. |
| `Invalid environment configuration` mentioning `MONGODB_URI` | The setting is missing or misspelled. In Render > Environment it must be exactly `MONGODB_URI`. |

After changing a setting in Render, click **Manual Deploy > Deploy latest commit**.

Also check:

- Deploy **one** Render service from the repository root using the Blueprint (`render.yaml`). Do not create a separate service for `backend/` and another host (such as Vercel) for `frontend/`: the website is built and served by the same service.
- The repository must contain the folder layout from this project (`package.json` and `render.yaml` at the top, `backend/` and `frontend/` inside). If the original omnifood-india code was pushed instead, it has none of this setup.

---

## Other hosts

### Any Docker host (Railway, Fly.io, a VPS, a college server)

```bash
docker build -t omnifood .
docker run -p 5000:5000 \
  -e MONGODB_URI="mongodb+srv://..." \
  -e JWT_SECRET="a-long-random-string" \
  -e FRONTEND_URL="https://your-domain.com" \
  -e SEED_IF_EMPTY=true \
  omnifood
```

### Plain Node (no Docker)

```bash
npm run build      # installs both apps and builds the React site
npm start          # serves site + API on $PORT (default 5000)
```

Put the settings in `backend/.env` (copy `backend/.env.example`).

---

## Settings

| Variable | Required | What it does |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Long random string used to sign logins (Render generates one) |
| `NODE_ENV` | | `production` on a live server |
| `PORT` | | Port to listen on. Hosts usually set this for you |
| `FRONTEND_URL` | | Public address of the site, used in email links. On Render it defaults to the Render address |
| `SEED_IF_EMPTY` | | `true` loads demo data when the database is empty |
| `ALLOW_DEMO_PAYMENTS` | | `true` (default) simulates online payment when no Razorpay keys are set. `false` leaves cash on delivery only |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | | Real payments. Once set, demo payments are switched off automatically |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | | Sending real emails. Without them emails are written to the log |
| `JWT_ACCESS_EXPIRES_IN`, `REFRESH_TOKEN_DAYS` | | Login lifetimes (default 15m and 7 days) |
| `COOKIE_SAME_SITE` | | Leave as `lax`. Use `none` only for a split deployment (below) |

### Razorpay webhook (only with real keys)

In the Razorpay dashboard add a webhook to `https://<your-site>/api/v1/payments/webhook` for `payment.captured` and `payment.failed`, and copy its secret into `RAZORPAY_WEBHOOK_SECRET`.

---

## Split deployment (not recommended)

If you must host the frontend separately (for example on Vercel):

- Frontend: set `VITE_API_URL=https://<api-host>/api/v1` before building.
- Backend: set `FRONTEND_URL=https://<frontend-host>` and `COOKIE_SAME_SITE=none`.

Browsers that block third-party cookies (Safari, Brave, Chrome in some modes) will then sign users out every 15 minutes, which is why the single-service setup is the default.
