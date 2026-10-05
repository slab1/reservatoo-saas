# Research Notes — Architecture: Concurrency, Payments, Security

## 1. Concurrency control patterns
- **Sources:** https://github.com/kirany2522/high-concurrency-booking-system ; https://github.com/Kushan-shah/seatlock-booking-system ; https://github.com/ShpMozart/reservation-service-demo ; http://45.136.13.115:8083/VaishnavSherla/Booking-System ; https://docs.thebookingkit.dev/core-concepts/double-booking-prevention ; https://itnext.io/solving-double-booking-at-scale-system-design-patterns-from-top-tech-companies-4c5a3311d8ea ; https://agavrilov.medium.com/design-of-abstract-booking-system-3e7a0bd9a8cd
- **Findings:** Redis SET NX PX locks + PostgreSQL transactions; optimistic locking (@Version) → HTTP 409 (50-way test: exactly 1 success); EXCLUDE USING gist time-range constraints as final safety net; SERIALIZABLE + retry; SKIP LOCKED (Shopify black-friday scale: https://shopify.engineering/scaling-inventory-reservations); composite indexes for <100ms availability checks.
- **Cited in:** Ch.2 §§2.5.6, 2.8.3; Ch.3–4 design/implementation.

## 2. Microservices scalability (adjacent domain)
- **Source:** Barua & Kaiser (2024), arXiv:2410.19701. https://arxiv.org/abs/2410.19701
- **Finding:** Circuit breakers + round-robin load balancing: +40% scalability, −50% downtime, 99.95% availability in airline reservations.
- **Cited in:** Ch.2 §2.8.3.

## 3. Stripe webhooks & idempotency
- **Sources:** https://docs.stripe.com/webhooks/quickstart ; https://docs.stripe.com/webhooks/handling-payment-events ; https://docs.stripe.com/api/idempotent_requests ; https://stripe.dev/blog/because-nobody-likes-being-charged-twice ; https://github.com/nigel-dewar/stripe-webhooks-dotnet/blob/main/docs/20-webhook-idempotency.md ; https://github.com/w3b3/stripe
- **Findings:** constructEvent signature verification first; at-least-once delivery → dedupe on evt_* IDs in Postgres transactionally; deterministic idempotency keys; 2xx immediately + async processing; 3-day retry with exponential backoff.
- **Cited in:** Ch.2 §2.5.7; Ch.3–4; App. A.3.

## 4. Hospitality payment security
- **Sources:** https://stripe.com/en-si/resources/more/how-to-protect-hospitality-payment-data-a-guide-for-businesses ; https://www.pcisecuritystandards.org/documents/PCI_DSS-QRG-v3_2_1.pdf ; https://lavu.com/ultimate-guide-to-pci-compliance-for-restaurants ; https://www.aedanrose.ai/security
- **Findings:** $52M 2024 hospitality settlement (300M customers); PCI DSS applies to all card handlers; delegate to PCI Level 1 processor (Stripe); per-restaurant RLS isolation; never store full PAN.
- **Cited in:** Ch.2 §§2.4.8, 2.5.8.

## 5. GDPR for restaurants
- **Sources:** BDO (2018) GDPR PDF; https://www.ericsoft.com/en/news/new/gdpr-for-hotels-and-restaurants ; https://www.opentable.ie/restaurant-solutions/learn/built-to-protect ; https://restrory.com/gdpr
- **Findings:** GDPR applies to EU residents' data anywhere; consent records, retention, breach notification; OpenTable: restaurant owns data, SOC 2 Type II, PCI data centres.
- **Cited in:** Ch.2 §2.5.8.

## 6. Supabase RLS
- **Sources:** https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/features/row-level-security ; https://github.com/victorafael26/supabase-multitenant-rls ; https://designrevision.com/blog/supabase-row-level-security
- **Findings:** Enable RLS on every exposed table; auth.uid() policies for SELECT/INSERT/UPDATE/DELETE; multi-tenant isolation at DB layer; pgTAP test workflow.
- **Cited in:** Ch.2 §2.5.8; Ch.3–4; App. A.4.

## 7. Supabase platform (Edge Functions, Realtime, Auth)
- **Sources:** https://supabase.com/edge-functions ; https://supabase.com/docs/guides/functions/architecture ; http://supabase.com/ (platform page)
- **Findings:** Deno edge runtime, ESZip bundles, ms cold starts, DB webhooks on INSERT/UPDATE/DELETE; Realtime via WebSockets (listeners/presence/broadcast); auto REST via PostgREST + GraphQL; SOC2 Type 2, 16+ regions.
- **Cited in:** Ch.3 §3.5; Ch.4 §4.1.

## 8. TanStack Start
- **Sources:** https://tanstack.com/start/latest ; https://tanstack.com/start/v0/docs/framework/react/overview ; https://makerkit.dev/blog/tutorials/what-is-tanstack-start
- **Findings:** Full-stack React on TanStack Router + Vite/Nitro; SSR + streaming + server functions + API routes; type-safe file routing; deploy-anywhere.
- **Cited in:** Ch.3 §3.5; Ch.4 §4.1.
