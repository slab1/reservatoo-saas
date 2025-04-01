
import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import api from "@/api";
import { useAuth } from "@/hooks/use-auth";
import { roleApi } from "@/api/role";

export function DemoPaymentForm() {
  const [amount, setAmount] = useState("10.00");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState("");
  const { user } = useAuth();

  // Check if user is a superadmin
  const isSuperAdmin = user?.role === 'superadmin';

  const handleCreateDemoPayment = async () => {
    if (!isSuperAdmin) {
      toast.error("Only superadmins can create demo payments");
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

      // Create the demo payment
      const result = await api.restaurant.createDemoPayment(numericAmount, description);
      
      if (!result || !result.clientSecret) {
        throw new Error("Failed to create demo payment");
      }

      // Show success message
      toast.success("Demo payment created successfully");
      setIsSuccess(true);
      setPaymentUrl(`https://dashboard.stripe.com/test/payments/${result.paymentIntentId}`);
      
      // Reset form
      setDescription("");
      setAmount("10.00");
    } catch (error) {
      console.error("Error creating demo payment:", error);
      toast.error("Failed to create demo payment");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto my-4">
      <CardHeader>
        <CardTitle>Create Demo Payment</CardTitle>
        <CardDescription>
          Create a test payment to verify payment processing is working properly.
          This is only available to superadmins.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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
            disabled={isLoading || !isSuperAdmin}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter payment description"
            rows={3}
            disabled={isLoading || !isSuperAdmin}
          />
        </div>
        
        {isSuccess && (
          <div className="bg-green-50 p-4 rounded-md border border-green-200">
            <h3 className="font-medium text-green-700 mb-2">Payment Created Successfully</h3>
            <p className="text-sm text-green-600 mb-2">
              Your demo payment has been created. You can view it in the Stripe dashboard.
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
          onClick={handleCreateDemoPayment} 
          disabled={isLoading || !isSuperAdmin}
          className="w-full"
        >
          {isLoading ? "Creating Payment..." : "Create Demo Payment"}
        </Button>
      </CardFooter>
    </Card>
  );
}
