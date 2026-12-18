# Markjob Real Estate

Website, investor portal and admin for Markjob Real Estate, plus the API the mobile app will share.

| Part | Folder | Stack |
| --- | --- | --- |
| API | `apps/api` | Node 20+, Express 5, Prisma 6, PostgreSQL 16 |
| Website, investor portal, admin | `apps/web` | Next.js 15 (App Router), React 19, Tailwind CSS 4 |
| Shared validation, money and schedule logic | `packages/shared` | TypeScript, Zod |
| Mobile app (planned) | `apps/mobile` | React Native / Expo (see its README) |

## What it does

**Website:** home page, estate list, and estate pages with a gallery, the embedded 3D tour, what's for sale, amenities, a map and site updates. Also a 3D tours page, how investing works (with FAQs), about, guides (blog) and a site-visit booking form. Leads and bookings appear in the admin.

**Investor portal:**

- Sign up (with referral codes) and complete the ID check (KYC upload).
- Reserve a plot from the live list of free plots, or choose a house type. Pick a payment plan.
- Pay through Paystack (card, bank, USSD, transfer), or by direct bank transfer with a slip.
- Dashboard: total invested, current value, gain, balance and next payment, a value chart and a table of properties.
- Each property page shows value history, the payment schedule, payments, construction progress, site photos and documents.
- The offer letter, contract and receipts are generated automatically. The survey plan and deed are released once the property is fully paid.
- Also: payment history, documents, site updates, refer and earn, and profile.

**Admin:**

- Overview.
- Payments: confirm or reject bank transfers.
- ID checks.
- Investors: detail, allocate, cancel unpaid reservations, upload documents.
- Estates: details, prices, payment plans, construction milestones and plot statuses.
- Valuations, which update every holder's value.
- Site updates with photos, leads and site visits, referral rewards, and staff roles.

Staff and admin are separate roles. Every sensitive action is written to an audit log.

## How the money works

- All amounts are whole naira. Land is priced and valued per m². Houses and apartments are priced and valued per unit.
- A plan has a deposit % and a markup %. Example: a ₦4,500,000 plot on 12 months with a 30% deposit and +10% costs ₦4,950,000 in total: ₦1,485,000 today, then 12 × ₦288,750.
- Payments are applied to the schedule in order, and the first payment must cover the deposit.
- A plot is marked Reserved when the purchase starts and Sold once the deposit is paid. Unpaid reservations are released after 48 hours.
- Current value is the purchase price until a valuation is posted after the purchase date. After that it is the latest valuation.
- Paystack payments are checked with Paystack when the investor returns from checkout and again through a signed webhook. The amount and currency are checked, and each payment is applied only once.

## Run it locally

Needs Node 20+ and PostgreSQL 16 (or Docker).

```bash
docker compose up -d db                  # or use your own PostgreSQL
cp apps/api/.env.example apps/api/.env   # then set real secrets
cp apps/web/.env.example apps/web/.env.local
npm install
npm run build -w packages/shared
npm run db:migrate                       # creates the tables
SEED_ADMIN_PASSWORD='choose-one' npm run db:seed
npm run dev:api                          # http://localhost:4000
npm run dev:web                          # http://localhost:3000
```

Seeded logins:

- `admin@markjobestate.com`, with the password you chose.
- A demo investor, `demo.investor@markjob.test` / `DemoInvest2026`, with two plots, payments and valuations. Set `SEED_DEMO=0` to skip it.

Without `PAYSTACK_SECRET_KEY`, checkout goes to a **test checkout page** where you choose success or failure. It is switched off in production and whenever a key is set.

API tests run against a database whose name ends in `_test`:

```bash
createdb markjob_test   # once
npm test
```

## Deploy to the VPS

1. Install Node 20+, PostgreSQL 16, nginx and PM2. Create the database and its user.
2. In `apps/api/.env`, set:
   - `NODE_ENV=production` and `DATABASE_URL`.
   - Long random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (`openssl rand -hex 32`).
   - `WEB_URL`, `CORS_ORIGINS` and `PAYSTACK_SECRET_KEY`.
   - `UPLOAD_DIR`, outside the repo and backed up.
3. In `apps/web/.env.local`, set `API_URL=http://127.0.0.1:4000`, `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_WHATSAPP`.
4. Run `npm ci && npm run build && npm run db:deploy -w apps/api`. Run `npm run db:seed` the first time only.
5. Run `pm2 start ecosystem.config.cjs && pm2 save`. Then set up nginx from `deploy/nginx.conf` and get a certificate with `certbot`.
6. In the Paystack dashboard:
   - Webhook URL: `https://<domain>/v1/webhooks/paystack`
   - Callback URL: `https://<domain>/portal/payments/callback`
7. Back up the database and the upload folder every day.

## Roles, sales team and plot audit

| Role | Can do |
| --- | --- |
| Admin | Everything, including roles, estates, prices, valuations, paying commission and the audit log |
| Sales manager | Operations plus the sales team: payments, ID checks, clients, plot audit, staff and marketer accounts, performance, approving commission, careers |
| Staff | Day-to-day work: payments (view), ID checks, clients, plot audit, site updates, leads; can also sell from the sales portal |
| Independent marketer | Sales portal only: own clients, own sales, own commission, plot availability check |
| Client (investor) | Investor portal |

The permission list lives in `packages/shared/src/permissions.ts`; the API (`requirePerm`) and the web app both read it.

- **Linking clients to sellers.** Each staff seller and marketer has a sales code (MJS-… or MJA-…) and a link `/register?agent=CODE`. Clients who sign up with it are linked to that seller, and their purchases are credited to them. Managers can reassign a client or a single sale; both changes are logged.
- **Commission** is created for every confirmed client payment at the seller's rate at that moment (defaults: marketers 10%, staff 0%, set by `MARKETER_COMMISSION_PERCENT` / `STAFF_COMMISSION_PERCENT`; placeholders until Markjob confirms). It moves Pending → Approved → Paid, or Void.
- **Marketer onboarding:** apply at `/marketers` (or be created by a manager) → upload ID → bank details and agreement → manager approves. Only approved marketers are credited with sales or can add clients.
- **Plot audit:** `/admin/plots` looks up any plot by estate and number and shows status, owner, seller, payments, schedule, documents and a timeline of every change (reserved, deposit paid, paid in full, allocated, released, status or seller changed).
- **Careers:** roles are posted in `/admin/careers` and listed at `/careers`; applicants upload a PDF CV, and the team moves each application through Received → Shortlisted → Interview → Offer → Hired / Rejected.

Demo logins after seeding (password `DemoSales2026`): `manager@markjob.test`, `tobi.staff@markjob.test`, `kemi.marketer@markjob.test` (approved marketer), `chinedu.marketer@markjob.test` (still onboarding).

## Approvals, MD review and the asset register

- **Requests.** Staff and marketers record new clients, new sales (a unit or plot, plan and agreed price), payments received (with proof) and status changes at `/agent/requests`. Nothing takes effect until a sales manager approves it in `/admin/approvals`; a manager can approve, reject or query (send back with a note), and can't approve their own request.
- **MD / Super admin** (the `ADMIN` role) is notified (in the app and by email) of every approval, and can mark it reviewed, query it, or reverse it. Reversal undoes it: a payment is taken off the balance and its commission voided, a sale is cancelled and its unit released (payments first), a client account is closed, a status change is put back.
- **Status changes** need the manager and then the MD. Only the MD changes a unit's or plot's status directly, or renames a block.
- **All sales** (`/admin/sales`) lists every online and office sale with filters.
- **Asset register** (`/admin/assets`, `/agent/assets`) loads the Heirs project budget (HEIRS_PROJECT_ORIGINAL.xlsx): 7 building types, 112 blocks, 344 units, in `apps/api/prisma/heirs-asset-register.ts`. Blocks are named after virtues: Harmony Block – Flat 1–6, Faith Terrace – House 1–6, Glory Heights – Penthouse 1–2, Hope Court – House 1–4, Peace Duplex – House 1–2, Mercy Villa. Build costs (2017 estimate) show to the back office only.

## Before launch: content and decisions needed from Markjob

Search the code for `DEMO` and for placeholders in `[` brackets.

- **Prices and plans:** the land price (₦10,000/m²) and the 6- and 12-month plans in the seed are demo values. House, terrace and apartment prices are "on request". Set the real ones in Admin → Estates.
- **Plot sizes:** sizes were measured from the layout drawing and rounded to 300, 450 or 600 m². 65 odd-shaped parcels are held back as Reserved. Replace these with the surveyor's schedule when it's available.
- **Valuations:** who values the properties, and how often. The demo valuations are labelled DEMO.
- **Bank details** for direct transfers. The payment panel shows `[BANK NAME] [ACCOUNT NUMBER]` until they're added.
- **Legal text:** offer letter and contract terms, terms of use and privacy policy (NDPA).
- **Email sending:** password-reset emails are only logged, in `apps/api/src/lib/mailer.ts`. Connect SMTP or a mail service.
- **About page:** group history and leadership.
- **Other:** the referral reward amount (`REFERRAL_REWARD`, default ₦50,000) and the brochure PDF for the estate page.

- Commission rates for marketers and staff, and the final marketer agreement text (`/agent/onboarding`).
- Sale prices for the building types (they are “price on request”; office sales use the agreed price on each approved request). The penthouse, town house and semi-detached products are hidden from the website until priced.
- Real job descriptions (the three seeded roles are marked DEMO).

## API overview

All routes are under `/v1`. Signed-in routes need `Authorization: Bearer <accessToken>`.

- **Public:** `GET /estates`, `GET /estates/:slug`, `GET /estates/:slug/plots`, `GET /property-types/:id/quote`, `GET /posts`, `GET /posts/:slug`, `POST /leads`, `POST /site-visits`
- **Auth:** `POST /auth/register | login | refresh | logout | forgot-password | reset-password`, `GET /auth/me`
- **Investor:** `/me/profile`, `/me/kyc`, `/me/portfolio`, `/me/holdings[/:id[/cancel]]`, `/me/payments`, `/me/documents[/:id/download]`, `/me/updates`, `/me/referrals`
- **Payments:** `POST /payments/initialize`, `GET /payments/verify/:reference`, `POST /payments/bank-transfer`, `POST /webhooks/paystack`
- **Admin (staff or admin):** `/admin/overview | payments | kyc | investors | holdings | estates | property-types | plans | plots | valuations | milestones | updates | leads | site-visits | rewards | posts | staff | audit`
