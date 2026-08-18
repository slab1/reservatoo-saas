{/* Legal review pending: Terms of Service v2026-08-18 — reviewed pre-go-live by counsel */}
import { SEO } from "@/components/seo/SEO";

export default function TermsOfService() {
  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Terms of Service — Reservatoo"
        description="The terms governing your use of Reservatoo: accounts, reservations, reviews, plans and payments, the developer API, acceptable use, liability and contact details."
        canonical="/terms-of-service"
      />
      <main className="flex-grow">
        <section className="bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-6">
                Terms of Service
              </h1>
              <p className="text-lg text-muted-foreground">
                Last updated: August 18, 2026
              </p>
            </div>

            <div className="max-w-4xl mx-auto prose prose-lg">
              <p>
                Welcome to Reservatoo. These Terms of Service ("Terms") govern your use of the Reservatoo website, application, and developer API (together, the "Service"), operated by the company behind Reservatoo ("we", "us", "our"). By creating an account or using the Service, you agree to these Terms. If you do not agree, please do not use the Service.
              </p>

              <h2>1. Acceptance of Terms</h2>
              <p>
                By accessing or using the Service — as a diner, a restaurant owner or staff member, or a developer — you confirm that you are at least 18 years old and that you agree to be bound by these Terms and by our Privacy Policy and Cookie Policy, which are incorporated by reference.
              </p>

              <h2>2. The Service</h2>
              <p>
                Reservatoo is a dining platform that connects diners with restaurants. The Service includes:
              </p>
              <ul>
                <li>Discovering restaurants, making reservations, and requesting special events.</li>
                <li>Restaurant management tools for owners and staff: bookings, menus, tables, payments, reviews, and performance analytics.</li>
                <li>A developer API that lets authorized restaurant owners integrate their systems with Reservatoo.</li>
              </ul>
              <p>
                We may add, change, or remove features over time, and we do not guarantee that every feature is available in every region.
              </p>

              <h2>3. Accounts</h2>
              <ul>
                <li>You must provide accurate, current and complete information when you register, and keep it up to date.</li>
                <li>You are responsible for safeguarding your password and for all activity under your account. Notify us immediately if you suspect unauthorized use.</li>
                <li>Each person should have their own account. Sharing credentials or creating accounts for others is not permitted.</li>
                <li>We may suspend or close accounts that violate these Terms, that appear fraudulent or abusive, or where required by law, with or without notice where permitted.</li>
              </ul>

              <h2>4. Acceptable Use</h2>
              <p>You agree not to use the Service to:</p>
              <ul>
                <li>Violate any applicable law or regulation.</li>
                <li>Post false, misleading, defamatory, or fake reviews — including reviews of restaurants you have never visited, or reviews posted on behalf of a restaurant.</li>
                <li>Harass, threaten, or discriminate against other users, restaurants, or their staff.</li>
                <li>Scrape, crawl, or otherwise systematically collect data from the Service without our permission (the developer API is the supported way to access data programmatically).</li>
                <li>Interfere with or disrupt the Service, upload malicious code, or attempt to access systems you are not authorized to use.</li>
                <li>Use the Service to store or transmit unlawful content.</li>
              </ul>

              <h2>5. Reservations and Cancellations</h2>
              <p>
                When you make a reservation through the Service, you are making a commitment to that restaurant. Please arrive on time and honor your booking.
              </p>
              <ul>
                <li>You can cancel or modify a reservation through the Service, subject to each restaurant's cancellation and deposit policies.</li>
                <li>Restaurants may require a deposit to confirm a reservation, which is processed as described in Sections 6 and 7.</li>
                <li>Restaurants may decline, cancel, or impose reasonable policies (for example, for repeated no-shows) as set out in their own terms; repeated no-shows may also result in restrictions on your Reservatoo account.</li>
              </ul>

              <h2>6. Reviews and User Content</h2>
              <ul>
                <li>Reviews, ratings, replies, and any other content you post (together, "User Content") are <strong>public</strong>: they can be read by anyone, with your profile display name, and may also appear in public listings.</li>
                <li>You grant us a non-exclusive, worldwide, royalty-free license to display, store, and use your User Content to operate and promote the Service.</li>
                <li>You are responsible for your User Content and confirm it does not infringe anyone's rights or violate these Terms.</li>
                <li>Restaurant owners may reply publicly to reviews of their restaurant. We may moderate, edit, or remove User Content that violates these Terms, and we can suspend review functionality for accounts that abuse it.</li>
              </ul>

              <h2>7. Plans, Payments and Refunds</h2>
              <ul>
                <li>Reservatoo offers diner features free of charge. Restaurant management is available on a Free plan and a paid Professional plan.</li>
                <li>Professional plan subscriptions are billed through our payment processor (Stripe) and renew on the terms shown at checkout unless cancelled before renewal.</li>
                <li>Reservation deposits and special-event payments are charged to your card via Stripe and are subject to each restaurant's deposit and refund policy. Where a restaurant's policy provides for a refund and the restaurant approves it, refunds are processed through the same payment provider.</li>
                <li>Prices, plan features, and billing cycles may change; we will give you reasonable notice of changes that affect your subscription.</li>
              </ul>

              <h2>8. Developer API</h2>
              <ul>
                <li>The developer API is available to restaurant owners and managers on eligible plans, subject to the <code>api_access</code> feature being active on your account.</li>
                <li>API keys are issued through your account and are secret. We store only a hashed version of each key — we cannot recover a lost key, and you must generate a new one if it is lost or compromised.</li>
                <li>Keys may be limited by scope (which resources they can access), monthly quota, and expiry. We may rate-limit API requests to protect the Service.</li>
                <li>You may use the API only to integrate your own restaurant operations. You may not resell, redistribute, or provide API access to third parties.</li>
                <li>We may revoke keys or API access for misuse, breach of these Terms, or non-payment, with notice where practicable.</li>
              </ul>

              <h2>9. Intellectual Property</h2>
              <p>
                The Service itself — its software, design, branding, and content — is owned by us or our licensors and is protected by copyright, trademark, and other laws. Except for User Content you post, nothing in these Terms grants you rights to our intellectual property.
              </p>

              <h2>10. Disclaimers and Limitation of Liability</h2>
              <p>
                The Service is provided "as is" and "as available", without warranties of any kind, express or implied. We do not guarantee that restaurant information (including availability, prices, and policies) is always accurate or that the Service will be uninterrupted or error-free.
              </p>
              <p>
                To the maximum extent permitted by law, we are not liable for indirect, incidental, special, consequential, or punitive damages, including lost profits, data, or goodwill, arising out of your use of — or inability to use — the Service. Our total liability to you for any claim arising from the Service is limited to the greater of the amount you paid us in the twelve months before the claim, or one hundred US dollars (or equivalent). Nothing in these Terms excludes liability that cannot be excluded under applicable law.
              </p>

              <h2>11. Termination and Account Deletion</h2>
              <p>
                You can stop using the Service at any time and delete your account from your profile. We may suspend or terminate your access for breach of these Terms, fraud, abuse, or where required by law. On termination, your access ends and we will delete or de-identify your personal data in line with our Privacy Policy; provisions of these Terms that by their nature survive termination (such as Sections 6, 9, 10 and 13) will continue to apply.
              </p>

              <h2>12. Changes to These Terms</h2>
              <p>
                We may update these Terms from time to time. Material changes will be posted on this page with an updated "Last updated" date, and we will give at least 30 days' notice where reasonably possible. Continued use of the Service after changes take effect means you accept the updated Terms.
              </p>

              <h2>13. Governing Law and Disputes</h2>
              {/* NOTE FOR COUNSEL: Reservatoo has not yet registered a legal entity in a specific jurisdiction.
                  Replace the placeholder below (or add a governing-law clause) with the law of the
                  jurisdiction where the operating entity is established before go-live. */}
              <p>
                These Terms are governed by the laws of the jurisdiction where we are established, without regard to conflict-of-law principles. We will first try to resolve any dispute informally; where that fails, disputes will be resolved in the courts of that jurisdiction. Nothing in this clause limits any rights you have under consumer-protection or data-protection law in your own jurisdiction.
              </p>

              <h2>14. Contact Us</h2>
              <p>
                Questions about these Terms: email us at legal@reservatoo.com.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}