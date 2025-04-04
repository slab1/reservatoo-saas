
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Search, MapPin, Utensils, ChevronRight } from 'lucide-react';

export function Hero() {
  return (
    <section className="relative py-28 md:py-36 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl transform animate-spin-slow" />
        <div className="absolute bottom-1/3 left-1/4 w-64 h-64 bg-accent rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 w-72 h-72 bg-primary/10 rounded-full blur-3xl transform -translate-x-1/2 -translate-y-1/2" />
      </div>

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <div className="space-y-2 mb-8 animate-fade-in">
            <span className="inline-flex items-center px-3 py-1 text-sm font-medium rounded-full bg-primary/10 text-primary">
              <Utensils className="w-3.5 h-3.5 mr-1.5" />
              Discover Amazing Dining Experiences
            </span>
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 animate-fade-up" style={{ animationDelay: '100ms' }}>
            Find your table for any <span className="text-primary relative">
              occasion
              <svg className="absolute -bottom-1 left-0 w-full h-3 text-primary/20" viewBox="0 0 100 15" preserveAspectRatio="none">
                <path d="M0,15 Q25,0 50,15 Q75,0 100,15" fill="currentColor" />
              </svg>
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground mb-10 animate-fade-up max-w-2xl mx-auto" style={{ animationDelay: '200ms' }}>
            Browse hundreds of restaurants, check real-time availability, and instantly secure your reservation online. No more phone calls, just seamless bookings.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 animate-fade-up" style={{ animationDelay: '300ms' }}>
            <Button asChild size="lg" className="w-full sm:w-auto text-base font-medium">
              <Link to="/restaurants" className="flex items-center">
                Browse Restaurants
                <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto text-base group">
              <Link to="/restaurants" className="flex items-center">
                <Search className="w-4 h-4 mr-2 transition-transform group-hover:-rotate-12" /> 
                Search by Cuisine
              </Link>
            </Button>
          </div>
        </div>
        
        <div className="relative mx-auto max-w-5xl animate-scale-in" style={{ animationDelay: '400ms' }}>
          <div className="aspect-[16/9] rounded-2xl overflow-hidden shadow-2xl border border-white/20">
            <img 
              src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=2070&auto=format&fit=crop" 
              alt="Restaurant dining experience" 
              className="w-full h-full object-cover object-center transition-all duration-700 hover:scale-105"
            />
          </div>
          
          {/* Search pill overlay */}
          <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-white dark:bg-card px-4 py-3 shadow-xl rounded-full flex items-center gap-3 border border-border animate-blur-in" style={{ animationDelay: '600ms' }}>
            <div className="bg-primary/10 p-2 rounded-full text-primary">
              <MapPin className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium">Find restaurants near you</span>
            <Button size="sm" className="rounded-full px-4">
              Search
            </Button>
          </div>
          
          {/* Stats overlay */}
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 w-11/12 max-w-3xl">
            <div className="glassmorphism rounded-xl shadow-card p-6 grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="text-3xl md:text-4xl font-bold text-primary">500+</p>
                <p className="text-sm text-muted-foreground">Restaurants</p>
              </div>
              <div className="text-center border-x border-border">
                <p className="text-3xl md:text-4xl font-bold text-primary">98%</p>
                <p className="text-sm text-muted-foreground">Satisfaction</p>
              </div>
              <div className="text-center">
                <p className="text-3xl md:text-4xl font-bold text-primary">24/7</p>
                <p className="text-sm text-muted-foreground">Availability</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
