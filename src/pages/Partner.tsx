
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export default function Partner() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-6">
                Partner With Us
              </h1>
              <p className="text-xl text-muted-foreground">
                Grow your restaurant business with Reservatoo's reservation platform
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center max-w-6xl mx-auto mb-20">
              <div>
                <img 
                  src="https://images.unsplash.com/photo-1552566626-52f8b828add9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1170&q=80" 
                  alt="Restaurant owner using tablet"
                  className="rounded-xl shadow-lg w-full h-auto"
                />
              </div>
              
              <div className="space-y-6">
                <h2 className="text-3xl font-display font-bold">Why Choose Reservatoo?</h2>
                
                <div className="space-y-4">
                  <div className="flex items-start">
                    <div className="bg-primary/10 p-2 rounded-full mr-4">
                      <Check className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">Increase Bookings</h3>
                      <p className="text-muted-foreground">
                        Reach thousands of diners looking for restaurants like yours.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start">
                    <div className="bg-primary/10 p-2 rounded-full mr-4">
                      <Check className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">Reduce No-Shows</h3>
                      <p className="text-muted-foreground">
                        Our automated reminders and confirmation system significantly reduces no-shows.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start">
                    <div className="bg-primary/10 p-2 rounded-full mr-4">
                      <Check className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">Streamline Operations</h3>
                      <p className="text-muted-foreground">
                        Our easy-to-use dashboard helps you manage all your reservations in one place.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start">
                    <div className="bg-primary/10 p-2 rounded-full mr-4">
                      <Check className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">Customer Insights</h3>
                      <p className="text-muted-foreground">
                        Gather valuable data on your customers' preferences and dining habits.
                      </p>
                    </div>
                  </div>
                </div>
                
                <Button size="lg" className="mt-4">Join as a Partner</Button>
              </div>
            </div>
            
            <div className="bg-card border rounded-xl p-8 md:p-12 max-w-6xl mx-auto">
              <h2 className="text-3xl font-display font-bold text-center mb-12">How It Works</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-6 text-lg font-medium">1</div>
                  <h3 className="text-xl font-medium mb-3">Sign Up</h3>
                  <p className="text-muted-foreground">
                    Create your restaurant profile with photos, menus, and details.
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-6 text-lg font-medium">2</div>
                  <h3 className="text-xl font-medium mb-3">Set Up</h3>
                  <p className="text-muted-foreground">
                    Configure your table availability, booking policies, and special offers.
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-6 text-lg font-medium">3</div>
                  <h3 className="text-xl font-medium mb-3">Start Accepting Bookings</h3>
                  <p className="text-muted-foreground">
                    Get discovered by diners and manage reservations through our platform.
                  </p>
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
