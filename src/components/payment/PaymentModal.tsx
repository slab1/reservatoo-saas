
import { useState } from 'react';
import { Check, CreditCard, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { restaurantPaymentApi } from '@/api/restaurant/payment';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  reservationId?: string;
  restaurantId?: string;
  restaurantName: string;
  onSuccess: (paymentData?: any) => void;
  onError?: (error: any) => void;
}

export function PaymentModal({
  open,
  onClose,
  amount,
  reservationId,
  restaurantName,
  onSuccess,
  onError
}: PaymentModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>('card');

  const paymentMethods = [
    {
      id: 'card',
      name: 'Credit Card',
      description: 'Pay with Visa, Mastercard or American Express',
      icon: CreditCard,
    },
    {
      id: 'applepay',
      name: 'Apple Pay',
      description: 'Pay with Apple Pay if your device supports it',
      icon: CreditCard,
    }
  ];

  const handlePayment = async () => {
    try {
      setIsProcessing(true);
      toast.loading('Processing payment...');

      // If we don't have a reservationId, this might be a special event request
      // In a real app, we'd create the request record first or handle it differently
      const targetId = reservationId || `event_${Date.now()}`;

      // Process the reservation payment
      const paymentResult = await restaurantPaymentApi.processReservationPayment(
        targetId,
        amount * 100, // Convert to cents
        'usd'
      );

      if (paymentResult && !('error' in paymentResult) && paymentResult.clientSecret) {
        // In a real implementation, you would redirect to Stripe checkout here
        // For demo purposes, we'll simulate a successful payment
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Confirm the payment
        const confirmResult = await restaurantPaymentApi.confirmReservationPayment(
          targetId,
          paymentResult.paymentIntentId
        );

        toast.dismiss();
        
        if (confirmResult && !('error' in confirmResult)) {
          toast.success('Payment successful!', {
            description: `Your deposit of $${amount}.00 has been processed successfully.`
          });
          onSuccess(confirmResult);
        } else {
          throw new Error('Payment confirmation failed');
        }
      } else {
        throw new Error('Failed to create payment intent');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.dismiss();
      toast.error('Payment failed', {
        description: 'There was an error processing your payment. Please try again.'
      });
      
      if (onError) {
        onError(error);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">Complete Reservation</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Booking Details</p>
            <div className="rounded-md border p-4">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium">{restaurantName}</p>
                  <p className="text-sm text-muted-foreground">Reservation Deposit</p>
                </div>
                <p className="text-lg font-semibold">${amount}.00</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Select Payment Method</p>
            <div className="space-y-2">
              {paymentMethods.map((method) => (
                <div
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  className={`flex items-center justify-between p-4 border rounded-md cursor-pointer ${
                    selectedMethod === method.id ? 'border-primary bg-primary/5' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-muted w-10 h-10 rounded-md flex items-center justify-center">
                      <method.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{method.name}</p>
                      <p className="text-xs text-muted-foreground">{method.description}</p>
                    </div>
                  </div>
                  {selectedMethod === method.id && (
                    <div className="h-5 w-5 rounded-full bg-primary text-white flex items-center justify-center">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="rounded-md border p-3 bg-muted/40">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <p className="text-xs">
                Your payment information is secure and encrypted. Refundable with 24hr cancellation notice.
              </p>
            </div>
          </div>
        </div>

        <Separator />
        
        <div className="flex justify-between">
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>
            <X className="h-4 w-4 mr-2" /> 
            Cancel
          </Button>
          <Button onClick={handlePayment} disabled={isProcessing}>
            {isProcessing ? 'Processing...' : `Pay $${amount}.00`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
