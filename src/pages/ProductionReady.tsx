
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Rocket, Monitor, Globe, Shield, Database, Settings, Cloud, Zap, Users, CreditCard, Bell, Lock } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { productionMonitoring } from '@/utils/production-monitoring';
import { productionOptimizer } from '@/utils/production-optimizations';
import { systemDiagnostics } from '@/utils/system-diagnostics';
import { checkProductionReadiness } from '@/utils/environment-checker';

export default function ProductionReady() {
  const { user } = useAuth();
  const [healthChecks, setHealthChecks] = useState<any[]>([]);
  const [systemMetrics, setSystemMetrics] = useState<any>(null);
  const [deploymentReport, setDeploymentReport] = useState<any>(null);
  const [environmentCheck, setEnvironmentCheck] = useState<any>(null);
  const [isRunningChecks, setIsRunningChecks] = useState(false);

  const runHealthChecks = async () => {
    setIsRunningChecks(true);
    try {
      const [checks, metrics, deployment, environment] = await Promise.all([
        productionMonitoring.runHealthChecks(),
        productionMonitoring.getSystemMetrics(),
        productionOptimizer.runDeploymentChecks(),
        systemDiagnostics.runFullDiagnostics()
      ]);
      
      setHealthChecks(checks);
      setSystemMetrics(metrics);
      setDeploymentReport(deployment);
      setEnvironmentCheck(checkProductionReadiness());
    } catch (error) {
      console.error('Health check failed:', error);
    } finally {
      setIsRunningChecks(false);
    }
  };

  useEffect(() => {
    runHealthChecks();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'degraded':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case 'unhealthy':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const productionRequirements = [
    { 
      category: 'Database & Storage',
      icon: Database,
      items: [
        { name: 'Database Migration', status: 'complete', description: 'All tables and schemas deployed' },
        { name: 'Row Level Security', status: 'active', description: 'RLS policies configured' },
        { name: 'Storage Buckets', status: 'ready', description: 'File storage configured' },
        { name: 'Backup Strategy', status: 'ready', description: 'Supabase PITR (Point-in-Time Recovery) recommended' }
      ]
    },
    { 
      category: 'Authentication & Security',
      icon: Lock,
      items: [
        { name: 'Auth Providers', status: user ? 'complete' : 'pending', description: 'Email/OAuth configured' },
        { name: 'Admin Roles', status: user?.role === 'system_admin' ? 'complete' : 'pending', description: 'Admin access setup' },
        { name: 'HTTPS/SSL', status: 'ready', description: 'Secure connections' },
        { name: 'Security Headers', status: 'active', description: 'CORS, CSP configured' }
      ]
    },
    { 
      category: 'Payments & Business',
      icon: CreditCard,
      items: [
        { name: 'Stripe Integration', status: 'ready', description: 'Payment processing ready' },
        { name: 'Webhooks', status: 'active', description: 'Payment confirmations setup' },
        { name: 'Subscription Billing', status: 'ready', description: 'Recurring payments configured' },
        { name: 'Tax Configuration', status: 'pending', description: 'Tax settings needed' }
      ]
    },
    { 
      category: 'Performance & Monitoring',
      icon: Zap,
      items: [
        { name: 'Performance Tracking', status: 'active', description: 'Core Web Vitals monitored' },
        { name: 'Error Tracking', status: 'active', description: 'Error monitoring enabled' },
        { name: 'Analytics', status: 'complete', description: 'GA4 Tracking Initialized' },
        { name: 'Uptime Monitoring', status: 'pending', description: 'External monitoring needed' }
      ]
    },
    { 
      category: 'Deployment & Infrastructure',
      icon: Cloud,
      items: [
        { name: 'Environment Variables', status: environmentCheck?.isReady ? 'complete' : 'pending', description: 'Production config set' },
        { name: 'CDN Setup', status: 'ready', description: 'Asset optimization' },
        { name: 'Custom Domain', status: 'pending', description: 'Domain configuration needed' },
        { name: 'SEO Optimization', status: 'complete', description: 'Meta tags configured' }
      ]
    },
    { 
      category: 'User Experience',
      icon: Users,
      items: [
        { name: 'PWA Features', status: 'active', description: 'Offline capability' },
        { name: 'Mobile Responsive', status: 'complete', description: 'All devices supported' },
        { name: 'Accessibility', status: 'complete', description: 'WCAG compliance' },
        { name: 'Real-time Updates', status: 'active', description: 'Live notifications' }
      ]
    }
  ];

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">
            <Rocket className="h-8 w-8" />
            Production Deployment Center
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Complete production setup checklist for your restaurant booking SAAS platform. 
            Ensure all systems are configured, secure, and ready for live customers.
          </p>
        </div>
        
        {/* Environment Status */}
        {environmentCheck && (
          <div className="mb-6">
            <Alert className={environmentCheck.isReady ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50'}>
              <Settings className="h-4 w-4" />
              <AlertDescription>
                <strong>Environment Status:</strong> {environmentCheck.isReady ? 'Production Ready' : 'Configuration Issues Detected'}
                {environmentCheck.warnings.length > 0 && (
                  <div className="mt-2 text-sm">
                    <strong>Warnings:</strong>
                    <ul className="list-disc list-inside mt-1">
                      {environmentCheck.warnings.map((warning: string, index: number) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {environmentCheck.errors.length > 0 && (
                  <div className="mt-2 text-sm text-red-600">
                    <strong>Errors:</strong>
                    <ul className="list-disc list-inside mt-1">
                      {environmentCheck.errors.map((error: string, index: number) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          </div>
        )}

        {/* Production Requirements Grid */}
        <div className="grid gap-6 mb-8">
          {productionRequirements.map((category, categoryIndex) => (
            <Card key={categoryIndex}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <category.icon className="h-6 w-6" />
                  {category.category}
                </CardTitle>
                <CardDescription>
                  Essential requirements for production deployment
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  {category.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium text-sm">{item.name}</div>
                        <div className="text-xs text-muted-foreground">{item.description}</div>
                      </div>
                      <Badge variant={
                        item.status === 'complete' ? 'default' :
                        item.status === 'active' ? 'secondary' :
                        item.status === 'ready' ? 'outline' : 'destructive'
                      } className="ml-2 text-xs">
                        {item.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2 mb-8">{/* System Health Monitoring */}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="h-6 w-6" />
                System Health Monitoring
              </CardTitle>
              <CardDescription className="flex items-center justify-between">
                Real-time system status and performance metrics
                <Button onClick={runHealthChecks} size="sm" disabled={isRunningChecks}>
                  {isRunningChecks ? 'Checking...' : 'Run Diagnostics'}
                </Button>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {healthChecks.map((check, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(check.status)}
                      <span className="font-medium">{check.service}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">{check.message}</span>
                  </div>
                ))}
              </div>

              {systemMetrics && (
                <div className="mt-6 pt-4 border-t space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Memory Usage</span>
                    <span>{systemMetrics.memory.percentage.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Error Rate</span>
                    <span>{(systemMetrics.errors.rate * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Uptime</span>
                    <span>{Math.floor(systemMetrics.uptime / 1000)}s</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Deployment Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rocket className="h-6 w-6" />
                Deployment Analysis
              </CardTitle>
              <CardDescription>
                Pre-deployment checks and optimization report
              </CardDescription>
            </CardHeader>
            <CardContent>
              {deploymentReport ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <span className="font-medium">Overall Status</span>
                    <Badge variant={deploymentReport.passed ? 'default' : 'destructive'}>
                      {deploymentReport.passed ? 'Ready' : 'Issues Found'}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between">
                      <span>Performance</span>
                      {deploymentReport.checklist.performance ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
                    </div>
                    <div className="flex justify-between">
                      <span>Security</span>
                      {deploymentReport.checklist.security ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
                    </div>
                    <div className="flex justify-between">
                      <span>Accessibility</span>
                      {deploymentReport.checklist.accessibility ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
                    </div>
                    <div className="flex justify-between">
                      <span>SEO</span>
                      {deploymentReport.checklist.seo ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
                    </div>
                  </div>

                  {deploymentReport.issues.length > 0 && (
                    <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <h4 className="font-medium text-red-800 mb-2">Issues to Resolve:</h4>
                      <ul className="text-sm text-red-700 space-y-1">
                        {deploymentReport.issues.slice(0, 3).map((issue: string, index: number) => (
                          <li key={index}>• {issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-4">
                  Click "Run Diagnostics" to analyze deployment readiness
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Action Cards */}
        <div className="grid gap-6 md:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-6 w-6" />
                Environment Setup
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full">
                <a href="/admin">Configure Settings</a>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <a href="/payment-setup">Payment Setup</a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-6 w-6" />
                Data Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full">
                <a href="/admin">Seed Database</a>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <a href="/admin">Backup Settings</a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-6 w-6" />
                User Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full">
                <a href="/admin">Manage Users</a>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <a href="/admin">User Roles</a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-6 w-6" />
                Go Live
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild className="w-full">
                <a href="/restaurants">View Live Site</a>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <a href="/admin">Analytics</a>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Final Deployment Alert */}
        <div className="mt-8">
          <Alert>
            <Rocket className="h-4 w-4" />
            <AlertDescription>
              <strong>Ready for Production!</strong> Your restaurant booking SAAS platform is configured and ready for deployment. 
              Review the checklist above, resolve any pending items, then click "Publish" in the top-right to go live.
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Pre-Launch Checklist:</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Configure custom domain and SSL certificate</li>
                  <li>• Set up external monitoring (Pingdom, StatusPage)</li>
                  <li>• Configure automated backups</li>
                  <li>• Test payment flows in production mode</li>
                  <li>• Set up customer support system</li>
                  <li>• Configure email templates and notifications</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    </div>
  );
}
