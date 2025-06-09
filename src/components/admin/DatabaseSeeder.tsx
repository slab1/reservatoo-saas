
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Database, CheckCircle, AlertCircle } from 'lucide-react';
import { databaseSeeder } from '@/utils/database-seeder';

export function DatabaseSeeder() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedingComplete, setSeedingComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    setError(null);
    setSeedingComplete(false);

    try {
      await databaseSeeder.seedDatabase();
      setSeedingComplete(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seed database');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-6 w-6" />
          Database Seeder
        </CardTitle>
        <CardDescription>
          Populate your Supabase database with sample restaurants, locations, tables, and menu items.
          This will help you test the application with realistic data.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {seedingComplete && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Database seeding completed successfully! You can now browse restaurants and make reservations.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <h4 className="font-semibold">What will be created:</h4>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• 3 Sample restaurants (Italian, Seafood, Indian)</li>
            <li>• 3 Restaurant locations</li>
            <li>• 36 Tables across all locations</li>
            <li>• 4 Menu categories</li>
            <li>• Sample menu items</li>
            <li>• Test user profiles and roles</li>
          </ul>
        </div>

        <Button 
          onClick={handleSeedDatabase} 
          disabled={isSeeding || seedingComplete}
          className="w-full"
        >
          {isSeeding ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Seeding Database...
            </>
          ) : seedingComplete ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Database Seeded
            </>
          ) : (
            <>
              <Database className="mr-2 h-4 w-4" />
              Seed Database
            </>
          )}
        </Button>

        {seedingComplete && (
          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground mb-3">
              Next steps after seeding:
            </p>
            <div className="space-y-2">
              <Button variant="outline" asChild className="w-full">
                <a href="/restaurants">Browse Restaurants</a>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <a href="/admin">Admin Dashboard</a>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
