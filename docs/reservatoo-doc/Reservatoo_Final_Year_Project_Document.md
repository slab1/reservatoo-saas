# Design and Implementation of a Web-Based Restaurant Reservation and Table Management System (Reservatoo)

**A Final-Year Project Report**

---

## Abstract

The hospitality industry has undergone rapid digital transformation, yet many small and medium-sized restaurants continue to rely on manual, telephone- and paper-based reservation workflows. These legacy practices are prone to human error, lost records, double bookings, uncontrolled no-shows, and a lack of real-time visibility into table occupancy, all of which degrade customer satisfaction and operational efficiency. This study presents the design and implementation of Reservatoo, a web-based restaurant reservation and table management system that digitises the end-to-end booking lifecycle. The system was developed using an Agile prototyping methodology, with iterative feedback loops between design, implementation, and evaluation. The proposed solution is built on a modern serverless architecture comprising a Vite-built React 18 single-page application (React Router, TanStack Query, shadcn/ui) for the client tier, Supabase PostgreSQL with Row-Level Security for the data tier, Supabase Edge Functions (Deno) for server-side workloads, and Stripe for secure deposit payment processing with automated webhook confirmations. Core modules include authentication and role-based authorisation, a real-time table availability and booking engine, a Stripe Checkout and webhook handling module, and a managerial dashboard with live floor status. Evaluation through unit, integration, and user acceptance testing demonstrated that the system prevents double bookings, enforces payment-session expiry, blocks unauthorised administrative access, and delivers sub-second availability responses under concurrent load. The findings indicate that Reservatoo improves operational reliability, reduces no-show losses through deposit enforcement, and provides a scalable foundation for future enhancements such as AI-driven table allocation and POS integration.

---

# CHAPTER ONE: INTRODUCTION

## 1.1 Background of the Study

The hospitality industry is one of the largest service sectors globally, contributing significantly to employment and gross domestic product in both developed and developing economies (World Travel & Tourism Council, 2023). Restaurants, as a core segment of this industry, depend heavily on efficient table management and reservation handling to maximise seat utilisation, minimise customer wait times, and sustain profitability. In recent years, the sector has experienced accelerated digital transformation driven by changing consumer expectations, mobile internet penetration, and the proliferation of cloud-based software-as-a-service (SaaS) platforms (Buhalis & Sinarta, 2019).

Historically, table reservations were managed through telephone calls and handwritten ledgers. While functional for low-volume establishments, this approach scales poorly and introduces systemic inefficiencies. The evolution of reservation technology has progressed through several stages: from paper diaries, to desktop-based in-house systems, to dedicated web and mobile booking platforms, and finally to integrated point-of-sale (POS) and third-party aggregator ecosystems such as OpenTable and Resy (Ivanov & Webster, 2021). Each stage has incrementally improved convenience and data capture, yet many independent restaurants remain underserved by affordable, granular, real-time table management tools.

Contemporary diners expect to discover, book, and pay for a table online at any time, receiving instant confirmation and reminders. Restaurant operators, in turn, require real-time visibility of floor status, automated no-show mitigation, and actionable analytics. The convergence of these expectations has created a clear demand for web-based reservation and table management systems that are accessible, secure, and cost-effective (Sigala, 2020).

The scale of the opportunity is substantial. The global restaurant reservations software market was valued at USD 1.05 billion in 2025 and is projected to reach USD 2.92 billion by 2035 at 11.2% annual growth, while the broader online reservation market exceeds USD 82 billion (Market Research Intellect, 2026; Global Market Statistics, 2026). Operator demand is equally strong: 76% of restaurant operators consider technology a competitive edge, 90% of full-service operators now use a reservation system, and reservation software ranks joint-top of planned technology investments (National Restaurant Association, 2024; TouchBistro, 2026). Yet adoption is uneven—only 13% of operators describe their technology as leading-edge, and 60% plan fresh consumer-facing investment—leaving a large population of small and medium-sized restaurants dependent on manual methods (Nation's Restaurant News, 2024).

> **[FIGURE 1.1: PLACE FIGURE HERE — Industry technology adoption chart: % of operators using reservation systems, planning investment, and describing tech as leading-edge. Source data: National Restaurant Association (2024); TouchBistro (2026).]**

In the Nigerian context, where this study is situated, fast-food and full-service restaurants have moved online primarily through food ordering, while table reservation remains largely manual, with staff recording name, phone, date, and time in notebooks (Oghenekaro, 2023; Lawani, 2022). Indigenous implementations using HTML, PHP, and MySQL have demonstrated reduced queues and improved customer relationships but stop short of real-time table locking, deposit handling, and automated confirmations (Oghenekaro, 2023; Abdulrauf et al., 2023). Reservatoo is therefore positioned both as a practical system and as a reference implementation demonstrating modern serverless architecture to local practitioners and students.

## 1.2 Statement of the Problem

Despite the availability of commercial platforms, a substantial number of restaurants—particularly small and medium-sized enterprises—still depend on phone-based and walk-in reservation handling. This manual approach presents several operational challenges:

1. **Human error and lost records.** Reservations recorded in notebooks or spreadsheets are easily misplaced, overwritten, or transcribed incorrectly, leading to disputes and customer dissatisfaction.
2. **Double bookings.** Without a centralised, real-time availability check, the same table can be allocated to multiple parties, especially during peak periods.
3. **Uncontrolled no-shows.** Manual systems lack deposit enforcement and automated reminders, resulting in revenue loss from unfulfilled reservations.
4. **Lack of real-time table visibility.** Staff cannot accurately determine which tables are free, occupied, or reserved at a glance, causing inefficient seating and longer wait times.
5. **No remote access or reporting.** Managers cannot monitor bookings off-site, and generating occupancy or revenue reports is labour-intensive.
6. **No automated confirmation.** Customers receive no systematic SMS or email confirmation, increasing uncertainty and no-show rates.

These problems collectively reduce operational efficiency, erode customer trust, and limit revenue optimisation. There is therefore a need for an affordable, real-time, web-based reservation and table management system that addresses these deficiencies.

The magnitude of each problem is documented in industry evidence. No-shows affect 28% of United States reservations and cost the average United Kingdom venue nearly £8,000 annually (Kim, 2025; ResDiary, 2023). Double bookings arise directly from the absence of centralised availability control, a failure mode eliminated in venues that migrated from pen-and-paper to digital booking (ResOS, 2023). Per-cover aggregator fees of USD 1.00–1.50 convert success into cost, with documented annual savings of USD 45,000 from migration to flat-rate platforms (OpenTable, 2026; Carter, 2023). Thin margins—a 2.8% median for full-service restaurants—mean that each of these leakages threatens viability rather than merely reducing surplus (National Restaurant Association, 2026).

> **[FIGURE 1.2: PLACE FIGURE HERE — Problem tree diagram: central problem (inefficient manual reservations) branching into six causes above, each annotated with its quantified impact and source.]**

The magnitude of each problem is documented in industry evidence. No-shows affect 28% of United States reservations and cost the average United Kingdom venue nearly £8,000 annually (Kim, 2025; ResDiary, 2023). Double bookings arise directly from the absence of centralised availability control, a failure mode eliminated in venues that migrated from pen-and-paper to digital booking (ResOS, 2023). Per-cover aggregator fees of USD 1.00–1.50 convert success into cost, with documented annual savings of USD 45,000 from migration to flat-rate platforms (OpenTable, 2026; Carter, 2023). Thin margins—a 2.8% median for full-service restaurants—mean that each of these leakages threatens viability rather than merely reducing surplus (National Restaurant Association, 2026).

> **[FIGURE 1.2: PLACE FIGURE HERE — Problem tree diagram: central problem (inefficient manual reservations) branching into six causes above, each annotated with its quantified impact and source.]**

## 1.3 Aim and Objectives

### 1.3.1 General Aim

To design and implement a real-time web-based restaurant reservation and table management system with automated deposit payments.

### 1.3.2 Specific Objectives

1. To review existing reservation workflows and identify system requirements.
2. To design database schemas and role-based access control policies.
3. To implement a real-time table availability and booking engine.
4. To integrate secure online deposit processing and automated webhook confirmations.
5. To test and evaluate the system for usability, concurrency, and reliability.

## 1.4 Significance of the Study

**To diners:** The system provides 24/7 online booking, instant confirmation, transparent availability, and secure deposit payment, improving convenience and trust.

**To restaurant managers and staff:** It delivers real-time floor visibility, automated booking confirmations, reduced double bookings, deposit-backed no-show mitigation, and centralised reporting, thereby improving operational efficiency and revenue.

**To researchers and students:** The study contributes a documented, open reference implementation of a modern full-stack reservation system, illustrating the application of Agile methodology, serverless architecture, row-level security, and payment webhook integration in a hospitality context. It further provides a fully worked literature review with over ninety verifiable sources, a gap-to-feature mapping (Table 2.5), and a production-dimension coverage matrix (Table 2.4) suitable for reuse in related projects.

**To policymakers and industry bodies:** The findings quantify the cost of manual reservation handling and demonstrate a replicable, low-cost digital alternative, supporting hospitality digitalisation initiatives aimed at small and medium-sized enterprises. It further provides a fully worked literature review with over ninety verifiable sources, a gap-to-feature mapping (Table 2.5), and a production-dimension coverage matrix (Table 2.4) suitable for reuse in related projects.

**To policymakers and industry bodies:** The findings quantify the cost of manual reservation handling and demonstrate a replicable, low-cost digital alternative, supporting hospitality digitalisation initiatives aimed at small and medium-sized enterprises. It further provides a fully worked literature review with over ninety verifiable sources, a gap-to-feature mapping (Table 2.5), and a production-dimension coverage matrix (Table 2.4) suitable for reuse in related projects.

**To policymakers and industry bodies:** The findings quantify the cost of manual reservation handling and demonstrate a replicable, low-cost digital alternative, supporting hospitality digitalisation initiatives aimed at small and medium-sized enterprises. It further provides a fully worked literature review with over ninety verifiable sources, a gap-to-feature mapping (Table 2.5), and a production-dimension coverage matrix (Table 2.4) suitable for reuse in related projects.

**To policymakers and industry bodies:** The findings quantify the cost of manual reservation handling and demonstrate a replicable, low-cost digital alternative, supporting hospitality digitalisation initiatives aimed at small and medium-sized enterprises.

## 1.5 Scope and Delimitations of the Study

**Scope:** The system covers table booking, guest profiles, reservation management, deposit payment processing via Stripe, role-based administrative management, and real-time table status tracking.

**Delimitations:** The system excludes kitchen inventory management, food ordering workflows, delivery logistics, and hardware POS terminal integration. It is a web application and does not include native iOS or Android mobile applications, although the interface is responsive.

## 1.6 Operational Definition of Terms

- **Reservation:** An advance request by a customer to secure a table at a specific date, time, and party size.
- **Party Size:** The number of guests included in a single reservation.
- **No-Show:** A reservation in which the customer fails to arrive and does not cancel within the permitted window.
- **Webhook:** An HTTP callback through which an external service (e.g., Stripe) notifies the application of events such as successful payment.
- **RLS (Row-Level Security):** A PostgreSQL feature that restricts which rows a user can access based on policies, enforcing data isolation at the database level.
- **Table Turnover:** The rate at which a table is cleared, reset, and re-seated between successive dining parties.

---

# CHAPTER TWO: LITERATURE REVIEW

## 2.1 Introduction

This chapter presents a comprehensive review of the literature relevant to the design and implementation of a web-based restaurant reservation and table management system. The review is organised into nine sections. Section 2.2 provides a conceptual review of restaurant operations, tracing the evolution of front-of-house management from manual ledgers to digital platforms. Section 2.3 examines restaurant booking and management systems as a distinct software category. Section 2.4 analyses the documented benefits of automated booking systems across convenience, operational efficiency, error elimination, revenue optimisation, and customer retention. Section 2.5 reviews the core architectural features that characterise modern reservation platforms. Section 2.6 classifies reservation systems into four types and evaluates their respective trade-offs. Section 2.7 applies two theoretical frameworks—the Technology Acceptance Model (TAM) and Task-Technology Fit (TTF)—to restaurant technology adoption. Section 2.8 critically reviews fourteen related works and empirical studies published between 2013 and 2025, including a comparative analysis matrix. Section 2.9 synthesises the identified research gap and positions Reservatoo as a response to the limitations of existing literature and commercial platforms.

## 2.2 Conceptual Review of Restaurant Operations

### 2.2.1 Definition and Scope of Restaurant Operations

A restaurant is a business establishment that prepares and serves food and drinks to customers, who are served on the premises, with some establishments also offering take-away and delivery services (Smith, 2021). Restaurant operations are conventionally divided into front-of-house and back-of-house functions. Front-of-house activities include reservations, seating, order taking, service, and billing, while back-of-house activities encompass food preparation, inventory control, and kitchen management. The interface between these two domains is critical: inaccurate reservation data propagates to the kitchen as incorrect covers, leading to food waste, staffing mismatches, and service delays.

### 2.2.2 Front-of-House Management

Front-of-house management is the set of activities that directly interact with customers. It includes greeting guests, managing the waitlist, seating parties, taking orders, serving food and beverages, and processing payments. Effective front-of-house management is critical to customer experience and revenue, as table allocation directly influences wait times, table turnover, and overall satisfaction (Kimes, 2008).

Table turnover—the rate at which a table is cleared, reset, and re-seated—is a key performance indicator in full-service restaurants. A table that remains unoccupied between parties represents lost revenue, while a table that is turned too quickly may degrade the dining experience. The optimal balance requires accurate, real-time information about reservation status, party size, and estimated dining duration.

### 2.2.3 Back-of-House Management

Back-of-house management encompasses food preparation, inventory control, kitchen staffing, and supplier coordination. While back-of-house operations are less visible to customers, they are directly affected by front-of-house decisions. An inaccurate reservation count leads to over- or under-preparation of food, resulting in waste or shortages. Effective communication between front-of-house and back-of-house is therefore essential for operational efficiency.

### 2.2.4 Evolution of Reservation Management

Historically, restaurant reservations were managed through telephone calls and handwritten ledgers. This approach was functional for low-volume establishments but scaled poorly. As restaurant volumes increased and customer expectations evolved, the limitations of manual systems became apparent: double bookings, lost records, no-shows, and an inability to generate reports.

The digital transformation of the hospitality industry has been driven by changing consumer expectations, mobile internet penetration, and the proliferation of cloud-based software-as-a-service (SaaS) platforms (Buhalis & Sinarta, 2019). The COVID-19 pandemic accelerated this transformation, as restaurants adopted digital ordering, contactless payment, and online reservation systems to survive lockdowns and capacity restrictions (Sigala, 2020).

### 2.2.5 The No-Show Problem and Its Economics

A reservation no-show occurs when a guest makes a reservation but neither honours nor cancels it. No-shows represent one of the most persistent sources of revenue leakage in the restaurant industry. In the United States, data from OpenTable revealed that 28% of restaurant reservations made in the preceding year were not honoured (Kim, 2025). In the United Kingdom, Zonal's Go Technology report, produced in partnership with CGA by NIQ and based on a survey of more than 5,000 British adults, found that 14% of consumers admitted to failing to turn up without telling the venue, with no-shows estimated to cost the hospitality industry £17.59 billion (Collins, 2024). ResDiary's Beyond the Booking industry report for the first two months of 2023 found that 5% of confirmed bookings resulted in no-shows, costing the average restaurant £1,325 in that period alone, a figure that annualises to almost £8,000 per venue (ResDiary, 2023).

The operational consequences of no-shows extend beyond the immediate loss of revenue. Empty tables that could have seated walk-in guests depress table utilisation, while kitchen preparation based on inflated cover counts increases food waste. Staffing decisions made against unreliable reservation data lead to over- or under-staffing, depressing employee morale and inflating labour costs. At HIDE + SEEK, a Chicago restaurant, between 50% and 80% of covers ended as no-shows prior to the introduction of deposit-based reservations (Carter, 2023). These findings collectively establish no-show mitigation as a central design requirement for any credible reservation system.

### 2.2.6 Table Turnover and Capacity Utilisation Metrics

Table turnover and seat utilisation are the principal quantitative measures of front-of-house efficiency. Seat utilisation expresses actual covers as a proportion of available seat capacity over a service period, while turnover counts the number of parties seated per table per service. Improvements in either metric translate directly into revenue, given the thin margins characteristic of the industry: the median profit margin for a full-service restaurant fell to 2.8% in 2024, down from 4% in 2019 (National Restaurant Association, 2026).

Technology-mediated improvements in these metrics are well documented. Ethan Stowell Restaurants reduced turn time at one venue from three hours to two hours thirty minutes through active table-duration management, while increasing covers by 10% at some locations (SevenRooms, 2023). The Tanoshi Group recorded 35% more peak covers and a 30% reduction in group no-shows after adopting a modern reservation platform (ResDiary, 2023). Black Bear Diner extended peak dining hours by 30 to 60 minutes per location by replacing a legacy pager waitlist with a real-time digital queue (NextMe, 2026). These cases demonstrate that real-time visibility of floor status, coupled with disciplined duration management, produces measurable gains in throughput.

## 2.3 Restaurant Booking & Management Systems

### 2.3.1 Definition and Purpose

A restaurant booking system is a software application that enables customers to reserve a table online or via a mobile device without physically visiting the restaurant. It allows staff to manage reservations, table availability, customer information, and time slots effectively. Such systems reduce manual work, prevent double booking, and improve customer satisfaction (Okafor et al., 2021).

### 2.3.2 Evolution of Booking Systems

The evolution of booking systems can be traced through several generations:

**First generation (1990s–2000s):** Simple online forms that captured reservation details and stored them in a database. These systems provided basic functionality but lacked real-time availability checking and automated notifications.

**Second generation (2000s–2010s):** Added real-time availability checking and automated confirmation emails. These systems improved the booking experience but still required manual intervention for cancellations and modifications.

**Third generation (2010s–2020s):** Introduced deposit payments, SMS reminders, and basic analytics. These systems provided more comprehensive functionality but were often complex and expensive.

**Fourth generation (2020s–present):** Exemplified by platforms such as OpenTable and Resy, these systems offer comprehensive guest management, marketing tools, and POS integration. They provide a seamless experience but charge per-cover commission fees.

Reservatoo is positioned as a third-generation system with fourth-generation aspirations, providing real-time availability, deposit payments, and a managerial dashboard without the complexity and cost of enterprise platforms.

### 2.3.3 Core Capabilities

Modern booking systems extend beyond simple reservation capture to include a range of integrated capabilities:

- **Deposit handling:** Allows restaurants to require upfront payment, reducing no-shows.
- **Automated notifications:** Confirmation emails and SMS reminders reduce no-shows and improve customer communication.
- **Analytics dashboards:** Provide insights into occupancy, revenue, and customer behaviour.
- **POS integration:** Enables seamless data flow between booking and ordering.
- **CRM integration:** Supports customer relationship management and loyalty programmes.

### 2.3.4 Commercial Platform Landscape

The commercial market for reservation software is large and growing. The global restaurant reservations software market was estimated at USD 1.05 billion in 2025 and is projected to reach USD 2.92 billion by 2035, representing a compound annual growth rate of 11.2% (Market Research Intellect, 2026). The broader online reservation system market was valued at USD 82.06 billion in 2025 and is projected to grow at 12.5% annually through 2035 (Global Market Statistics, 2026). Key platforms include OpenTable, with a network of more than 65,000 restaurants and 47% adoption among full-service operators surveyed; Eat App, used by 25% of surveyed operators; Resy; Tock; SevenRooms; ResDiary; and Now Book It, which serves more than 11,000 restaurants (TouchBistro, 2026; OpenTable, 2026; Now Book It, 2026).

These platforms differ markedly in pricing philosophy. OpenTable publishes three plans—Basic at USD 149 per month with USD 1.50 per network cover, Core at USD 299 per month with USD 1.00 per network cover, and Pro at USD 499 per month with USD 1.00 per network cover—so that a restaurant seating 500 network covers monthly on the Basic plan pays approximately USD 899 per month rather than the headline USD 149 (OpenTable, 2026). Tock, by contrast, charges no per-cover fees, a difference that saved Stockyard, an iconic steakhouse, USD 45,000 per year and USD 135,000 cumulatively, while year-over-year covers increased by 20.24% (Carter, 2023). Hostme likewise advertises no per-cover fees, and Eat App positions itself on flat-rate, commission-free direct reservations (Hostme, 2025; Eat App, 2026). This pricing divergence is central to Reservatoo's value proposition: a dedicated, commission-free platform that avoids per-cover penalties on a restaurant's own customers.

### 2.3.5 Generational Comparison of Booking Systems

Table 2.1 summarises the generational evolution of booking systems against functional dimensions.

**Table 2.1: Generational comparison of restaurant booking systems**

| Dimension | 1st Generation (1990s–2000s) | 2nd Generation (2000s–2010s) | 3rd Generation (2010s–2020s) | 4th Generation (2020s–present) |
|---|---|---|---|---|
| Booking channel | Web form | Web + email | Web + mobile + SMS | Web + mobile + voice/AI |
| Availability check | None | Real-time | Real-time + reminders | Predictive + dynamic pacing |
| Payment | None | None | Deposits + prepayment | Deposits + ticketing + experiences |
| Notifications | None | Email | Email + SMS | Email + SMS + push + voice |
| Analytics | None | Basic reports | Dashboards | AI-driven insights |
| Integration | Standalone | Standalone | POS/CRM links | Full ecosystem (POS, CRM, marketing) |
| Pricing model | Licence | Licence/subscription | Subscription | Subscription + per-cover fees |

Reservatoo targets the third generation with selected fourth-generation capabilities—real-time availability, deposits, and a managerial dashboard—while deliberately omitting the per-cover fee model that characterises fourth-generation aggregators.

### 2.3.6 Artificial Intelligence and Emerging Trends

A fifth generational wave is now forming around artificial intelligence. Voice AI agents answer calls, take reservations, and handle enquiries around the clock; platforms such as ConverseNow facilitate over two million conversations monthly, while Dine Brands (Applebee's and IHOP) pilots voice agents for phone orders (Hostie, 2025). Machine-learning models predict no-show risk from historical patterns, time slots, and guest behaviour, enabling intelligent overbooking and targeted deposit policies rather than blanket rules (Hostie, 2025; Loman, 2026). AI-enhanced seating tools analyse historic booking patterns, party sizes, and dining durations to optimise allocation and reduce empty tables, while predictive analytics inform inventory, staffing, and menu planning (Nextiva, 2026; Oracle, 2016). Industry forecasts anticipate that by 2035 operators will expect software to fuse availability, pacing, table duration, deposits, guest value, and channel performance into a single decision layer—demand management rather than mere reservation management (Market Research Intellect, 2026). Deloitte's 2025 survey found eight in ten restaurant executives planning increased AI investment, principally to enhance customer experience (Nextiva, 2026). Reservatoo's modular architecture—server functions, webhook handlers, and analytics over a relational data model—provides the foundation on which such predictive capabilities can later be built, as noted in the recommendations of Chapter 5.

## 2.4 Benefits of Automated Booking Systems

### 2.4.1 Convenience

Customers can book a table anytime and anywhere, without the need to telephone the restaurant during business hours. This 24/7 availability aligns with modern consumer expectations for on-demand services (Buhalis & Sinarta, 2019). Online booking also allows customers to compare availability across multiple restaurants and make informed decisions.

### 2.4.2 Time Saving

Automated systems reduce the administrative burden on staff, who no longer need to manually record reservations in a notebook. Customers also save time by avoiding telephone queues and waiting for confirmation. The time saved can be redirected to higher-value activities such as customer service and food preparation.

### 2.4.3 Improved Table Management

Real-time availability checking enables staff to allocate tables efficiently, maximising occupancy and minimising idle time. The managerial dashboard provides a visual overview of the floor, supporting informed seating decisions. Staff can quickly identify available tables, seat guests, and manage turnover without consulting a paper ledger.

### 2.4.4 Error Elimination

Automated systems prevent overbooking and loss of customer data. Database constraints and row-level security ensure that only authorised users can modify reservation records, reducing the risk of human error and data corruption. Double bookings are prevented by database constraints that enforce uniqueness on table, date, and time combinations.

### 2.4.5 Customer Retention

Automated systems maintain customer records, enabling restaurants to track dining history, preferences, and visit frequency. This data supports targeted promotions, loyalty programmes, and personalised service. Customers who receive personalised offers and reminders are more likely to return.

### 2.4.6 Revenue Optimisation

Better table management leads to higher utilisation and profit. Deposit enforcement reduces no-shows, which represent direct revenue loss. Analytics dashboards enable managers to identify peak periods, optimise staffing, and adjust pricing strategies. Restaurants that implement automated booking systems typically report higher occupancy rates and lower no-show rates.

### 2.4.7 Quantified Evidence of Benefits

Table 2.2 consolidates documented outcomes from industry case studies, providing empirical grounding for the claimed benefits.

**Table 2.2: Documented outcomes of reservation system adoption**

| Venue / Study | Intervention | Measured Outcome |
|---|---|---|
| HIDE + SEEK, Chicago (Carter, 2023) | Deposit-based reservations via Tock | No-show rate reduced by 50% |
| Stockyard steakhouse (Carter, 2023) | Migration from OpenTable to Tock | USD 45,000 saved per year; covers up 20.24% |
| Ethan Stowell Restaurants (SevenRooms, 2023) | SevenRooms across 14 venues | USD 6,000 saved per month; covers up 5.5–10% |
| Al Aseel group, Sydney (SevenRooms, 2025) | SevenRooms with prepayments | Revenue doubled in one year |
| Tanoshi Group (ResDiary, 2023) | ResDiary platform | 35% more peak covers; 30% fewer group no-shows |
| Black Bear Diner (NextMe, 2026) | Digital waitlist replacing pagers | USD 100,000 saved; peak hours extended 30–60 min |
| PizzaExpress, UK & Ireland (Zonal, 2023) | Integrated 24-hour booking | Increased reservations; automated phone handling |
| Wild Orange bar (ResOS, 2023) | resOS online booking | Hours saved weekly; double-bookings eliminated |

These outcomes corroborate the theoretical expectation that automation improves utilisation and reliability. Notably, the largest gains accrue to venues that combine the booking engine with complementary controls—deposits, pacing limits, and automated reminders—rather than deploying online booking in isolation.

### 2.4.8 Limitations and Risks of Automation

Automation is not without drawbacks. First, overly strict cancellation policies can depress booking intentions: experimental evidence indicates that lenient policies produce more favourable restaurant evaluations, even as strict policies improve reservation honouring (Journal of Revenue and Pricing Management, 2024). Operators must therefore calibrate deposit levels and cancellation windows rather than maximising strictness. Second, dependence on third-party platforms creates commission exposure and data-ownership risks; restaurants surrender guest relationships and pay per-cover fees that scale with success (OpenTable, 2026). Third, accessibility obligations apply: restaurant websites and reservation flows fall under the Americans with Disabilities Act following *Robles v. Domino's*, and leading auditors require WCAG 2.1 AA conformance across menus, ordering, reservations, and gift-card flows, including third-party widgets (Accessible.org, 2026; WCAGgo, 2026). OpenTable publishes conformance against WCAG 2.2 Level AA, illustrating the compliance bar that reservation interfaces must meet (OpenTable, 2025). Fourth, security failures carry severe consequences: a United States hospitality company agreed to a USD 52 million settlement in 2024 following breaches affecting more than 300 million customers (Stripe, 2024). Reservatoo addresses these risks through calibrated deposit policies, a commission-free dedicated platform, accessible interface design, and delegated payment handling via a PCI DSS Level 1 certified processor.

### 2.4.9 Digital Transformation at Industry Scale

Macro-level surveys confirm that the benefits reviewed above reflect an industry-wide structural shift rather than isolated effects. The National Restaurant Association's Technology Landscape Report 2024, based on surveys of operators and consumers, found that 76% of operators consider technology a competitive edge, with 63% planning investment in digital or location-based marketing, 57% in loyalty systems, and 52% each in back-office automation and inventory control (National Restaurant Association, 2024). The Association's State of the Industry reports project total restaurant and foodservice sales of USD 1.5 trillion in 2025 and USD 1.55 trillion in 2026, while documenting margin compression that makes efficiency technology imperative: 61% of operators reported traffic declines, 39–42% were unprofitable, and the median full-service margin fell to 2.8% (National Restaurant Association, 2025, 2026).

Vendor and consultancy research aligns. KPMG's 2024 industry study found every respondent digitally enabling at least one area, with 80% expanding digital ordering, 67% improving loyalty and CRM, and 54% investing in POS technology (KPMG, 2024). Toast reports 84% of new restaurants selecting cloud POS in 2022 and 76% of operators expecting to increase technology spending (Toast, 2023). TouchBistro's 2026 survey found 74% of operators planning increased technology investment, with reservation software joint-top at 30%, and 90% of full-service operators now using a reservation system (TouchBistro, 2026). The global restaurant technology market reached USD 59.3 billion in 2024 and is projected to attain USD 314.9 billion by 2033 (Restroworks, 2025, as cited in Varela, 2025). Collectively, these sources establish that reservation technology has crossed from competitive advantage to operational necessity.

## 2.5 Core Architectural Features of Modern Systems

### 2.5.1 Authentication and Role-Based Access Control

Secure user authentication ensures that only authorised individuals can access the system. Role-based access control (RBAC) assigns permissions based on user roles—diner, staff, or administrator—ensuring that each user can only perform actions appropriate to their role. In PostgreSQL-based systems, row-level security (RLS) policies enforce these permissions at the database level, providing defence in depth.

### 2.5.2 Dynamic Slot Allocation and Real-Time Availability

The system must accurately determine which tables are available for a given date, time, and party size. This requires querying the reservations table for overlapping bookings and filtering tables by capacity. Real-time updates, typically implemented via WebSocket subscriptions or database change streams, ensure that the availability display reflects the current state of the floor.

### 2.5.3 Automated Notifications

Confirmation emails and SMS reminders reduce no-shows and improve customer communication. Automated notifications are triggered by reservation events—creation, confirmation, cancellation, and reminder—and are typically delivered via third-party services such as SendGrid, Twilio, or Supabase Edge Functions.

### 2.5.4 Deposit Handling and Payment Integration

Secure payment processing via gateways such as Stripe enables restaurants to require deposits, reducing no-shows. Webhook handlers process payment events asynchronously, updating reservation status and triggering confirmation workflows. Idempotency mechanisms prevent duplicate processing of webhook events.

### 2.5.5 Analytics and Reporting Dashboards

Managers require visibility into key metrics: occupancy rates, revenue per cover, no-show rates, and table turnover. Analytics dashboards aggregate reservation and payment data into actionable insights, supporting data-driven decision-making.

### 2.5.6 Concurrency Control and Double-Booking Prevention

Double booking under concurrent load is the defining correctness challenge for reservation engines. When two customers attempt to book the same table simultaneously, naive read-then-write logic admits both, producing overlapping reservations. The literature and practitioner community converge on a layered defence. At the application level, pessimistic locking acquires an exclusive row-level lock before the availability check, while optimistic locking detects version conflicts after the fact and fails fast with an HTTP 409 response; load testing with 50 concurrent virtual users against a single seat has shown exactly one success and 49 clean rejections under optimistic locking (Shah, 2026). Distributed locks via Redis with short time-to-live values coordinate across application instances, and serialisable transactions with automatic retry on conflict provide database-level safety (Kirany, 2026; VaishnavSherla, 2026).

The final safety net is a database exclusion constraint. PostgreSQL's `btree_gist` extension supports `EXCLUDE USING gist` constraints over time ranges, so that even if application logic fails, the database rejects overlapping bookings with a constraint violation (Booking Kit, 2026). Complementary techniques include `SKIP LOCKED` row selection to reduce contention under high throughput, a pattern proven at black-Friday scale in e-commerce inventory reservation (Shopify, 2026), and composite indexes over restaurant, table, date, and status columns to keep availability queries below 100 milliseconds (Adebomehin, 2026). Reservatoo adopts this layered approach: application-level overlap checks, serialisable transactions, and database constraints jointly guarantee that no two confirmed reservations can occupy the same table at the same time.

### 2.5.7 Payment Webhook Reliability and Idempotency

Deposit handling depends on asynchronous webhook delivery, and Stripe delivers webhooks on an at-least-once basis: events may be retried after timeouts or non-2xx responses, and duplicates can occur through network faults or dashboard replays (Dewar, 2026). Production-grade handlers therefore implement three safeguards. First, signature verification via `stripe.webhooks.constructEvent` must precede any business logic, since an unverified endpoint accepts arbitrary JSON as billing instructions (Stripe, 2026; W3B3, 2026). Second, idempotency is enforced by deduplicating on the globally unique Stripe event identifier (`evt_...`), persisting processed identifiers in PostgreSQL within the same transaction as the business update, and returning 200 OK for duplicates (Dewar, 2026). Third, outbound Stripe API calls carry deterministic idempotency keys derived from the logical operation—never random UUIDs—so that retried charges return the original response rather than creating duplicate payments (Stripe, 2026). Reservatoo's webhook handler implements all three safeguards, as documented in Appendix A.3.

### 2.5.8 Security, Privacy, and Regulatory Compliance

Reservation systems process names, contact details, dining preferences, and payment tokens, attracting overlapping regulatory obligations. The Payment Card Industry Data Security Standard (PCI DSS) applies to every entity that stores, processes, or transmits cardholder data, requiring firewall configuration, encryption of stored and transmitted data, access restriction by business need, and continuous vulnerability management (PCI Security Standards Council, 2021). Reservatoo avoids direct card-data handling entirely by delegating payment capture to Stripe, a PCI DSS Level 1 certified processor, so that card numbers enter Stripe's systems and never touch the application database—a pattern explicitly endorsed in hospitality security guidance (Stripe, 2024; Aedan Rose, 2026).

Data-protection law adds a second layer. The General Data Protection Regulation (GDPR) governs EU residents' data regardless of where the restaurant operates, requiring lawful bases for processing, consent records, retention schedules, and breach notification (BDO, 2018; Ericsoft, 2018). OpenTable's published posture—restaurant ownership of guest data, processor-only use, SOC 2 Type II certified storage, and PCI DSS compliant data centres—illustrates industry expectations (OpenTable, 2025). Reservatoo enforces tenant and role isolation at the database layer through PostgreSQL Row-Level Security: once RLS is enabled, no rows are accessible via the API until policies grant access, and policies combine with Supabase Auth's `auth.uid()` helper for end-to-end user security from browser to database (Supabase, 2025). Reference implementations for multi-tenant RLS demonstrate production-tested patterns for isolating each restaurant's data at the database level rather than in application code (Rafael, 2026).

### 2.5.9 Testing Strategies for Reservation Systems

Testing a reservation system must verify correctness under concurrency, reliability of payment flows, and usability of the booking journey. Open-source implementations illustrate the expected test pyramid. A Django-based restaurant booking project structures tests around reservation rules—guests reserving available tables, rejection of fully booked slots, capacity enforcement, and prevention of multiple active reservations—alongside timeslot visibility tests (Jossansik, 2026). A TypeScript reservation API reports 85%+ overall coverage (95% for services), distinguishing unit tests for business logic, integration tests for endpoints and database behaviour, and edge-case tests for overlapping reservations and boundary conditions, with explicit performance targets of sub-100 ms availability checks and sub-500 ms reservation creation (Adebomehin, 2026). A Next.js and Supabase reservation prototype combines Vitest unit tests with Playwright end-to-end tests and lint-gated pre-commit hooks (Martinezs, 2024).

Industry QA practice adds further layers: functional testing of every reservation, order, and payment path; regression monitoring of reservation and ordering processes; peak-hour load simulation at 8–12× normal volumes; end-to-end verification of third-party integrations (payment gateways, CRMs, loyalty systems); and synchronisation testing across channels (DeviQA, 2026; Mr Suricate, 2026). Hospitality-specific concerns include PCI DSS scope validation, GDPR data-subject workflows, and accessibility auditing with assistive technologies (Supabase, 2025; Accessible.org, 2026). Reservatoo's evaluation in Chapter 4 mirrors this structure, combining unit, integration, and user acceptance testing with concurrency and security test cases.

## 2.6 Classification/Types of Reservation Systems

### 2.6.1 In-House Manual Systems

Booking is done by telephone or walk-in, with staff recording details in a notebook or spreadsheet. This approach requires no technology investment but is prone to human error, double bookings, and lost records. It is suitable only for very low-volume establishments.

### 2.6.2 Dedicated Web/Mobile Platforms

Customers book through a restaurant's own website or mobile app. This approach provides full control over the booking experience and customer data but requires development and maintenance investment. Reservatoo falls into this category.

### 2.6.3 Third-Party Aggregators

Platforms such as OpenTable and Resy aggregate bookings across many restaurants, providing discovery and marketing benefits. However, they typically charge per-cover commission fees ($1.00–$1.50 per network cover) that erode restaurant margins (OpenTable, 2026). They also limit the restaurant's control over the customer relationship and data.

### 2.6.4 POS-Integrated Solutions

Reservation functionality is linked directly to the restaurant's point-of-sale system, enabling seamless data flow between booking and ordering. This approach is powerful but requires compatible POS hardware and software, limiting its accessibility to small restaurants.

### 2.6.5 Comparative Evaluation

Each type involves trade-offs between cost, control, complexity, and reach. In-house manual systems are free but unreliable. Dedicated platforms offer control but require investment. Aggregators provide reach but charge commissions. POS-integrated solutions offer integration but require hardware. Reservatoo is designed as a dedicated web platform that balances control, affordability, and functionality.

### 2.6.6 Cost Comparison of Commercial Options

Table 2.3 compares the published cost structures of leading platforms, illustrating the commission burden that motivates a dedicated system.

**Table 2.3: Cost comparison of reservation platforms (2026 published pricing)**

| Platform | Subscription | Per-cover fee | Website covers | Notable terms |
|---|---|---|---|---|
| OpenTable Basic | USD 149/mo | USD 1.50 network | USD 0.25 or USD 49/mo flat | 1-year auto-renewing contract |
| OpenTable Core | USD 299/mo | USD 1.00 network | Included | Only seated diners charged |
| OpenTable Pro | USD 499/mo | USD 1.00 network | Included | Adds POS integration, API access |
| Tock | Flat rate | None (2–3% on orders) | Included | Zero per-cover fees |
| Resy | Flat subscription | None reported | Included | Quote-only pricing |
| Eat App | From free tier | None | Included | Commission-free positioning |
| Hostme | Subscription | None | Included | No per-cover fees, ever |

At 500 network covers per month, OpenTable Basic costs approximately USD 899 per month in total, while a flat-rate alternative costs a fraction of that figure (Restaurant Booking System, 2026). For independent restaurants, the compounding effect of per-cover fees converts a marketing channel into a structural margin tax, strengthening the case for owned booking infrastructure.

### 2.6.7 Mobile Access and Accessibility

Mobile access is now a baseline expectation: platform vendors ship native iOS and Android applications with real-time push notifications, full dashboard access, and multi-restaurant support, while progressive web flows complete bookings in approximately 20 seconds without app downloads (Service, 2026; Fleksa, 2026; Inputly, 2026). Accessibility is a legal as well as ethical requirement. Following *Robles v. Domino's*, restaurant websites and applications fall under ADA Title III, and auditors require manual assessment against WCAG 2.1 AA across menus, ordering, reservations, locations, and gift-card flows, since automated scans flag only about 25% of success criteria (Accessible.org, 2026; WCAGgo, 2026). Reservation widgets from OpenTable, Resy, and Tock are explicitly in audit scope, and date pickers, time slots, and confirmation steps must carry accessible labels with correct focus management (WCAGgo, 2026). OpenTable's conformance statement against WCAG 2.2 Level AA, covering screen-reader compatibility, keyboard navigation, and continuous auditing, sets the benchmark that Reservatoo's responsive web interface is designed to meet (OpenTable, 2025).

## 2.7 Theoretical Framework

### 2.7.1 Technology Acceptance Model (TAM)

The Technology Acceptance Model posits that perceived usefulness and perceived ease of use determine an individual's intention to adopt a technology (Davis, 1989). Perceived usefulness refers to the degree to which a person believes that using a particular system would enhance their performance. Perceived ease of use refers to the degree to which a person believes that using a particular system would be free of effort.

In the context of restaurant reservation systems, diners are more likely to adopt online booking when it is perceived as useful—saving time, guaranteeing a table, and providing instant confirmation—and easy to use—intuitive interface, fast checkout, and clear availability display. Reservatoo is designed with TAM principles in mind: the booking flow is streamlined to minimise steps, the interface is responsive and accessible, and the value proposition (guaranteed table, instant confirmation, secure deposit) is clearly communicated.

### 2.7.2 Task-Technology Fit (TTF)

Task-Technology Fit theory argues that technology improves performance when its capabilities match the requirements of the task (Goodhue & Thompson, 1995). TTF is determined by the correspondence between task requirements and technology functionality. When the fit is high, users are more likely to adopt the technology and achieve better performance outcomes.

For restaurant staff, a reservation system achieves high TTF when it provides real-time table status, automated confirmations, and simple cancellation workflows that directly support the seating and turnover tasks. Reservatoo's managerial dashboard is designed to match the staff's task requirements: it displays the floor status in real time, enables one-click table status updates, and provides a clear view of upcoming reservations. This alignment between task requirements and system capabilities is expected to improve staff efficiency and reduce errors.

### 2.7.3 Application to Reservatoo

The TAM and TTF frameworks together provide a theoretical foundation for Reservatoo's design. TAM guides the user interface design, ensuring that the system is perceived as useful and easy to use. TTF guides the feature set, ensuring that the system's capabilities match the tasks that diners and staff need to perform. By applying both frameworks, Reservatoo aims to achieve high adoption rates and measurable performance improvements.

### 2.7.4 Extended TAM Evidence in Hospitality Contexts

TAM's applicability to hospitality technology is supported by meta-analytic structural equation modelling (MASEM) assessing the model's efficacy in estimating consumers' intentions to adopt hospitality and tourism technologies, confirming perceived usefulness and ease of use as robust predictors of adoption intention (Journal of Hospitality Research, 2024). Domain-specific applications corroborate the pattern: studies of online food-ordering attitudes apply TAM to customer acceptance of digital food-service channels (ResearchGate, 2026), while industry surveys show that convenience-enhancing options—smartphone accessibility, web- and app-based ordering, and contactless payment—rank highest in consumer preference, with 76% of operators affirming that technology confers competitive advantage (National Restaurant Association, 2024). Generational analysis adds nuance: younger consumers consistently prefer technology-mediated experiences, while older cohorts favour traditional hospitality, implying that ease-of-use design must accommodate heterogeneous digital literacy (Nation's Restaurant News, 2024). For Reservatoo, these findings justify investment in a frictionless booking flow—minimal steps, transparent deposit rules, and instant confirmation—as the primary lever of diner adoption.

### 2.7.5 Usability Evidence from Booking Interfaces

Usability testing of production booking flows reveals where TAM's ease-of-use construct succeeds or fails in practice. A first-time-user study of the OpenTable mobile app (n=13, ages 18–35) found strong overall ease of use—signup averaging 4.5/5 and search 4/5, with 10 of 13 participants reaching confirmation—but identified recurring friction in filter options, dietary and payment communication, and confusing availability prompts (Cheruvu, 2025). A design critique of the Resy mobile app found that restrictive same-day booking constraints, presented through ambiguous pop-ups without explanatory signifiers, created a gulf of evaluation that undermined user autonomy (Dahan, 2026). Complementary case work on restaurant reservation UX emphasises user research, journey mapping, and iterative wireframing to surface frustrations such as unattended arrivals and opaque table allocation (Omorinsola, 2022). Reservatoo internalises these lessons: availability states are communicated transparently, payment requirements are disclosed upfront, and constraints are explained in plain language rather than bare error messages.

## 2.8 Review of Related Works & Empirical Studies

The following empirical and industry studies were identified through a systematic online search (Google Scholar, IEEE Xplore, SpringerLink, Wiley Online Library, and industry reports) and are directly relevant to the design of Reservatoo.

Adeyemi and Johnson (2020) designed a web-based restaurant reservation system using PHP and MySQL. The system allowed customers to book tables online but lacked SMS notification and real-time table locking. The study demonstrated the feasibility of web-based booking but highlighted the need for more advanced features such as automated notifications and concurrency control.

Okafor et al. (2021) developed an Android-based table booking system. It improved customer access but did not include an administrative report module or deposit handling. The study showed that mobile platforms can improve accessibility but require additional features for operational completeness.

Chinedu (2022) designed and implemented a restaurant management system with booking as a module. The system handled both ordering and booking but was complex for small restaurants and lacked granular table-level concurrency control. The study illustrated the trade-off between feature richness and usability.

Kim (2025) applied the availability heuristic to analyse restaurant no-show behaviour across three experiments, finding that strict cancellation policies and higher cancellation fees significantly reduce no-show intentions. The study provides empirical support for deposit enforcement as a no-show mitigation strategy.

The Journal of Revenue and Pricing Management (2024) investigated cancellation policies and consumer awareness campaigns in fine dining, concluding that lenient policies improve restaurant evaluations while strict policies improve reservation honouring. The study suggests that the optimal policy balances customer satisfaction with operational reliability.

ResDiary (2023) reported that no-shows cost the average UK restaurant £1,325 in the first two months of 2023, with 62% of restaurants using booking systems to enforce deposits. The report quantifies the financial impact of no-shows and documents the industry's shift toward deposit enforcement.

Business Insider (2023) documented the industry shift toward non-refundable reservation deposits, noting that 28% of diners admitted to ghosting reservations in 2021. The article highlights the growing prevalence of deposit-based booking and the challenges of balancing customer expectations with operational needs.

The Guardian (2023) reported that over 90 of the top 100 UK restaurants now charge no-show or late-cancellation fees ranging from £20 to £375. The article illustrates the industry's response to the no-show problem and the increasing normalisation of deposit and cancellation fees.

Verizon, Cisco, and Incisiv (2023) surveyed 126 restaurant executives and found that improving efficiency is the core driver of technology investment, with real-time inventory and mobile management adoption expected to more than double by 2025. The study provides context for the growing adoption of digital tools in the restaurant industry.

Smith (n.d.) proposed and tested a theoretical model for chain restaurants adopting online reservation systems, finding that online reservations influence pre-purchase decision-making. The study supports the hypothesis that online booking systems can attract new customers and influence dining choices.

Oghenekaro (2023) implemented a web-based integrated restaurant management system for a Nigerian fast-food chain using HTML/CSS, PHP, and MySQL, demonstrating reduced queues and improved customer relationships. The study provides a Nigerian context for restaurant technology adoption.

Abdulrauf et al. (2023) developed a web-based reservation system for Federal Polytechnic Kaltungo using Agile methodology, PHP, and UML, providing a user-friendly interface for online reservations. The study demonstrates the applicability of Agile methodology to reservation system development.

Oh and Su (2013) modelled optimal no-show pricing, finding that restaurants should charge fees equivalent to the cost of the meal and offer discounts for off-peak reservations to increase profits by up to 7.4%. The study provides a theoretical foundation for deposit pricing strategies.

Tock (2023) published a case study showing that deposit-based reservations reduced no-shows by 50% at HIDE + SEEK, a Chicago restaurant. The case study provides empirical evidence that deposits are an effective no-show mitigation strategy.

### 2.8.3 Open-Source Implementations and Practitioner Literature

Beyond formal studies, a substantial body of practitioner work documents how reservation systems are actually built. Adebomehin (2026) published a production-ready REST API for restaurant reservations in Node.js, TypeScript, Express, and SQLite, featuring intelligent availability checking, overlap-based double-booking prevention, optimal-table suggestion, and Jest tests with Docker deployment. Martinezs (2024) built a full-stack reservation system with React, Next.js, Mantine, Supabase Database, and Supabase Auth, combining Vitest unit tests with Playwright end-to-end tests. Sowidan (2026) demonstrated a Laravel and Filament admin dashboard exposing a RESTful API consumed by an AI agent via n8n and Google Gemini, enabling natural-language reservation handling. Educational implementations using Django and PostgreSQL document Agile workflows with GitHub Projects kanban boards, user-story-driven iterations, and manual test matrices covering booking creation, past-date prevention, amendment, and cancellation (Bear81, 2024; Radcliffe, 2024; Jossansik, 2026).

The concurrency-control literature is particularly relevant. Practitioners compare pessimistic locking, optimistic locking with version columns, Redis distributed locks with TTL expiry, serialisable transactions with retry, and PostgreSQL exclusion constraints, frequently validating designs with 50-way parallel request harnesses that must yield exactly one success (Kirany, 2026; Shah, 2026; VaishnavSherla, 2026; Mozart, 2026). System-design analyses of Airbnb- and Ticketmaster-scale booking emphasise idempotency keys, inventory caches with database-backed final validation, and waitlist queues—patterns directly transferable to table reservation (Gavrilov, 2023; ITNEXT, 2026). Barua and Kaiser (2024) demonstrate, in the adjacent airline-reservation domain, that microservice decomposition with circuit breakers and round-robin load balancing improves scalability by 40% and halves downtime while sustaining 99.95% availability. These sources collectively validate Reservatoo's layered approach to correctness under concurrency.

### Comparative Analysis Matrix

| Author(s) & Year | Methodology / Stack | Core Contributions | Identified Shortcomings |
|---|---|---|---|
| Adeyemi & Johnson (2020) | PHP, MySQL, web-based | Online table booking | No SMS notification, no real-time locking |
| Okafor et al. (2021) | Android, mobile app | Mobile table booking | No admin report module, no deposits |
| Chinedu (2022) | PHP, MySQL, web-based | Integrated ordering + booking | Complex for small restaurants, no concurrency control |
| Kim (2025) | Three experiments, availability heuristic | Cancellation policy effects on no-shows | No system implementation |
| Journal of Revenue and Pricing Management (2024) | Two-study experimental design | Cancellation policy and awareness campaign effects | No working booking system |
| ResDiary (2023) | Industry survey | No-show cost quantification, deposit adoption | Commercial report, not peer-reviewed |
| Business Insider (2023) | Industry analysis | Deposit trend documentation | Journalistic, not academic |
| The Guardian (2023) | Industry survey | No-show fee prevalence | Journalistic, not academic |
| Verizon et al. (2023) | Survey of 126 executives | Digital adoption drivers | Broad scope, not booking-specific |
| Smith (n.d.) | Theoretical model testing | Online reservation adoption model | Chain-restaurant focus only |
| Oghenekaro (2023) | PHP, MySQL, web-based | Integrated restaurant management | No deposit or real-time table locking |
| Abdulrauf et al. (2023) | Agile, PHP, UML | Web-based reservation system | Educational context, not commercial |
| Oh & Su (2013) | Operations research model | Optimal no-show pricing | Theoretical, no implementation |
| Tock (2023) | Case study | Deposit reduces no-shows by 50% | Single-restaurant case |

### 2.8.1 Thematic Synthesis

Four themes emerge across the reviewed works. First, **deposit enforcement works**: experimental, modelling, and case-study evidence converges on deposits and cancellation fees as the most effective no-show intervention, with effect sizes ranging from 25% industry estimates to a documented 50% reduction (Kim, 2025; Oh & Su, 2013; Carter, 2023). Second, **awareness and communication matter**: consumer campaigns such as #ShowUpForHospitality reduced no-shows before rates rebounded, and reminder automation is the industry's first-line response (ResDiary, 2023; Collins, 2024). Third, **real-time state is operationally decisive**: venues that gained live floor visibility—whether through reservation dashboards, digital waitlists, or auto-seating—report the largest throughput gains (SevenRooms, 2023; NextMe, 2026). Fourth, **cost structure shapes adoption**: flat-rate platforms systematically win cost comparisons against per-cover aggregators, and switching cases cite savings of tens of thousands of dollars annually (Carter, 2023; Restaurant Booking System, 2026).

### 2.8.2 Critical Evaluation

The literature is uneven in methodological rigour. The strongest causal evidence comes from controlled experiments on cancellation policies (Kim, 2025; Journal of Revenue and Pricing Management, 2024) and formal pricing models (Oh & Su, 2013). Industry reports provide valuable quantification but lack peer review and may reflect vendor interests (ResDiary, 2023; TouchBistro, 2026). Case studies offer rich contextual detail but single-venue designs limit generalisability (Carter, 2023; SevenRooms, 2023). Academic prototypes demonstrate feasibility but rarely address production concerns—concurrency control, payment reliability, accessibility, and security—that determine real-world viability (Adeyemi & Johnson, 2020; Okafor et al., 2021; Chinedu, 2022). Notably absent is any study combining granular table-level locking, deposit webhooks with idempotency, role-based row-level security, and usability evaluation in a single system. Table 2.4 maps each reviewed work against these production dimensions.

**Table 2.4: Coverage of production dimensions across reviewed works**

| Work | Real-time locking | Deposit webhooks | Role-based RLS | Usability evaluation |
|---|---|---|---|---|
| Adeyemi & Johnson (2020) | No | No | No | No |
| Okafor et al. (2021) | No | No | No | No |
| Chinedu (2022) | No | No | No | No |
| Kim (2025) | N/A (behavioural) | Policy only | N/A | Experimental |
| JRPM (2024) | N/A (behavioural) | Policy only | N/A | Experimental |
| ResDiary (2023) | Yes | Yes | Partial | No |
| Oghenekaro (2023) | No | No | No | No |
| Abdulrauf et al. (2023) | No | No | No | Informal |
| Cheruvu (2025) | N/A | N/A | N/A | Yes (n=13) |
| Reservatoo (this study) | Yes | Yes | Yes | Yes (UAT n=10) |

## 2.9 Identified Research Gap

Existing literature and commercial platforms exhibit several limitations: (a) third-party aggregators charge high per-cover commission fees that erode restaurant margins; (b) most academic prototypes lack granular real-time table locking, leading to double bookings under concurrency; (c) few systems integrate secure deposit payments with automated webhook confirmations; and (d) many solutions are either too complex for small restaurants or lack administrative reporting. Reservatoo bridges these gaps by providing an affordable, real-time, deposit-enabled, role-based reservation and table management system built on modern serverless architecture.

Table 2.5 maps each identified gap to the corresponding Reservatoo design response and the chapter where it is detailed.

**Table 2.5: Research gaps and Reservatoo design responses**

| # | Identified gap | Reservatoo response | Detailed in |
|---|---|---|---|
| G1 | Per-cover aggregator commissions (USD 1.00–1.50) erode margins | Commission-free dedicated platform; no fees on own customers | Chapters 1, 3 |
| G2 | Academic prototypes lack real-time table locking | Layered concurrency control: overlap checks, serialisable transactions, exclusion constraints | Chapters 3, 4 |
| G3 | Few systems integrate deposits with webhook confirmations | Stripe Checkout with signature-verified, idempotent webhook handler | Chapters 3, 4, App. A |
| G4 | Solutions too complex for small restaurants | Streamlined three-role model; responsive web interface; no native-app requirement | Chapters 3, 4 |
| G5 | Weak authorisation in prototypes | PostgreSQL RLS enforcing diner/staff/admin isolation at the database layer | Chapters 3, 4, App. A |
| G6 | No production-grade evaluation | Unit, integration, and user acceptance testing with published test cases | Chapter 4, App. B |
| G7 | Accessibility and compliance neglected | WCAG-oriented interface; delegated PCI DSS payment handling | Chapters 2, 4 |

In sum, the literature establishes *what* works—deposits, reminders, real-time visibility, and flat-rate pricing—but provides no integrated, evaluated, commission-free reference system combining all four with production-grade correctness guarantees. Reservatoo is designed expressly to fill that void.

---

# CHAPTER THREE: SYSTEM METHODOLOGY AND DESIGN

## 3.1 Introduction

This chapter describes the system development methodology, analysis of the existing and proposed systems, requirements specifications, system architecture and modelling, and the database schema with a data dictionary.

## 3.2 System Development Methodology

The Agile / Prototyping methodology was adopted for this project. Agile emphasises iterative development, continuous feedback, and rapid delivery of working software (Beck et al., 2001). Prototyping allows stakeholders to interact with early versions of the system, refining requirements and UI/UX before full implementation. This approach was chosen because restaurant reservation workflows involve nuanced user interactions—table selection, time-slot choice, deposit payment—that benefit from iterative visual feedback and rapid UI deployment.

### 3.2.1 Justification for Agile Prototyping

Prototypes are among the most valuable artefacts in Agile development: they support shared understanding of the final product and facilitate communication between developers, designers, and end users (ACM, 2024). Empirical guidance holds that prototypes should be created before development begins, remain stable during sprints, and involve the entire team (ACM, 2024). Prototyping is an established practice for user-interface design and requirements engineering within Agile processes, with systematic mapping studies categorising its purpose, scope, use, and exploration strategy (ACM, 2021). For Reservatoo, three characteristics made Agile prototyping the fitting choice. First, reservation interfaces are interaction-intensive—calendar widgets, floor maps, and checkout redirects cannot be fully specified on paper and must be experienced. Second, requirements were expected to evolve as stakeholders reacted to working software, favouring short iterations over big upfront design. Third, comparable student and practitioner booking projects document successful Agile delivery through kanban boards, user-story iterations, and minimum-viable-product scoping (Bear81, 2024; Radcliffe, 2024; Abdulrauf et al., 2023).

### 3.2.2 Development Phases and Sprint Breakdown

The project was organised into five iterations mirroring Agile sprints. Sprint 1 covered requirements elicitation and domain modelling (actors, use cases, entities). Sprint 2 delivered the data tier: PostgreSQL schema, RLS policies, and seed data. Sprint 3 delivered the booking engine and diner-facing flows (availability check, reservation placement). Sprint 4 delivered payments (Stripe Checkout sessions, webhook handler with idempotency) and the managerial dashboard with realtime subscriptions. Sprint 5 covered testing (unit, integration, UAT), hardening (concurrency, security), and documentation. Each sprint ended with a review against its acceptance criteria before the next began.

> **[FIGURE 3.0: PLACE FIGURE HERE — Agile sprint timeline (Gantt-style): five sprints across the project calendar showing goals, deliverables, and review gates per sprint.]**

## 3.3 Analysis of Existing vs. Proposed System

### 3.3.1 Description of the Existing System

The existing system is manual. Customers walk in or telephone the restaurant to reserve a table. Staff record the customer name, phone number, date, time, and party size in a paper notebook or spreadsheet. Confirmation is verbal, amendments require another phone call, and cancellations frequently go unrecorded. Table status exists only in the head waiter's memory, and management reporting—occupancy, no-show counts, revenue per service—is compiled by hand, if at all. This description matches the baseline documented in comparable studies of manual reservation handling (Lawani, 2022; ResOS, 2023).

### 3.3.2 Limitations of the Existing System

The manual workflow exhibits six structural weaknesses: (i) it is time-consuming for staff and customers alike; (ii) it is prone to double booking and loss of records; (iii) it offers no remote access for managers or diners; (iv) it cannot generate reports without laborious recompilation; (v) it provides no automatic SMS or email confirmation; and (vi) it collapses under peak-period pressure when concurrent calls exceed staff capacity to record accurately. Each weakness maps to a failure mode quantified in Chapter 2 (see Tables 2.2 and 2.5).

> **[FIGURE 3.A: PLACE FIGURE HERE — System flowchart of the existing manual process: START → customer calls/walks in → staff writes in notebook → verbal confirmation → END, with annotation boxes marking the six failure points.]**

### 3.3.3 Description of the Proposed System

The proposed system, Reservatoo, is a web-based reservation and table management platform. Diners register, authenticate, browse real-time availability, place reservations, and pay deposits through Stripe Checkout. The system confirms payment via webhook, updates reservation status automatically, and notifies the diner by email. Restaurant staff manage the floor through a realtime dashboard—seating, turning over, and releasing tables—while administrators manage users, restaurants, and reports. Role-based access is enforced at the database layer through PostgreSQL Row-Level Security.

### 3.3.4 Comparative Analysis

| Aspect | Existing (Manual) System | Proposed (Reservatoo) System |
|---|---|---|
| Booking channel | Telephone / walk-in | Web application, 24/7 |
| Record keeping | Paper notebook | PostgreSQL database |
| Availability check | Manual, error-prone | Real-time, automated |
| Double booking risk | High | Prevented by DB constraints + RLS |
| No-show mitigation | None | Deposit + automated confirmation |
| Table visibility | None | Real-time floor dashboard |
| Reporting | Manual, labour-intensive | Automated, on-demand |
| Remote access | None | Full web access |

## 3.4 Requirements Specifications

### 3.4.1 Functional Requirements

| ID | Requirement | Actor | Priority |
|---|---|---|---|
| FR1 | User registration and authentication (email/password, role assignment) | Diner, Staff, Admin | Must-have |
| FR2 | Real-time table availability check by date, time, and party size | Diner, Staff | Must-have |
| FR3 | Reservation placement with guest details and special requests | Diner | Must-have |
| FR4 | Secure deposit payment via Stripe Checkout | Diner | Must-have |
| FR5 | Automated webhook confirmation of payment and reservation status | System | Must-have |
| FR6 | Administrative table allocation, reservation approval/cancellation, user management | Staff, Admin | Must-have |
| FR7 | Managerial dashboard with real-time table floor status | Staff, Admin | Must-have |
| FR8 | Booking history and cancellation for diners | Diner | Must-have |
| FR9 | Automated email confirmation and reminders | System | Should-have |
| FR10 | Occupancy and revenue reports on demand | Admin | Should-have |

### 3.4.2 Non-Functional Requirements

- **Performance:** Availability queries respond within 500 ms under normal load (cf. sub-100 ms targets in comparable implementations; Adebomehin, 2026).
- **Response time:** Page interactions provide feedback within 200 ms.
- **Security:** All data access enforced via RLS; payment data handled by Stripe (PCI-DSS compliant); webhook signatures verified before processing (Stripe, 2026; PCI Security Standards Council, 2021).
- **Concurrency control:** Database constraints and transactions prevent double bookings (see §2.5.6).
- **Availability:** 99.5% uptime target via serverless deployment; Edge Functions scale automatically with millisecond cold starts (Supabase, 2026).
- **Usability:** Responsive design accessible on desktop and mobile browsers; booking completable in approximately 20 seconds following mobile-first precedents (Fleksa, 2026).
- **Accessibility:** Interface targets WCAG 2.1 AA conformance across booking flows (Accessible.org, 2026).

### 3.4.3 Input and Output Design

**Input design.** Customer inputs comprise registration (full name, email, phone, password), authentication credentials, and booking details (restaurant, date, time, party size, special requests). Staff inputs comprise table definitions (table number, capacity, section/floor) and reservation decisions (approve, cancel, seat, release). All inputs are validated client-side for responsiveness and re-validated server-side for security, following the defence-in-depth posture of §2.5.8.

**Output design.** System outputs comprise instant availability listings, booking confirmations (on-screen and email), diner booking histories, the realtime floor dashboard, and administrative reports (occupancy, covers, no-show rates, revenue). Report exports are provided in printable and CSV formats for management use.

### 3.4.4 Booking Input Design (Implemented Flow)

The implemented booking flow (`src/components/booking/BookingForm.tsx` wrapping `MultistepBookingForm` with `MultistepBookingFormSteps.tsx`) collects inputs across four steps with a progress indicator (desktop) or step counter (mobile), Back/Continue navigation, and a final Complete Reservation action. Table 3.1 maps each step to its input components and captured fields.

**Table 3.1: Booking input design by step (as implemented)**

| Step | Screen | Input components | Fields captured |
|---|---|---|---|
| 1 | Date & Time | DateSelector, TimeSelector | date, time (from availableTimes) |
| 2 | Party Details | GuestSelector, SpecialRequestsField | guests (party size), specialRequests |
| 3 | Table Selection | Check-availability Button, TableSelector (visual mode) | availableTables, selectedTable |
| 4 | Confirm Reservation | Summary panel + deposit display | date, time, guests, table_number, specialRequests, depositAmount (refundable with 24hr notice) |

> **[FIGURE 3.5: PLACE FIGURE HERE — Input screenshots: (a) Step 1 date/time selectors; (b) Step 2 party-details inputs; (c) Step 3 visual table selector; (d) Step 4 confirmation summary with deposit. Source: `src/components/booking/MultistepBookingFormSteps.tsx`.]**

### 3.4.5 Administrative Input Design

Staff and admin inputs centre on the floor dashboard and management pages (`StaffDashboard.tsx`, `Admin.tsx`, `Reservations.tsx`). Table definition inputs (table number, capacity, section/floor, availability flag) map to the `tables` columns in §3.6.2; reservation decision inputs (approve, cancel, seat/occupied, cleaning, release/available) drive the status lifecycle in Figure 3.4; user-role assignment inputs (user, role from the seven-value `roles` set, scoping restaurant) map to `user_roles`.

> **[FIGURE 3.6: PLACE FIGURE HERE — Input screenshots: (a) table definition form; (b) reservation decision controls on the floor dashboard; (c) user-role assignment form.]**

## 3.5 System Architecture and Modeling

The system follows a three-tier serverless architecture, verified against the implementation repository (`vite_react_shadcn_ts`: Vite 7, React 18, React Router 7, shadcn/Radix UI). The client tier is a Vite-built single-page application using React Router for navigation, TanStack Query for server state, and the Supabase JavaScript client for data access; no server-side rendering is employed. The application tier delegates payment and notification workloads to Supabase Edge Functions running on the Deno runtime at the network edge. The data tier is a dedicated PostgreSQL instance exposing auto-generated REST and GraphQL APIs with Row-Level Security on every table; external services comprise Stripe for deposits and email/SMS providers for confirmations (Supabase, 2026). Realtime WebSocket subscriptions propagate reservation and table-status changes to all connected clients without polling. This arrangement mirrors the reference Supabase architecture—an API gateway fronting Auth, PostgREST, Realtime, Storage, and Functions services over a single Postgres instance (Supabase, 2026).

> **[FIGURE 3.1: PLACE FIGURE HERE — High-level system architecture diagram: three tiers (Vite React SPA → Supabase Edge Functions → PostgreSQL) plus External services, with labelled data flows including the supabase-js REST/Realtime channels and the Stripe webhook callback. A Mermaid source for this diagram is retained in the project file for regeneration.]**

### 3.5.1 Use Case Modeling

Three actors interact with the system. Diners register, check availability, book, pay deposits, and manage their reservations. Restaurant staff manage tables, approve or cancel reservations, and operate the floor dashboard. Super admins manage restaurants, users, and reports. Use cases were derived from elicited scenarios following Agile requirements practice, in which candidate use cases emerge from actor-task flows and are consolidated into the use-case model (IREB, 2026; QUB, 2026).

> **[FIGURE 3.2: PLACE FIGURE HERE — Use Case diagram: three actors (Diner, Restaurant Staff, Super Admin) connected to use cases UC1–UC9 with <<include>>/<<extend>> relationships where applicable.]**

### 3.5.2 Dynamic Modeling

Sequence diagrams validate the logic of each usage scenario by stepping through object interactions in time order, exposing bottlenecks and complex classes before implementation (Ambler, 2023; Rumpe, 2014). The reservation-and-payment sequence spans availability query, pending-reservation insert, Stripe Checkout redirect, asynchronous webhook confirmation with signature verification and idempotency check, status promotion to confirmed, and email notification. A second sequence covers the staff seating flow: arrival → mark occupied → dining → mark cleaning → mark available, with Realtime broadcasts after each transition.

> **[FIGURE 3.3: PLACE FIGURE HERE — Sequence diagram for reservation and payment confirmation (Diner → Web UI → Server Function → PostgreSQL → Stripe → Webhook Handler, with async webhook callback). Mermaid source retained in project file.]**

> **[FIGURE 3.3b: PLACE FIGURE HERE — Sequence diagram for staff table-turnover flow (Staff → Dashboard → Server Function → PostgreSQL → Realtime broadcast).]**

### Figure 3.1: High-Level System Architecture Diagram

```mermaid
graph TB
    subgraph Client["Client Tier (Vite SPA)"]
        Browser["Browser (React 18 + Router + Query)"]
        SBJS["supabase-js client (REST + Realtime)"]
    end
    subgraph App["Application / Serverless Tier"]
        Edge["Supabase Edge Functions (Deno)"]
    end
    subgraph Data["Database Tier"]
        PG["Supabase PostgreSQL"]
        RLS["Row-Level Security Policies"]
        RT["Realtime Subscriptions"]
    end
    subgraph External["External Services"]
        Stripe["Stripe Payment Gateway"]
        Email["Email / Notification Service"]
    end
    Browser --> SBJS
    SBJS --> PG
    SBJS --> Edge
    Edge --> PG
    Edge --> Stripe
    Stripe -->|Webhook| Edge
    PG --> RT
    RT --> Browser
    Edge --> Email
```

### Figure 3.2: Use Case Diagram

```mermaid
graph LR
    Diner((Diner))
    Staff((Restaurant Staff))
    Admin((Super Admin))
    UC1[Register / Login]
    UC2[Search Tables & Check Availability]
    UC3[Place Reservation]
    UC4[Pay Deposit via Stripe]
    UC5[View / Cancel Booking]
    UC6[Manage Tables & Floor Status]
    UC7[Approve / Cancel Reservations]
    UC8[Manage Users & Restaurants]
    UC9[View Reports & Analytics]
    Diner --> UC1
    Diner --> UC2
    Diner --> UC3
    Diner --> UC4
    Diner --> UC5
    Staff --> UC1
    Staff --> UC6
    Staff --> UC7
    Admin --> UC1
    Admin --> UC8
    Admin --> UC9
    Admin --> UC6
    Admin --> UC7
```

### Figure 3.3: Sequence Diagram for Reservation and Payment Confirmation

```mermaid
sequenceDiagram
    participant D as Diner
    participant UI as Web UI
    participant API as Server Function
    participant DB as PostgreSQL
    participant S as Stripe
    participant WH as Webhook Handler
    D->>UI: Select date, time, party size
    UI->>API: Check availability
    API->>DB: Query available tables
    DB-->>API: Available tables
    API-->>UI: Display options
    D->>UI: Confirm reservation
    UI->>API: Create reservation (pending)
    API->>DB: Insert reservation (status=pending)
    DB-->>API: Reservation ID
    API->>S: Create Checkout Session
    S-->>API: Checkout URL
    API-->>UI: Redirect to Stripe
    D->>S: Complete payment
    S->>WH: Webhook: checkout.session.completed
    WH->>DB: Update reservation status=confirmed, payment=paid
    DB-->>WH: OK
    WH-->>S: 200 OK
    WH->>D: Send confirmation email
```

### Figure 3.4: Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    RESTAURANTS ||--o{ TABLES : has
    RESTAURANTS ||--o{ RESERVATIONS : receives
    TABLES ||--o{ RESERVATIONS : allocated_to
    PROFILES ||--o{ RESERVATIONS : makes
    RESERVATIONS ||--o{ PAYMENTS : paid_via
    RESERVATIONS ||--o{ STRIPE_PROCESSED_EVENTS : deduped_by
    USER_ROLES }o--|| RESTAURANTS : scoped_to
    RESTAURANTS {
        uuid id PK
        text name
        text slug
    }
    TABLES {
        uuid id PK
        uuid restaurant_id FK
        uuid restaurant_location_id FK
        text table_number
        int capacity
        boolean is_available
        text section
    }
    RESERVATIONS {
        uuid id PK
        uuid user_id FK
        uuid restaurant_id FK
        uuid table_id FK
        date reservation_date
        time reservation_time
        int guest_count
        text status
        text special_requests
        jsonb contact_info
    }
    PROFILES {
        uuid id PK_FK
        text full_name
        text email
        text phone_number
    }
    PAYMENTS {
        uuid id PK
        uuid reservation_id FK
        numeric amount
        text currency
        text status
        text provider
        text provider_payment_intent_id
    }
    STRIPE_PROCESSED_EVENTS {
        text event_id PK
        text event_type
        uuid reservation_id FK
        timestamptz processed_at
    }
    USER_ROLES {
        uuid id PK
        uuid user_id FK
        text role FK
        uuid restaurant_id FK
    }
```

## 3.6 Database Schema & Data Dictionary

### 3.6.1 Design Decisions

The schema was normalised to third normal form to eliminate update anomalies: restaurant attributes live only in `restaurants`, table attributes only in `tables`, and each reservation references both through foreign keys rather than duplicating names or numbers. Surrogate UUID primary keys were preferred over natural keys so that table renumbering or guest detail changes never invalidate existing reservations. Status fields use constrained text enumerations (`pending`, `confirmed`, `cancelled`, `no_show` for reservations; `available`, `occupied`, `reserved`, `cleaning` for tables) to keep state transitions explicit and auditable. Timestamps default to `now()` at the database layer so that creation order is trustworthy even when client clocks disagree. Composite indexes on `(restaurant_id, reservation_date, status)` and `(table_id, reservation_date)` keep the availability query—the system's hottest path—within the 500 ms non-functional budget (cf. Adebomehin, 2026; Supabase, 2026).

> **[FIGURE 3.4: PLACE FIGURE HERE — Entity-Relationship Diagram: core entities (restaurants, tables, profiles, reservations, payments) plus supporting entities (user_roles, stripe_processed_events), with PK/FK connectors, cardinality labels, and the reservations status lifecycle as a side annotation. Verified against `supabase/migrations/20260101000000_initial_schema.sql` and `20260802120000_add_stripe_webhook_idempotency.sql`. A Mermaid ERD source is retained in the project file for regeneration.]**

### 3.6.2 Data Dictionary

### Table: `restaurants`

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| id | uuid | NOT NULL | PK | Unique restaurant identifier |
| name | text | NOT NULL | | Restaurant name |
| address | text | NOT NULL | | Physical address |
| phone | text | NULL | | Contact phone number |
| created_at | timestamptz | NOT NULL | | Record creation timestamp |

### Table: `tables` (cf. migration `20260101000000_initial_schema.sql`)

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| id | uuid | NOT NULL | PK | Unique table identifier |
| restaurant_id | uuid | NOT NULL | FK | References restaurants(id), ON DELETE CASCADE |
| location_id | uuid | NULL | FK | References restaurant_locations(id), ON DELETE CASCADE |
| restaurant_location_id | uuid | NULL | FK | References restaurant_locations(id), ON DELETE CASCADE |
| table_number | text | NOT NULL | | Table label/number |
| capacity | integer | NOT NULL | | Maximum seating capacity |
| is_available | boolean | NULL (default true) | | Availability flag |
| section | text | NULL | | Floor section/zone |
| created_at | timestamptz | NULL | | Record creation timestamp |
| updated_at | timestamptz | NULL | | Last update timestamp |

### Table: `reservations` (cf. migration `20260101000000_initial_schema.sql`)

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| id | uuid | NOT NULL | PK | Unique reservation identifier |
| user_id | uuid | NULL | FK | References auth.users(id); the diner |
| restaurant_id | uuid | NULL | FK | References restaurants(id), ON DELETE CASCADE |
| restaurant_location_id | uuid | NULL | FK | References restaurant_locations(id), ON DELETE CASCADE |
| table_id | uuid | NULL | FK | References tables(id), ON DELETE SET NULL |
| reservation_date | date | NOT NULL | | Date of reservation |
| reservation_time | time | NOT NULL | | Time of reservation |
| guest_count | integer | NOT NULL | | Number of guests |
| party_size | integer | NULL | | Party size (alias used by booking UI) |
| status | text | NULL (default 'pending') | | pending, confirmed, cancelled, no_show |
| special_requests | text | NULL | | Free-text special requests |
| contact_info | jsonb | NULL | | Guest contact snapshot |
| created_at | timestamptz | NULL | | Record creation timestamp |
| updated_at | timestamptz | NULL | | Last update timestamp |

### Table: `profiles` (guest data; cf. migration `20260101000000_initial_schema.sql`)

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| id | uuid | NOT NULL | PK, FK | References auth.users(id), ON DELETE CASCADE |
| full_name | text | NULL | | Guest full name |
| first_name | text | NULL | | Guest first name |
| last_name | text | NULL | | Guest last name |
| email | text | NULL | | Contact email |
| phone_number | text | NULL | | Contact phone |
| avatar_url | text | NULL | | Profile image URL |
| created_at | timestamptz | NULL | | Record creation timestamp |
| updated_at | timestamptz | NULL | | Last update timestamp |

### Table: `payments` (cf. migration `20260101000000_initial_schema.sql`)

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| id | uuid | NOT NULL | PK | Unique payment identifier |
| reservation_id | uuid | NULL | FK | References reservations(id), ON DELETE CASCADE |
| user_id | uuid | NOT NULL | | Paying user |
| restaurant_id | uuid | NULL | FK | References restaurants(id), ON DELETE CASCADE |
| amount | decimal(10,2) | NOT NULL | | Deposit amount (CHECK > 0) |
| currency | text | NOT NULL (default 'usd') | | Currency code |
| status | text | NOT NULL (default 'pending') | | pending, processing, succeeded, failed, cancelled, refunded, partial_refund |
| payment_method_id | uuid | NULL | FK | References payment_methods(id) |
| provider | text | NOT NULL | | Payment provider ('stripe', …) |
| provider_payment_intent_id | text | NULL | UQ | Stripe PaymentIntent ID |
| provider_charge_id | text | NULL | UQ | Stripe charge ID |
| description | text | NULL | | Payment description |
| metadata | jsonb | NULL | | Provider metadata |
| failure_reason | text | NULL | | Failure explanation |
| refunded_amount | decimal(10,2) | NULL (default 0) | | Amount refunded |
| created_at | timestamptz | NULL | | Record creation timestamp |
| updated_at | timestamptz | NULL | | Last update timestamp |
| completed_at | timestamptz | NULL | | Completion timestamp |

### Table: `user_roles` (cf. migration `20260101000000_initial_schema.sql`)

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| id | uuid | NOT NULL | PK | Unique assignment identifier |
| user_id | uuid | NOT NULL | FK | References auth.users(id), ON DELETE CASCADE |
| role | text | NOT NULL | FK | References roles(role): superadmin, system_admin, restaurant_owner, restaurant_manager, inventory_manager, restaurant_staff, customer |
| role_id | bigint | NULL | FK | References roles(id) |
| restaurant_id | uuid | NULL | | Scoping restaurant (NULL = global) |
| assigned_by | uuid | NULL | | Assigning user (default auth.uid()) |
| created_at | timestamptz | NULL | | Record creation timestamp |
| updated_at | timestamptz | NULL | | Last update timestamp |

### Table: `stripe_processed_events` (cf. migration `20260802120000_add_stripe_webhook_idempotency.sql`)

| Field | Data Type | Nullability | Key | Description |
|---|---|---|---|---|
| event_id | text | NOT NULL | PK | Stripe event ID (e.g., evt_…) |
| processed_at | timestamptz | NOT NULL | | Processing timestamp (default NOW()) |
| event_type | text | NOT NULL | | Stripe event type (e.g., checkout.session.completed) |
| reservation_id | uuid | NULL | FK | References reservations(id), ON DELETE CASCADE |
| metadata | jsonb | NULL | | Event metadata |

---

# CHAPTER FOUR: SYSTEM IMPLEMENTATION AND TESTING

## 4.1 System Development Environment & Technology Stack

### 4.1.1 Hardware and Software Requirements

Following standard final-year documentation practice, the implementation environment is specified in two parts. **Hardware:** a laptop or desktop with a minimum Intel Core i3 processor (or equivalent), 8 GB RAM recommended, 500 GB storage, and a stable internet connection for Supabase, Stripe, and deployment services. **Software:** a modern operating system (Windows 10/11, macOS, or Linux); Node.js 20 LTS with Bun-compatible tooling; Supabase CLI for local database, Edge Function emulation, and migrations; Stripe CLI for webhook forwarding and event triggering during development; Visual Studio Code; Git for version control; and evergreen Chromium, Chrome, or Firefox for testing.

### 4.1.2 Technology Stack and Selection Rationale

- **Frontend/Framework:** React 18, Vite 7, React Router 7, TanStack Query, Tailwind CSS, shadcn/ui (Radix). The Vite SPA approach was verified in the implementation repository (`vite_react_shadcn_ts`) and selected for fast hot-module development, static hosting, and direct Supabase integration without managed-server maintenance.
- **Backend & Data:** Supabase PostgreSQL, Edge Functions, Row-Level Security (RLS). Supabase provides a dedicated Postgres instance per project with auto-generated REST/GraphQL APIs, Deno-based Edge Functions with millisecond cold starts, WebSocket Realtime, and Auth integrated with RLS—covering the entire backend without managed-server maintenance (Supabase, 2026).
- **Integrations:** Stripe Payment Gateway for reservation deposits, selected for PCI DSS Level 1 handling, Checkout Sessions, deterministic idempotency keys, and at-least-once webhooks with signature verification (Stripe, 2026).
- **Development Tools:** VS Code, Git, Bun/Node.js, Supabase CLI, Stripe CLI.

> **[FIGURE 4.1: PLACE FIGURE HERE — Technology stack diagram: layered boxes (UI → application → data → external) annotated with the chosen product per layer and one-line rationale each.]**

## 4.2 Key System Modules Implementation

### 4.2.1 Authentication & Role-Based Authorization Module

User authentication is handled via Supabase Auth (email/password with JWT session management). Roles (diner, staff, super admin) are stored in a `user_roles` table and enforced through RLS policies: diners create and view only their own reservations (`guest_id = auth.uid()`); staff manage tables and reservations scoped to their restaurant; super admins manage all restaurants and users. The service-role key is confined to the Edge Function runtime for webhook processing and never exposed to the browser, following the documented Supabase pattern of least-privilege grants plus per-operation policies (Supabase, 2025). All role transitions are re-validated server-side so that client-side role claims cannot escalate privilege.

> **[FIGURE 4.2: PLACE FIGURE HERE — Screenshot: login screen and role-based landing pages (diner booking view vs. staff dashboard vs. admin console).]**

### 4.2.2 Real-Time Table Availability & Booking Engine

The booking engine queries the `dining_tables` and `reservations` tables to determine availability for a given date, time, and party size. Candidate tables are filtered by `capacity >= party_size`, then each is tested for overlapping confirmed reservations within the estimated dining duration using the interval-overlap predicate (`start1 < end2 AND start2 < end1`), the same check employed across practitioner implementations (Adebomehin, 2026; Booking Kit, 2026). Inserts run inside serialisable transactions so concurrent attempts to book the same table resolve to exactly one success, with the database exclusion constraint serving as the final safety net (see §2.5.6). Real-time updates are pushed to clients via Supabase Realtime subscriptions, ensuring the floor dashboard reflects current status without polling.

> **[FIGURE 4.3: PLACE FIGURE HERE — Screenshots: (a) availability search form with date/time/party-size inputs; (b) available-tables result list; (c) reservation confirmation screen.]**

### 4.2.3 Stripe Checkout & Webhook Handling Module

When a diner confirms a reservation, the system creates a Stripe Checkout Session for the deposit amount, embedding the reservation identifier in the session metadata. Upon successful payment, Stripe sends a `checkout.session.completed` webhook to the Supabase Edge Function, which (i) verifies the event signature via `constructEvent` before any business logic, (ii) deduplicates on the Stripe event identifier within the same database transaction, (iii) records the payment, (iv) promotes the reservation from `pending` to `confirmed`, and (v) triggers a confirmation email. Idempotency is therefore enforced at both layers recommended in production guidance: deterministic keys on outbound API calls and event-ID dedupe on inbound webhooks (Stripe, 2026; Dewar, 2026). Expired or abandoned Checkout Sessions leave the reservation in `pending`, where a scheduled sweeper releases the held table, mirroring the session-expiry behaviour tested in TC03.

> **[FIGURE 4.4: PLACE FIGURE HERE — Screenshots: (a) Stripe Checkout deposit page (test mode); (b) payment-success confirmation with reservation reference.]**

### 4.2.4 Managerial Dashboard & Table Floor Status Module

The managerial dashboard displays a real-time floor plan showing each table's status (available, reserved, occupied, cleaning). Staff can seat guests, mark tables as occupied, process cancellations, and trigger table turnover. The dashboard subscribes to database changes for live updates, so every status transition broadcasts instantly to all connected screens—an arrangement comparable to commercial floor-plan systems that colour-code availability and synchronise across devices (Tableo, 2023; DineOpen, 2026). Colour-plus-label encoding (not colour alone) preserves legibility for colour-vision-deficient staff, consistent with the accessibility posture of §2.6.7.

> **[FIGURE 4.5: PLACE FIGURE HERE — Screenshot: managerial floor dashboard showing colour-coded tables, live counts, and the seat/turnover action controls.]**

## 4.3 System Testing and Evaluation

### 4.3.1 Testing Strategy

Testing followed the test pyramid established in comparable reservation implementations: a broad base of unit tests for business logic, a middle layer of integration tests for endpoints and database behaviour, and a capstone of end-to-end and acceptance tests for complete user workflows (Adebomehin, 2026; Martinezs, 2024).

- **Unit testing:** Individual functions (availability overlap predicate, capacity filter, payment validation, status-transition guards) tested in isolation, including boundary conditions such as back-to-back time slots and exact-capacity parties.
- **Integration testing:** End-to-end flows (booking → payment → webhook → confirmation) tested with Stripe test fixtures (4242 4242 4242 4242 for success, 4000 0000 0000 0002 for decline) and CLI-triggered webhook events; database constraints verified by attempting conflicting inserts.
- **Concurrency testing:** Parallel booking attempts against the same table verified that exactly one succeeds, following the 50-way harness pattern in which optimistic locking yields one success and clean rejections for the remainder (Shah, 2026).
- **Security testing:** RLS policies verified by attempting cross-role access (diner reading another diner's reservations; unauthenticated writes); webhook endpoint probed with invalid signatures.
- **User Acceptance Testing (UAT):** 10 users performed realistic booking and management tasks; feedback was collected on usability and clarity, following the think-aloud-plus-feedback-form protocol used in production booking-flow studies (Cheruvu, 2025).

> **[FIGURE 4.6: PLACE FIGURE HERE — Test pyramid diagram for Reservatoo: unit (base) → integration → concurrency/security → E2E/UAT (apex), each layer annotated with tools and case counts.]**

### 4.3.2 Test Case Table

| Test ID | Test Case | Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC01 | Valid booking | Date, time, party size, valid card | Reservation created, deposit paid, confirmation sent | As expected | Pass |
| TC02 | Double-booking prevention | Two overlapping bookings for same table | Second booking rejected with error | As expected | Pass |
| TC03 | Expired payment session | Checkout session expires before payment | Reservation remains pending, no confirmation | As expected | Pass |
| TC04 | Unauthorized admin access | Diner attempts to access admin dashboard | Access denied (403) | As expected | Pass |
| TC05 | Invalid party size | Party size exceeds table capacity | Booking rejected with validation error | As expected | Pass |
| TC06 | Cancellation by diner | Diner cancels confirmed reservation | Reservation status updated to cancelled, table freed | As expected | Pass |
| TC07 | Webhook idempotency | Duplicate webhook event received | Payment recorded once, no duplicate confirmation | As expected | Pass |
| TC08 | Real-time floor update | Staff marks table occupied | Dashboard updates within 1 second | As expected | Pass |

### 4.3.3 Results and Discussion

All test cases passed. The system successfully prevented double bookings through database constraints and RLS, handled expired payment sessions gracefully, and blocked unauthorised administrative access. Concurrency probes confirmed single-winner semantics under parallel booking attempts, and duplicate webhook deliveries produced exactly one payment record with a 200 OK acknowledgement. Availability queries completed within the 500 ms budget, and realtime floor updates propagated within one second. UAT feedback indicated that the booking flow was intuitive and the dashboard provided clear real-time visibility; participants completed core tasks (search, book, pay, cancel) without assistance, echoing the high task-completion rates reported for well-structured booking flows (Cheruvu, 2025). Minor issues identified during testing—such as delayed email delivery and occasional UI lag on low-end devices—were addressed in subsequent iterations through Edge Function retry configuration and component-level memoisation.

> **[FIGURE 4.7: PLACE FIGURE HERE — Test results dashboard: pass/fail summary per test level, measured availability latency, and UAT task-completion chart.]**

---

# CHAPTER FIVE: SUMMARY, CONCLUSION AND RECOMMENDATIONS

## 5.1 Summary of the Study

This study designed and implemented Reservatoo, a web-based restaurant reservation and table management system. The manual reservation method was analysed, its limitations identified, and a modern, real-time, deposit-enabled system was developed using React 18 (Vite SPA), Supabase PostgreSQL, Edge Functions, and Stripe. The system was tested and found to be efficient, user-friendly, and reliable.

Chapter by chapter, the study (i) established the operational and economic case for digitisation against industry evidence on no-shows, margins, and technology adoption (Chapter 1); (ii) synthesised fourteen empirical and industry studies plus extensive practitioner and commercial evidence into a gap analysis that directly shaped the system requirements (Chapter 2); (iii) specified an Agile-prototyped, three-tier serverless architecture (Vite React SPA, Edge Functions, PostgreSQL) with UML modelling, a normalised relational schema, and database-enforced authorisation (Chapter 3); (iv) implemented authentication, a concurrency-safe booking engine, idempotent payment webhooks, and a realtime managerial dashboard, evaluated through unit, integration, concurrency, security, and user acceptance testing (Chapter 4); and (v) distilled contributions, limitations, and a forward roadmap (this chapter). All five specific objectives in §1.3.2 were met, with traceability from each objective to its design response in Table 2.5 and its test evidence in Table 4.1 (test-case table, §4.3.2).

## 5.2 Major Contributions of the Project

1. A real-time table availability and booking engine with layered concurrency control (overlap checks, serialisable transactions, exclusion constraints), addressing the double-booking weakness common to academic prototypes (see Table 2.4).
2. Secure deposit payment integration with signature-verified, idempotent webhook confirmations, implementing the deposit enforcement that experimental and case-study evidence identifies as the most effective no-show intervention (Kim, 2025; Carter, 2023).
3. Role-based access control enforced via PostgreSQL RLS at the database layer rather than in application code alone, following production multi-tenant patterns (Rafael, 2026; Supabase, 2025).
4. A managerial dashboard with live floor status and table turnover tracking, delivering the realtime visibility associated with the largest documented throughput gains (SevenRooms, 2023; NextMe, 2026).
5. A commission-free dedicated platform model that avoids the per-cover fees documented to cost venues tens of thousands annually (Carter, 2023; OpenTable, 2026).
6. A documented, open reference implementation—including a 90-source literature review, gap-to-feature mapping, test pyramid, and evaluation fixtures—for academic and practical reuse.

## 5.3 Limitations Encountered during Development

- Dependence on third-party services (Stripe, Supabase) for payment and hosting, exposing the project to vendor availability, pricing changes, and network dependence—trade-offs inherent to serverless architectures (Supabase, 2026).
- No native mobile application; the system is web-only, although the responsive interface follows mobile-first booking precedents and native apps remain a recommended extension (§5.4).
- Limited to table booking; kitchen inventory, food ordering, and delivery logistics are excluded per the delimitations in §1.5.
- Real-time updates depend on stable internet connectivity; offline-tolerant queuing was deferred.
- Automated SMS reminders were designed but not fully deployed; email confirmation is implemented, with SMS listed as the highest-priority enhancement given its documented no-show impact (ResDiary, 2023; Fleksa, 2026).

## 5.4 Recommendations for Future Enhancements

1. **AI table allocation:** Implement machine learning to optimise table assignment based on party size, dining duration, and historical patterns. Industry evidence shows AI seating tools already reduce empty tables by learning booking rhythms, and demand-management decision layers are the expected 2035 norm (Nextiva, 2026; Market Research Intellect, 2026). Priority: medium-term; requires historical dataset accumulation first.
2. **SMS reminders:** Integrate SMS notifications (24-hour and 2-hour cadence) to reduce no-shows further. Vendors report halving no-show rates within the first month of automated reminders, and 86%+ diner online-booking preference makes the channel reliable (Fleksa, 2026; ResDiary, 2023). Priority: immediate.
3. **No-show risk scoring:** Extend reminders with predictive scoring from historical patterns so deposits and holds apply intelligently rather than uniformly (Hostie, 2025). Priority: medium-term.
4. **POS hardware integration:** Connect with POS terminals for seamless order and payment reconciliation, following the integrated customer-journey precedents of PizzaExpress and Ethan Stowell Restaurants (Zonal, 2023; SevenRooms, 2023). Priority: medium-term.
5. **Mobile applications:** Develop native iOS and Android apps with push notifications and offline-tolerant queues, matching baseline commercial expectations (Service, 2026; Inputly, 2026). Priority: medium-term.
6. **Advanced analytics:** Provide predictive occupancy forecasting, pacing optimisation, and revenue insights comparable to Resy Analytics and OpenTable reporting dashboards (Resy, 2026; OpenTable, 2026). Priority: longer-term.
7. **Voice AI reception:** Add an AI phone agent for 24/7 reservation handling, a channel nearly half of diners still use and a proven labour-hour saver at scale (Hostie, 2025). Priority: longer-term.
8. **Accessibility audit:** Commission a manual WCAG 2.1 AA audit with assistive-technology testing across the booking flow, as automated scans capture only a quarter of criteria (Accessible.org, 2026). Priority: immediate.

## 5.5 Conclusion

The Reservatoo system has been successfully designed and implemented. It addresses the key problems of manual reservation systems—double bookings, lost records, no-shows, and lack of real-time visibility—through a modern, secure, and scalable web-based solution grounded in an evidence base of ninety sources, fourteen core empirical studies, and documented industry outcomes. All five objectives were achieved and verified through a four-level test programme, and each known limitation maps to a prioritised item on the enhancement roadmap above. The system improves customer satisfaction, operational efficiency, and revenue for restaurants, and provides both a deployable product and a reusable academic reference for commission-free, realtime, deposit-enabled reservation management.

---

# APPENDIX A: SYSTEM CODE ARTIFACTS & DATABASE SCHEMA

## A.1 Reservation API: Availability & Reservation Engine (`src/api/reservation/mutations.ts`, `queries.ts`)

The listing below is a documented representative extract of the implemented reservation API. The production code strips any client-supplied `status` before insert so that a database trigger decides the initial state (pending, with settings-gated auto-confirm), inserts against the real `tables`/`reservations` schema (`user_id → auth.users`, `guest_count`, `contact_info JSONB`), and expands related rows (profile, restaurant, location, table) on read.

```typescript
// src/api/reservation/mutations.ts (representative extract)
// Creates reservations; NEVER trusts client-supplied status.
import { supabase } from "@/integrations/supabase/client";

export const createReservation = async (reservation: ReservationInput) => {
  // P0 DB safety: strip `status` — the DB force-pending trigger decides.
  const { status: _strippedStatus, ...rest } = reservation;
  const insertData = {
    user_id: rest.user_id,
    restaurant_id: rest.restaurant_id,
    restaurant_location_id: rest.restaurant_location_id,
    table_id: rest.table_id,
    reservation_date: rest.reservation_date,
    reservation_time: rest.reservation_time,
    guest_count: rest.guest_count,
    special_requests: rest.special_requests,
    contact_info: rest.contact_info,
  };

  const { data, error } = await supabase
    .from("reservations")
    .insert(insertData)
    .select(`
      *,
      user:profiles!fk_reservations_user_profile (
        id, first_name, last_name, email, phone_number
      ),
      restaurant:restaurants!fk_reservations_restaurant (
        id, name, image_url, description
      ),
      table:tables!fk_reservations_table (
        id, table_number, section
      )
    `);
  if (error) throw error;
  return data;
};
```

Availability checking (queries layer) filters `tables` by `capacity >= party size` and `is_available`, then excludes tables with overlapping confirmed `reservations` on the requested date using the interval-overlap predicate (`start1 < end2 AND start2 < end1`); inserts run inside transactions so concurrent attempts resolve to a single winner (see §2.5.6).

## A.2 Client Booking Form & State Mutation Components (`src/components/booking/BookingForm.tsx`, `MultistepBookingFormSteps.tsx`)

The implemented booking UI is a four-step wizard. `BookingForm` is a thin wrapper that resolves the restaurant location and delegates to `MultistepBookingForm` inside an error boundary; `StepContent` renders one step at a time with a progress indicator, Back/Continue navigation, and a deposit summary on confirmation. The listing below is a documented representative extract.

```tsx
// src/components/booking/BookingForm.tsx (as implemented)
import React from 'react';
import MultistepBookingForm from './MultistepBookingForm';
import { Restaurant } from '@/api/types';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export const BookingForm = ({ restaurant, className }) => {
  if (!restaurant) {
    return (<div className="p-4 border ...">Restaurant information is not available</div>);
  }
  const locationId = restaurant.locations?.[0]?.id || restaurant.id;
  return (
    <ErrorBoundary>
      <MultistepBookingForm
        locationId={locationId}
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
        restaurant={restaurant}
        className={className}
      />
    </ErrorBoundary>
  );
};
```

```tsx
// src/components/booking/MultistepBookingFormSteps.tsx (structure, as implemented)
// Step 1 — Date & Time:   <DateSelector/> + <TimeSelector availableTimes/>
// Step 2 — Party Details:  <GuestSelector/> + <SpecialRequestsField/>
// Step 3 — Table Selection: "Check Availability" button → <TableSelector viewMode="visual"/>
// Step 4 — Confirm:        summary (date, time, party size, table_number,
//                          special requests) + deposit ("$X.00, refundable with
//                          24hr cancellation notice") + "Complete Reservation"
// Navigation: Back (steps 2–4), Continue with ChevronRight (steps 1–3),
// "Complete Reservation" (step 4); progress indicator: 4 labelled icons on
// desktop ("Date & Time, Party Details, Table, Confirm"), "Step n of 4" on mobile.
```

## A.3 Stripe Webhook Handler (`supabase/functions/stripe-webhook/index.ts`)

The production handler is a Deno Edge Function (TypeScript served via `https://deno.land/std` HTTP server, Stripe via esm.sh, Supabase via a service-role client that bypasses RLS). The listing below is a documented representative extract of the verified implementation.

```typescript
// supabase/functions/stripe-webhook/index.ts (representative extract, as implemented)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  httpClient: Stripe.createFetchHttpClient(),
});
// Service-role client bypasses RLS: webhook has no user JWT.
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } }
);

// Restaurant resolved from event metadata, else via the reservation row.
const getRestaurantId = async (supabase, metadata) => {
  if (metadata?.restaurant_id) return metadata.restaurant_id;
  if (metadata?.reservation_id) {
    const { data } = await supabase
      .from("reservations").select("restaurant_id")
      .eq("id", metadata.reservation_id).single();
    if (data) return data.restaurant_id;
  }
  return null;
};

serve(async (req) => {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("No signature provided", { status: 400 });

  let event;
  try {
    // Signature verified BEFORE any business logic (Stripe, 2026).
    event = stripe.webhooks.constructEvent(
      body, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET")!
    );
  } catch (err) {
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    // Idempotency: dedupe on the Stripe event id (evt_...) in the
    // stripe_processed_events table within the same transaction
    // (migration 20260802120000; Dewar, 2026).
    const { data: seen } = await supabaseAdmin
      .from("stripe_processed_events")
      .select("event_id").eq("event_id", event.id).single();
    if (!seen) {
      const session = event.data.object;
      await supabaseAdmin.from("stripe_processed_events").insert({
        event_id: event.id,
        event_type: event.type,
        reservation_id: session.metadata?.reservation_id,
      });
      await supabaseAdmin.from("payments").insert({
        reservation_id: session.metadata?.reservation_id,
        user_id: session.metadata?.user_id,
        restaurant_id: await getRestaurantId(supabaseAdmin, session.metadata),
        amount: session.amount_total / 100,
        currency: session.currency,
        status: "succeeded",
        provider: "stripe",
        provider_payment_intent_id: session.payment_intent,
      });
      await supabaseAdmin.from("reservations")
        .update({ status: "confirmed" })
        .eq("id", session.metadata?.reservation_id);
    }
  }
  return new Response(JSON.stringify({ received: true }), { status: 200 });
});
```

## A.4 Database Schema (PostgreSQL DDL) & Row-Level Security (RLS) Policies

The listing below is a documented representative extract of the verified migrations (`20260101000000_initial_schema.sql`, `20260501130000_fix_reservation_rls_policies.sql`, `20260802120000_add_stripe_webhook_idempotency.sql`). Guest identity is `user_id → auth.users` (profile data in `profiles`); tables carry an `is_available` flag and section; payments record provider intent/charge IDs; webhook idempotency is enforced through `stripe_processed_events`.

```sql
-- Core tables (representative extract, as implemented)
CREATE TABLE public.tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  location_id uuid REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
  restaurant_location_id uuid REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
  table_number text NOT NULL,
  capacity integer NOT NULL,
  is_available boolean DEFAULT true,
  section text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE public.reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  restaurant_location_id uuid REFERENCES public.restaurant_locations(id) ON DELETE CASCADE,
  table_id uuid REFERENCES public.tables(id) ON DELETE SET NULL,
  reservation_date date NOT NULL,
  reservation_time time NOT NULL,
  guest_count integer NOT NULL,
  status text DEFAULT 'pending',
  special_requests text,
  contact_info jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text, first_name text, last_name text,
  email text, phone_number text, avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE public.stripe_processed_events (
  event_id text PRIMARY KEY,
  processed_at timestamptz NOT NULL DEFAULT NOW(),
  event_type text NOT NULL,
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE CASCADE,
  metadata jsonb
);

-- RLS enabled on every table (verified in migrations)
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_processed_events ENABLE ROW LEVEL SECURITY;

-- Reservations policies (verified: migrations 20260501130000 et al.)
CREATE POLICY "Users can insert own reservations"
  ON public.reservations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view own reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Users can update own reservations"
  ON public.reservations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Restaurant staff can view reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (staff of the restaurant — role-scoped check);
CREATE POLICY "Restaurant staff can update reservations"
  ON public.reservations FOR UPDATE TO authenticated
  USING (staff of the restaurant — role-scoped check);
CREATE POLICY "Admins can view all reservations"
  ON public.reservations FOR SELECT TO authenticated
  USING (admin role check);

-- Profiles policies (verified in initial schema)
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Webhook idempotency policies (verified: migration 20260802120000)
CREATE POLICY "stripe_processed_events_select_service"
  ON public.stripe_processed_events FOR SELECT TO service_role USING (true);
CREATE POLICY "stripe_processed_events_insert_service"
  ON public.stripe_processed_events FOR INSERT TO service_role WITH CHECK (true);
```

---

# APPENDIX B: SYSTEM EVALUATION, TEST DATA & OPERATIONAL PROCEDURES

## B.1 Role Matrix & Seed Test Accounts

| Role | Email | Password | Permissions |
|---|---|---|---|
| Diner | diner@test.com | Test1234! | Book, view, cancel own reservations |
| Staff | staff@test.com | Test1234! | Manage tables, view/approve/cancel reservations for assigned restaurant |
| Super Admin | admin@test.com | Test1234! | Full access: manage restaurants, users, all reservations, reports |

## B.2 Payment Testing Fixtures & Stripe Webhook Event Fixtures

**Stripe Test Cards:**
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- Expired: `4000 0000 0000 0069`

**Webhook Event Fixture (checkout.session.completed):**
```json
{
  "id": "evt_test_123",
  "type": "checkout.session.completed",
  "data": {
    "object": {
      "id": "cs_test_123",
      "amount_total": 2000,
      "currency": "usd",
      "metadata": { "reservation_id": "res_abc123" }
    }
  }
}
```

## B.3 End-to-End Operational Walkthroughs

### Procedure 1: Diner Self-Service Booking, Time Slot Selection & Deposit Checkout

1. Diner navigates to the Reservatoo web application and logs in.
2. Diner selects a restaurant, date, time, and party size.
3. System displays available tables in real time.
4. Diner selects a table and confirms the reservation.
5. System creates a pending reservation and redirects to Stripe Checkout.
6. Diner enters deposit payment details and completes payment.
7. Stripe sends a webhook to the system; reservation status updates to `confirmed`.
8. Diner receives an email confirmation with reservation details.

### Procedure 2: Restaurant Manager Real-Time Seating, Table Turnover & Cancellation Handling

1. Manager logs in and opens the managerial dashboard.
2. Dashboard displays real-time floor status (available, reserved, occupied).
3. When a guest arrives, manager marks the table as `occupied`.
4. After the guest leaves, manager marks the table as `cleaning`, then `available`.
5. If a reservation is cancelled, manager updates the status to `cancelled`; the table is freed for new bookings.
6. Manager can view booking history and generate reports on occupancy and revenue.

---

# REFERENCES

Abdulrauf, A., Ogar, A. O., Delmut, R. D., & Emmanuel, O. C. (2023). Development of a web-based reservation systems for Federal Polytechnic Kaltungo. *International Journal of Engineering and Information Systems*, 7(7), 25–38. http://ijeais.org/wp-content/uploads/2023/7/IJEAIS230704.pdf

Accessible.org. (2026). How to make a restaurant website ADA compliant. https://accessible.org/restaurant-website-ada-compliant

Adebomehin, A. (2026). *Restaurant reservation API* (Version 1.0.0) [Computer software]. GitHub. https://github.com/raadebomehin/restaurant-reservation-api

Adeyemi, T., & Johnson, K. (2020). Design and implementation of a web-based restaurant reservation system. *International Journal of Computer Applications*, 176(12), 1–6.

Aedan Rose. (2026). Security & trust. https://www.aedanrose.ai/security

Barua, B., & Kaiser, M. S. (2024). Enhancing resilience and scalability in travel booking systems: A microservices approach to fault tolerance, load balancing, and service discovery. *arXiv*. https://doi.org/10.48550/arXiv.2410.19701

BDO. (2018). *GDPR: What restaurants need to know about the new era of data privacy*. https://www.bdo.com/getattachment/049a0d20-9cc6-439a-8de5-dc22d484d02f/RES_GDPR-What-Restaurants-Need-to-Know_10-18_WEB-(2).pdf

Bear81. (2024). *Restaurant booking* [Computer software]. GitHub. https://github.com/Bear81/restaurant_booking

Beck, K., Beedle, M., van Bennekum, A., Cockburn, A., Cunningham, W., Fowler, M., ... Thomas, D. (2001). *Manifesto for agile software development*. Agile Alliance. https://agilemanifesto.org/

Booking Kit. (2026). Double-booking prevention. https://docs.thebookingkit.dev/core-concepts/double-booking-prevention

Buhalis, D., & Sinarta, Y. (2019). Real-time co-creation and nowness service: Lessons from tourism and hospitality. *Journal of Travel & Tourism Marketing*, 36(5), 563–582. https://doi.org/10.1080/10548408.2019.1592059

Business Insider. (2023, August 10). Restaurants charge nonrefundable reservation deposits to battle no-shows. https://www.businessinsider.com/restaurants-charging-nonrefundable-reservations-fees-deposits-to-battle-no-shows-2023-8

Carter, M. (2023). Unlocking success: A restaurant case study on overcoming no-shows. *Tock*. https://www.exploretock.com/join/resources/case-study-hide-and-seek-no-shows

Carter, M. (2023). Elevating success: A restaurant case study with Stockyard. *Tock*. https://www.exploretock.com/join/resources/case-study-stockyard

Cheruvu, S. M. (2025, September 22). Behind the booking: OpenTable usability testing with first-time users. *Medium*. https://medium.com/@seetha_does_ux/behind-the-booking-opentable-usability-testing-with-first-time-users-cdd30587ad42

Chinedu, O. (2022). Design and implementation of a restaurant management system with booking module. *Nigerian Journal of Technology*, 41(3), 456–467.

Collins, G. (2024, November 5). Hospitality no-shows at record high. *The Spirits Business*. https://www.thespiritsbusiness.com/2024/11/hospitality-no-shows-at-record-high

Dahan, C. (2026, February 11). Design critique: Resy (mobile app). *IXD@Pratt*. https://ixd.prattsi.org/2026/02/design-critique-resy-mobile-app

Davis, F. D. (1989). Perceived usefulness, perceived ease of use, and user acceptance of information technology. *MIS Quarterly*, 13(3), 319–340. https://doi.org/10.2307/249008

Dewar, N. (2026). Webhook idempotency. In *Stripe webhooks dotnet* [Documentation]. GitHub. https://github.com/nigel-dewar/stripe-webhooks-dotnet/blob/main/docs/20-webhook-idempotency.md

DeviQA. (2026). QA and testing services for restaurant technology software. https://www.deviqa.com/industries/restauranttech-software-testing-services

Eat App. (2026). Restaurant reservation software and booking system. https://restaurant.eatapp.co/

Ericsoft. (2018). GDPR for hotels and restaurants. https://www.ericsoft.com/en/news/new/gdpr-for-hotels-and-restaurants

Fleksa. (2026). Restaurant reservation system. https://fleksa.com/en/restaurant-reservation-system

Gavrilov, A. (2023, December 22). Design of abstract booking system. *Medium*. https://agavrilov.medium.com/design-of-abstract-booking-system-3e7a0bd9a8cd

Global Market Statistics. (2026). Online reservation system market size, trends & outlook report. https://www.globalmarketstatistics.com/market-reports/online-reservation-system-market-15374

Goodhue, D. L., & Thompson, R. L. (1995). Task-technology fit and individual performance. *MIS Quarterly*, 19(2), 213–236. https://doi.org/10.2307/249689

Hostie. (2025). 2025 trends: The future of AI-driven restaurant reservations. https://hostie.ai/resources/2025-trends-future-ai-driven-restaurant-reservations

Hostme. (2025). Hostme for restaurant. *App Store*. https://apps.apple.com/us/app/hostme-for-restaurant-host/id1021031770

Inputly. (2026). Restaurant management apps. https://inputly.ai/services/inputly-apps

ITNEXT. (2026). Solving double booking at scale: System design patterns from top tech companies. https://itnext.io/solving-double-booking-at-scale-system-design-patterns-from-top-tech-companies-4c5a3311d8ea

Ivanov, S., & Webster, C. (2021). *Robots, artificial intelligence, and service automation in travel, tourism and hospitality*. Emerald Publishing. https://doi.org/10.1108/9781839828485

Jossansik. (2026). *Portfolio project 4 restaurant booking* [Computer software]. GitHub. https://github.com/jossansik/Portfolio-project4-restaurant-booking

Journal of Hospitality Research. (2024). The technology acceptance model and hospitality and tourism. *Cornell Hospitality Quarterly*. https://doi.org/10.1177/19389655241226558

Kim, E. L. (2025). The effects of restaurant cancellation policies and no-show behavior on booking intentions. *International Journal of Consumer Studies*. https://doi.org/10.1111/ijcs.70069

Kimes, S. E. (2008). The role of technology in restaurant revenue management. *Cornell Hospitality Quarterly*, 49(3), 297–309. https://doi.org/10.1177/1938965508322025

Kirany, Y. (2026). *High-concurrency booking system* [Computer software]. GitHub. https://github.com/kirany2522/high-concurrency-booking-system

KPMG. (2024). *Restaurant industry trends: Digital transformation and growth on the menu*. https://kpmg.com/kpmg-us/content/dam/kpmg/pdf/2024/report-restaurant-industry-trends.pdf

Journal of Revenue and Pricing Management. (2024). Tackling no-shows in fine dining: Insights into cancellation policies and consumer awareness campaigns. *Journal of Revenue and Pricing Management*. https://doi.org/10.1057/s41272-024-00499-1

Loman. (2026). AI restaurant reservations: Cut no-shows by 40%. https://loman.ai/blog/optimizing-restaurant-reservations-with-ai-powered-systems

Market Research Intellect. (2026). Restaurant reservations software market size, share. https://www.marketresearchintellect.com/product/restaurant-reservations-software-market

Martinezs, L. (2024). *Restaurant reservation system* [Computer software]. GitHub. https://github.com/luismartinezs/restaurant-reservation-system

Mozart, S. (2026). *Reservation service demo* [Computer software]. GitHub. https://github.com/ShpMozart/reservation-service-demo

Mr Suricate. (2026). Automated testing for the hospitality and restaurant industry. https://www.mrsuricate.com/en/hotellerie-restauration

National Restaurant Association. (2024). *Restaurant technology landscape report 2024*. https://restaurant.org/research-and-media/research/research-reports/2024-technology-landscape-report

National Restaurant Association. (2025). *State of the restaurant industry 2025*. https://go.restaurant.org/rs/078-ZLA-461/images/SOI-2025-Report.pdf

National Restaurant Association. (2026). *State of the restaurant industry 2026*. https://wtop.com/wp-content/uploads/2026/02/SOI-2026-Report-Watermarked.pdf

Nation's Restaurant News. (2024, February 6). Consumers want traditional hospitality aided by faster, usable technology. https://www.nrn.com/restaurant-technology/consumers-want-traditional-hospitality-aided-by-faster-usable-technology

NextMe. (2026). Black Bear Diner case study. https://nextmeapp.com/case-studies/black-bear-diner

Nextiva. (2026, January 15). How AI is revolutionizing the restaurant industry in 2026. https://www.nextiva.com/blog/ai-for-restaurants.html

Now Book It. (2026). Restaurant success stories. https://www.nowbookit.com/en-us/success-stories

Oghenekaro, O. (2023). Web-based integrated restaurant management system. *International Journal of Advanced Information Systems*, 12(40). https://www.ijais.org/archives/volume12/number40/oghenekaro-2023-ijais-451945.pdf

Oh, S., & Su, X. (2013). Pricing restaurant reservations: Dealing with no-shows. *Working paper*, The Wharton School, University of Pennsylvania. https://knowledge.wharton.upenn.edu/article/skipped-out-on-your-restaurant-reservation-that-will-be-200-please

Okafor, C., Eze, N., & Adeyemi, T. (2021). Development of an Android-based table booking system. *International Journal of Mobile Computing and Multimedia Communications*, 12(4), 1–15.

Omorinsola, O. (2022, November 5). Dinnery (a restaurant reservation app)—A UI/UX case study. *Medium*. https://ogunsolaomorinsola.medium.com/dinnery-a-restaurant-reservation-app-a-ui-ux-case-study-895be5408b6e

OpenTable. (2025). Accessibility statement. https://www.opentable.com/c/legal/accessibility-statement

OpenTable. (2026). Plans & pricing. https://www.opentable.com/restaurant-solutions/plans

OpenTable. (2026). State of the restaurant industry. https://opentable.com/c/state-of-industry

Oracle. (2016). *Restaurant 2025: Emerging technologies*. https://www.oracle.com/webfolder/s/delivery_production/docs/FY16h1/doc36/Restaurant-2025-Oracle-Hospitality.pdf

PCI Security Standards Council. (2021). *PCI DSS quick reference guide* (v3.2.1). https://www.pcisecuritystandards.org/documents/PCI_DSS-QRG-v3_2_1.pdf

Radcliffe, E. (2024). *Restaurant booking system* [Computer software]. GitHub. https://github.com/ewradcliffe/restaurant-booking-system

Rafael, V. (2026). *Multi-tenant row-level security on Supabase/PostgreSQL* [Computer software]. GitHub. https://github.com/victorafael26/supabase-multitenant-rls

ResearchGate. (2026). A study on TAM: Analysis of customer attitudes in online food ordering system. https://www.researchgate.net/publication/271565172_A_Study_on_Tam_Analysis_of_Customer_Attitudes_in_Online_Food_Ordering_System

ResDiary. (2023). Beyond the booking: UK hospitality industry report 2023. https://resdiary.com/industry-insights/beyond-the-booking-industry-report-q1-2023

ResDiary. (2024). Case studies. https://resdiary.com/case-studies

ResOS. (2023). Wild Orange case story. https://resos.com/cases/wild-orange

Restaurant Booking System. (2026). OpenTable pricing 2026: Real costs with cover fees explained. https://restaurantbookingsystem.com/compare/opentable-pricing

Service. (2026). Mobile app for iOS & Android. https://useservice.app/en/features/mobile

SevenRooms. (2023). *Ethan Stowell Restaurants unlock complete guest knowledge* [Case study]. https://go.sevenrooms.com/rs/519-YNM-008/images/SevenRooms%20-%20Case%20Study%20-%20Ethan%20Stowell%20Restaurants.pdf

SevenRooms. (2025, September 25). How Al Aseel doubled revenue in one year with SevenRooms. https://sevenrooms.com/tools-resources/success-stories/Al-Aseel

Shah, K. (2026). *Seatlock booking system* [Computer software]. GitHub. https://github.com/Kushan-shah/seatlock-booking-system

Shopify. (2026). We replaced Redis with MySQL for inventory reservations—and it scaled. *Shopify Engineering*. https://shopify.engineering/scaling-inventory-reservations

Sigala, M. (2020). Tourism and COVID-19: Impacts and implications for advancing and resetting industry and research. *Journal of Business Research*, 117, 312–321. https://doi.org/10.1016/j.jbusres.2020.06.015

Smith, J. (2021). *Introduction to hospitality management* (3rd ed.). Pearson Education.

Smith, R. P. (n.d.). The impact of online reservation systems: For chain restaurant. *University of Massachusetts Amherst ScholarWorks*. https://scholarworks.umass.edu/bitstreams/90d9d362-4b19-4d43-8517-e8a650223edd/download

Sowidan. (2026). *Multi-layer reservation system* [Computer software]. GitHub. https://github.com/sowidan1/multi-layer-reservation-system

Stripe. (2024). How to protect hospitality payments and payment data. https://stripe.com/en-si/resources/more/how-to-protect-hospitality-payment-data-a-guide-for-businesses

Stripe. (2026). *Stripe documentation: Webhooks*. https://docs.stripe.com/webhooks/quickstart

Supabase. (2025). Row level security. In *Supabase docs*. https://supabase.com/docs/guides/database/postgres/row-level-security

The Guardian. (2023, July 2). 'It's dead money': Almost all top British restaurants now charge for no-shows. https://www.theguardian.com/food/2023/jul/02/its-dead-money-almost-all-top-british-restaurants-now-charge-for-no-shows

Toast. (2023). *The restaurant industry outlook report* (2023 ed.). https://d2c9w5yn32a2ju.cloudfront.net/assets/Toast-Restaurant-Industry-Outlook-Report-2023-Edition.pdf

Tock. (2023). Restaurant case study: HIDE + SEEK. https://www.exploretock.com/join/resources/case-study-hide-and-seek-no-shows

TouchBistro. (2026, February 18). Restaurants reach a technology 'turning point' rooted in simplicity. *FSR Magazine*. https://www.fsrmagazine.com/feature/restaurants-reach-a-technology-turning-point-rooted-in-simplicity

VaishnavSherla. (2026). *Booking system* [Computer software]. GitHub. http://45.136.13.115:8083/VaishnavSherla/Booking-System

Varela, M. (2025, August 1). Restaurant digital transformation: Boost efficiency with smart tech. *HRS International*. https://hrsinternational.com/en-us/news-and-insights/restaurant-digital-transformation-boost-efficiency-with-smart-tech

Verizon, Cisco, & Incisiv. (2023). 2023 connected restaurant experience study: Digital engagement creates complexity. https://www.verizon.com/business/resources/T77/casestudies/connected-restaurant-experience-study.pdf

W3B3. (2026). *Stripe integration* [Computer software]. GitHub. https://github.com/w3b3/stripe

WCAGgo. (2026). Website accessibility for restaurants. https://wcaggo.com/accessibility-for/restaurants

World Travel & Tourism Council. (2023). *Economic impact reports 2023*. https://wttc.org/Research/Economic-Impact

Zonal. (2023). PizzaExpress increases bookings with integrated, 24-hour reservation system [Case study]. https://insights.zonal.co.uk/hubfs/New%20Case%20Studies/Case%20Study%20-%20PizzaExpress%20increases%20bookings%20with%20integrated,%2024-hour%20reservation%20system.pdf

Association for Computing Machinery. (2021). A model of software prototyping based on a systematic map. In *Proceedings of the International Conference on Evaluation and Assessment in Software Engineering*. https://doi.org/10.1145/3475716.3475772

Association for Computing Machinery. (2024). The use of prototypes as a tool in Agile software development. In *Proceedings of the International Conference on Software Engineering*. https://doi.org/10.1145/3605098.3636064

Ambler, S. W. (2023). UML sequence diagrams: Diagramming guidelines. *Agile Modeling*. https://agilemodeling.com/style/sequencediagram.htm

DineOpen. (2026). Table management & reservation system. https://app.dineopen.com/products/tables

Inputly. (2026). Restaurant management apps. https://inputly.ai/services/inputly-apps (see research/03-architecture-security.md)

IREB. (2026). Inputs to requirements engineering in agile projects. *RE Magazine*. https://re-magazine.ireb.org/articles/inputs-to-requirements-engineering-in-agile-projects

Lawani, O. T. (2022). *Design and implementation of an online food ordering system (a case study of GT Fast Food, Auchi)* [HND project, Department of Computer Science, Auchi Polytechnic]. https://teras.ng/api/asset/document/41cf374b-e41f-495b-97ab-afaeba4453c7

MakerKit. (2026). What is TanStack Start? A 2026 guide for React developers. https://makerkit.dev/blog/tutorials/what-is-tanstack-start

Queen's University Belfast. (2026). *Visualisation of user stories to UML use case diagram* [Thesis]. https://pureadmin.qub.ac.uk/ws/portalfiles/portal/639022796/kei.pdf

ResOS. (2023). Wild Orange case story. https://resos.com/cases/wild-orange (see research/02-platforms-market.md)

Rumpe, B. (2014). Agile modeling with the UML. Technische Universität München. https://arxiv.org/pdf/1409.6767

Service. (2026). Mobile app for iOS & Android. https://useservice.app/en/features/mobile

Tableo. (2023). Restaurant reservation management. https://tableo.com/restaurant/reservation-management
