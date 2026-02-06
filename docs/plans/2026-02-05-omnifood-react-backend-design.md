# Omnifood React + Backend Design

## Overview

Rebuild the Omnifood landing page with React (Next.js) and add a full backend for user subscriptions, meal ordering, and admin management.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js (App Router) |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| ORM | Prisma |
| Payments | Stripe |
| Auth | JWT (httpOnly cookies) |
| File Storage | Cloudinary |
| Deploy (Frontend) | Vercel |
| Deploy (Backend) | Railway/Render |

---

## Project Architecture

```
omnifood/
├── static/                   # Static HTML landing page
│   ├── css/                  # CSS files (general, style, queries, auth)
│   ├── img -> ../frontend/public/img  # Symlink to shared images
│   ├── js/                   # JavaScript files
│   ├── index.html            # Landing page
│   ├── login.html            # Static login page
│   └── register.html         # Static register page
│
├── frontend/                 # Next.js app (Vercel)
│   ├── app/                  # App router pages
│   │   ├── page.tsx          # Landing page (React version)
│   │   ├── (auth)/           # Login, register
│   │   ├── account/          # User pages (protected)
│   │   ├── admin/            # Admin panel (protected)
│   │   └── checkout/         # Stripe checkout flow
│   ├── components/           # Reusable UI components
│   ├── public/img/           # Static images (shared with static/)
│   └── lib/                  # Utilities, API client, hooks
│
├── backend/                  # Express API (Railway/Render)
│   ├── src/
│   │   ├── routes/           # API endpoints
│   │   ├── controllers/      # Business logic
│   │   ├── models/           # Database models (Prisma)
│   │   ├── middleware/       # Auth, validation, error handling
│   │   └── services/         # Stripe, email, etc.
│   └── prisma/               # Database schema & migrations
│
└── docs/                     # Documentation and plans
```

---

## Database Schema

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     Users       │       │  Subscriptions  │       │     Orders      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id              │──┐    │ id              │──┐    │ id              │
│ email           │  │    │ user_id (FK)    │  │    │ user_id (FK)    │
│ password_hash   │  └───▶│ plan_type       │  └───▶│ subscription_id │
│ name            │       │ stripe_sub_id   │       │ delivery_date   │
│ phone           │       │ status          │       │ status          │
│ role            │       │ current_period  │       │ total_price     │
│ created_at      │       └─────────────────┘       └─────────────────┘
└─────────────────┘                                         │
                                                            │
┌─────────────────┐       ┌─────────────────┐               │
│     Meals       │       │   OrderItems    │◀──────────────┘
├─────────────────┤       ├─────────────────┤
│ id              │──────▶│ id              │
│ name            │       │ order_id (FK)   │
│ description     │       │ meal_id (FK)    │
│ calories        │       │ quantity        │
│ nutri_score     │       └─────────────────┘
│ image_url       │
│ tags            │       ┌─────────────────┐
│ price           │       │    Addresses    │
│ is_active       │       ├─────────────────┤
└─────────────────┘       │ id              │
                          │ user_id (FK)    │
                          │ street          │
                          │ city, zip, etc. │
                          │ is_default      │
                          └─────────────────┘
```

### User Roles
- `customer` — default, can subscribe and order
- `admin` — can manage meals, view all orders/users

---

## API Endpoints

```
BASE URL: /api/v1

── AUTH ─────────────────────────────────────────────
POST   /auth/register          # Create account
POST   /auth/login             # Login → returns JWT
POST   /auth/logout            # Clear cookie
POST   /auth/forgot-password   # Send reset email
POST   /auth/reset-password    # Reset with token
GET    /auth/me                # Get current user

── USERS ────────────────────────────────────────────
GET    /users/profile          # Get profile
PATCH  /users/profile          # Update name, phone
GET    /users/addresses        # List addresses
POST   /users/addresses        # Add address
PATCH  /users/addresses/:id    # Update address
DELETE /users/addresses/:id    # Remove address

── SUBSCRIPTIONS ────────────────────────────────────
GET    /subscriptions/plans    # List available plans
POST   /subscriptions          # Create (Stripe checkout)
GET    /subscriptions/current  # Get active subscription
PATCH  /subscriptions/current  # Change plan
POST   /subscriptions/pause    # Pause subscription
POST   /subscriptions/resume   # Resume subscription
DELETE /subscriptions/current  # Cancel subscription

── ORDERS ───────────────────────────────────────────
GET    /orders                 # List user's orders
GET    /orders/:id             # Order details
PATCH  /orders/:id             # Customize meals (before cutoff)
GET    /orders/upcoming        # Next 7 days of orders

── MEALS (Public) ───────────────────────────────────
GET    /meals                  # List meals (with filters)
GET    /meals/:id              # Meal details
GET    /meals/tags             # List diet tags

── ADMIN ────────────────────────────────────────────
GET    /admin/meals            # List all meals (inc. inactive)
POST   /admin/meals            # Create new meal
PATCH  /admin/meals/:id        # Update meal
DELETE /admin/meals/:id        # Soft delete meal
POST   /admin/meals/:id/image  # Upload meal image

GET    /admin/stats            # Orders, revenue, subscribers
GET    /admin/users            # List all users
GET    /admin/orders           # List all orders (with filters)
PATCH  /admin/orders/:id       # Update order status

── WEBHOOKS ─────────────────────────────────────────
POST   /webhooks/stripe        # Handle Stripe events
```

### Middleware
- `authenticate` — verify JWT, attach user to request
- `requireSubscription` — ensure active subscription for order endpoints
- `requireAdmin` — checks user.role === 'admin'
- `validateBody` — schema validation with Zod

---

## Frontend Pages

```
app/
├── page.tsx                    # Landing page (converted index.html)
│
├── (auth)/
│   ├── login/page.tsx
│   └── register/page.tsx
│
├── account/                    # Customer pages (protected)
│   ├── orders/page.tsx         # My orders + customize meals
│   ├── subscription/page.tsx   # Manage plan
│   └── settings/page.tsx       # Profile settings
│
├── admin/                      # Admin panel (protected)
│   ├── page.tsx                # Dashboard stats
│   ├── meals/page.tsx          # List all meals
│   ├── meals/new/page.tsx      # Create meal
│   ├── meals/[id]/edit/page.tsx
│   ├── orders/page.tsx         # All orders
│   └── users/page.tsx          # All users
│
└── checkout/
    ├── page.tsx                # Select plan
    └── success/page.tsx        # Post-payment confirmation
```

---

## Navigation Design

### Not Logged In
```
[How it works ↓] [Meals ↓] [Testimonials ↓] [Pricing ↓] [Login] [Try for free]
      │              │            │              │          │          │
   #how-it-works  #meals    #testimonials    #pricing    /login    /register
   (anchor)      (anchor)    (anchor)       (anchor)   (text)   (CTA button)
```

### Logged In
```
[My Orders] [Subscription] [Account ▼]
     │            │             │
 /account/    /account/     dropdown:
  orders     subscription   - Settings
                            - Logout
```

---

## CTA Form Behavior

The existing CTA form at the bottom of the landing page:

```
┌─────────────────────────────────────────┐
│  Full Name: [____________]              │
│  Email:     [____________]              │
│  Where did you hear: [dropdown]         │
│  [Sign up now]                          │
└─────────────────────────────────────────┘
```

On submit:
1. Redirect to `/register?name=...&email=...&source=...`
2. Register page pre-fills name & email
3. User adds password → submit
4. Redirect to Stripe checkout

---

## Key User Flows

### 1. New Customer Sign-Up
```
Landing Page → [Try for free] or CTA form
    ↓
Register Page → email, password, name (pre-filled if from CTA)
    ↓
Stripe Checkout → select plan, payment details
    ↓
Stripe Webhook → creates Subscription + first week of Orders
    ↓
Success Page → redirect to /account/orders
```

### 2. Weekly Order Flow
```
Every Sunday (cron job):
    ↓
Generate next week's Orders for active subscriptions
    ↓
Email notification → "Your meals for next week are ready"
    ↓
User logs in → /account/orders shows upcoming orders
    ↓
Click "Customize" → meal picker to swap meals
    ↓
Save (must be 48hr before delivery)
    ↓
Order locks → status: "preparing" → "delivered"
```

### 3. Admin Adds New Meal
```
Admin Login → /admin
    ↓
Meals → "Add New Meal"
    ↓
Fill form: name, description, calories, tags, image
    ↓
Save → meal available for customers to select
```

### 4. Subscription Management
```
/account/subscription
    ↓
Options:
  • Upgrade/downgrade plan → Stripe proration
  • Pause subscription → skip billing + orders
  • Cancel → access until period ends
```

---

## Technical Dependencies

### Frontend (Next.js)
```
next                    # Framework
react-hook-form         # Form handling
zod                     # Validation
@tanstack/react-query   # Server state & caching
tailwindcss             # Styling (or keep custom CSS)
lucide-react            # Icons
@stripe/stripe-js       # Stripe checkout
```

### Backend (Express)
```
express                 # Framework
prisma                  # ORM for PostgreSQL
bcrypt                  # Password hashing
jsonwebtoken            # JWT auth
zod                     # Request validation
stripe                  # Payments SDK
multer + cloudinary     # Image uploads
nodemailer              # Transactional emails
node-cron               # Scheduled jobs
```

---

## Authentication Strategy

```
Login:
  1. Verify email/password
  2. Generate JWT (expires 7 days)
  3. Set httpOnly cookie (secure in production)

Protected Routes:
  1. Middleware reads cookie
  2. Verify JWT signature
  3. Attach user to request
  4. Check role for admin routes
```

---

## Deployment

### Frontend (Vercel)
- Auto-deploy on push to main
- Environment variables:
  - `NEXT_PUBLIC_API_URL`
  - `NEXT_PUBLIC_STRIPE_KEY`

### Backend (Railway)
- Express app + PostgreSQL database
- Environment variables:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `CLOUDINARY_URL`
  - `SMTP_*` (email config)

### File Storage (Cloudinary)
- Meal images uploaded via admin
- CDN delivery for fast loading

---

## Migration from Current HTML/CSS

Source project: `starter/07-Omnifood-Desktop/`

The existing files will be converted:

| Current File | Location | Next.js Location | Notes |
|--------------|----------|------------------|-------|
| index.html | starter/07-Omnifood-Desktop/ | app/page.tsx + components | Split into React components |
| style.css | starter/07-Omnifood-Desktop/css/ | styles/style.css or Tailwind | Preserve existing styles |
| general.css | starter/07-Omnifood-Desktop/css/ | styles/globals.css | Base styles & design tokens |
| queries.css | starter/07-Omnifood-Desktop/css/ | styles/queries.css or Tailwind | Responsive breakpoints |
| img/ | starter/07-Omnifood-Desktop/img/ | public/img/ | Static assets |

The landing page design remains identical — only converted to React components.
