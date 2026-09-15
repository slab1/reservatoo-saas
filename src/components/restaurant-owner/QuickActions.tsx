
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Menu, CalendarDays, Settings } from "lucide-react";

interface QuickActionsProps {
  onAddMenuItems: () => void;
  onSetAvailability: () => void;
  onRestaurantSettings: () => void;
}

export const QuickActions = ({ 
  onAddMenuItems, 
  onSetAvailability, 
  onRestaurantSettings 
}: QuickActionsProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Common tasks to get your restaurant up and running</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-3">
        <Button 
          variant="outline" 
          className="h-auto min-h-[88px] flex flex-col gap-2 py-4 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors touch-manipulation" 
          onClick={onAddMenuItems}
          aria-label="Add menu items"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
          <span className="text-sm font-medium">Add Menu Items</span>
        </Button>
        <Button 
          variant="outline" 
          className="h-auto min-h-[88px] flex flex-col gap-2 py-4 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors touch-manipulation" 
          onClick={onSetAvailability}
          aria-label="Set availability and manage reservations"
        >
          <CalendarDays className="h-6 w-6" aria-hidden="true" />
          <span className="text-sm font-medium">Set Availability</span>
        </Button>
        <Button 
          variant="outline" 
          className="h-auto min-h-[88px] flex flex-col gap-2 py-4 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors touch-manipulation" 
          onClick={onRestaurantSettings}
          aria-label="Open restaurant settings"
        >
          <Settings className="h-6 w-6" aria-hidden="true" />
          <span className="text-sm font-medium">Restaurant Settings</span>
        </Button>
      </CardContent>
    </Card>
  );
};
