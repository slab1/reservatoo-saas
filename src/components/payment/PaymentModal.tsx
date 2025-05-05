
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CreditCard, CheckCircle, XCircle, Loader2, ArrowLeft, Info, Shield } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  reservationId: string;
  restaurantName: string;
  onSuccess?: () => void;
}

export function PaymentModal({ open, onClose, amount, reservationId, restaurantName, onSuccess }: PaymentModalProps) {
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "processing" | "success" | "error">("idle");
  const [paymentMethod, setPaymentMethod] = useState<"credit_card" | "paypal" | "apple_pay">("credit_card");

  const handlePayment = async () => {
    if (!user) {
      toast.error("You must be logged in to make a payment");
      return;
    }

    setIsProcessing(true);
    setPaymentStatus("processing");

    try {
      const { data, error } = await supabase.functions.invoke("create-payment-intent", {
        body: {
          amount: amount * 100, // Convert to cents for Stripe
          currency: "usd",
          reservationId,
          description: `Reservation at ${restaurantName}`,
          paymentMethod
        }
      });

      if (error) throw error;

      // Redirect to Stripe Checkout
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received");
      }

      // Note: In a real implementation, we'd be redirected to Stripe here
      // For demo purposes, we'll simulate a successful payment
      setTimeout(() => {
        setPaymentStatus("success");
        setIsProcessing(false);
        
        // Call the success callback if provided
        if (onSuccess) {
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 1500);
        }
      }, 2000);
      
    } catch (error) {
      console.error("Payment error:", error);
      setPaymentStatus("error");
      setIsProcessing(false);
      toast.error("Payment failed. Please try again.");
    }
  };

  const handleRetry = () => {
    setPaymentStatus("idle");
  };

  const paymentMethods = [
    { id: "credit_card", name: "Credit Card", icon: CreditCard },
    { id: "paypal", name: "PayPal", icon: () => <span className="text-blue-600 font-bold text-sm">PayPal</span> },
    { id: "apple_pay", name: "Apple Pay", icon: () => <span className="font-medium text-sm">Apple Pay</span> },
  ];

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Complete Your Reservation</DialogTitle>
          <DialogDescription>
            Secure your table by making a payment deposit. This amount will be credited to your final bill.
          </DialogDescription>
        </DialogHeader>

        <div className="py-6">
          {paymentStatus === "idle" && (
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex justify-between mb-2">
                  <span className="text-muted-foreground">Reservation Deposit</span>
                  <span>${amount.toFixed(2)}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  This deposit is fully refundable up to 24 hours before your reservation.
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium">Select payment method:</div>
                <div className="grid grid-cols-1 gap-2">
                  {paymentMethods.map((method) => (
                    <div 
                      key={method.id}
                      className={`border rounded-md p-3 cursor-pointer flex items-center ${
                        paymentMethod === method.id ? 'border-primary bg-primary/5' : 'hover:bg-accent'
                      }`}
                      onClick={() => setPaymentMethod(method.id as any)}
                    >
                      <div className="h-5 w-5 rounded-full border border-primary mr-2 flex items-center justify-center">
                        {paymentMethod === method.id && (
                          <div className="h-3 w-3 rounded-full bg-primary" />
                        )}
                      </div>
                      <div className="flex items-center">
                        {typeof method.icon === 'function' ? <method.icon /> : <method.icon className="h-4 w-4 mr-2" />}
                        <span>{method.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-4">
                <Shield className="h-4 w-4" />
                <span>Your payment information is secure and encrypted</span>
              </div>
            </div>
          )}

          {paymentStatus === "processing" && (
            <div className="text-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
              <p>Processing your payment...</p>
            </div>
          )}

          {paymentStatus === "success" && (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <p className="text-xl font-medium mb-2">Payment Successful!</p>
              <p className="text-muted-foreground">Your reservation has been confirmed.</p>
            </div>
          )}

          {paymentStatus === "error" && (
            <div className="text-center py-8">
              <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
              <p className="text-xl font-medium mb-2">Payment Failed</p>
              <p className="text-muted-foreground">Please try again or use a different payment method.</p>
            </div>
          )}
        </div>

        <DialogFooter>
          {paymentStatus === "idle" && (
            <>
              <Button variant="outline" onClick={onClose}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Cancel
              </Button>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="inline-block">
                      <Button onClick={handlePayment} disabled={isProcessing} className="gap-2">
                        <CreditCard className="h-4 w-4" />
                        Pay ${amount.toFixed(2)}
                      </Button>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Your card will be charged ${amount.toFixed(2)}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </>
          )}

          {paymentStatus === "success" && (
            <Button onClick={onClose} className="w-full">
              Continue
            </Button>
          )}

          {paymentStatus === "error" && (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleRetry}>Try Again</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
