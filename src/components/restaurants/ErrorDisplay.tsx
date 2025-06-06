
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, RefreshCw, Home, Phone } from "lucide-react";
import { Link } from "react-router-dom";

interface ErrorDisplayProps {
  message?: string;
  onRetry?: () => void;
  showContactSupport?: boolean;
}

export function ErrorDisplay({ 
  message = "Unable to load restaurants", 
  onRetry,
  showContactSupport = true 
}: ErrorDisplayProps) {
  return (
    <div className="max-w-md mx-auto">
      <Card className="text-center">
        <CardHeader>
          <div className="mx-auto w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            {onRetry && (
              <Button onClick={onRetry} className="inline-flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            )}
            <Button variant="outline" asChild className="inline-flex items-center gap-2">
              <Link to="/">
                <Home className="h-4 w-4" />
                Go Home
              </Link>
            </Button>
          </div>
          
          {showContactSupport && (
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">
                Still having trouble?
              </p>
              <Button variant="link" size="sm" asChild className="inline-flex items-center gap-1">
                <Link to="/contact">
                  <Phone className="h-3 w-3" />
                  Contact Support
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
