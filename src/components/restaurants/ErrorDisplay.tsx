
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorDisplayProps {
  message?: string;
}

export function ErrorDisplay({ message = "Unable to load restaurants" }: ErrorDisplayProps) {
  return (
    <div className="text-center p-8 bg-muted/30 rounded-lg border">
      <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
      <h3 className="text-xl font-semibold mb-2">Something went wrong</h3>
      <p className="text-muted-foreground mb-4 max-w-md mx-auto">
        {message}
      </p>
      <Button onClick={() => window.location.reload()} className="inline-flex items-center gap-2">
        <RefreshCw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}
