# Omnifood

A full-stack meal subscription service where users can browse meals, manage subscriptions, and place orders. Built with a static HTML/CSS frontend served by an Express + TypeScript backend.

## Credits

The landing page (`index.html`) and its core stylesheets (`general.css`, `style.css`, `queries.css`) are based on the Udemy course [Build Responsive Real-World Websites with HTML and CSS](https://www.udemy.com/course/design-and-develop-a-killer-website-with-html5-and-css3/) by Jonas Schmedtmann. The rest of the application (authentication, account pages, admin dashboard, checkout, and the entire backend) is original work built on top of that foundation.

## Tech Stack

- **Frontend** - Static HTML, CSS, vanilla JavaScript
- **Backend** - Node.js, Express, TypeScript
- **Database** - PostgreSQL with Prisma ORM
- **Payments** - Stripe
- **Auth** - JWT (access + refresh tokens via HTTP-only cookies)

## Project Structure

```
omnifood/
├── frontend/               # Static frontend served by Express
│   ├── index.html          # Landing page (Udemy course base)
│   ├── login.html          # Login page
│   ├── register.html       # Registration page
│   ├── checkout.html       # Checkout flow
│   ├── css/
│   │   ├── general.css     # Base styles (Udemy course base)
│   │   ├── style.css       # Landing page styles (Udemy course base)
│   │   ├── queries.css     # Responsive media queries (Udemy course base)
│   │   ├── auth.css        # Auth pages styles
│   │   ├── account.css     # Account pages styles
│   │   └── admin.css       # Admin pages styles
│   ├── js/
│   │   ├── auth.js         # Auth logic
│   │   ├── account.js      # Account pages logic
│   │   ├── admin.js        # Admin dashboard logic
│   │   └── checkout.js     # Checkout logic
│   ├── account/            # Customer account pages
│   │   ├── subscription.html
│   │   ├── orders.html
│   │   └── settings.html
│   ├── admin/              # Admin dashboard pages
│   │   ├── dashboard.html
│   │   ├── meals.html
│   │   ├── orders.html
│   │   └── users.html
│   └── img/                # Images and assets
│
├── backend/                # Express + TypeScript API
│   ├── src/
│   │   ├── index.ts        # App entry point
│   │   ├── routes/         # Route definitions
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/      # Auth middleware
│   │   ├── services/       # Business logic
│   │   ├── schemas/        # Zod validation schemas
│   │   └── lib/            # Shared utilities (Prisma client, Stripe)
│   └── prisma/
│       ├── schema.prisma   # Database schema
│       └── seed.ts         # Seed script (sample meals)
│
└── package.json            # Workspace root
```

## Prerequisites

- **Node.js** >= 18
- **PostgreSQL** running locally or a remote connection string
- **Stripe** account (for payment features)

## Getting Started

### 1. Clone the repository

```bash
git clone <repo-url>
cd omnifood
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file inside the `backend/` directory:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/omnifood"
JWT_SECRET="your-jwt-secret"
JWT_REFRESH_SECRET="your-jwt-refresh-secret"
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
FRONTEND_URL="http://localhost:3001"
PORT=3001
```

### 4. Set up the database

```bash
cd backend
npx prisma migrate dev
```

### 5. Seed sample meals (optional)

```bash
cd backend
npx prisma db seed
```

### 6. Start the development server

```bash
cd backend
npm run dev
```

The app will be available at **http://localhost:3001**. The backend serves the static frontend files and exposes the API under `/api/v1/`.

## API Endpoints

| Route                    | Description             |
| ------------------------ | ----------------------- |
| `POST /api/v1/auth/*`   | Register, login, logout |
| `GET  /api/v1/meals`    | Browse available meals  |
| `POST /api/v1/orders`   | Place an order          |
| `GET  /api/v1/orders`   | View user orders        |
| `*/api/v1/subscriptions` | Manage subscriptions   |
| `*/api/v1/admin/*`      | Admin operations        |
| `GET  /api/health`      | Health check            |
