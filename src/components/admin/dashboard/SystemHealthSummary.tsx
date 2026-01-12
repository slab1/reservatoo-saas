
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Activity, Database, Server, Zap } from 'lucide-react';
import { dbOptimizer } from '@/utils/database-optimizer';
import { errorMonitor } from '@/utils/error-monitoring';
import { restaurantCache } from '@/utils/advanced-cache-manager';
import { performanceTracker } from '@/utils/performance-tracker';

interface SystemHealthSummaryProps {
  onViewFullReport: () => void;
}

export function SystemHealthSummary({ onViewFullReport }: SystemHealthSummaryProps) {
  const [dbHealth, setDbHealth] = useState<any>(null);
  const [errorStats, setErrorStats] = useState<any>(null);
  const [cacheStats, setCacheStats] = useState<any>(null);
  const [performanceStats, setPerformanceStats] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setDbHealth(await dbOptimizer.testDatabaseHealth());
        setErrorStats(errorMonitor.getErrorStats());
        setCacheStats(restaurantCache.getStats());
        setPerformanceStats(performanceTracker.getPerformanceStats());
      } catch (error) {
        console.error('Failed to fetch system stats:', error);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-500" />
          System Health Summary
        </CardTitle>
        <CardDescription>Current status of platform services</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Database</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${dbHealth?.isHealthy ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className={`text-xs font-semibold uppercase ${dbHealth?.isHealthy ? 'text-green-600' : 'text-red-600'}`}>
                {dbHealth?.isHealthy ? 'Operational' : 'Issue'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">API Performance</span>
            </div>
            <span className="text-xs font-semibold text-blue-600 uppercase">
              {performanceStats?.averageDuration ? `${performanceStats.averageDuration}ms` : '---'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Cache Hit Rate</span>
            </div>
            <span className="text-xs font-semibold text-purple-600 uppercase">
              {cacheStats?.hitRate ? `${cacheStats.hitRate.toFixed(1)}%` : '---'}
            </span>
          </div>

          <Button 
            variant="outline" 
            className="w-full mt-2" 
            size="sm"
            onClick={onViewFullReport}
          >
            View Full Health Report
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
