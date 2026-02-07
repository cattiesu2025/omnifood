# Omnifood Static HTML + Backend Implementation Plan

**Goal:** Build Omnifood as a full-stack application with static HTML frontend, Express backend, PostgreSQL database, Stripe payments, and JWT authentication.

**Architecture:** Monorepo with `frontend/` (static HTML/CSS/JS) and `backend/` (Express + Prisma). Frontend contains the landing page and auth pages. Backend provides REST API with JWT auth via httpOnly cookies.

**Tech Stack:** HTML, CSS, JavaScript, Express, Prisma, PostgreSQL, Stripe, Zod, JWT

---

## Project Architecture

```
omnifood/
├── frontend/                 # Static HTML website
│   ├── css/                  # CSS files
│   │   ├── general.css       # Base styles & typography
│   │   ├── style.css         # Component styles
│   │   ├── queries.css       # Responsive breakpoints
│   │   └── auth.css          # Auth page styles
│   ├── img/                  # Static images
│   ├── js/                   # JavaScript files
│   │   ├── auth.js           # Auth API integration
│   │   ├── account.js        # Customer page API calls
│   │   ├── admin.js          # Admin page API calls
│   │   └── checkout.js       # Stripe checkout logic
│   ├── account/              # Customer pages (protected)
│   │   ├── dashboard.html    # Landing after login
│   │   ├── orders.html       # View/customize orders
│   │   ├── subscription.html # Manage plan
│   │   └── settings.html     # Profile & addresses
│   ├── admin/                # Admin pages (protected)
│   │   ├── dashboard.html    # Stats overview
│   │   ├── meals.html        # CRUD meals
│   │   ├── orders.html       # All orders
│   │   └── users.html        # All users
│   ├── index.html            # Landing page
│   ├── login.html            # Login page
│   ├── register.html         # Register page
│   └── checkout.html         # Stripe checkout
│
├── backend/                  # Express API
│   ├── src/
│   │   ├── routes/           # API endpoints
│   │   ├── controllers/      # Business logic
│   │   ├── middleware/       # Auth, validation
│   │   ├── schemas/          # Zod validation schemas
│   │   └── lib/              # Prisma client
│   └── prisma/
│       ├── schema.prisma     # Database schema
│       ├── migrations/       # Database migrations
│       └── seed.ts           # Seed script
│
└── docs/                     # Documentation
```

---

## Database Schema (PostgreSQL)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String         @id @default(cuid())
  email         String         @unique
  passwordHash  String
  firstName     String
  lastName      String
  phone         String?
  role          String         @default("customer") // "customer" | "admin"
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  addresses     Address[]
  subscriptions Subscription[]
  orders        Order[]
}

model Address {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  street    String
  city      String
  state     String
  zipCode   String
  isDefault Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
}

model Subscription {
  id               String    @id @default(cuid())
  userId           String
  user             User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  plan             String    // "starter" | "complete"
  mealsPerWeek     Int
  status           String    @default("active") // "active" | "paused" | "cancelled"
  stripeSubId      String?
  stripeCustomerId String?
  currentPeriodEnd DateTime?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  @@index([userId])
}

model Meal {
  id          String      @id @default(cuid())
  name        String
  description String
  category    String
  calories    Int
  imageUrl    String?
  tags        String      @default("[]") // JSON array as string
  isAvailable Boolean     @default(true)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  orderItems  OrderItem[]
}

model Order {
  id              String      @id @default(cuid())
  userId          String
  user            User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  status          String      @default("pending") // "pending" | "confirmed" | "preparing" | "delivered"
  deliveryDate    DateTime
  totalAmount     Int         // in cents
  stripePaymentId String?
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
  items           OrderItem[]

  @@index([userId])
}

model OrderItem {
  id       String @id @default(cuid())
  orderId  String
  order    Order  @relation(fields: [orderId], references: [id], onDelete: Cascade)
  mealId   String
  meal     Meal   @relation(fields: [mealId], references: [id])
  quantity Int    @default(1)

  @@index([orderId])
  @@index([mealId])
}
```

---

## API Endpoints

```
BASE URL: /api/v1

── AUTH ─────────────────────────────────────────────
POST   /auth/register          # Create account
POST   /auth/login             # Login → returns JWT cookie
POST   /auth/logout            # Clear cookie
GET    /auth/me                # Get current user

── USERS (Protected) ────────────────────────────────
GET    /users/profile          # Get current user profile
PATCH  /users/profile          # Update name, phone, email
PATCH  /users/password         # Change password
GET    /users/addresses        # List addresses
POST   /users/addresses        # Add address
PATCH  /users/addresses/:id    # Update address
DELETE /users/addresses/:id    # Delete address

── SUBSCRIPTIONS ────────────────────────────────────
GET    /subscriptions/plans    # List available plans (public)
POST   /subscriptions/checkout # Create Stripe checkout session
GET    /subscriptions/current  # Get user's active subscription
PATCH  /subscriptions/current  # Change plan (Stripe proration)
POST   /subscriptions/pause    # Pause subscription
POST   /subscriptions/resume   # Resume subscription
DELETE /subscriptions/current  # Cancel subscription

── ORDERS ───────────────────────────────────────────
GET    /orders                 # List user's orders
GET    /orders/upcoming        # Next 7 days
GET    /orders/:id             # Order details
PATCH  /orders/:id             # Customize meals (before cutoff)

── MEALS (Public) ───────────────────────────────────
GET    /meals                  # List meals
GET    /meals/:id              # Meal details
GET    /meals/tags             # List diet tags

── ADMIN ────────────────────────────────────────────
GET    /admin/stats            # Dashboard statistics
GET    /admin/meals            # List all meals
POST   /admin/meals            # Create meal
PATCH  /admin/meals/:id        # Update meal
DELETE /admin/meals/:id        # Soft delete meal
GET    /admin/orders           # All orders (with filters)
PATCH  /admin/orders/:id       # Update order status
GET    /admin/users            # All users list
GET    /admin/users/:id        # User details

── WEBHOOKS ─────────────────────────────────────────
POST   /webhooks/stripe        # Handle Stripe events
```

---

## Frontend Pages Detail

### Customer Pages

**account/dashboard.html**

- Welcome message with user's name
- Quick stats: current plan, next delivery date, meals this week
- Quick links to Orders, Subscription, Settings
- If no subscription: prominent CTA to subscribe

**account/orders.html**

- "Upcoming Orders" section: next 7 days of deliveries
- Each order shows: delivery date, meals included, status
- "Customize" button (disabled if within 48hr cutoff)
- "Order History" section: past orders

**account/subscription.html**

- Current plan display (Starter/Complete) with price
- "Change Plan" button → Stripe proration
- "Pause Subscription" → skip next billing cycle
- "Cancel Subscription" → confirmation modal
- Billing history

**account/settings.html**

- Edit name, phone, email
- Change password (current + new)
- Manage delivery addresses (add/edit/delete, set default)

### Admin Pages

**admin/dashboard.html**

- Total subscribers (active/paused/cancelled)
- Revenue this month
- Orders this week by status
- Recent activity feed

**admin/meals.html**

- Table: name, category, calories, tags, status
- "Add Meal" button → modal form
- Each row: Edit, Toggle availability, Delete
- Filters: by category, by tag, show unavailable
- Image upload

**admin/orders.html**

- Table: order ID, customer, delivery date, status, total
- Filters: by status, by date range, by customer
- Click → order details with meal list
- Update status dropdown

**admin/users.html**

- Table: name, email, subscription status, joined date
- Search by name/email
- Click → user details (view only)

---

## Stripe Integration

### Plans

| Plan     | Price   | Meals/Day |
| -------- | ------- | --------- |
| Starter  | $399/mo | 1 meal    |
| Complete | $649/mo | 2 meals   |

### Checkout Flow

1. User clicks "Subscribe" → `/checkout.html`
2. Selects plan (Starter or Complete)
3. Frontend calls `POST /subscriptions/checkout`

**With Stripe (Production):**
4. Backend creates Stripe Checkout Session
5. Frontend redirects to Stripe hosted checkout
6. User completes payment
7. Stripe redirects to `/checkout.html?success=true`
8. Success message shown, user clicks to go to subscription page

**Mock Mode (Development without Stripe key):**
4. Backend creates subscription directly in database
5. Returns `sessionId: "mock_..."` to indicate mock mode
6. Frontend detects mock mode and shows success message immediately
7. User clicks "View My Subscription" → redirects to `/account/subscription.html`

### Webhook Events (POST /webhooks/stripe)

- `checkout.session.completed` → Create Subscription + first week Orders
- `invoice.paid` → Update period, generate next week Orders
- `customer.subscription.updated` → Sync status changes
- `customer.subscription.deleted` → Mark cancelled

---

## Navigation & Redirects

### After Login

```javascript
if (user.role === "admin") {
  window.location.href = "/admin/dashboard.html";
} else {
  window.location.href = "/account/dashboard.html";
}
```

### Customer Nav Bar

```
[Omnifood logo]  [Dashboard] [Orders] [Subscription] [Settings] [Logout]
```

### Admin Nav Bar

```
[Omnifood logo]  [Dashboard] [Meals] [Orders] [Users] [Logout]
```

### Page Protection

```javascript
async function checkAuth() {
  const res = await fetch("/api/v1/auth/me");
  if (!res.ok) {
    window.location.href = "/login.html";
    return null;
  }
  return res.json();
}

// For admin pages:
if (user.role !== "admin") {
  window.location.href = "/account/dashboard.html";
}
```

### Landing Page (index.html)

The landing page works for all users (logged in or not) with dynamic navigation:

**Navigation Behavior (auth.js):**

- Not logged in: Shows "Login" and "Try for free" (register) links
- Logged in: Shows "My Account" (links to role-based dashboard) and "Logout"

**CTA Form Flow:**

```javascript
// CTA form submission → redirect to register with prefilled data
const ctaForm = document.querySelector(".cta-form");
ctaForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const fullName = document.getElementById("full-name").value;
  const email = document.getElementById("email").value;
  const params = new URLSearchParams({ name: fullName, email: email });
  window.location.href = `register.html?${params.toString()}`;
});

// Register page reads query params and prefills form
const params = new URLSearchParams(window.location.search);
document.getElementById("name").value = params.get("name") || "";
document.getElementById("email").value = params.get("email") || "";
```

**User Journey:**

1. User visits index.html (landing page)
2. Scrolls to CTA section, enters name/email, clicks "Sign up now"
3. Redirects to register.html?name=John&email=john@example.com
4. Register form is prefilled with name and email
5. User completes password fields and submits
6. After registration, redirected to login page
7. After login, redirected to role-based dashboard

---

## Completed Tasks

### Phase 1: Project Setup ✅

- [x] Initialize monorepo structure
- [x] Setup Express backend with middleware
- [x] Setup Prisma with PostgreSQL
- [x] Create database schema (User, Address, Subscription, Meal, Order, OrderItem)

### Phase 2: Frontend ✅

- [x] Landing page (index.html)
- [x] Login page (login.html)
- [x] Register page (register.html)
- [x] CSS styles (general, style, queries, auth)
- [x] Auth JavaScript (js/auth.js)

### Phase 3: Backend Authentication ✅

- [x] Validation schemas (Zod)
- [x] Auth middleware (JWT verification)
- [x] Auth controller (register, login, logout, me)
- [x] Auth routes

### Phase 4: Meals API ✅

- [x] Meals controller
- [x] Meals routes (public)
- [x] Admin routes (protected)

### Phase 5: Database Seeding ✅

- [x] Seed script with admin user
- [x] Sample meals data

### Phase 6: Database Schema Update ✅

- [x] Configure PostgreSQL DATABASE_URL in .env
- [x] Update schema.prisma provider from sqlite to postgresql
- [x] Add `role` field to User model
- [x] Add `stripeCustomerId` field to Subscription model
- [x] Delete old SQLite migrations and dev.db
- [x] Run fresh migration (`npx prisma migrate dev`)
- [x] Update seed script with admin role
- [x] Reseed database

### Phase 7: User Profile API ✅

- [x] Zod schemas for validation (schemas/users.ts)
- [x] Users controller (profile, password, addresses)
- [x] Users routes (/api/v1/users)

### Phase 8: Customer Account Pages ✅

- [x] account/dashboard.html + styles
- [x] account/orders.html + styles
- [x] account/subscription.html + styles
- [x] account/settings.html + styles
- [x] css/account.css for account page styles
- [x] js/account.js for API calls
- [x] Update login redirect logic (role-based)
- [x] Update auth controller to return role
- [x] CTA form redirect to register with prefilled data
- [x] Dynamic navigation based on auth state

### Phase 9: Subscriptions API ✅

- [x] Install Stripe SDK
- [x] Subscriptions schemas (Zod)
- [x] Subscriptions controller
- [x] Subscriptions routes
- [x] Checkout session endpoint
- [x] checkout.html page
- [x] js/checkout.js for Stripe integration

### Phase 10: Orders API ✅

- [x] Orders schemas (Zod)
- [x] Orders controller
- [x] Orders routes
- [x] Order creation from subscription
- [x] Meal customization logic (with 48hr cutoff)

### Phase 11: Stripe Webhooks ✅

- [x] Webhook controller
- [x] Webhook routes (with raw body parsing)
- [x] Handle checkout.session.completed
- [x] Handle invoice.paid
- [x] Handle subscription updates
- [x] Generate orders on payment

### Phase 12: Admin Dashboard ✅

- [x] admin/dashboard.html (stats)
- [x] admin/meals.html (CRUD)
- [x] admin/orders.html (view/update)
- [x] admin/users.html (view)
- [x] css/admin.css for admin styles
- [x] js/admin.js for API calls

### Phase 13: Admin API Extensions ✅

- [x] GET /admin/stats endpoint
- [x] GET /admin/activity endpoint
- [x] GET /admin/orders with filters
- [x] GET /admin/orders/:id
- [x] PATCH /admin/orders/:id
- [x] GET /admin/users with filters
- [x] GET /admin/users/:id

---

## Remaining Tasks

### Phase 14: Deployment

- [ ] Configure for production
- [ ] Setup environment variables
- [ ] Deploy to Railway/Render

---

## Running the Project

### Start Backend (serves frontend too)

```bash
cd backend && npm run dev
```

### Access

- Landing page: http://localhost:3001/
- Login: http://localhost:3001/login.html
- Register: http://localhost:3001/register.html
- Customer Dashboard: http://localhost:3001/account/dashboard.html
- Admin Dashboard: http://localhost:3001/admin/dashboard.html
- API Health: http://localhost:3001/api/health

### Admin Credentials

- Email: admin@omnifood.com
- Password: admin123

### Environment Variables

```bash
# backend/.env
DATABASE_URL="postgresql://user:password@localhost:5432/omnifood"
JWT_SECRET="your-secret-key"
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

### Database Commands

```bash
cd backend
npx prisma studio          # Open database GUI
npx prisma db seed         # Reseed database
npx prisma migrate reset   # Reset database
npx prisma migrate dev     # Run migrations
```

---

## Key Files Reference

| File                                       | Purpose                     |
| ------------------------------------------ | --------------------------- |
| `backend/src/index.ts`                     | Express server entry point  |
| `backend/src/controllers/auth.ts`          | Auth logic                  |
| `backend/src/controllers/users.ts`         | Profile & address logic     |
| `backend/src/controllers/subscriptions.ts` | Stripe & subscription logic |
| `backend/src/controllers/orders.ts`        | Order management            |
| `backend/src/middleware/auth.ts`           | JWT verification            |
| `backend/prisma/schema.prisma`             | Database schema             |
| `backend/prisma/seed.ts`                   | Seed data                   |
| `frontend/js/auth.js`                      | Frontend auth API calls     |
| `frontend/js/account.js`                   | Customer page API calls     |
| `frontend/js/admin.js`                     | Admin page API calls        |
| `frontend/js/checkout.js`                  | Stripe checkout logic       |
