

# Correct Project Document to Match Actual Tech Stack

## Summary of Mismatches

The document references technologies and architecture that don't match the actual project. Here are all corrections needed:

### Technology Stack Corrections (throughout entire document)

| Document Says | Should Say |
|---|---|
| Node.js with Express.js (backend) | Supabase (BaaS with Edge Functions) |
| MySQL database | PostgreSQL (via Supabase) |
| Python / Flask | No Python — Supabase Edge Functions (TypeScript/Deno) |
| jQuery | No jQuery — shadcn/ui component library |
| HTML, CSS, JavaScript | React 18, TypeScript, TailwindCSS |
| MVC pattern | Component-based SPA with Supabase BaaS |
| RESTful APIs / microservices architecture | Supabase client SDK with real-time subscriptions |
| bcrypt password hashing | Supabase Auth (handles hashing internally) |
| Apache/Nginx web server | Vite dev server / Lovable hosting |
| MySQL Workbench / PhpMyAdmin | Supabase Dashboard |
| OAuth 2.0 (custom) | Supabase Auth with Row Level Security |
| SSL/TLS (custom config) | Supabase handles TLS automatically |

### Specific Sections to Correct

1. **Abstract (p6-7)**: Replace "React.js for the front-end, Node.js with Express.js for the back-end, and MySQL" with actual stack. Remove "microservices architecture" — it's a monolithic SPA with BaaS. Remove "MVC pattern and RESTful APIs".

2. **Chapter 3 — System Architecture (p27)**: Replace three-tier description. Actual architecture is:
   - Presentation: React 18 + TypeScript + TailwindCSS + shadcn/ui
   - Backend: Supabase (Auth, Database, Storage, Edge Functions)
   - Database: PostgreSQL with Row Level Security

3. **Chapter 3 — Database Design (p28, p35-36)**: Update schema to match actual tables: `profiles`, `restaurants`, `restaurant_locations`, `tables`, `reservations`, `chefs`, `chef_bookings`, `payments`, `user_roles`, `loyalty_points`, `notifications`, `reviews`, `waitlist`, `orders`, `menu_categories`, `menu_items`. Replace "Customer ID" with `user_id` throughout.

4. **Chapter 3 — Security (p28)**: Replace bcrypt with Supabase Auth. Add Row Level Security policies. Mention `security definer` functions for role checks.

5. **Chapter 4 — Software Requirements (p44)**: Replace Python/Flask/MySQL/jQuery with actual stack. Add Tanstack React Query, React Router, Lucide React icons.

6. **Chapter 4 — Hardware Requirements (p43)**: Simplify — Supabase handles server infrastructure. Client only needs a modern web browser.

7. **Chapter 4 — Installation (p44)**: Replace with: clone repo, `npm install`, `npm run dev`, configure Supabase env vars.

8. **Features not mentioned**: Add Chefs Warehouse (chef booking), loyalty points system, waitlist management, reviews, recurring reservations, admin portal, staff dashboard, subscription management.

9. **References (p50)**: Add Supabase docs, TailwindCSS docs, shadcn/ui docs, Tanstack Query docs. Remove Express.js and React Native references (not used).

### Implementation Approach

Generate a corrected DOCX file using the `docx` npm library, preserving the document's structure (chapters, headings, declarations) but updating all technical content to reflect the actual project. Personal/academic sections (declaration, dedication, acknowledgement, literature review theory) remain unchanged.

### Files Produced

- `/mnt/documents/Project_NOU201000950_corrected.docx` — the corrected document

