
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PaymentsTabProps {
  restaurantId?: string;
}

export function PaymentsTab({ restaurantId }: PaymentsTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Management</CardTitle>
        <CardDescription>View and manage payment information</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground mb-4">
          {restaurantId 
            ? `Managing payments for restaurant ID: ${restaurantId}` 
            : "No restaurant selected"}
        </p>
        <div className="bg-muted p-6 rounded-lg text-center">
          <p>Payment history and management features coming soon.</p>
        </div>
      </CardContent>
    </Card>
  );
}
