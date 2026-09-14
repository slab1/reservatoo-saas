import React, { useEffect, useState } from 'react';
import { Badge } from "@/components/ui/badge";
import { Activity, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { systemHealthMonitor } from '@/utils/system-health';
import { productionMonitoring } from '@/utils/production-monitoring';
import { systemDiagnostics } from '@/utils/system-diagnostics';

type SystemStatus = 'operational' | 'degraded' | 'outage';

export const SystemStatusIndicator = () => {
  const [status, setStatus] = useState<SystemStatus>('operational');
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  
  useEffect(() => {
    const updateStatus = () => {
      try {
        const health = systemHealthMonitor.getLastHealthCheck();
        const systemStatus = systemHealthMonitor.getSystemStatus();
        const diagnostics = systemDiagnostics.getSystemHealth();
        
        if (health) {
          setLastCheck(health.timestamp);
        }
        
        // Determine status based on multiple health checks
        if (systemStatus === 'unhealthy' || 
            diagnostics.errors.count > 5 || 
            diagnostics.memory.percentage > 90 ||
            !diagnostics.network.online) {
          setStatus('outage');
        } else if (systemStatus === 'degraded' || 
                   diagnostics.errors.count > 0 || 
                   diagnostics.memory.percentage > 80 ||
                   diagnostics.storage.localStorage.percentage > 80) {
          setStatus('degraded');
        } else {
          setStatus('operational');
        }
      } catch (error) {
        console.error('Error checking system status:', error);
        setStatus('degraded');
      }
    };
    
    // Initial check
    updateStatus();
    
    // Check every 30 seconds
    const interval = setInterval(updateStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const getStatusConfig = (s: SystemStatus) => {
    switch (s) {
      case 'operational':
        return { color: "bg-green-500", label: "All Systems Operational", icon: CheckCircle, variant: "outline" as const };
      case 'degraded':
        return { color: "bg-yellow-500", label: "Degraded Performance", icon: AlertTriangle, variant: "secondary" as const };
      case 'outage':
        return { color: "bg-red-500", label: "System Outage", icon: XCircle, variant: "destructive" as const };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  const formatTime = (date: Date | null) => {
    if (!date) return 'Never';
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full border bg-background/50 backdrop-blur-sm text-sm cursor-help hover:bg-accent transition-colors">
            <span className={`relative flex h-2.5 w-2.5`}>
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${config.color} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${config.color}`}></span>
            </span>
            <span className="hidden sm:inline font-medium text-xs">{config.label}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="space-y-1">
            <p className="font-semibold">System Status</p>
            <p className="text-xs text-muted-foreground">Last checked: {formatTime(lastCheck)}</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
