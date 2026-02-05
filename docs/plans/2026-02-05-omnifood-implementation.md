# Omnifood React + Backend Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rebuild Omnifood as a full-stack application with Next.js frontend, Express backend, PostgreSQL database, Stripe payments, and JWT authentication.

**Architecture:** Monorepo with `frontend/` (Next.js App Router) and `backend/` (Express + Prisma). Frontend preserves existing CSS, converts HTML to React components. Backend provides REST API with JWT auth via httpOnly cookies.

**Tech Stack:** Next.js 14, React 18, Express, Prisma, PostgreSQL, Stripe, Zod, React Query, JWT

---

## Phase 1: Project Setup

### Task 1: Initialize Monorepo Structure

**Files:**
- Create: `frontend/` directory
- Create: `backend/` directory
- Create: `package.json` (root workspace)
- Move: `img/` → `frontend/public/img/`
- Move: `css/` → `frontend/styles/`

**Step 1: Create root package.json for workspace**

```json
{
  "name": "omnifood",
  "private": true,
  "workspaces": ["frontend", "backend"]
}
```

**Step 2: Create directory structure**

```bash
mkdir -p frontend/public frontend/styles frontend/app frontend/components frontend/lib
mkdir -p backend/src/routes backend/src/controllers backend/src/middleware backend/src/services backend/prisma
```

**Step 3: Move existing assets**

```bash
mv img frontend/public/
mv css/* frontend/styles/
rmdir css
```

**Step 4: Commit**

```bash
git init
git add .
git commit -m "chore: initialize monorepo structure"
```

---

### Task 2: Setup Next.js Frontend

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/next.config.js`
- Create: `frontend/tsconfig.json`
- Create: `frontend/app/layout.tsx`
- Create: `frontend/app/globals.css`

**Step 1: Initialize Next.js project**

```bash
cd frontend
npm init -y
npm install next@14 react@18 react-dom@18
npm install -D typescript @types/react @types/node
```

**Step 2: Create frontend/package.json scripts**

```json
{
  "name": "omnifood-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.0.0",
    "react-dom": "^18.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.0.0",
    "typescript": "^5.0.0"
  }
}
```

**Step 3: Create frontend/next.config.js**

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
}

module.exports = nextConfig
```

**Step 4: Create frontend/tsconfig.json**

```json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

**Step 5: Create frontend/app/globals.css**

```css
/* Import existing styles */
@import '../styles/general.css';
@import '../styles/style.css';
@import '../styles/queries.css';
```

**Step 6: Create frontend/app/layout.tsx**

```tsx
import type { Metadata } from 'next'
import { Rubik, Inter } from 'next/font/google'
import './globals.css'

const rubik = Rubik({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rubik',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Omnifood',
  description: 'A healthy meal delivered to your door, every single day',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${rubik.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  )
}
```

**Step 7: Update frontend/styles/general.css font-family**

Change line 66 from:
```css
font-family: "Rubik", sans-serif;
```
to:
```css
font-family: var(--font-rubik), "Rubik", sans-serif;
```

**Step 8: Verify Next.js runs**

```bash
npm run dev
```
Expected: Server starts on http://localhost:3000

**Step 9: Commit**

```bash
git add .
git commit -m "feat: setup Next.js frontend with existing styles"
```

---

### Task 3: Setup Express Backend

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/src/index.ts`
- Create: `backend/.env.example`

**Step 1: Initialize backend**

```bash
cd backend
npm init -y
npm install express cors helmet morgan cookie-parser dotenv
npm install -D typescript @types/express @types/node @types/cors @types/morgan @types/cookie-parser ts-node nodemon
```

**Step 2: Create backend/package.json**

```json
{
  "name": "omnifood-backend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "nodemon --exec ts-node src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "cookie-parser": "^1.4.6",
    "cors": "^2.8.5",
    "dotenv": "^16.0.0",
    "express": "^4.18.0",
    "helmet": "^7.0.0",
    "morgan": "^1.10.0"
  },
  "devDependencies": {
    "@types/cookie-parser": "^1.4.0",
    "@types/cors": "^2.8.0",
    "@types/express": "^4.17.0",
    "@types/morgan": "^1.9.0",
    "@types/node": "^20.0.0",
    "nodemon": "^3.0.0",
    "ts-node": "^10.0.0",
    "typescript": "^5.0.0"
  }
}
```

**Step 3: Create backend/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

**Step 4: Create backend/.env.example**

```
PORT=3001
DATABASE_URL="postgresql://user:password@localhost:5432/omnifood?schema=public"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
FRONTEND_URL="http://localhost:3000"
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

**Step 5: Create backend/.env (copy from example)**

```bash
cp .env.example .env
```

**Step 6: Create backend/src/index.ts**

```typescript
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}))
app.use(morgan('dev'))
app.use(express.json())
app.use(cookieParser())

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
```

**Step 7: Verify backend runs**

```bash
npm run dev
```
Expected: Server running on http://localhost:3001

**Step 8: Test health endpoint**

```bash
curl http://localhost:3001/api/health
```
Expected: `{"status":"ok","timestamp":"..."}`

**Step 9: Create backend/.gitignore**

```
node_modules
dist
.env
```

**Step 10: Commit**

```bash
git add .
git commit -m "feat: setup Express backend with basic middleware"
```

---

### Task 4: Setup Prisma and Database Schema

**Files:**
- Create: `backend/prisma/schema.prisma`
- Modify: `backend/src/index.ts`

**Step 1: Install Prisma**

```bash
cd backend
npm install prisma @prisma/client
npx prisma init
```

**Step 2: Create backend/prisma/schema.prisma**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  CUSTOMER
  ADMIN
}

enum SubscriptionStatus {
  ACTIVE
  PAUSED
  CANCELLED
  PAST_DUE
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PREPARING
  DELIVERED
  CANCELLED
}

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String
  name          String
  phone         String?
  role          UserRole  @default(CUSTOMER)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  addresses     Address[]
  subscriptions Subscription[]
  orders        Order[]
}

model Address {
  id        String   @id @default(cuid())
  userId    String
  street    String
  city      String
  state     String
  zipCode   String
  country   String   @default("USA")
  isDefault Boolean  @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Subscription {
  id              String             @id @default(cuid())
  userId          String
  planType        String
  stripeSubId     String?            @unique
  status          SubscriptionStatus @default(ACTIVE)
  currentPeriodStart DateTime
  currentPeriodEnd   DateTime
  createdAt       DateTime           @default(now())
  updatedAt       DateTime           @updatedAt

  user            User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  orders          Order[]
}

model Meal {
  id          String   @id @default(cuid())
  name        String
  description String
  calories    Int
  nutriScore  Int
  imageUrl    String?
  tags        String[]
  price       Float
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  orderItems  OrderItem[]
}

model Order {
  id             String      @id @default(cuid())
  userId         String
  subscriptionId String?
  deliveryDate   DateTime
  status         OrderStatus @default(PENDING)
  totalPrice     Float
  addressId      String?
  createdAt      DateTime    @default(now())
  updatedAt      DateTime    @updatedAt

  user           User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  subscription   Subscription? @relation(fields: [subscriptionId], references: [id])
  items          OrderItem[]
}

model OrderItem {
  id       String @id @default(cuid())
  orderId  String
  mealId   String
  quantity Int    @default(1)

  order    Order  @relation(fields: [orderId], references: [id], onDelete: Cascade)
  meal     Meal   @relation(fields: [mealId], references: [id])
}
```

**Step 3: Generate Prisma client**

```bash
npx prisma generate
```

**Step 4: Create backend/src/lib/prisma.ts**

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**Step 5: Commit (database migration done separately)**

```bash
git add .
git commit -m "feat: add Prisma schema with all models"
```

---

## Phase 2: Landing Page Components

### Task 5: Create Header Component

**Files:**
- Create: `frontend/components/Header.tsx`
- Create: `frontend/components/Navigation.tsx`

**Step 1: Create frontend/components/Header.tsx**

```tsx
import Image from 'next/image'
import Link from 'next/link'
import Navigation from './Navigation'

export default function Header() {
  return (
    <header className="header">
      <Link href="/">
        <Image
          className="logo"
          alt="Omnifood logo"
          src="/img/omnifood-logo.png"
          width={146}
          height={24}
        />
      </Link>
      <Navigation />
      <button className="btn-mobile-nav" aria-label="Toggle navigation">
        <svg className="icon-mobile-nav" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
          <path fill="none" stroke="currentColor" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="48" d="M88 152h336M88 256h336M88 360h336"/>
        </svg>
        <svg className="icon-mobile-nav" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
          <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M368 368L144 144M368 144L144 368"/>
        </svg>
      </button>
    </header>
  )
}
```

**Step 2: Create frontend/components/Navigation.tsx**

```tsx
import Link from 'next/link'

export default function Navigation() {
  return (
    <nav className="main-nav">
      <ul className="main-nav-list">
        <li>
          <Link className="main-nav-link" href="#how">
            How it works
          </Link>
        </li>
        <li>
          <Link className="main-nav-link" href="#meals">
            Meals
          </Link>
        </li>
        <li>
          <Link className="main-nav-link" href="#testimonials">
            Testimonials
          </Link>
        </li>
        <li>
          <Link className="main-nav-link" href="#pricing">
            Pricing
          </Link>
        </li>
        <li>
          <Link className="main-nav-link nav-cta" href="/register">
            Try for free
          </Link>
        </li>
      </ul>
    </nav>
  )
}
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add Header and Navigation components"
```

---

### Task 6: Create Hero Section Component

**Files:**
- Create: `frontend/components/sections/HeroSection.tsx`

**Step 1: Create frontend/components/sections/HeroSection.tsx**

```tsx
import Image from 'next/image'
import Link from 'next/link'

const customerImages = [
  { src: '/img/customers/customer-1.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-2.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-3.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-4.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-5.jpg', alt: 'Customer photo' },
  { src: '/img/customers/customer-6.jpg', alt: 'Customer photo' },
]

export default function HeroSection() {
  return (
    <section className="section-hero">
      <div className="hero">
        <div className="hero-text-box">
          <h1 className="heading-primary">
            A healthy meal delivered to your door, every single day
          </h1>
          <p className="hero-description">
            The smart 365-days-per-year food subscription that will make you
            eat healthy again. Tailored to your personal tastes and
            nutritional needs.
          </p>
          <Link href="/register" className="btn btn--full margin-right-sm">
            Start eating well
          </Link>
          <Link href="#how" className="btn btn--outline">
            Learn more &darr;
          </Link>
          <div className="delivered-meals">
            <div className="delivered-imgs">
              {customerImages.map((img, index) => (
                <Image
                  key={index}
                  src={img.src}
                  alt={img.alt}
                  width={48}
                  height={48}
                />
              ))}
            </div>
            <p className="delivered-text">
              <span>250,000+</span> meals delivered last year!
            </p>
          </div>
        </div>
        <div className="hero-img-box">
          <Image
            src="/img/hero.png"
            className="hero-img"
            alt="Woman enjoying food, meals in storage container, and food bowls on a table"
            width={600}
            height={600}
            priority
          />
        </div>
      </div>
    </section>
  )
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add HeroSection component"
```

---

### Task 7: Create Featured Section Component

**Files:**
- Create: `frontend/components/sections/FeaturedSection.tsx`

**Step 1: Create frontend/components/sections/FeaturedSection.tsx**

```tsx
import Image from 'next/image'

const logos = [
  { src: '/img/logos/techcrunch.png', alt: 'Techcrunch logo' },
  { src: '/img/logos/business-insider.png', alt: 'Business Insider logo' },
  { src: '/img/logos/the-new-york-times.png', alt: 'The New York Times logo' },
  { src: '/img/logos/forbes.png', alt: 'Forbes logo' },
  { src: '/img/logos/usa-today.png', alt: 'USA Today logo' },
]

export default function FeaturedSection() {
  return (
    <section className="section-featured">
      <div className="container">
        <h2 className="heading-featured-in">As featured in</h2>
        <div className="logos">
          {logos.map((logo, index) => (
            <Image
              key={index}
              src={logo.src}
              alt={logo.alt}
              width={150}
              height={32}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add FeaturedSection component"
```

---

### Task 8: Create How It Works Section Component

**Files:**
- Create: `frontend/components/sections/HowSection.tsx`

**Step 1: Create frontend/components/sections/HowSection.tsx**

```tsx
import Image from 'next/image'

const steps = [
  {
    number: '01',
    title: 'Tell us what you like (and what not)',
    description:
      "Never again waste time thinking about what to eat! Omnifood AI will create a 100% personalized weekly meal plan just for you. It makes sure you get all the nutrients and vitamins you need, no matter what diet you follow!",
    image: '/img/app/app-screen-1.png',
    imageAlt: 'iPhone app preference selection screen',
  },
  {
    number: '02',
    title: 'Approve your weekly meal plan',
    description:
      'Once per week, approve the meal plan generated for you by Omnifood AI. You can change ingredients, swap entire meals, or even add your own recipes.',
    image: '/img/app/app-screen-2.png',
    imageAlt: 'iPhone app meal approving plan screen',
  },
  {
    number: '03',
    title: 'Receive meals at convenient time',
    description:
      'Best chefs in town will cook your selected meal every day, and we will deliver it to your door whenever works best for you. You can change delivery schedule and address daily!',
    image: '/img/app/app-screen-3.png',
    imageAlt: 'iPhone app delivery screen',
  },
]

export default function HowSection() {
  return (
    <section className="section-how" id="how">
      <div className="container">
        <span className="subheading">How it works</span>
        <h2 className="heading-secondary">
          Your daily dose of health in 3 simple steps
        </h2>
        <div className="container grid grid--2-cols grid--center-v">
          {steps.map((step, index) => (
            <>
              {index % 2 === 0 ? (
                <>
                  <div className="step-text-box" key={`text-${step.number}`}>
                    <p className="step-number">{step.number}</p>
                    <h3 className="heading-tertiary">{step.title}</h3>
                    <p className="step-description">{step.description}</p>
                  </div>
                  <div className="step-img-box" key={`img-${step.number}`}>
                    <Image
                      src={step.image}
                      className="step-img"
                      alt={step.imageAlt}
                      width={200}
                      height={400}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="step-img-box" key={`img-${step.number}`}>
                    <Image
                      src={step.image}
                      className="step-img"
                      alt={step.imageAlt}
                      width={200}
                      height={400}
                    />
                  </div>
                  <div className="step-text-box" key={`text-${step.number}`}>
                    <p className="step-number">{step.number}</p>
                    <h3 className="heading-tertiary">{step.title}</h3>
                    <p className="step-description">{step.description}</p>
                  </div>
                </>
              )}
            </>
          ))}
        </div>
      </div>
    </section>
  )
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add HowSection component"
```

---

### Task 9: Create Meals Section Component

**Files:**
- Create: `frontend/components/sections/MealsSection.tsx`
- Create: `frontend/components/MealCard.tsx`

**Step 1: Create frontend/components/MealCard.tsx**

```tsx
import Image from 'next/image'

interface MealCardProps {
  name: string
  image: string
  tags: { name: string; className: string }[]
  calories: number
  nutriScore: number
  rating: number
  reviews: number
}

export default function MealCard({
  name,
  image,
  tags,
  calories,
  nutriScore,
  rating,
  reviews,
}: MealCardProps) {
  return (
    <div className="meal">
      <Image src={image} alt={name} className="meal-img" width={400} height={300} />
      <div className="meal-content">
        <div className="meal-tags">
          {tags.map((tag) => (
            <span key={tag.name} className={`tag ${tag.className}`}>
              {tag.name}
            </span>
          ))}
        </div>
        <p className="meal-title">{name}</p>
        <ul className="meal-attributes">
          <li className="meal-attribute">
            <svg className="meal-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
              <path d="M112 320c0-93 124-165 96-272 66 0 192 96 192 272a144 144 0 01-288 0z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32"/>
            </svg>
            <span><strong>{calories}</strong> calories</span>
          </li>
          <li className="meal-attribute">
            <svg className="meal-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
              <path d="M256 80c-8.66 0-16.58 7.36-16 16l8 216a8 8 0 008 8h0a8 8 0 008-8l8-216c.58-8.64-7.34-16-16-16z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32"/>
              <path d="M256 160h0a24 24 0 0024-24V88a24 24 0 00-48 0v48a24 24 0 0024 24zM256 432a32 32 0 1032-32 32 32 0 00-32 32z" fill="currentColor"/>
            </svg>
            <span>NutriScore &reg; <strong>{nutriScore}</strong></span>
          </li>
          <li className="meal-attribute">
            <svg className="meal-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
              <path d="M480 208H308L256 48l-52 160H32l140 112-56 172 140-100 140 100-56-172z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="32"/>
            </svg>
            <span><strong>{rating}</strong> rating ({reviews})</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
```

**Step 2: Create frontend/components/sections/MealsSection.tsx**

```tsx
import Link from 'next/link'
import MealCard from '../MealCard'

const meals = [
  {
    name: 'Japanese Gyozas',
    image: '/img/meals/meal-1.jpg',
    tags: [{ name: 'Vegetarian', className: 'tag--vegetarian' }],
    calories: 650,
    nutriScore: 74,
    rating: 4.9,
    reviews: 537,
  },
  {
    name: 'Avocado Salad',
    image: '/img/meals/meal-2.jpg',
    tags: [
      { name: 'Vegan', className: 'tag--vegan' },
      { name: 'Paleo', className: 'tag--peleo' },
    ],
    calories: 400,
    nutriScore: 92,
    rating: 4.8,
    reviews: 441,
  },
]

const diets = [
  'Vegetarian',
  'Vegan',
  'Pescatarian',
  'Gluten-free',
  'Lactose-free',
  'Keto',
  'Paleo',
  'Low FODMAP',
  'Kid-friendly',
]

export default function MealsSection() {
  return (
    <section className="section-meals" id="meals">
      <div className="container">
        <span className="subheading">Meals</span>
        <h2 className="heading-secondary">
          Omnifood AI chooses from 5,000+ recipes
        </h2>
      </div>

      <div className="container grid grid--3-cols margin-bootom-md">
        {meals.map((meal) => (
          <MealCard key={meal.name} {...meal} />
        ))}

        <div className="diets">
          <h3 className="heading-tertiary">Works with any diet:</h3>
          <ul className="list">
            {diets.map((diet) => (
              <li key={diet} className="list-item">
                <svg className="list-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30">
                  <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M416 128L192 384l-96-96"/>
                </svg>
                <span>{diet}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="container all-recipes">
        <Link href="#" className="link">
          See all recipes &rarr;
        </Link>
      </div>
    </section>
  )
}
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add MealsSection and MealCard components"
```

---

### Task 10: Create Testimonials Section Component

**Files:**
- Create: `frontend/components/sections/TestimonialsSection.tsx`

**Step 1: Create frontend/components/sections/TestimonialsSection.tsx**

```tsx
import Image from 'next/image'

const testimonials = [
  {
    name: 'Dave Bryson',
    image: '/img/customers/dave.jpg',
    text: 'Inexpensive, healthy and great-tasting meals, without even having to order manually! It feels truly magical.',
  },
  {
    name: 'Ben Hadley',
    image: '/img/customers/ben.jpg',
    text: "The AI algorithm is crazy good, it chooses the right meals for me every time. It's amazing not to worry about food anymore!",
  },
  {
    name: 'Steve Miller',
    image: '/img/customers/steve.jpg',
    text: "Omnifood is a life saver! I just started a company, so there's no time for cooking. I couldn't live without my daily meals now!",
  },
  {
    name: 'Hannah Smith',
    image: '/img/customers/hannah.jpg',
    text: 'I got Omnifood for the whole family, and it frees up so much time! Plus, everything is organic and vegan and without plastic.',
  },
]

const galleryImages = Array.from({ length: 12 }, (_, i) => ({
  src: `/img/gallery/gallery-${i + 1}.jpg`,
  alt: 'Photo of beautifully arranged food',
}))

export default function TestimonialsSection() {
  return (
    <section className="section-testimonials grid grid--2-cols" id="testimonials">
      <div className="testimonials-container">
        <span className="subheading">Testimonials</span>
        <h2 className="heading-secondary">Once you try it, you can&apos;t go back</h2>
        <div className="testimonials">
          {testimonials.map((testimonial) => (
            <figure key={testimonial.name} className="testimonial">
              <Image
                className="testimonial-img"
                src={testimonial.image}
                alt={`Photo of customer ${testimonial.name}`}
                width={64}
                height={64}
              />
              <blockquote className="testimonial-text">
                {testimonial.text}
              </blockquote>
              <p className="testimonial-name">&mdash; {testimonial.name}</p>
            </figure>
          ))}
        </div>
      </div>

      <div className="gallery">
        {galleryImages.map((img, index) => (
          <figure key={index} className="gallery-item">
            <Image src={img.src} alt={img.alt} width={300} height={300} />
          </figure>
        ))}
      </div>
    </section>
  )
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add TestimonialsSection component"
```

---

### Task 11: Create Pricing Section Component

**Files:**
- Create: `frontend/components/sections/PricingSection.tsx`

**Step 1: Create frontend/components/sections/PricingSection.tsx**

```tsx
import Link from 'next/link'

const plans = [
  {
    name: 'Starter',
    price: 399,
    pricePerMeal: 13,
    className: 'pricing-plan--starter',
    features: [
      { text: '1 meal per day', included: true },
      { text: 'Order from 11am to 9pm', included: true },
      { text: 'Delivery is free', included: true },
      { text: '', included: false },
    ],
  },
  {
    name: 'Complete',
    price: 649,
    pricePerMeal: 11,
    className: 'pricing-plan--complete',
    features: [
      { text: '2 meals per day', included: true, bold: true },
      { text: 'Order 24/7', included: true, bold: true },
      { text: 'Delivery is free', included: true },
      { text: 'Get access to latest recipes', included: true },
    ],
  },
]

const features = [
  {
    icon: 'infinite',
    title: 'Never cook again!',
    text: 'Our subscriptions cover 365 days per year, even including major holidays.',
  },
  {
    icon: 'nutrition',
    title: 'Local and organic',
    text: 'Our cooks only use local, fresh, and organic products to prepare your meals.',
  },
  {
    icon: 'leaf',
    title: 'No waste',
    text: 'All our partners only use reusable containers to package all your meals.',
  },
  {
    icon: 'pause',
    title: 'Pause anytime',
    text: 'Going on vacation? Just pause your subscription, and we refund unused days.',
  },
]

export default function PricingSection() {
  return (
    <section className="section-pricing" id="pricing">
      <div className="container">
        <span className="subheading">Pricing</span>
        <h2 className="heading-secondary">
          Eating well without breaking the bank
        </h2>
      </div>

      <div className="container grid grid--2-cols margin-bootom-md">
        {plans.map((plan) => (
          <div key={plan.name} className={`pricing-plan ${plan.className}`}>
            <header className="plan-header">
              <p className="plan-name">{plan.name}</p>
              <p className="plan-price">
                <span>$</span>{plan.price}
              </p>
              <p className="plan-text">
                per month. That&apos;s just ${plan.pricePerMeal} per meal!
              </p>
            </header>
            <ul className="list">
              {plan.features.map((feature, index) => (
                <li key={index} className="list-item">
                  {feature.included ? (
                    <>
                      <svg className="list-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30">
                        <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M416 128L192 384l-96-96"/>
                      </svg>
                      <span>
                        {feature.bold ? <strong>{feature.text}</strong> : feature.text}
                      </span>
                    </>
                  ) : (
                    <svg className="list-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30">
                      <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M368 368L144 144M368 144L144 368"/>
                    </svg>
                  )}
                </li>
              ))}
            </ul>
            <div className="plan-sign-up">
              <Link href="/register" className="btn btn--full margin-right-sm">
                Start eating well
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="container grid">
        <aside className="plan-details">
          Prices include all applicable taxes. You can cancel at any time.
          Both plans include the following:
        </aside>
      </div>

      <div className="container grid grid--4-cols">
        {features.map((feature) => (
          <div key={feature.title} className="feature">
            <FeatureIcon name={feature.icon} />
            <p className="feature-title">{feature.title}</p>
            <p className="feature-text">{feature.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function FeatureIcon({ name }: { name: string }) {
  const icons: Record<string, JSX.Element> = {
    infinite: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path d="M256 256s-48-96-126-96c-54.12 0-98 43-98 96s43.88 96 98 96c37.51 0 71-22.41 94-48M256 256s48 96 126 96c54.12 0 98-43 98-96s-43.88-96-98-96c-37.51 0-71 22.41-94 48" fill="none" stroke="currentColor" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="32"/>
      </svg>
    ),
    nutrition: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path d="M352 128c-32.26-2.89-64 16-96 16s-63.75-19-96-16c-64 6-96 64-96 160 0 80 64 192 111.2 192s51.94-24 80.8-24 33.59 24 80.8 24S448 368 448 288c0-96-29-154-96-160z" fill="none" stroke="currentColor" strokeMiterlimit="10" strokeWidth="32"/>
        <path d="M323.92 91.28c.48 21.62-6.84 35.6-14.87 46.56-8 10.92-14 18.77-14 34.87 0 .35 0 .69.05 1" fill="none" stroke="currentColor" strokeLinecap="round" strokeMiterlimit="10" strokeWidth="32"/>
      </svg>
    ),
    leaf: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path d="M321.89 171.42C233 114 141 155.22 56 65.22c-19.8-21-8.3 235.5 98.1 332.7 77.79 71 197.9 63.08 238.4-5.92s18.28-163.17-70.61-220.58zM173 253c86 81 175 129 292 147" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32"/>
      </svg>
    ),
    pause: (
      <svg className="feature-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
        <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="32" d="M176 96h16v320h-16zM320 96h16v320h-16z"/>
      </svg>
    ),
  }
  return icons[name] || null
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add PricingSection component"
```

---

### Task 12: Create CTA Section Component

**Files:**
- Create: `frontend/components/sections/CTASection.tsx`

**Step 1: Create frontend/components/sections/CTASection.tsx**

```tsx
'use client'

import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'

export default function CTASection() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    source: '',
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams({
      name: formData.name,
      email: formData.email,
      source: formData.source,
    })
    router.push(`/register?${params.toString()}`)
  }

  return (
    <section className="section-cta" id="cta">
      <div className="container">
        <div className="cta">
          <div className="cta-text-box">
            <h2 className="heading-secondary">Get your first meal for free!</h2>
            <p className="cta-text">
              Healthy, tasty and hassle-free meals are waiting for you. Start
              eating well today. You can cancel or pause anytime. And the
              first meal is on us!
            </p>
            <form className="cta-form" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="full-name">Full Name</label>
                <input
                  id="full-name"
                  type="text"
                  placeholder="John Smith"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="me@example.com"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
              <div>
                <label htmlFor="select-where">Where did you hear from us?</label>
                <select
                  id="select-where"
                  required
                  value={formData.source}
                  onChange={(e) =>
                    setFormData({ ...formData, source: e.target.value })
                  }
                >
                  <option value="">Please choose one option:</option>
                  <option value="friends">Friends and family</option>
                  <option value="youtube">YouTube video</option>
                  <option value="podcast">Podcast</option>
                  <option value="ad">Facebook ad</option>
                  <option value="others">Others</option>
                </select>
              </div>
              <button type="submit" className="btn btn--form">
                Sign up now
              </button>
            </form>
          </div>
          <div
            className="cta-img-box"
            role="img"
            aria-label="Woman enjoying food"
          ></div>
        </div>
      </div>
    </section>
  )
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add CTASection component"
```

---

### Task 13: Create Footer Component

**Files:**
- Create: `frontend/components/Footer.tsx`

**Step 1: Create frontend/components/Footer.tsx**

```tsx
import Image from 'next/image'
import Link from 'next/link'

const socialLinks = [
  { name: 'Instagram', href: '#' },
  { name: 'Facebook', href: '#' },
  { name: 'Twitter', href: '#' },
]

const accountLinks = [
  { text: 'Create account', href: '/register' },
  { text: 'Sign in', href: '/login' },
  { text: 'iOS app', href: '#' },
  { text: 'Android app', href: '#' },
]

const companyLinks = [
  { text: 'About Omnifood', href: '#' },
  { text: 'For Business', href: '#' },
  { text: 'Cooking partners', href: '#' },
  { text: 'Careers', href: '#' },
]

const resourceLinks = [
  { text: 'Recipe directory', href: '#' },
  { text: 'Help center', href: '#' },
  { text: 'Privacy & terms', href: '#' },
]

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container grid grid--footer">
        <div className="logo-col">
          <Link href="/" className="footer-logo">
            <Image
              className="logo"
              alt="Omnifood logo"
              src="/img/omnifood-logo.png"
              width={146}
              height={24}
            />
          </Link>
          <ul className="social-links">
            {socialLinks.map((link) => (
              <li key={link.name}>
                <Link href={link.href} className="footer-link">
                  <SocialIcon name={link.name} />
                </Link>
              </li>
            ))}
          </ul>
          <p className="copyright">
            Copyright &copy; {new Date().getFullYear()} by Omnifood, Inc. All
            rights reserved.
          </p>
        </div>
        <div className="address-col">
          <p className="footer-heading">Contact us</p>
          <address className="contacts">
            <p className="address">
              623 Harrison St., 2nd Floor, San Francisco, CA 94107
            </p>
            <p>
              <a className="footer-link" href="tel:415-201-6370">
                415-201-6370
              </a>
              <br />
              <a className="footer-link" href="mailto:hello@omnifood.com">
                hello@omnifood.com
              </a>
            </p>
          </address>
        </div>
        <nav className="nav-col">
          <p className="footer-heading">Account</p>
          <ul className="footer-nav">
            {accountLinks.map((link) => (
              <li key={link.text}>
                <Link href={link.href} className="footer-link">
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav className="nav-col">
          <p className="footer-heading">Company</p>
          <ul className="footer-nav">
            {companyLinks.map((link) => (
              <li key={link.text}>
                <Link href={link.href} className="footer-link">
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav className="nav-col">
          <p className="footer-heading">Resources</p>
          <ul className="footer-nav">
            {resourceLinks.map((link) => (
              <li key={link.text}>
                <Link href={link.href} className="footer-link">
                  {link.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}

function SocialIcon({ name }: { name: string }) {
  const icons: Record<string, JSX.Element> = {
    Instagram: (
      <svg className="social-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
        <path d="M349.33 69.33a93.62 93.62 0 0193.34 93.34v186.66a93.62 93.62 0 01-93.34 93.34H162.67a93.62 93.62 0 01-93.34-93.34V162.67a93.62 93.62 0 0193.34-93.34h186.66m0-37.33H162.67C90.8 32 32 90.8 32 162.67v186.66C32 421.2 90.8 480 162.67 480h186.66C421.2 480 480 421.2 480 349.33V162.67C480 90.8 421.2 32 349.33 32z" fill="currentColor"/>
        <path d="M377.33 162.67a28 28 0 1128-28 27.94 27.94 0 01-28 28zM256 181.33A74.67 74.67 0 11181.33 256 74.75 74.75 0 01256 181.33m0-37.33a112 112 0 10112 112 112 112 0 00-112-112z" fill="currentColor"/>
      </svg>
    ),
    Facebook: (
      <svg className="social-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
        <path d="M480 257.35c0-123.7-100.3-224-224-224s-224 100.3-224 224c0 111.8 81.9 204.47 189 221.29V322.12h-56.89v-64.77H221V208c0-56.13 33.45-87.16 84.61-87.16 24.51 0 50.15 4.38 50.15 4.38v55.13H327.5c-27.81 0-36.51 17.26-36.51 35v42h62.12l-9.92 64.77H291v156.54c107.1-16.81 189-109.48 189-221.31z" fillRule="evenodd" fill="currentColor"/>
      </svg>
    ),
    Twitter: (
      <svg className="social-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="24" height="24">
        <path d="M496 109.5a201.8 201.8 0 01-56.55 15.3 97.51 97.51 0 0043.33-53.6 197.74 197.74 0 01-62.56 23.5A99.14 99.14 0 00348.31 64c-54.42 0-98.46 43.4-98.46 96.9a93.21 93.21 0 002.54 22.1 280.7 280.7 0 01-203-101.3A95.69 95.69 0 0036 130.4c0 33.6 17.53 63.3 44 80.7A97.5 97.5 0 0135.22 199v1.2c0 47 34 86.1 79 95a100.76 100.76 0 01-25.94 3.4 94.38 94.38 0 01-18.51-1.8c12.51 38.5 48.92 66.5 92.05 67.3A199.59 199.59 0 0139.5 405.6a203 203 0 01-23.5-1.4A278.68 278.68 0 00166.74 448c181.36 0 280.44-147.7 280.44-275.8 0-4.2-.11-8.4-.31-12.5A198.48 198.48 0 00496 109.5z" fill="currentColor"/>
      </svg>
    ),
  }
  return icons[name] || null
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add Footer component"
```

---

### Task 14: Assemble Landing Page

**Files:**
- Create: `frontend/app/page.tsx`

**Step 1: Create frontend/app/page.tsx**

```tsx
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import HeroSection from '@/components/sections/HeroSection'
import FeaturedSection from '@/components/sections/FeaturedSection'
import HowSection from '@/components/sections/HowSection'
import MealsSection from '@/components/sections/MealsSection'
import TestimonialsSection from '@/components/sections/TestimonialsSection'
import PricingSection from '@/components/sections/PricingSection'
import CTASection from '@/components/sections/CTASection'

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <HeroSection />
        <FeaturedSection />
        <HowSection />
        <MealsSection />
        <TestimonialsSection />
        <PricingSection />
        <CTASection />
      </main>
      <Footer />
    </>
  )
}
```

**Step 2: Verify landing page renders**

```bash
cd frontend && npm run dev
```
Expected: Landing page renders at http://localhost:3000 matching original design

**Step 3: Commit**

```bash
git add .
git commit -m "feat: assemble landing page from components"
```

---

## Phase 3: Backend Authentication

### Task 15: Add Authentication Dependencies

**Files:**
- Modify: `backend/package.json`

**Step 1: Install auth dependencies**

```bash
cd backend
npm install bcrypt jsonwebtoken zod
npm install -D @types/bcrypt @types/jsonwebtoken
```

**Step 2: Commit**

```bash
git add .
git commit -m "chore: add authentication dependencies"
```

---

### Task 16: Create Validation Schemas

**Files:**
- Create: `backend/src/schemas/auth.ts`

**Step 1: Create backend/src/schemas/auth.ts**

```typescript
import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required'),
})

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add Zod validation schemas for auth"
```

---

### Task 17: Create Auth Middleware

**Files:**
- Create: `backend/src/middleware/auth.ts`
- Create: `backend/src/middleware/validate.ts`

**Step 1: Create backend/src/middleware/validate.ts**

```typescript
import { Request, Response, NextFunction } from 'express'
import { ZodSchema, ZodError } from 'zod'

export const validate =
  (schema: ZodSchema) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body)
      next()
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Validation failed',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        })
        return
      }
      next(error)
    }
  }
```

**Step 2: Create backend/src/middleware/auth.ts**

```typescript
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma'

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
    role: string
  }
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies.token

    if (!token) {
      res.status(401).json({ error: 'Authentication required' })
      return
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true },
    })

    if (!user) {
      res.status(401).json({ error: 'User not found' })
      return
    }

    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ error: 'Admin access required' })
    return
  }
  next()
}
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add authentication middleware"
```

---

### Task 18: Create Auth Controller

**Files:**
- Create: `backend/src/controllers/auth.ts`

**Step 1: Create backend/src/controllers/auth.ts**

```typescript
import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '../lib/prisma'
import { RegisterInput, LoginInput } from '../schemas/auth'
import { AuthRequest } from '../middleware/auth'

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
}

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body as RegisterInput

    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      res.status(400).json({ error: 'Email already registered' })
      return
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: { email, passwordHash, name },
      select: { id: true, email: true, name: true, role: true },
    })

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: '7d',
    })

    res.cookie('token', token, COOKIE_OPTIONS)
    res.status(201).json({ user })
  } catch (error) {
    console.error('Register error:', error)
    res.status(500).json({ error: 'Registration failed' })
  }
}

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as LoginInput

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' })
      return
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash)
    if (!validPassword) {
      res.status(401).json({ error: 'Invalid email or password' })
      return
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
      expiresIn: '7d',
    })

    res.cookie('token', token, COOKIE_OPTIONS)
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Login failed' })
  }
}

export const logout = (_req: Request, res: Response) => {
  res.clearCookie('token')
  res.json({ message: 'Logged out' })
}

export const me = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, name: true, role: true, phone: true },
    })
    res.json({ user })
  } catch (error) {
    console.error('Me error:', error)
    res.status(500).json({ error: 'Failed to get user' })
  }
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add auth controller with register, login, logout"
```

---

### Task 19: Create Auth Routes

**Files:**
- Create: `backend/src/routes/auth.ts`
- Modify: `backend/src/index.ts`

**Step 1: Create backend/src/routes/auth.ts**

```typescript
import { Router } from 'express'
import { register, login, logout, me } from '../controllers/auth'
import { validate } from '../middleware/validate'
import { authenticate } from '../middleware/auth'
import { registerSchema, loginSchema } from '../schemas/auth'

const router = Router()

router.post('/register', validate(registerSchema), register)
router.post('/login', validate(loginSchema), login)
router.post('/logout', logout)
router.get('/me', authenticate, me)

export default router
```

**Step 2: Update backend/src/index.ts to include auth routes**

Add after the health check endpoint:

```typescript
import authRoutes from './routes/auth'

// ... existing middleware ...

// Routes
app.use('/api/v1/auth', authRoutes)

// Health check (existing)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add auth routes"
```

---

## Phase 4: Frontend Auth Pages

### Task 20: Create API Client

**Files:**
- Create: `frontend/lib/api.ts`

**Step 1: Create frontend/lib/api.ts**

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
}

export async function api<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Request failed')
  }

  return data
}

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    api<{ user: User }>('/auth/register', { method: 'POST', body: data }),

  login: (data: { email: string; password: string }) =>
    api<{ user: User }>('/auth/login', { method: 'POST', body: data }),

  logout: () => api<{ message: string }>('/auth/logout', { method: 'POST' }),

  me: () => api<{ user: User }>('/auth/me'),
}

export interface User {
  id: string
  email: string
  name: string
  role: 'CUSTOMER' | 'ADMIN'
  phone?: string
}
```

**Step 2: Create frontend/.env.local**

```
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add API client for frontend"
```

---

### Task 21: Create Auth Context

**Files:**
- Create: `frontend/lib/auth-context.tsx`

**Step 1: Create frontend/lib/auth-context.tsx**

```tsx
'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { authApi, User } from './api'

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authApi
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    const { user } = await authApi.login({ email, password })
    setUser(user)
  }

  const register = async (email: string, password: string, name: string) => {
    const { user } = await authApi.register({ email, password, name })
    setUser(user)
  }

  const logout = async () => {
    await authApi.logout()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
```

**Step 2: Update frontend/app/layout.tsx to include AuthProvider**

```tsx
import type { Metadata } from 'next'
import { Rubik, Inter } from 'next/font/google'
import { AuthProvider } from '@/lib/auth-context'
import './globals.css'

const rubik = Rubik({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rubik',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Omnifood',
  description: 'A healthy meal delivered to your door, every single day',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${rubik.variable} ${inter.variable}`}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add auth context provider"
```

---

### Task 22: Create Login Page

**Files:**
- Create: `frontend/app/(auth)/login/page.tsx`
- Create: `frontend/styles/auth.css`

**Step 1: Create frontend/styles/auth.css**

```css
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fdf2e9;
  padding: 4.8rem 2.4rem;
}

.auth-container {
  background: #fff;
  padding: 4.8rem;
  border-radius: 11px;
  box-shadow: 0 2.4rem 4.8rem rgba(0, 0, 0, 0.075);
  width: 100%;
  max-width: 50rem;
}

.auth-title {
  font-size: 3.6rem;
  color: #333;
  margin-bottom: 3.2rem;
  text-align: center;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 2.4rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.form-group label {
  font-size: 1.6rem;
  font-weight: 500;
  color: #333;
}

.form-group input {
  padding: 1.2rem;
  font-size: 1.8rem;
  border: 1px solid #ddd;
  border-radius: 9px;
  transition: border-color 0.3s;
}

.form-group input:focus {
  outline: none;
  border-color: #e67e22;
  box-shadow: 0 0 0 0.4rem rgba(230, 126, 34, 0.2);
}

.auth-error {
  background-color: #fee2e2;
  color: #991b1b;
  padding: 1.2rem;
  border-radius: 9px;
  font-size: 1.4rem;
  text-align: center;
}

.auth-link {
  text-align: center;
  font-size: 1.6rem;
  margin-top: 2.4rem;
}

.auth-link a {
  color: #e67e22;
  text-decoration: none;
}

.auth-link a:hover {
  text-decoration: underline;
}
```

**Step 2: Update frontend/app/globals.css to import auth styles**

```css
@import '../styles/general.css';
@import '../styles/style.css';
@import '../styles/queries.css';
@import '../styles/auth.css';
```

**Step 3: Create frontend/app/(auth)/login/page.tsx**

```tsx
'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

export default function LoginPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
      router.push('/account/orders')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <h1 className="auth-title">Sign In</h1>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Your password"
            />
          </div>
          <button type="submit" className="btn btn--full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p className="auth-link">
          Don&apos;t have an account? <Link href="/register">Sign up</Link>
        </p>
      </div>
    </div>
  )
}
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: add login page"
```

---

### Task 23: Create Register Page

**Files:**
- Create: `frontend/app/(auth)/register/page.tsx`

**Step 1: Create frontend/app/(auth)/register/page.tsx**

```tsx
'use client'

import { useState, FormEvent, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'

export default function RegisterPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { register } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Pre-fill from CTA form
  useEffect(() => {
    const nameParam = searchParams.get('name')
    const emailParam = searchParams.get('email')
    if (nameParam) setName(nameParam)
    if (emailParam) setEmail(emailParam)
  }, [searchParams])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await register(email, password, name)
      // TODO: Redirect to Stripe checkout
      router.push('/account/orders')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <h1 className="auth-title">Create Account</h1>
        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="John Smith"
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="At least 8 characters"
            />
          </div>
          <button type="submit" className="btn btn--full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p className="auth-link">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add .
git commit -m "feat: add register page with CTA pre-fill"
```

---

## Phase 5: Meals API

### Task 24: Create Meals Controller

**Files:**
- Create: `backend/src/controllers/meals.ts`
- Create: `backend/src/schemas/meals.ts`

**Step 1: Create backend/src/schemas/meals.ts**

```typescript
import { z } from 'zod'

export const createMealSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  calories: z.number().int().positive(),
  nutriScore: z.number().int().min(0).max(100),
  imageUrl: z.string().url().optional(),
  tags: z.array(z.string()),
  price: z.number().positive(),
})

export const updateMealSchema = createMealSchema.partial()

export type CreateMealInput = z.infer<typeof createMealSchema>
export type UpdateMealInput = z.infer<typeof updateMealSchema>
```

**Step 2: Create backend/src/controllers/meals.ts**

```typescript
import { Request, Response } from 'express'
import { prisma } from '../lib/prisma'
import { CreateMealInput, UpdateMealInput } from '../schemas/meals'

export const listMeals = async (req: Request, res: Response) => {
  try {
    const { tag, search } = req.query

    const meals = await prisma.meal.findMany({
      where: {
        isActive: true,
        ...(tag && { tags: { has: tag as string } }),
        ...(search && {
          OR: [
            { name: { contains: search as string, mode: 'insensitive' } },
            { description: { contains: search as string, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ meals })
  } catch (error) {
    console.error('List meals error:', error)
    res.status(500).json({ error: 'Failed to list meals' })
  }
}

export const getMeal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const meal = await prisma.meal.findUnique({
      where: { id, isActive: true },
    })

    if (!meal) {
      res.status(404).json({ error: 'Meal not found' })
      return
    }

    res.json({ meal })
  } catch (error) {
    console.error('Get meal error:', error)
    res.status(500).json({ error: 'Failed to get meal' })
  }
}

export const getTags = async (_req: Request, res: Response) => {
  try {
    const meals = await prisma.meal.findMany({
      where: { isActive: true },
      select: { tags: true },
    })

    const tags = [...new Set(meals.flatMap((m) => m.tags))]
    res.json({ tags })
  } catch (error) {
    console.error('Get tags error:', error)
    res.status(500).json({ error: 'Failed to get tags' })
  }
}

// Admin endpoints
export const adminListMeals = async (_req: Request, res: Response) => {
  try {
    const meals = await prisma.meal.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json({ meals })
  } catch (error) {
    console.error('Admin list meals error:', error)
    res.status(500).json({ error: 'Failed to list meals' })
  }
}

export const createMeal = async (req: Request, res: Response) => {
  try {
    const data = req.body as CreateMealInput

    const meal = await prisma.meal.create({ data })
    res.status(201).json({ meal })
  } catch (error) {
    console.error('Create meal error:', error)
    res.status(500).json({ error: 'Failed to create meal' })
  }
}

export const updateMeal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const data = req.body as UpdateMealInput

    const meal = await prisma.meal.update({
      where: { id },
      data,
    })

    res.json({ meal })
  } catch (error) {
    console.error('Update meal error:', error)
    res.status(500).json({ error: 'Failed to update meal' })
  }
}

export const deleteMeal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    await prisma.meal.update({
      where: { id },
      data: { isActive: false },
    })

    res.json({ message: 'Meal deleted' })
  } catch (error) {
    console.error('Delete meal error:', error)
    res.status(500).json({ error: 'Failed to delete meal' })
  }
}
```

**Step 3: Commit**

```bash
git add .
git commit -m "feat: add meals controller"
```

---

### Task 25: Create Meals Routes

**Files:**
- Create: `backend/src/routes/meals.ts`
- Create: `backend/src/routes/admin.ts`
- Modify: `backend/src/index.ts`

**Step 1: Create backend/src/routes/meals.ts**

```typescript
import { Router } from 'express'
import { listMeals, getMeal, getTags } from '../controllers/meals'

const router = Router()

router.get('/', listMeals)
router.get('/tags', getTags)
router.get('/:id', getMeal)

export default router
```

**Step 2: Create backend/src/routes/admin.ts**

```typescript
import { Router } from 'express'
import { authenticate, requireAdmin } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  adminListMeals,
  createMeal,
  updateMeal,
  deleteMeal,
} from '../controllers/meals'
import { createMealSchema, updateMealSchema } from '../schemas/meals'

const router = Router()

// All admin routes require authentication and admin role
router.use(authenticate, requireAdmin)

// Meals management
router.get('/meals', adminListMeals)
router.post('/meals', validate(createMealSchema), createMeal)
router.patch('/meals/:id', validate(updateMealSchema), updateMeal)
router.delete('/meals/:id', deleteMeal)

export default router
```

**Step 3: Update backend/src/index.ts to add routes**

```typescript
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'

import authRoutes from './routes/auth'
import mealsRoutes from './routes/meals'
import adminRoutes from './routes/admin'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}))
app.use(morgan('dev'))
app.use(express.json())
app.use(cookieParser())

// Routes
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/meals', mealsRoutes)
app.use('/api/v1/admin', adminRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: add meals and admin routes"
```

---

## Phase 6: Database Seeding

### Task 26: Create Seed Script

**Files:**
- Create: `backend/prisma/seed.ts`
- Modify: `backend/package.json`

**Step 1: Create backend/prisma/seed.ts**

```typescript
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@omnifood.com' },
    update: {},
    create: {
      email: 'admin@omnifood.com',
      passwordHash: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
    },
  })
  console.log('Created admin user:', admin.email)

  // Create sample meals
  const meals = [
    {
      name: 'Japanese Gyozas',
      description: 'Delicious pan-fried dumplings filled with vegetables and tofu',
      calories: 650,
      nutriScore: 74,
      imageUrl: '/img/meals/meal-1.jpg',
      tags: ['Vegetarian'],
      price: 12.99,
    },
    {
      name: 'Avocado Salad',
      description: 'Fresh avocado with mixed greens, cherry tomatoes, and citrus dressing',
      calories: 400,
      nutriScore: 92,
      imageUrl: '/img/meals/meal-2.jpg',
      tags: ['Vegan', 'Paleo'],
      price: 10.99,
    },
    {
      name: 'Grilled Salmon Bowl',
      description: 'Wild-caught salmon with quinoa, roasted vegetables, and tahini sauce',
      calories: 580,
      nutriScore: 88,
      imageUrl: null,
      tags: ['Pescatarian', 'Gluten-free'],
      price: 15.99,
    },
    {
      name: 'Mediterranean Wrap',
      description: 'Whole wheat wrap with hummus, falafel, fresh veggies, and tzatziki',
      calories: 520,
      nutriScore: 82,
      imageUrl: null,
      tags: ['Vegetarian'],
      price: 11.99,
    },
    {
      name: 'Thai Green Curry',
      description: 'Coconut milk curry with tofu, bamboo shoots, and Thai basil',
      calories: 480,
      nutriScore: 78,
      imageUrl: null,
      tags: ['Vegan', 'Gluten-free'],
      price: 13.99,
    },
  ]

  for (const meal of meals) {
    await prisma.meal.upsert({
      where: { id: meal.name.toLowerCase().replace(/\s/g, '-') },
      update: meal,
      create: {
        id: meal.name.toLowerCase().replace(/\s/g, '-'),
        ...meal,
      },
    })
  }
  console.log('Created', meals.length, 'meals')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

**Step 2: Update backend/package.json to add seed script**

Add to package.json:
```json
{
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  }
}
```

**Step 3: Run database setup (requires PostgreSQL running)**

```bash
npx prisma migrate dev --name init
npx prisma db seed
```

**Step 4: Commit**

```bash
git add .
git commit -m "feat: add database seed script"
```

---

## Phase 7: Account Pages (Remaining Tasks)

The remaining phases follow the same pattern:

- **Task 27-30:** User profile, addresses, subscription management pages
- **Task 31-35:** Orders API and order management pages
- **Task 36-40:** Stripe integration for payments
- **Task 41-45:** Admin dashboard and management pages
- **Task 46-48:** Final polish, responsive testing, deployment

---

## Checkpoint Summary

After completing the tasks above, you will have:

1. ✅ Monorepo structure with `frontend/` and `backend/`
2. ✅ Next.js frontend with all landing page components
3. ✅ Express backend with authentication
4. ✅ Prisma database schema with all models
5. ✅ Auth pages (login, register)
6. ✅ Meals API (public and admin)
7. ✅ Database seeding

**Remaining work (30% of project):**
- Account pages (orders, subscription, settings)
- Stripe checkout integration
- Admin dashboard
- Deployment configuration
