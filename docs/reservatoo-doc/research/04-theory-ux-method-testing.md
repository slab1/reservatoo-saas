# Research Notes — Theory, UX, Nigeria, Methodology, Testing

## 1. TAM in hospitality (meta-analysis)
- **Source:** https://journals.sagepub.com/doi/10.1177/19389655241226558
- **Finding:** MASEM confirms TAM efficacy for hospitality/tourism technology adoption intentions.
- **Cited in:** Ch.2 §2.7.4.

## 2. TAM food-ordering attitudes
- **Source:** https://www.researchgate.net/publication/271565172_A_Study_on_Tam_Analysis_of_Customer_Attitudes_in_Online_Food_Ordering_System
- **Finding:** TAM applied to online food-ordering customer attitudes.
- **Cited in:** Ch.2 §2.7.4.

## 3. OpenTable usability (n=13)
- **Source:** Cheruvu (2025). https://medium.com/@seetha_does_ux/behind-the-booking-opentable-usability-testing-with-first-time-users-cdd30587ad42
- **Finding:** Signup 4.5/5, search 4/5; 10/13 reached confirmation; friction: filters, dietary/payment info, availability prompts.
- **Cited in:** Ch.2 §2.7.5; Ch.4 UAT design.

## 4. Resy design critique
- **Source:** Dahan (2026). https://ixd.prattsi.org/2026/02/design-critique-resy-mobile-app
- **Finding:** Same-day booking constraints via ambiguous pop-ups → gulf of evaluation; recommends explicit constraint screens.
- **Cited in:** Ch.2 §2.7.5.

## 5. Reservation UX case work
- **Sources:** Omorinsola (2022) Dinnery case study; Srinivas (2016) table-reservation app design; Melasari (2024) Geena POS case study
- **Finding:** Journey mapping + iterative wireframing surface frustrations (unattended arrivals, opaque allocation); confirmation via SMS/email + reference numbers standard.
- **Cited in:** Ch.2 §2.7.5.

## 6. Nigerian implementations
- **Sources:** Oghenekaro (2023) IJAIS PDF; Abdulrauf et al. (2023) IJEAIS PDF; Lawani (2022) Auchi Polytechnic HND project (GT Fast Food)
- **Finding:** HTML/CSS/PHP/MySQL stacks; Agile+UML in one case; reduced queues; no deposits, locking, or confirmations.
- **Cited in:** Ch.1 §1.1; Ch.2 §§2.8, 2.8.3; Ch.3.

## 7. Open-source reservation builds
- **Sources:** Adebomehin (2026) restaurant-reservation-api (85%+ coverage, perf targets); Martinezs (2024) Next.js+Supabase+Playwright; Sowidan (2026) Laravel+Filament+n8n/Gemini; Bear81/Radcliffe/Jossansik Django builds with Agile kanban + test matrices
- **Finding:** Convergent patterns: availability-check + overlap rule + status lifecycle + RBAC + tests.
- **Cited in:** Ch.2 §§2.5.9, 2.8.3; Ch.4.

## 8. Agile + UML methodology
- **Sources:** ACM (2024) prototypes in Agile (doi:10.1145/3605098.3636064); ACM systematic map of prototyping; QUB user-stories-to-use-case study; Rumpe agile modelling with UML; Ambler sequence-diagram guidelines; Edinburgh RE lecture (plan-driven vs agile)
- **Finding:** Prototypes before development, stable during sprints, whole-team participation; user stories → use-case diagrams; UML usable within Agile; sequence diagrams validate scenarios + derive tests.
- **Cited in:** Ch.3 §3.2.

## 9. Testing practice
- **Sources:** DeviQA restaurant-tech QA; Mr Suricate hospitality test automation; renatalantos booking-system test docs
- **Finding:** Functional + regression + 8–12× peak-load simulation + integration E2E + channel sync; validator + cross-browser + device testing.
- **Cited in:** Ch.2 §2.5.9; Ch.4 §4.3.

## 10. Accessibility law & audits
- **Sources:** Accessible.org restaurant ADA guide; WCAGgo restaurant benchmark (Robles v. Domino's); OpenTable accessibility statement (WCAG 2.2 AA); aleno/Matrix/Profit Pulse statements
- **Finding:** ADA Title III covers restaurant sites/apps; manual audit required (scans ≈25%); reservation widgets in scope; date pickers/slots need labels + focus management.
- **Cited in:** Ch.2 §§2.4.8, 2.6.7; Ch.3–4 NFRs.

## 11. AI trends & analytics
- **Sources:** Hostie 2025 AI trends; Loman reservation guides; Nextiva 2026 (Deloitte 8-in-10); EHL 2026 restaurant tech; Oracle Restaurant 2025; QSR Web 2025 predictions; OpenTable analytics; Resy analytics; Reservier/Guenie/Kardo dashboards
- **Finding:** Voice AI, no-show risk scoring, AI seating, predictive inventory; analytics = occupancy/no-show/covers/spend/source tracking.
- **Cited in:** Ch.2 §§2.3.6, 2.5.5; Ch.5 §5.4.
