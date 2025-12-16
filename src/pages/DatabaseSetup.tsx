import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export default function DatabaseSetup() {
  const navigate = useNavigate();
  
  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Database Setup</h1>
          <p className="text-muted-foreground">
            Database configuration completed
          </p>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Database Ready</CardTitle>
            <CardDescription>
              Test data seeding tools have been removed for production security
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Your database is configured and ready to use. The system is fully operational.
            </p>
            <Button onClick={() => navigate('/admin')}>
              Go to Admin Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
