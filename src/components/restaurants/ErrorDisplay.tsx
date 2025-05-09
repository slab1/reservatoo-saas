
import { Button } from "@/components/ui/button";

interface ErrorDisplayProps {
  message?: string;
}

export function ErrorDisplay({ message = "Unable to load restaurants" }: ErrorDisplayProps) {
  return (
    <div className="text-center p-6 bg-muted/30 rounded-lg">
      <h2 className="text-2xl font-bold mb-4">{message}</h2>
      <p className="text-muted-foreground mb-4">
        We encountered an error while trying to load the restaurants.
      </p>
      <Button onClick={() => window.location.reload()}>Try Again</Button>
    </div>
  );
}
