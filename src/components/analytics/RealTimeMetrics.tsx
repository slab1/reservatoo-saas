
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Activity, 
  Users, 
  Clock, 
  TrendingUp,
  Zap,
  Signal
} from "lucide-react";
import { supabase } from '@/integrations/supabase/client';

interface RealTimeData {
  activeUsers: number;
  currentReservations: number;
  systemLoad: number;
  responseTime: number;
  errorRate: number;
  lastUpdated: Date;
}

export const RealTimeMetrics: React.FC = () => {
  const [realTimeData, setRealTimeData] = useState<RealTimeData>({
    activeUsers: 0,
    currentReservations: 0,
    systemLoad: 0,
    responseTime: 0,
    errorRate: 0,
    lastUpdated: new Date()
  });

  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize real-time data
    fetchRealTimeData();

    // Set up real-time subscription
    const channel = supabase.channel('realtime-metrics')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'reservations'
      }, () => {
        fetchRealTimeData();
      })
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
      });

    // Update metrics every 5 seconds
    const interval = setInterval(fetchRealTimeData, 5000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  const fetchRealTimeData = async () => {
    try {
      // Fetch current reservations
      const { data: reservations } = await supabase
        .from('reservations')
        .select('*')
        .eq('reservation_date', new Date().toISOString().split('T')[0])
        .in('status', ['confirmed', 'pending']);

      // Mock real-time metrics (in production, these would come from monitoring systems)
      const mockData: RealTimeData = {
        activeUsers: Math.floor(Math.random() * 150) + 50,
        currentReservations: reservations?.length || 0,
        systemLoad: Math.random() * 100,
        responseTime: Math.random() * 200 + 50,
        errorRate: Math.random() * 2,
        lastUpdated: new Date()
      };

      setRealTimeData(mockData);
    } catch (error) {
      console.error('Error fetching real-time data:', error);
    }
  };

  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) return 'text-green-600';
    if (value <= thresholds.warning) return 'text-yellow-600';
    return 'text-red-600';
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Real-Time Metrics</h3>
          <p className="text-sm text-muted-foreground">
            Last updated: {formatTime(realTimeData.lastUpdated)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Signal className={`h-4 w-4 ${isConnected ? 'text-green-600' : 'text-red-600'}`} />
          <Badge variant={isConnected ? 'default' : 'destructive'}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{realTimeData.activeUsers}</div>
            <p className="text-xs text-muted-foreground">
              Currently online
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Current Reservations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{realTimeData.currentReservations}</div>
            <p className="text-xs text-muted-foreground">
              Today's bookings
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">System Load</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(realTimeData.systemLoad, { good: 50, warning: 80 })}`}>
              {realTimeData.systemLoad.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              CPU utilization
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(realTimeData.responseTime, { good: 100, warning: 200 })}`}>
              {realTimeData.responseTime.toFixed(0)}ms
            </div>
            <p className="text-xs text-muted-foreground">
              Average API response
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(realTimeData.errorRate, { good: 1, warning: 3 })}`}>
              {realTimeData.errorRate.toFixed(2)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Error percentage
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            <Activity className={`h-4 w-4 ${isConnected ? 'text-green-600' : 'text-red-600'}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {realTimeData.systemLoad < 80 && realTimeData.errorRate < 2 ? '✓' : '⚠'}
            </div>
            <p className="text-xs text-muted-foreground">
              System health
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
