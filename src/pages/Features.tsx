
import { useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PaymentModal } from "@/components/payment/PaymentModal";
import { LoyaltyCard } from "@/components/loyalty/LoyaltyCard";
import { WaitlistForm } from "@/components/waitlist/WaitlistForm";
import { ReviewsList } from "@/components/reviews/ReviewsList";
import { SpecialEventForm } from "@/components/events/SpecialEventForm";
import { CreditCard, Award, Clock, MessageSquare, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Features() {
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  // Sample restaurant ID for demonstration
  const sampleRestaurantId = "sample-restaurant-id";
  const sampleRestaurantName = "La Belle Cuisine";
  
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="container mx-auto py-12">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h1 className="text-4xl font-display font-bold tracking-tight mb-4">
              Platform Features
            </h1>
            <p className="text-xl text-muted-foreground">
              Explore all the powerful features our restaurant booking platform offers
            </p>
          </div>
          
          <Tabs defaultValue="payments" className="w-full max-w-4xl mx-auto">
            <TabsList className="grid grid-cols-5 mb-8">
              <TabsTrigger value="payments" className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                <span className="hidden md:inline">Payments</span>
              </TabsTrigger>
              <TabsTrigger value="loyalty" className="flex items-center gap-2">
                <Award className="h-4 w-4" />
                <span className="hidden md:inline">Loyalty</span>
              </TabsTrigger>
              <TabsTrigger value="waitlist" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span className="hidden md:inline">Waitlist</span>
              </TabsTrigger>
              <TabsTrigger value="reviews" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span className="hidden md:inline">Reviews</span>
              </TabsTrigger>
              <TabsTrigger value="events" className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                <span className="hidden md:inline">Events</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="payments" className="border rounded-lg p-6">
              <div className="text-center space-y-4 max-w-md mx-auto">
                <div className="bg-primary/10 p-4 rounded-full inline-flex">
                  <CreditCard className="h-10 w-10 text-primary" />
                </div>
                <h2 className="text-2xl font-medium">Secure Online Payments</h2>
                <p className="text-muted-foreground">
                  Our platform supports easy and secure online payments for reservations, 
                  allowing you to pre-pay for your dining experience.
                </p>
                <div className="pt-4">
                  <Button onClick={() => setShowPaymentModal(true)}>
                    Demo Payment Process
                  </Button>
                </div>
              </div>
              
              <PaymentModal 
                open={showPaymentModal}
                onClose={() => setShowPaymentModal(false)}
                amount={25}
                reservationId="demo-reservation-id"
                restaurantName={sampleRestaurantName}
              />
            </TabsContent>
            
            <TabsContent value="loyalty" className="p-1">
              <LoyaltyCard />
            </TabsContent>
            
            <TabsContent value="waitlist" className="p-1">
              <WaitlistForm 
                restaurantId={sampleRestaurantId}
                restaurantName={sampleRestaurantName}
              />
            </TabsContent>
            
            <TabsContent value="reviews" className="p-1">
              <ReviewsList 
                restaurantId={sampleRestaurantId}
                limit={3}
                showAddReview={true}
              />
            </TabsContent>
            
            <TabsContent value="events" className="p-1">
              <SpecialEventForm 
                restaurantId={sampleRestaurantId}
                restaurantName={sampleRestaurantName}
              />
            </TabsContent>
          </Tabs>
        </section>
      </main>
      <Footer />
    </div>
  );
}
