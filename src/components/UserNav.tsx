
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { User, LogOut } from 'lucide-react';

export function UserNav() {
  const { user, logout } = useAuth();
  
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/login">Log in</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/signup">Sign up</Link>
        </Button>
      </div>
    );
  }
  
  return (
    <div className="flex items-center gap-2">
      <Link to="/profile" className="text-sm font-medium hover:underline">
        {user.name}
      </Link>
      <Button asChild variant="ghost" size="icon">
        <Link to="/profile">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground">
            <User className="h-4 w-4" />
          </div>
        </Link>
      </Button>
    </div>
  );
}
