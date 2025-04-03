
import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import api from "@/api";
import { useAuth } from "@/hooks/use-auth";
import { roleApi } from "@/api/role";

export function MemoPaymentForm() {
  const [amount, setAmount] = useState("10.00");
  const [description, setDescription] = useState("");
  const [memo, setMemo] = useState("");
  const [paymentType, setPaymentType] = useState("demoPayment");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState("");
  const { user } = useAuth();

  // Check if user is a superadmin
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  const handleCreatePayment = async () => {
    if (!isAdmin) {
      toast.error("Only admins can create payments");
      return;
    }

    try {
      setIsLoading(true);
      
      // Parse amount to make sure it's a valid number
      const numericAmount = parseFloat(amount);
      if (isNaN(numericAmount) || numericAmount <= 0) {
        toast.error("Please enter a valid amount");
        return;
      }

      // Create the payment based on type
      let result;
      
      if (paymentType === "memoPayment") {
        result = await api.restaurant.createMemoPayment(numericAmount, description, memo);
      } else {
        result = await api.restaurant.createDemoPayment(numericAmount, description);
      }
      
      if (!result || !result.clientSecret) {
        throw new Error("Failed to create payment");
      }

      // Show success message
      toast.success(`${paymentType === "memoPayment" ? "Memo" : "Demo"} payment created successfully`);
      setIsSuccess(true);
      setPaymentUrl(`https://dashboard.stripe.com/test/payments/${result.paymentIntentId}`);
      
      // Reset form
      setDescription("");
      setMemo("");
      setAmount("10.00");
    } catch (error) {
      console.error("Error creating payment:", error);
      toast.error(`Failed to create ${paymentType === "memoPayment" ? "memo" : "demo"} payment`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto my-4">
      <CardHeader>
        <CardTitle>Create Payment</CardTitle>
        <CardDescription>
          Create a test payment or memo payment to verify payment processing is working properly.
          This is only available to administrators.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="paymentType">Payment Type</Label>
          <Select 
            value={paymentType} 
            onValueChange={setPaymentType} 
            disabled={isLoading || !isAdmin}
          >
            <SelectTrigger id="paymentType">
              <SelectValue placeholder="Select payment type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="demoPayment">Demo Payment</SelectItem>
              <SelectItem value="memoPayment">Memo Payment</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="amount">Amount (USD)</Label>
          <Input
            id="amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount in USD"
            type="number"
            min="0.01"
            step="0.01"
            disabled={isLoading || !isAdmin}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter payment description"
            rows={2}
            disabled={isLoading || !isAdmin}
          />
        </div>
        
        {paymentType === "memoPayment" && (
          <div className="space-y-2">
            <Label htmlFor="memo">Memo</Label>
            <Textarea
              id="memo"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="Enter additional memo information"
              rows={3}
              disabled={isLoading || !isAdmin}
            />
          </div>
        )}
        
        {isSuccess && (
          <div className="bg-green-50 p-4 rounded-md border border-green-200">
            <h3 className="font-medium text-green-700 mb-2">Payment Created Successfully</h3>
            <p className="text-sm text-green-600 mb-2">
              Your {paymentType === "memoPayment" ? "memo" : "demo"} payment has been created. You can view it in the Stripe dashboard.
            </p>
            {paymentUrl && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => window.open(paymentUrl, '_blank')}
              >
                View in Stripe Dashboard
              </Button>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button 
          onClick={handleCreatePayment} 
          disabled={isLoading || !isAdmin}
          className="w-full"
        >
          {isLoading ? "Creating Payment..." : `Create ${paymentType === "memoPayment" ? "Memo" : "Demo"} Payment`}
        </Button>
      </CardFooter>
    </Card>
  );
}
