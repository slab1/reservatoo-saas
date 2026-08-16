
import { useRef, useState, type KeyboardEvent } from 'react';
import { Apple, Check, CreditCard, Loader2, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { StripePaymentForm } from './StripePaymentForm';
import { cn } from '@/lib/utils';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  reservationId?: string;
  specialEventId?: string;
  restaurantId?: string;
  restaurantName: string;
  onSuccess: (paymentData?: any) => void;
  onError?: (error: any) => void;
  /** Charge succeeded but DB confirmation failed — parent must not offer a new charge. */
  onPaymentConfirmationError?: (paymentData: any, error: any) => void;
  /** Server reported no payment required ($0 deposit) — confirm directly. */
  onRequiresNoPayment?: () => void;
}

export function PaymentModal({
  open,
  onClose,
  amount,
  reservationId,
  specialEventId,
  restaurantId,
  restaurantName,
  onSuccess,
  onError,
  onPaymentConfirmationError,
  onRequiresNoPayment
}: PaymentModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>('card');
  const methodRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  // C2: server-computed amount (cents) + currency once the intent is created —
  // the modal must display what the server will actually charge.
  const [serverAmountCents, setServerAmountCents] = useState<number | null>(null);
  const [serverCurrency, setServerCurrency] = useState<string | null>(null);
  const displayAmount = serverAmountCents != null ? serverAmountCents / 100 : amount;
  const displayCurrency = serverCurrency || 'usd';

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
      icon: Apple,
    }
  ];

  // The radiogroup div receives ONLY the KeyboardEvent; the current index is
  // derived from the selected method instead of a caller-provided index (which
  // was previously undefined -> NaN -> paymentMethods[NaN].id TypeError).
  const handleMethodKeyDown = (e: KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const direction = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    const currentIndex = paymentMethods.findIndex(m => m.id === selectedMethod);
    const nextIndex = (currentIndex + direction + paymentMethods.length) % paymentMethods.length;
    const nextMethod = paymentMethods[nextIndex];
    setSelectedMethod(nextMethod.id);
    methodRefs.current[nextMethod.id]?.focus();
  };

  // True when a payment subject is bound (either a reservation or special event)
  const hasPaymentSubject = Boolean(reservationId || specialEventId) && Boolean(restaurantId);

  const handlePaymentSuccess = (paymentData: any) => {
    // L1: the parent fires the single success toast once confirmation succeeds.
    onSuccess(paymentData);
  };

  const handleIntentCreated = (intentData: { amount: number; currency: string }) => {
    setServerAmountCents(intentData.amount);
    setServerCurrency(intentData.currency);
  };

  const handlePaymentError = (error: any) => {
    console.error('Payment error:', error);
    if (onError) {
      onError(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Complete Reservation</DialogTitle>
          <DialogDescription>
            Pay a deposit of ${displayAmount.toFixed(2)} to confirm your booking at {restaurantName}.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <p className="text-sm font-medium">Booking Details</p>
            <div className="rounded-md border p-4 bg-muted/10">
              <div className="flex justify-between items-center gap-3">
                <div>
                  <p className="font-medium text-primary">{restaurantName}</p>
                  <p className="text-sm text-muted-foreground">Reservation Deposit</p>
                </div>
                <p className="text-2xl font-bold tabular-nums">${displayAmount.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {!hasPaymentSubject ? (
            // L2: no payment subject bound — render an honest message instead of
            // the payment-method UI with a disabled Continue button.
            <div className="mt-4 p-4 border border-destructive/30 bg-destructive/10 rounded-md text-sm text-destructive">
              Missing payment details — please go back and retry.
            </div>
          ) : selectedMethod === 'card' ? (
            <div className="mt-4">
              <StripePaymentForm 
                amount={amount}
                reservationId={reservationId}
                specialEventId={specialEventId}
                restaurantId={restaurantId}
                onPaymentSuccess={handlePaymentSuccess}
                onPaymentError={handlePaymentError}
                onPaymentConfirmationError={onPaymentConfirmationError}
                onRequiresNoPayment={onRequiresNoPayment}
                onIntentCreated={handleIntentCreated}
                allowSaveCard={true}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Select Payment Method</p>
                <div
                  role="radiogroup"
                  aria-label="Payment method"
                  className="space-y-2"
                  onKeyDown={handleMethodKeyDown}
                >
                  {paymentMethods.map((method, index) => {
                    const isSelected = selectedMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        ref={(el) => { methodRefs.current[method.id] = el; }}
                        onClick={() => setSelectedMethod(method.id)}
                        className={cn(
                          'flex w-full items-center justify-between p-4 border rounded-md cursor-pointer transition-all text-left',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                          isSelected
                            ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30'
                            : 'hover:border-primary/50 hover:bg-muted/50'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'bg-muted w-10 h-10 rounded-md flex items-center justify-center transition-colors',
                              isSelected && 'bg-primary/10 text-primary'
                            )}
                          >
                            <method.icon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium">{method.name}</p>
                            <p className="text-xs text-muted-foreground">{method.description}</p>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center" aria-hidden="true">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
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
          )}
        </div>

        {selectedMethod !== 'card' && (
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={onClose} disabled={isProcessing}>
              <X className="h-4 w-4 mr-2" /> 
              Cancel
            </Button>
            <Button onClick={() => setSelectedMethod('card')} disabled={isProcessing || !hasPaymentSubject}>
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Continue to Payment'
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
