
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export default function About() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-muted/50 to-background py-16 md:py-24">
          <div className="container mx-auto px-4 space-y-12">
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight mb-6">
                About Reservatoo
              </h1>
              <p className="text-xl text-muted-foreground">
                The finest way to discover and book exceptional dining experiences
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center pt-8">
              <div className="space-y-6">
                <h2 className="text-3xl font-display font-bold">Our Mission</h2>
                <p className="text-lg text-muted-foreground">
                  At Reservatoo, we believe that extraordinary dining experiences should be accessible to everyone. 
                  Our platform connects food enthusiasts with exceptional restaurants, making it effortless to discover 
                  and book your next memorable meal.
                </p>
                <p className="text-lg text-muted-foreground">
                  Whether you're planning a romantic dinner, a business lunch, or a special celebration, 
                  Reservatoo helps you find the perfect venue with real-time availability and instant booking.
                </p>
              </div>
              <div className="rounded-xl overflow-hidden shadow-lg">
                <img 
                  src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1074&q=80" 
                  alt="Restaurant interior"
                  className="w-full h-auto object-cover"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
              <div className="bg-card p-8 rounded-xl shadow-sm">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                    <path d="M12 9v4"></path>
                    <path d="M12 17h.01"></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-3">Curated Selection</h3>
                <p className="text-muted-foreground">
                  We handpick restaurants that meet our high standards for quality, service, and ambiance.
                </p>
              </div>
              
              <div className="bg-card p-8 rounded-xl shadow-sm">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-3">Real-Time Booking</h3>
                <p className="text-muted-foreground">
                  See available tables in real-time and get instant confirmation for your reservations.
                </p>
              </div>
              
              <div className="bg-card p-8 rounded-xl shadow-sm">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                    <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"></path>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-3">Personalized Experience</h3>
                <p className="text-muted-foreground">
                  Get recommendations tailored to your preferences and dining history.
                </p>
              </div>
            </div>

            <div className="bg-muted rounded-xl p-8 md:p-12 mt-16">
              <h2 className="text-3xl font-display font-bold mb-6">Our Story</h2>
              <div className="prose prose-lg max-w-none">
                <p>
                  Reservatoo was founded in 2023 by a group of food enthusiasts who were frustrated with the difficulty of finding and booking great restaurants. 
                  We began with a simple mission: to make exceptional dining experiences accessible to everyone.
                </p>
                <p>
                  What started as a small platform with just a few dozen restaurants has grown into a comprehensive dining guide 
                  with thousands of carefully selected venues across the country. We pride ourselves on our personal relationships 
                  with chefs and restaurateurs, which allows us to offer our users unique dining opportunities and special offers.
                </p>
                <p>
                  Today, Reservatoo helps tens of thousands of diners create memorable dining experiences every month. 
                  We're committed to supporting the restaurant industry and promoting food culture by connecting passionate 
                  chefs with appreciative diners.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
