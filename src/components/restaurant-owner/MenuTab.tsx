
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface MenuTabProps {
  restaurants: any[];
}

export function MenuTab({ restaurants }: MenuTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Menu Management</CardTitle>
        <CardDescription>Manage your restaurant's menu items</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground mb-4">Select a restaurant to manage its menu:</p>
        {restaurants.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {restaurants.map(restaurant => (
              <Card key={restaurant.id} className="cursor-pointer hover:bg-gray-50">
                <CardHeader>
                  <CardTitle>{restaurant.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button>Manage Menu</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p>No restaurants found. Please add a restaurant first.</p>
        )}
      </CardContent>
    </Card>
  );
}
