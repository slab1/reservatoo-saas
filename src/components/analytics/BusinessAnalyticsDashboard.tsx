
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Target, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  DollarSign
} from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

interface BusinessMetric {
  id: string;
  name: string;
  value: number;
  target: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  change: number;
  status: 'good' | 'warning' | 'critical';
}

interface BusinessGoal {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  deadline: string;
  status: 'on-track' | 'at-risk' | 'behind';
}

export const BusinessAnalyticsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<BusinessMetric[]>([]);
  const [goals, setGoals] = useState<BusinessGoal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBusinessData();
  }, []);

  const fetchBusinessData = async () => {
    try {
      setLoading(true);
      
      // Mock business analytics data
      const mockMetrics: BusinessMetric[] = [
        {
          id: '1',
          name: 'Monthly Revenue',
          value: 125000,
          target: 150000,
          unit: '$',
          trend: 'up',
          change: 12.5,
          status: 'good'
        },
        {
          id: '2',
          name: 'Customer Acquisition',
          value: 234,
          target: 300,
          unit: 'customers',
          trend: 'up',
          change: 8.3,
          status: 'warning'
        },
        {
          id: '3',
          name: 'Reservation Rate',
          value: 78.5,
          target: 85,
          unit: '%',
          trend: 'stable',
          change: 0.2,
          status: 'warning'
        },
        {
          id: '4',
          name: 'Customer Satisfaction',
          value: 4.7,
          target: 4.5,
          unit: '/5',
          trend: 'up',
          change: 0.3,
          status: 'good'
        }
      ];

      const mockGoals: BusinessGoal[] = [
        {
          id: '1',
          title: 'Increase Monthly Revenue to $200K',
          description: 'Target monthly recurring revenue through new customer acquisition and upselling',
          progress: 125000,
          target: 200000,
          deadline: '2024-12-31',
          status: 'on-track'
        },
        {
          id: '2',
          title: 'Expand to 5 New Locations',
          description: 'Open new restaurant locations in target markets',
          progress: 2,
          target: 5,
          deadline: '2024-10-31',
          status: 'at-risk'
        },
        {
          id: '3',
          title: 'Achieve 90% Customer Satisfaction',
          description: 'Maintain high service quality across all touchpoints',
          progress: 85,
          target: 90,
          deadline: '2024-09-30',
          status: 'on-track'
        }
      ];

      setMetrics(mockMetrics);
      setGoals(mockGoals);
    } catch (error) {
      console.error('Error fetching business data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good':
      case 'on-track':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'warning':
      case 'at-risk':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case 'critical':
      case 'behind':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <Target className="h-4 w-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        <span className="ml-2">Loading business analytics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Business Intelligence</h2>
          <p className="text-muted-foreground">Key metrics and strategic goals tracking</p>
        </div>
        <Button variant="outline">
          <Target className="h-4 w-4 mr-2" />
          Set New Goal
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric) => (
          <Card key={metric.id}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{metric.name}</CardTitle>
              {getTrendIcon(metric.trend)}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {metric.unit === '$' && '$'}
                {metric.value.toLocaleString()}
                {metric.unit !== '$' && ` ${metric.unit}`}
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-muted-foreground">
                  Target: {metric.unit === '$' && '$'}{metric.target.toLocaleString()}{metric.unit !== '$' && ` ${metric.unit}`}
                </p>
                <div className="flex items-center gap-1">
                  {getStatusIcon(metric.status)}
                  <span className={`text-xs ${metric.trend === 'up' ? 'text-green-600' : metric.trend === 'down' ? 'text-red-600' : 'text-gray-600'}`}>
                    {metric.change > 0 ? '+' : ''}{metric.change}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Business Goals */}
      <Card>
        <CardHeader>
          <CardTitle>Strategic Goals</CardTitle>
          <CardDescription>Track progress towards key business objectives</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {goals.map((goal) => (
              <div key={goal.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold">{goal.title}</h4>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(goal.status)}
                    <Badge variant={
                      goal.status === 'on-track' ? 'default' :
                      goal.status === 'at-risk' ? 'secondary' : 'destructive'
                    }>
                      {goal.status.replace('-', ' ')}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{goal.description}</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Progress</span>
                    <span>{goal.progress.toLocaleString()} / {goal.target.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(goal.progress / goal.target) * 100}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{Math.round((goal.progress / goal.target) * 100)}% complete</span>
                    <span>Due: {new Date(goal.deadline).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Trends */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Trends</CardTitle>
          <CardDescription>Historical performance and forecasting</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={[
              { month: 'Jan', revenue: 85000, customers: 180, satisfaction: 4.2 },
              { month: 'Feb', revenue: 92000, customers: 195, satisfaction: 4.3 },
              { month: 'Mar', revenue: 108000, customers: 210, satisfaction: 4.5 },
              { month: 'Apr', revenue: 115000, customers: 225, satisfaction: 4.6 },
              { month: 'May', revenue: 125000, customers: 234, satisfaction: 4.7 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#8884d8" strokeWidth={2} />
              <Line type="monotone" dataKey="customers" stroke="#82ca9d" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
