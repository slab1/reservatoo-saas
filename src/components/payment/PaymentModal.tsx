
import { useState } from 'react';
import { Check, CreditCard, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  reservationId: string;
  restaurantName: string;
  onSuccess: () => void;
}

export function PaymentModal({
  open,
  onClose,
  amount,
  reservationId,
  restaurantName,
  onSuccess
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

      // Simulate payment delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Simulate successful payment
      // Note: In a real implementation, we would call an appropriate payment API method
      // For now, we're just simulating a successful payment
      console.log('Processing payment for reservation:', reservationId, 'amount:', amount, 'method:', selectedMethod);
      
      // Show success message
      toast.dismiss();
      toast.success('Payment successful!', {
        description: `Your deposit of $${amount}.00 has been processed successfully.`
      });

      // Call the success callback
      onSuccess();
    } catch (error) {
      console.error('Payment error:', error);
      toast.dismiss();
      toast.error('Payment failed', {
        description: 'There was an error processing your payment. Please try again.'
      });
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
          <Button onClick={handlePayment} isLoading={isProcessing}>
            {!isProcessing && `Pay $${amount}.00`}
            {isProcessing && 'Processing...'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
