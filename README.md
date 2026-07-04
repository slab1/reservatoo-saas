# Reservatoo — Restaurant Reservation Platform

Final-year project. A production-grade restaurant reservation SaaS with multi-role dashboards (customer, staff, restaurant owner, admin), real-time updates, Stripe payments, PWA support, and a Postgres-backed search experience.

**Live demo:** https://reservatoo-saas.lovable.app

---

## Highlights

- **Global command-palette search** (⌘K / Ctrl+K) with debounced live results, recent searches, and cuisine suggestions.
- **URL-synced filters & pagination** on `/restaurants` — every filter state is shareable and back/forward-navigable.
- **Database-driven security**: row-level security on every user-facing table, `has_role()` security-definer function, no client-side role checks.
- **Multi-tenant isolation** for restaurant owners and staff; PII excluded from Realtime channels.
- **Stripe integration** via edge functions (`create-payment-intent`, `stripe-webhook`, `verify-payment`, `complete-payment`).
- **Loyalty system** with server-authoritative point accrual via `award_loyalty_points` RPC.
- **PWA**: installable, offline fallback page, service worker.
- **SEO**: per-route `<title>`/OG tags via `react-helmet-async`, sitemap.xml, robots.txt, JSON-LD Organization schema.

---

## Architecture

```
  Browser (React 18 + Vite SPA, PWA)
        │
        │  supabase-js  (anon key, RLS-enforced)
        ▼
  Supabase  ─  Postgres (RLS + SECURITY DEFINER helpers)
            ─  Auth (JWT)
            ─  Storage (buckets w/ signed URLs)
            ─  Realtime (postgres_changes)
            ─  Edge Functions (Deno / Hono)
                ├─ create-payment-intent
                ├─ stripe-webhook  ──►  Stripe
                ├─ verify-payment / complete-payment
                ├─ send-reservation-email
                ├─ external-api  (public REST for partners)
                └─ seed-demo-data
```

### Role hierarchy

`superadmin > admin > restaurant_owner > staff > chef > customer > public`

Roles live in the dedicated `user_roles` table (never on `profiles` — see `mem://architecture/role-hierarchy-system`). Access is checked via `public.has_role(auth.uid(), 'role')` inside RLS policies to avoid recursion.

---

## Tech Stack

**Frontend:** React 18, TypeScript 5, Vite 5, TailwindCSS, shadcn/ui, TanStack Query, React Router v6, react-helmet-async, Lucide.

**Backend:** Supabase (Postgres 15, Auth, Storage, Realtime), Deno edge functions with Hono, Stripe.

**Tooling:** Bun / npm, Vitest, Playwright, ESLint, tsgo.

---

## Getting Started

### Prerequisites
- Node.js 16.x or later
- npm 8.x or later

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd restaurant-reservation-app
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to:
```
http://localhost:5173
```

## Project Structure

```
project-root/
├── public/               # Static assets
├── src/
│   ├── api/              # API integration layer
│   ├── components/       # Reusable UI components
│   │   ├── admin/        # Admin-specific components
│   │   ├── booking/      # Booking-related components
│   │   ├── ui/           # shadcn/ui components
│   ├── hooks/            # Custom React hooks
│   ├── integrations/     # External service integrations
│   │   └── supabase/     # Supabase client and types
│   ├── lib/              # Utility functions and constants
│   ├── pages/            # Page components
│   ├── providers/        # Context providers (Auth, Notification, etc.)
│   └── App.tsx           # Main application component
├── supabase/             # Supabase configuration and functions
└── README.md
```

## Authentication

The application uses Supabase Authentication with the following user roles:
- **Anonymous**: Can browse restaurants and chef profiles
- **Authenticated Users**: Can make reservations and book chefs
- **Restaurant Managers**: Can manage their restaurant details and reservations
- **Admins**: Have full access to the platform management

## Database Schema

The main tables in the database include:
- **profiles**: User profile information
- **restaurants**: Restaurant details
- **restaurant_locations**: Restaurant physical locations
- **tables**: Available tables at each location
- **reservations**: User reservations for restaurants
- **chefs**: Professional chef profiles
- **chef_bookings**: Bookings for chef services

## Deployment

This project can be deployed to any hosting service that supports Node.js applications. For optimal performance with Supabase, we recommend Vercel, Netlify, or AWS Amplify.

### Production Readiness
Before deploying, visit the `/production-ready` page in the application to run system diagnostics and ensure all configurations (Database, Auth, Payments, Monitoring) are properly set for a live environment.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [Supabase](https://supabase.io/) for the backend infrastructure
- [TailwindCSS](https://tailwindcss.com/) for the styling
- [Tanstack React Query](https://tanstack.com/query/latest) for data fetching
