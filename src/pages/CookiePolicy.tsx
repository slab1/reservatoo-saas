{/* Legal review pending: Cookie Policy v2026-08-18 — reviewed pre-go-live by counsel */}
import { SEO } from "@/components/seo/SEO";

export default function CookiePolicy() {
  return (
    <div className="flex flex-col min-h-screen">
      <SEO
        title="Cookie & Storage Policy — Reservatoo"
        description="The complete list of cookies, localStorage and sessionStorage that Reservatoo uses, why each one exists, and how to clear them. No advertising, analytics, or social-media trackers."
        canonical="/cookies"
      />
      <main className="flex-grow">
        <section className="bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-6">
                Cookie Policy
              </h1>
              <p className="text-lg text-muted-foreground">
                Last updated: August 18, 2026
              </p>
            </div>

            <div className="max-w-4xl mx-auto prose prose-lg">
              <p>
                This policy covers cookies and all other client-side storage Reservatoo uses — including browser localStorage and sessionStorage — in your browser. It is intentionally short: the full list of what we store is below. We do not use advertising cookies, analytics cookies, social-media cookies, or any third-party tracking scripts anywhere on the platform.
              </p>

              <h2>What are cookies and browser storage?</h2>
              <p>
                Cookies are small text files a website places on your device. Browser storage (localStorage and sessionStorage) is a similar mechanism for storing data in your browser, but unlike cookies it is never sent automatically to a server — it stays on your device and is read only by the Reservatoo application.
              </p>

              <h2>Why we only use essential and functional storage</h2>
              <p>
                Every item we store exists to make Reservatoo work for you: remembering your dashboard view, keeping your half-finished booking if you navigate away, or letting the app work offline. None of it is used to profile you, advertise to you, or track you across other websites. Because all of our storage is strictly necessary or purely functional, we do not serve a cookie-consent banner under GDPR and the ePrivacy rules — there is nothing optional to consent to. You can clear anything we store at any time through your browser settings (see below).
              </p>

              <h2>The one cookie we use</h2>
              <ul>
                <li><strong><code>sidebar:state</code></strong> — a first-party cookie that remembers whether you collapsed or expanded the sidebar in your dashboard. It is a UI preference only, lasts 7 days, is scoped to the Reservatoo path, and contains no personal data. It is strictly necessary for the dashboard experience.</li>
              </ul>

              <h2>Browser storage (localStorage / sessionStorage) we use</h2>
              <p>We group these by purpose. All of them are functional: they improve the experience or make a feature work.</p>
              <ul>
                <li><strong>Dashboard UI state</strong> — which tab and restaurant you last had open in the owner or admin dashboard (<code>reservatoo:owner:tab</code>, <code>reservatoo:owner:restaurantId</code>, <code>reservatoo:admin:tab</code>).</li>
                <li><strong>Security and session state</strong> — your signed-in session token (so you stay logged in between visits) and a local security cache. Storing the session in your browser is how the app keeps you authenticated on each visit.</li>
                <li><strong>Booking and event drafts</strong> — a partially filled booking or special-event request is saved locally so you don't lose it if you close the page (<code>booking_state_*</code>, <code>special_event_state_*</code>).</li>
                <li><strong>Offline support (PWA)</strong> — background-sync data (<code>sync_*</code>) that lets the app queue actions while you are offline and send them when you reconnect.</li>
                <li><strong>Search recent searches</strong> — so your recent searches are shown when you return.</li>
                <li><strong>Alert rules</strong> — your saved dashboard alert-rule preferences (<code>reservatoo.alert-rules.v1</code>).</li>
                <li><strong>One-time flags</strong> — a <code>__seeded__</code> flag (internal), the post-login redirect target (<code>post_auth_redirect</code>, sessionStorage), and whether you dismissed the "install app" prompt (<code>pwa-prompt-dismissed</code>, sessionStorage).</li>
              </ul>
              <p>
                No third party — advertisers, analytics providers, or social networks — can read or write any storage on Reservatoo pages.
              </p>

              <h2>How can you control or clear this storage?</h2>
              <p>
                You can clear cookies and site data at any time in your browser settings. Deleting Reservatoo's site data will reset your dashboard preferences and may sign you out, but it will not delete your account or your data on our servers. For details, see your browser's help pages (for example, Chrome, Firefox, Safari or Edge — each has a "clear site data" or "clear browsing data" option). If you delete a booking draft, any reservation you already submitted is unaffected.
              </p>

              <h2>How often will we update this policy?</h2>
              <p>
                We update this policy whenever we add or remove browser storage. The "Last updated" date at the top reflects the current state. If we ever introduce advertising, analytics, or social features that store data, we will say so clearly here and provide an appropriate consent mechanism.
              </p>

              <h2>Where can you get further information?</h2>
              <p>
                Questions about cookies or storage on Reservatoo: email us at privacy@reservatoo.com.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}