
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Calendar, Utensils, Users, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BookingConfirmed() {
  const bookingDetails = {
    restaurant: "Olivia's Bistro",
    date: "Friday, June 24, 2023",
    time: "7:00 PM",
    guests: 2,
    confirmation: "RESV-12345"
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-grow py-20 md:py-24">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <div className="bg-card rounded-2xl border p-8 md:p-12 text-center animate-scale-in">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-primary" />
            </div>
            
            <h1 className="text-2xl md:text-3xl font-bold mb-3">Booking Confirmed!</h1>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Your reservation has been successfully confirmed. We've sent all the details to your email.
            </p>
            
            <div className="bg-muted rounded-xl p-6 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <BookingDetail 
                  icon={<Utensils className="w-5 h-5 text-primary" />}
                  label="Restaurant"
                  value={bookingDetails.restaurant}
                />
                <BookingDetail 
                  icon={<Calendar className="w-5 h-5 text-primary" />}
                  label="Date & Time"
                  value={`${bookingDetails.date} at ${bookingDetails.time}`}
                />
                <BookingDetail 
                  icon={<Users className="w-5 h-5 text-primary" />}
                  label="Guests"
                  value={`${bookingDetails.guests} people`}
                />
              </div>
              
              <div className="mt-6 pt-6 border-t border-border">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Confirmation Code:</span>
                  <span className="text-sm font-mono bg-secondary px-2 py-1 rounded">
                    {bookingDetails.confirmation}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <Button asChild className="w-full">
                <Link to="/restaurants">
                  Browse More Restaurants <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/">Return to Home</Link>
              </Button>
            </div>
          </div>
          
          <div className="mt-8 text-center">
            <h2 className="text-xl font-semibold mb-2">Need to make changes?</h2>
            <p className="text-muted-foreground mb-4">
              You can modify or cancel your reservation up to 2 hours before your booking time.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Button asChild variant="link">
                <Link to="/">Modify Reservation</Link>
              </Button>
              <Button asChild variant="link" className="text-destructive">
                <Link to="/">Cancel Reservation</Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

function BookingDetail({ 
  icon, 
  label, 
  value 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mb-2">{icon}</div>
      <span className="text-xs text-muted-foreground mb-1">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
