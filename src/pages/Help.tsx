
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export default function Help() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-6">
                Help Center
              </h1>
              <p className="text-xl text-muted-foreground">
                Find answers to your questions about using Reservatoo
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              <div className="space-y-8">
                <div className="bg-card border rounded-xl p-6">
                  <h2 className="text-2xl font-medium mb-4">Frequently Asked Questions</h2>
                  
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium mb-2">How do I make a reservation?</h3>
                      <p className="text-muted-foreground">
                        Browse restaurants, select your desired date, time, and party size, then click "Book Now" to confirm your reservation.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">Can I cancel or modify my reservation?</h3>
                      <p className="text-muted-foreground">
                        Yes, you can cancel or modify your reservation up to 2 hours before the scheduled time by visiting your profile page.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">Is there a fee for using Reservatoo?</h3>
                      <p className="text-muted-foreground">
                        Reservatoo is completely free for diners. Restaurants pay a subscription fee to be listed on our platform.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">Do I need an account to make a reservation?</h3>
                      <p className="text-muted-foreground">
                        Yes, creating an account allows you to manage your reservations, save favorite restaurants, and earn dining rewards.
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">What if the restaurant is fully booked?</h3>
                      <p className="text-muted-foreground">
                        You can join the waitlist for popular restaurants and receive notifications if a table becomes available.
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-primary/10 p-6 rounded-xl">
                    <h3 className="text-xl font-medium mb-3">Contact Support</h3>
                    <p className="text-muted-foreground mb-4">
                      Can't find what you're looking for? Our support team is ready to help.
                    </p>
                    <a href="mailto:support@reservatoo.com" className="text-primary font-medium hover:underline">
                      Email Support
                    </a>
                  </div>
                  
                  <div className="bg-primary/10 p-6 rounded-xl">
                    <h3 className="text-xl font-medium mb-3">Video Tutorials</h3>
                    <p className="text-muted-foreground mb-4">
                      Watch step-by-step guides on how to get the most out of Reservatoo.
                    </p>
                    <a href="#" className="text-primary font-medium hover:underline">
                      View Tutorials
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
