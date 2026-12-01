import { ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  message?: string;
  count?: number;
}

export function LoadingState({ message = "Loading...", count = 3 }: LoadingStateProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{message}</p>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-10 w-full animate-pulse rounded-md bg-muted"
        />
      ))}
    </div>
  );
}

export function InlineLoading({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex items-center justify-center py-4">
      <Loader2 className="h-4 w-4 animate-spin mr-2" />
      <span className="text-sm text-muted-foreground">{message}</span>
    </div>
  );
}

export function ButtonLoading({ loading }: { loading: boolean }) {
  if (!loading) return null;
  return <Loader2 className="h-4 w-4 animate-spin" />;
}