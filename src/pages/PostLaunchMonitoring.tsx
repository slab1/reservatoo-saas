import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { productionMonitoring } from '@/utils/production-monitoring';
import { errorTracker } from '@/utils/error-tracking';
import { systemHealthMonitor } from '@/utils/system-health';
import { toast } from 'sonner';
import {
  AlertRule,
  MetricSnapshot,
  TriggeredAlert,
  METRIC_LABELS,
  activeBreaches,
  evaluateRules,
  loadAlertRules,
  saveAlertRules,
  resetAlertRules,
} from '@/utils/alerting';
import { RefreshCw, AlertTriangle, CheckCircle, Clock, Users, CreditCard, Database, Server, TrendingUp, TrendingDown, BellRing } from 'lucide-react';

interface SystemMetric {
  name: string;
  value: string | number;
  status: 'healthy' | 'warning' | 'critical';
  trend?: 'up' | 'down' | 'stable';
}

interface RecentError {
  id: string;
  message: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  context: string;
}

interface StripeEvent {
  id: string;
  type: string;
  status: string;
  reservation_id: string | null;
  processed_at: string;
}

interface DatabaseMetric {
  table: string;
  query_count: number;
  avg_time_ms: number;
  p99_time_ms: number;
}

export default function PostLaunchMonitoring() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<SystemMetric[]>([]);
  const [recentErrors, setRecentErrors] = useState<RecentError[]>([]);
  const [stripeEvents, setStripeEvents] = useState<StripeEvent[]>([]);
  const [dbMetrics, setDbMetrics] = useState<DatabaseMetric[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [rules, setRules] = useState<AlertRule[]>(() => loadAlertRules());
  const [draftRules, setDraftRules] = useState<AlertRule[]>(() => loadAlertRules());
  const [snapshot, setSnapshot] = useState<MetricSnapshot | null>(null);
  const [alertHistory, setAlertHistory] = useState<TriggeredAlert[]>([]);
  const lastFiredRef = useRef<Record<string, number>>({});
  const rulesRef = useRef<AlertRule[]>(rules);
  rulesRef.current = rules;

  const fetchMetrics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get system metrics from production monitoring
      const systemMetrics = productionMonitoring.getSystemMetrics();
      const errorStats = errorTracker.getErrorStats();

      // Probe real database latency (indexed `select id limit 1`).
      const health = await systemHealthMonitor.performHealthCheck();
      const dbLatency = Math.round(health.details.databaseLatency ?? 0);

      // Get recent errors from error tracker
      const errors = errorStats.recentErrors.slice(0, 10);

      // These monitoring tables are not part of the generated types.
      const db = supabase as any;

      // Fetch Stripe processed events
      const { data: stripeData } = await db
        .from('stripe_processed_events')
        .select('event_id, event_type, reservation_id, processed_at')
        .order('processed_at', { ascending: false })
        .limit(20);

      // Fetch database performance metrics (optional table)
      const { data: dbData } = await db
        .from('performance_metrics')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(10);

      const uptimeMinutes = Math.round(systemMetrics.uptime / 60000);
      const errorRate = Number((systemMetrics.errors.rate * 100).toFixed(2));
      const avgLoadTime = Number(systemMetrics.performance?.avgLoadTime ?? 0);
      const memoryUsage = Math.round(systemMetrics.memory?.percentage ?? 0);

      const nextSnapshot: MetricSnapshot = {
        errorRate,
        dbLatency,
        errorsLastHour: errorStats.lastHour,
        memoryUsage,
        avgLoadTime,
      };

      // Build system metrics array
      const newMetrics: SystemMetric[] = [
        {
          name: 'Session Uptime',
          value: `${uptimeMinutes} min`,
          status: 'healthy'
        },
        {
          name: 'Error Rate',
          value: `${errorRate}%`,
          status: errorRate > 1 ? 'critical' : errorRate > 0.5 ? 'warning' : 'healthy',
          trend: 'stable'
        },
        {
          name: 'Errors (last hour)',
          value: errorStats.lastHour,
          status: errorStats.lastHour > 10 ? 'critical' : errorStats.lastHour > 0 ? 'warning' : 'healthy',
          trend: 'stable'
        },
        {
          name: 'Stripe Events Processed',
          value: stripeData?.length ?? 0,
          status: 'healthy'
        },
        {
          name: 'DB Latency',
          value: `${dbLatency}ms`,
          status: !health.database ? 'critical' : dbLatency > 1500 ? 'critical' : dbLatency > 500 ? 'warning' : 'healthy',
          trend: 'stable'
        },
        {
          name: 'Avg Page Load',
          value: `${avgLoadTime}ms`,
          status: avgLoadTime > 3000 ? 'warning' : 'healthy'
        },
        {
          name: 'Memory Usage',
          value: `${memoryUsage}%`,
          status: memoryUsage > 85 ? 'warning' : 'healthy'
        }
      ];
      
      // Transform Stripe data
      const transformedStripeEvents: StripeEvent[] = stripeData ? stripeData.map((event: any) => ({
        id: event.event_id,
        type: event.event_type,
        status: 'processed',
        reservation_id: event.reservation_id,
        processed_at: event.processed_at
      })) : [];
      
      // Transform error data
      const transformedErrors: RecentError[] = errors.map((err: any) => ({
        id: err.id || Math.random().toString(36).substr(2, 9),
        message: err.message || err.error?.message || 'Unknown error',
        timestamp: err.timestamp || new Date().toISOString(),
        severity: err.severity || 'medium',
        context: err.context || err.page || 'unknown'
      }));
      
      setMetrics(newMetrics);
      setRecentErrors(transformedErrors);
      setStripeEvents(transformedStripeEvents);
      setLastUpdated(new Date().toLocaleString());
      setSnapshot(nextSnapshot);

      // Evaluate alerting rules against the fresh snapshot.
      const fired = evaluateRules(nextSnapshot, rulesRef.current, lastFiredRef.current);
      if (fired.length > 0) {
        const now = Date.now();
        fired.forEach((alertItem) => {
          lastFiredRef.current[alertItem.ruleId] = now;

          if (alertItem.severity === 'critical') {
            toast.error(alertItem.label, { description: alertItem.message });
          } else {
            toast.warning(alertItem.label, { description: alertItem.message });
          }

          errorTracker.captureError(
            new Error(`[ALERT:${alertItem.severity}] ${alertItem.label} — ${alertItem.message}`),
            { component: 'PostLaunchMonitoring', action: 'alert-rule-triggered' } as any,
          );
        });

        setAlertHistory((prev) => [...fired, ...prev].slice(0, 50));
      }
      
    } catch (err) {
      console.error('Error fetching metrics:', err);
      setError('Failed to load monitoring data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000);
    
    return () => clearInterval(interval);
  }, [fetchMetrics]);

  const updateDraftRule = (id: string, patch: Partial<AlertRule>) => {
    setDraftRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleSaveRules = () => {
    saveAlertRules(draftRules);
    setRules(draftRules.map((r) => ({ ...r })));
    lastFiredRef.current = {};
    toast.success('Alert thresholds saved');
  };

  const handleResetRules = () => {
    const defaults = resetAlertRules();
    setDraftRules(defaults);
    setRules(defaults.map((r) => ({ ...r })));
    lastFiredRef.current = {};
    toast.success('Alert thresholds reset to defaults');
  };

  const currentBreaches = snapshot ? activeBreaches(snapshot, rules) : [];

  const getStatusColor = (status: 'healthy' | 'warning' | 'critical') => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'critical':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: 'healthy' | 'warning' | 'critical') => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getSeverityColor = (severity: 'low' | 'medium' | 'high' | 'critical') => {
    switch (severity) {
      case 'low':
        return 'bg-blue-100 text-blue-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'critical':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user || (user.role !== 'superadmin' && user.role !== 'system_admin')) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            This page requires superadmin or system_admin privileges.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Post-Launch Monitoring</h1>
            <p className="text-muted-foreground">Real-time system health and performance</p>
          </div>
          <Button onClick={fetchMetrics} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Last Updated */}
        <div className="text-sm text-muted-foreground">
          Last updated: {lastUpdated}
        </div>

        {/* System Metrics Overview */}
        <Card>
          <CardHeader>
            <CardTitle>System Health Overview</CardTitle>
            <CardDescription>Key performance indicators at a glance</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {metrics.map((metric) => (
                  <Card key={metric.name} className={metric.status === 'critical' ? 'border-red-500' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">{metric.name}</p>
                          <p className="text-2xl font-bold">{metric.value}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(metric.status)}
                          {metric.trend && (
                            metric.trend === 'up' ? (
                              <TrendingUp className="h-4 w-4 text-green-500" />
                            ) : metric.trend === 'down' ? (
                              <TrendingDown className="h-4 w-4 text-red-500" />
                            ) : (
                              <div className="h-4 w-4" />
                            )
                          )}
                        </div>
                      </div>
                      <div className="mt-2">
                        <Badge className={getStatusColor(metric.status)}>
                          {metric.status.charAt(0).toUpperCase() + metric.status.slice(1)}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs for Detailed Views */}
        <Tabs defaultValue="errors" className="space-y-4">
          <TabsList>
            <TabsTrigger value="alerts">
              Alerts
              {currentBreaches.length > 0 && (
                <Badge className="ml-2 bg-red-500">{currentBreaches.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="errors">Recent Errors</TabsTrigger>
            <TabsTrigger value="stripe">Stripe Events</TabsTrigger>
            <TabsTrigger value="database">Database Metrics</TabsTrigger>
            <TabsTrigger value="checklist">Post-Launch Checklist</TabsTrigger>
          </TabsList>

          {/* Alerts Tab */}
          <TabsContent value="alerts" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BellRing className="h-5 w-5" />
                  Active Alerts
                </CardTitle>
                <CardDescription>Rules currently breaching their threshold</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {currentBreaches.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <CheckCircle className="h-10 w-10 text-green-500 mb-3" />
                    <p className="text-muted-foreground">All metrics are within their thresholds</p>
                  </div>
                ) : (
                  currentBreaches.map((a) => (
                    <Alert key={a.ruleId} variant={a.severity === 'critical' ? 'destructive' : 'default'}>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>{a.label}</AlertTitle>
                      <AlertDescription>{a.message}</AlertDescription>
                    </Alert>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Alert Thresholds</CardTitle>
                <CardDescription>
                  Set the level at which each metric raises an alert. Saved to this browser.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Enabled</TableHead>
                      <TableHead>Rule</TableHead>
                      <TableHead>Metric</TableHead>
                      <TableHead>Condition</TableHead>
                      <TableHead>Threshold</TableHead>
                      <TableHead>Severity</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {draftRules.map((rule) => (
                      <TableRow key={rule.id}>
                        <TableCell>
                          <Switch
                            checked={rule.enabled}
                            onCheckedChange={(checked) => updateDraftRule(rule.id, { enabled: checked })}
                            aria-label={`Enable ${rule.label}`}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{rule.label}</TableCell>
                        <TableCell>{METRIC_LABELS[rule.metric]}</TableCell>
                        <TableCell>{rule.comparator === 'gt' ? 'above' : 'below'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step="any"
                              className="w-28"
                              value={rule.threshold}
                              onChange={(e) =>
                                updateDraftRule(rule.id, { threshold: Number(e.target.value) })
                              }
                              aria-label={`Threshold for ${rule.label}`}
                            />
                            <span className="text-sm text-muted-foreground">{rule.unit}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={rule.severity === 'critical' ? 'destructive' : 'secondary'}>
                            {rule.severity}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex gap-2 mt-4">
                  <Button onClick={handleSaveRules}>Save thresholds</Button>
                  <Button variant="outline" onClick={handleResetRules}>Reset to defaults</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Alert History</CardTitle>
                <CardDescription>Last 50 alerts raised in this session</CardDescription>
              </CardHeader>
              <CardContent>
                {alertHistory.length === 0 ? (
                  <p className="text-muted-foreground py-6 text-center">No alerts have fired yet</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>Rule</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Threshold</TableHead>
                        <TableHead>Severity</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alertHistory.map((a, i) => (
                        <TableRow key={`${a.ruleId}-${a.timestamp}-${i}`}>
                          <TableCell>{new Date(a.timestamp).toLocaleTimeString()}</TableCell>
                          <TableCell>{a.label}</TableCell>
                          <TableCell>{a.value}{a.unit}</TableCell>
                          <TableCell>{a.threshold}{a.unit}</TableCell>
                          <TableCell>
                            <Badge className={getSeverityColor(a.severity === 'critical' ? 'critical' : 'medium')}>
                              {a.severity}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Recent Errors Tab */}
          <TabsContent value="errors">
            <Card>
              <CardHeader>
                <CardTitle>Recent Errors</CardTitle>
                <CardDescription>Last 10 errors captured by errorTracker</CardDescription>
              </CardHeader>
              <CardContent>
                {recentErrors.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                    <p className="text-muted-foreground">No errors detected</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>Context</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentErrors.map((err) => (
                        <TableRow key={err.id}>
                          <TableCell className="font-mono text-sm">
                            {new Date(err.timestamp).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge className={getSeverityColor(err.severity)}>
                              {err.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-[300px] truncate">{err.message}</TableCell>
                          <TableCell className="font-mono text-sm">{err.context}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Stripe Events Tab */}
          <TabsContent value="stripe">
            <Card>
              <CardHeader>
                <CardTitle>Stripe Webhook Events</CardTitle>
                <CardDescription>Last 20 processed events with idempotency</CardDescription>
              </CardHeader>
              <CardContent>
                {stripeEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No Stripe events processed yet</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Event ID</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Reservation</TableHead>
                        <TableHead>Processed At</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stripeEvents.map((event) => (
                        <TableRow key={event.id}>
                          <TableCell className="font-mono text-sm max-w-[200px] truncate">
                            {event.id}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{event.type}</Badge>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {event.reservation_id || 'N/A'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {new Date(event.processed_at).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Database Metrics Tab */}
          <TabsContent value="database">
            <Card>
              <CardHeader>
                <CardTitle>Database Performance</CardTitle>
                <CardDescription>Query performance and slow query analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-12">
                  <Database className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Database metrics coming soon</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Check Supabase Dashboard for detailed query analytics
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Post-Launch Checklist Tab */}
          <TabsContent value="checklist">
            <Card>
              <CardHeader>
                <CardTitle>Post-Launch Checklist</CardTitle>
                <CardDescription>Track completion of post-launch tasks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Week 1 Tasks */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Week 1 Tasks</h3>
                    
                    <div className="space-y-3">
                      <ChecklistItem 
                        task="Enable Leaked Password Protection in Supabase Dashboard" 
                        status="pending" 
                        priority="critical"
                        description="Auth → Providers → Email → Enable Leaked Password Protection"
                      />
                      <ChecklistItem 
                        task="Monitor error rates" 
                        status="in-progress" 
                        priority="high"
                        description="Check errorTracker logs daily"
                      />
                      <ChecklistItem 
                        task="Verify Stripe webhook processing" 
                        status="in-progress" 
                        priority="high"
                        description="Confirm events appear in stripe_processed_events table"
                      />
                      <ChecklistItem 
                        task="Check Realtime channel performance" 
                        status="pending" 
                        priority="high"
                        description="Monitor Supabase Realtime metrics"
                      />
                      <ChecklistItem 
                        task="Validate PWA install on mobile" 
                        status="pending" 
                        priority="medium"
                        description="Test on iOS and Android devices"
                      />
                    </div>
                  </div>

                  {/* Week 2 Tasks */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Week 2 Tasks</h3>
                    
                    <div className="space-y-3">
                      <ChecklistItem 
                        task="Add composite index on notifications" 
                        status="completed" 
                        priority="medium"
                        description="Migration: 20260802130000_add_notifications_composite_index.sql"
                      />
                      <ChecklistItem 
                        task="Wire errorTracker to Sentry" 
                        status="pending" 
                        priority="medium"
                        description="Add Sentry SDK and configure DSN"
                      />
                      <ChecklistItem 
                        task="Add vite-imagetools if LCP > 2.5s" 
                        status="pending" 
                        priority="low"
                        description="Monitor Web Vitals and optimize if needed"
                      />
                      <ChecklistItem 
                        task="Review SECURITY DEFINER grants" 
                        status="completed" 
                        priority="medium"
                        description="Migration: 20260802034408_62b2849d-11a3-46fc-8ad9-5a39e95de166.sql"
                      />
                      <ChecklistItem 
                        task="Enable Supabase connection pooling" 
                        status="pending" 
                        priority="medium"
                        description="When approaching 500 concurrent users"
                      />
                    </div>
                  </div>

                  {/* Scaling Tasks */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Scaling Tasks</h3>
                    
                    <div className="space-y-3">
                      <ChecklistItem 
                        task="Consider Realtime → polling switch" 
                        status="pending" 
                        priority="low"
                        description="If Realtime fan-out becomes costly (>200 subscribers)"
                      />
                      <ChecklistItem 
                        task="Bump Supabase compute tier" 
                        status="pending" 
                        priority="low"
                        description="When database load requires more resources"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Checklist Item Component
interface ChecklistItemProps {
  task: string;
  status: 'completed' | 'in-progress' | 'pending' | 'blocked';
  priority: 'critical' | 'high' | 'medium' | 'low';
  description?: string;
}

function ChecklistItem({ task, status, priority, description }: ChecklistItemProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-gray-100 text-gray-800';
      case 'blocked':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityIcon = () => {
    switch (priority) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'high':
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'medium':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'low':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-2">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            {getPriorityIcon()}
            <h4 className="font-medium">{task}</h4>
          </div>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        <Badge className={getStatusColor()}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Badge>
      </div>
    </div>
  );
}
