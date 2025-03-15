
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export function Hero() {
  return (
    <section className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl transform animate-spin-slow" />
        <div className="absolute bottom-1/3 left-1/4 w-64 h-64 bg-accent rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-block text-sm font-medium px-3 py-1 rounded-full bg-accent text-accent-foreground mb-4 animate-fade-in">
            The simplest way to book your next dining experience
          </span>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 animate-fade-up" style={{ animationDelay: '100ms' }}>
            Discover and reserve the{' '}
            <span className="text-primary">perfect table</span>{' '}
            in seconds
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground mb-8 animate-fade-up" style={{ animationDelay: '200ms' }}>
            Browse hundreds of restaurants, check real-time availability, and instantly secure your reservation online. No more phone calls, just seamless bookings.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 animate-fade-up" style={{ animationDelay: '300ms' }}>
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to="/restaurants">Browse Restaurants</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link to="/"><Search className="w-4 h-4 mr-2" /> Search by Cuisine</Link>
            </Button>
          </div>
        </div>
        
        <div className="mt-8 relative mx-auto max-w-5xl animate-scale-in" style={{ animationDelay: '400ms' }}>
          <div className="aspect-[16/9] rounded-xl overflow-hidden shadow-elevation">
            <img 
              src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=2070&auto=format&fit=crop" 
              alt="Restaurant dining experience" 
              className="w-full h-full object-cover object-center"
            />
          </div>
          
          {/* Stats overlay */}
          <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 w-11/12 max-w-3xl">
            <div className="glassmorphism rounded-xl shadow-card p-6 grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-primary">500+</p>
                <p className="text-sm text-muted-foreground">Restaurants</p>
              </div>
              <div className="text-center border-x border-border">
                <p className="text-3xl font-bold text-primary">98%</p>
                <p className="text-sm text-muted-foreground">Satisfaction</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-primary">24/7</p>
                <p className="text-sm text-muted-foreground">Availability</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
