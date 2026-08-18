{/* Legal review pending: Privacy Policy v2026-08-18 — reviewed pre-go-live by counsel */}
import { SEO } from "@/components/seo/SEO";

export default function PrivacyPolicy() {
  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Privacy Policy — Reservatoo"
        description="How Reservatoo collects, uses, shares and protects your personal data: reservations, reviews, contact messages, payments, and your privacy rights under GDPR, NDPR, CCPA and similar laws."
        canonical="/privacy-policy"
      />
      <main className="flex-grow">
        <section className="bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-6">
                Privacy Policy
              </h1>
              <p className="text-lg text-muted-foreground">
                Last updated: August 18, 2026
              </p>
            </div>

            <div className="max-w-4xl mx-auto prose prose-lg">
              <p>
                Reservatoo is a dining platform that connects diners with restaurants. This Privacy Policy explains what personal data we collect, why we collect it, who we share it with, and the rights you have over your data. It applies to everyone who uses Reservatoo — diners, restaurant owners and staff, and developers using our API — wherever you are in the world.
              </p>
              <p>
                We anchor this policy on the principles of the EU General Data Protection Regulation (GDPR). Depending on where you live, you may also have rights under the Nigeria Data Protection Act 2023 (NDPR), the California Consumer Privacy Act (CCPA), or similar local laws. Where this policy says "we", "us" or "our", it means the operator of Reservatoo.
              </p>

              <h2>1. Information We Collect</h2>

              <h3>1.1. Account information</h3>
              <p>
                When you create an account we collect your name (and optionally first and last name separately), email address, phone number, password (stored securely by our authentication provider), and any profile details you add such as an avatar photo, address and preferences. You may also be affiliated with restaurants you own or work for.
              </p>

              <h3>1.2. Booking and reservation information</h3>
              <p>
                When you make a reservation or request a special event, we collect your name, email address, phone number, party size, date and time, and any special requests or messages you include.
              </p>

              <h3>1.3. Contact messages</h3>
              <p>
                When you use a restaurant's contact form, we collect your name, email address, phone number and the body of your message so the restaurant can respond to you.
              </p>

              <h3>1.4. Reviews and other content you post</h3>
              <p>
                When you write a review, rate a restaurant, or like a review, we store that content together with your profile display name. See Section 3 for what happens to this information.
              </p>

              <h3>1.5. Payment information</h3>
              <p>
                When you pay for a reservation deposit or a special event, payment is processed by our payment processor, Stripe. Your card details are entered on Stripe's payment form and never touch our servers. We store payment records (amount, currency, status, dates) and, where applicable, a reference to your Stripe customer or subscription — not your card number.
              </p>

              <h3>1.6. Usage and technical information</h3>
              <p>
                We collect basic technical data needed to operate the service: IP addresses, browser and device type, pages visited, and similar diagnostic data, including in security and audit logs. We do not use advertising, analytics, or social-media trackers on the platform (see our Cookie Policy for the complete list of storage we use).
              </p>

              <h2>2. How We Use Your Information</h2>
              <ul>
                <li>To operate Reservatoo: create and manage your account, process reservations and special events, send you confirmations and updates by email (including via our email provider, Resend).</li>
                <li>To connect you with restaurants: deliver your contact messages and booking details to the restaurant you are engaging with.</li>
                <li>To run the review system: publish reviews and ratings as described in Section 3.</li>
                <li>To process payments, refunds and receipts through our payment processor.</li>
                <li>To provide restaurant management features, including the Developer API, for restaurant owners and staff.</li>
                <li>To keep the platform secure: prevent fraud and abuse, enforce our Terms of Service, and maintain audit logs.</li>
                <li>To comply with legal obligations and respond to lawful requests from public authorities.</li>
                <li>For marketing communications only with your consent (for example, a loyalty program or newsletters we may offer in the future). We do not sell your personal data.</li>
              </ul>

              <h2>3. What Is Public, and What Is Shared Only With Restaurants</h2>
              <h3>3.1. Public information</h3>
              <p>
                Reviews and review replies are <strong>public</strong>: any visitor can read them without an account, together with the reviewer's profile display name. Anyone can also like a review without an account. Please do not include sensitive personal information in a review or reply.
              </p>
              <h3>3.2. Information shared with restaurants</h3>
              <p>
                When you submit a contact message or a booking, your details (name, email, phone number, message or reservation details) are visible <strong>only</strong> to that restaurant's owner and staff, and to Reservatoo platform administrators for support and compliance purposes. They are not published publicly.
              </p>
              <h3>3.3. Restaurant owners</h3>
              <p>
                If you own or manage a restaurant on Reservatoo, the restaurant's customers' booking and contact details are visible to you and your authorized staff within the platform. You are responsible for handling that data in line with applicable law.
              </p>

              <h2>4. Third-Party Processors</h2>
              <p>We rely on the following processors to run Reservatoo:</p>
              <ul>
                <li><strong>Supabase</strong> — authentication (email/password, email confirmation, password reset), database hosting, file storage for avatars and images, and edge functions. Data is stored on US-based infrastructure.</li>
                <li><strong>Stripe</strong> — payment processing for reservation deposits, special events and subscriptions. Card details are collected and processed by Stripe under its own privacy policy.</li>
                <li><strong>Resend</strong> — transactional email delivery (booking confirmations, password resets, notifications).</li>
                <li><strong>Lovable</strong> — publishing platform on which the Reservatoo application is hosted.</li>
              </ul>
              <p>
                Each processor is bound by contractual data-protection obligations and may only process data for the purposes described here.
              </p>

              <h2>5. International Data Transfers</h2>
              <p>
                Your data is processed on infrastructure located primarily in the United States (Supabase) and other locations where our processors operate. If you are located outside those jurisdictions, your data will be transferred to them. We rely on appropriate safeguards for these transfers, including the processors' compliance with recognised transfer mechanisms (such as EU Standard Contractual Clauses) where required by law.
              </p>

              <h2>6. Data Retention</h2>
              <p>
                We retain your personal data while your account is active and for as long as needed to provide the service, meet legal or accounting obligations, or resolve disputes. Payment records are retained in line with our payment processor's requirements and applicable financial law. After you delete your account (or request deletion), your data is deleted or de-identified within a reasonable period; backups may retain copies for a limited period.
              </p>

              <h2>7. Your Rights</h2>
              <p>
                Depending on your jurisdiction, you may have the right to:
              </p>
              <ul>
                <li><strong>Access</strong> the personal data we hold about you.</li>
                <li><strong>Correct</strong> inaccurate or incomplete data.</li>
                <li><strong>Delete</strong> your data ("right to be forgotten").</li>
                <li><strong>Export</strong> (data portability) a copy of your data in a machine-readable format.</li>
                <li><strong>Object</strong> to or <strong>restrict</strong> certain processing.</li>
                <li><strong>Withdraw consent</strong> at any time where processing is based on consent.</li>
                <li>Lodge a complaint with your local data protection authority (for example, the Nigeria Data Protection Commission under the NDPR, or a supervisory authority in the EU).</li>
              </ul>
              <p>
                These rights may be subject to exceptions under applicable law.
              </p>

              <h2>8. Deleting or Exporting Your Data</h2>
              <p>
                You can request a copy of your data or delete your account directly from your account profile ("Download my data" / "Delete my account"). If you need help, or you are a restaurant customer who never created an account, contact us at privacy@reservatoo.com and we will assist you.
              </p>

              <h2>9. Children</h2>
              <p>
                Reservatoo is intended for users aged 18 and over. We do not knowingly collect personal data from anyone under 18. If you believe a child has provided us with personal data, contact us and we will delete it.
              </p>

              <h2>10. Security</h2>
              <p>
                We protect your data with appropriate technical and organisational measures: encrypted transmission (HTTPS), secure storage by our providers, access controls on our databases, and hashed (not plaintext) storage of sensitive credentials such as API keys. Platform administrators can access data only where needed for support, security and compliance. No system is 100% secure, but we work to keep your data safe and review our controls regularly.
              </p>

              <h2>11. Law Enforcement and Judicial Requests</h2>
              <p>
                We may disclose personal data if required to do so by law, or in response to valid requests from public authorities (for example, a court order or subpoena), where permitted.
              </p>

              <h2>12. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. When we make material changes, we will post the updated policy on this page and update the "Last updated" date above. Where required, we will notify you directly.
              </p>

              <h2>13. Contact Us</h2>
              <p>
                Questions, requests or complaints about this policy or your data: email us at privacy@reservatoo.com.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
