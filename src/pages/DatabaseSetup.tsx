
import { DatabaseSeeder } from '@/components/admin/DatabaseSeeder';

export default function DatabaseSetup() {
  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Database Setup</h1>
          <p className="text-muted-foreground">
            Set up your restaurant booking system with sample data
          </p>
        </div>
        
        <DatabaseSeeder />
      </div>
    </div>
  );
}
