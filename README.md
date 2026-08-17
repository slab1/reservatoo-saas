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
- **Plan-driven feature gating**: 25-feature catalog mapped to plan tiers (Free → Enterprise), per-restaurant superadmin overrides, and RLS-backed tab visibility on the owner dashboard (`get_restaurant_features()` / `has_feature()`).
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

- Node.js 20+ (or Bun 1.1+)
- A Supabase project (Auth, Database, Storage, Edge Functions enabled)
- Optional: Stripe test keys for payment flows

### Environment

Copy `.env.example` to `.env` and fill in:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
VITE_SUPABASE_PROJECT_ID=...
```

Edge-function secrets (set in the Supabase dashboard, never in `.env`):

```
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
RESEND_API_KEY   # optional, for reservation emails
```

### Install & run

```bash
npm install
npm run dev            # http://localhost:8080
npm run build          # production build
npm run test           # vitest suite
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

## Security Model

- **RLS on every user-facing table.** Anonymous access is blocked on `profiles`, `reservations`, `loyalty_points`, `audit_logs`, and all admin surfaces.
- **Roles stored in a dedicated table** (`user_roles`) — never on the profile — to prevent privilege escalation via a client-side profile update.
- **`has_role()` SECURITY DEFINER function** breaks the RLS recursion cycle and is used by every role-gated policy.
- **Server-authoritative mutations** for money and loyalty (Stripe webhook + `award_loyalty_points` RPC). Client cannot forge point balances.
- **Multi-tenant isolation:** owners and staff can only read/write rows scoped to their `restaurant_id`.
- **Edge functions** verify JWTs on all mutating endpoints and access elevated privileges via `SUPABASE_SERVICE_ROLE_KEY` (never exposed to the browser).
- Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy set in `index.html`.

See `docs/security.md` for the threat model and RLS matrix.

## Database

Core tables: `profiles`, `user_roles`, `restaurants`, `restaurant_locations`, `tables`, `reservations`, `chefs`, `chef_bookings`, `menu_items`, `menu_categories`, `reviews`, `loyalty_points`, `loyalty_programs`, `special_events`, `waitlist`, `audit_logs`, `api_keys`, `api_usage_logs`, `floor_plans`, `capacity_monitoring`, `orders`.

**Monetization / feature-flag layer** (migration `20260817000014_feature_flags.sql`):

- `subscription_plans` — 5 active plans, keyed by `plan_key` (`free` / `basic` / `starter` / `professional` / `enterprise`); legacy duplicate plan rows are deactivated, not dropped.
- `subscription_features` — the 25-feature catalog (`UNIQUE(name)`), each feature backed by an existing table family (waitlist, floor_plans, orders, loyalty_*, capacity_*, tenant_*, compliance_documents, security_events, api_keys, …).
- `plan_features` — plan → feature availability (`UNIQUE(plan_id, feature_key)`); seeded per tier: Free 5 / Basic 11 / Starter 16 / Professional 20 / Enterprise 25.
- `restaurant_partners` — user → plan link (a restaurant inherits its owner's plan).
- `restaurant_feature_overrides` — superadmin/system_admin force on/off per restaurant; **override wins over the plan**.
- Gatekeeper RPCs (SECURITY DEFINER, caller-gated): `get_restaurant_features(restaurant_id)` and `has_feature(restaurant_id, feature_key)`. Owner-dashboard tabs render only when their feature is enabled.

All schema changes live in `supabase/migrations/` and are applied via the Supabase CLI or automated migration runners (`supabase/migrations/20260101000000_initial_schema.sql` serving as the robust squashed baseline).

## Deployment

Deployed on Lovable hosting (Vite static build + Supabase backend). Production URL: **https://reservatoo-saas.lovable.app**.

Backend (edge functions + migrations) deploys automatically on commit. Frontend changes require clicking **Publish** in the Lovable editor.

### Pre-launch checklist

1. `/production-ready` — run system diagnostics (DB, Auth, Payments, Monitoring).
2. Supabase dashboard → Auth → enable **Leaked Password Protection**.
3. Run the security scan and resolve any critical findings.
4. Seed demo data via the `seed-demo-data` edge function.
5. Verify Stripe is in **live** mode and the webhook endpoint points at the production edge function.

## Demo Credentials

For examiners — see `docs/admin/testing-guide.md` for a walkthrough. Demo accounts are provisioned by the `seed-demo-data` function; note their passwords privately in your submission cover sheet (do not commit them).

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
