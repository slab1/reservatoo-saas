
import { useState } from "react";
import { Database, Gauge, Monitor, Zap, Server, Globe, Shield, BarChart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PerformanceDashboard } from "./PerformanceDashboard";

export function PerformanceScalability() {
  const [activeTab, setActiveTab] = useState("overview");

  const performanceMetrics = [
    { label: "API Response Time", value: "< 100ms", progress: 95 },
    { label: "Database Query Speed", value: "< 50ms", progress: 98 },
    { label: "Cache Hit Rate", value: "99.2%", progress: 99 },
    { label: "System Uptime", value: "99.9%", progress: 100 }
  ];

  const scalabilityFeatures = [
    {
      icon: Database,
      title: "Database Optimization",
      description: "Advanced query optimization, indexing strategies, and database sharding for maximum performance.",
      features: [
        "Automated query optimization",
        "Intelligent indexing",
        "Read/write replica support",
        "Connection pooling"
      ]
    },
    {
      icon: Zap,
      title: "Caching Strategies",
      description: "Multi-layer caching with Redis, CDN integration, and intelligent cache invalidation.",
      features: [
        "Redis cluster caching",
        "CDN edge caching",
        "Application-level caching",
        "Smart cache invalidation"
      ]
    },
    {
      icon: Monitor,
      title: "Performance Monitoring",
      description: "Real-time monitoring with alerts, performance analytics, and automated optimization.",
      features: [
        "Real-time metrics dashboard",
        "Automated alerting",
        "Performance bottleneck detection",
        "Custom SLA monitoring"
      ]
    },
    {
      icon: Gauge,
      title: "Load Testing",
      description: "Comprehensive load testing and capacity planning for peak traffic scenarios.",
      features: [
        "Automated load testing",
        "Capacity planning tools",
        "Stress testing protocols",
        "Performance regression testing"
      ]
    }
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            Performance & Scalability
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Built for enterprise scale with industry-leading performance metrics, 
            advanced caching, and comprehensive monitoring solutions.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="dashboard">Live Dashboard</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-16">
            {/* Performance Metrics */}
            <div>
              <h3 className="text-2xl font-bold text-center mb-12">Performance Metrics</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                {performanceMetrics.map((metric, index) => (
                  <Card key={index} className="text-center p-6 shadow-lg border-0">
                    <div className="mb-4">
                      <div className="text-3xl font-bold text-blue-600 mb-1">{metric.value}</div>
                      <div className="text-sm text-gray-600 font-medium">{metric.label}</div>
                    </div>
                    <Progress value={metric.progress} className="h-2" />
                  </Card>
                ))}
              </div>
            </div>

            {/* Scalability Features */}
            <div className="grid lg:grid-cols-2 gap-8 mb-16">
              {scalabilityFeatures.map((feature, index) => (
                <Card key={index} className="p-6 shadow-lg border-0 hover:shadow-xl transition-shadow">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
                        <feature.icon className="h-6 w-6" />
                      </div>
                      <CardTitle className="text-xl">{feature.title}</CardTitle>
                    </div>
                    <CardDescription className="text-gray-600 leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {feature.features.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                          <span className="text-sm text-gray-700">{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Infrastructure Stats */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl p-8">
              <h3 className="text-2xl font-bold text-center mb-8">Infrastructure at Scale</h3>
              <div className="grid md:grid-cols-4 gap-8 text-center">
                <div>
                  <Server className="h-8 w-8 mx-auto mb-2 opacity-80" />
                  <div className="text-2xl font-bold mb-1">99.9%</div>
                  <div className="text-sm opacity-90">Uptime SLA</div>
                </div>
                <div>
                  <Globe className="h-8 w-8 mx-auto mb-2 opacity-80" />
                  <div className="text-2xl font-bold mb-1">15+</div>
                  <div className="text-sm opacity-90">Global Regions</div>
                </div>
                <div>
                  <Shield className="h-8 w-8 mx-auto mb-2 opacity-80" />
                  <div className="text-2xl font-bold mb-1">SOC 2</div>
                  <div className="text-sm opacity-90">Type II Certified</div>
                </div>
                <div>
                  <BarChart className="h-8 w-8 mx-auto mb-2 opacity-80" />
                  <div className="text-2xl font-bold mb-1">10M+</div>
                  <div className="text-sm opacity-90">API Calls/Day</div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="dashboard">
            <PerformanceDashboard />
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
