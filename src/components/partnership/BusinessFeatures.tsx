
import { CreditCard, Users, Clock, MapPin, TrendingUp, Shield, Zap, BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function BusinessFeatures() {
  const features = [
    {
      icon: CreditCard,
      title: "Payment Processing Integration",
      description: "Secure, PCI-compliant payment processing with support for all major payment methods, digital wallets, and contactless payments.",
      benefits: [
        "Stripe & PayPal integration",
        "Multi-currency support",
        "Fraud protection",
        "Real-time transaction monitoring"
      ],
      color: "text-blue-600"
    },
    {
      icon: Users,
      title: "Loyalty Program Enhancements",
      description: "Advanced loyalty program management with tier-based rewards, personalized offers, and customer retention analytics.",
      benefits: [
        "Tier-based reward system",
        "Automated point tracking",
        "Personalized campaigns",
        "Customer lifetime value analytics"
      ],
      color: "text-purple-600"
    },
    {
      icon: Clock,
      title: "Waitlist Management",
      description: "Intelligent waitlist system with real-time updates, SMS notifications, and predictive wait time calculations.",
      benefits: [
        "Real-time queue management",
        "SMS/email notifications",
        "Predictive wait times",
        "No-show prediction algorithms"
      ],
      color: "text-green-600"
    },
    {
      icon: MapPin,
      title: "Multi-Location Support",
      description: "Centralized management for restaurant chains with location-specific menus, pricing, and staff scheduling.",
      benefits: [
        "Unified dashboard",
        "Location-specific configurations",
        "Cross-location analytics",
        "Centralized inventory management"
      ],
      color: "text-orange-600"
    }
  ];

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            Comprehensive Business Features
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Our platform provides enterprise-grade features designed to streamline operations, 
            enhance customer experiences, and drive revenue growth.
          </p>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader>
                <div className="flex items-center gap-4 mb-4">
                  <div className={`p-3 rounded-lg bg-gray-100 ${feature.color}`}>
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </div>
                </div>
                <CardDescription className="text-gray-600 text-base leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-900 mb-3">Key Benefits:</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {feature.benefits.map((benefit, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                        <span className="text-sm text-gray-700">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="mt-16 grid md:grid-cols-3 gap-8">
          <Card className="text-center p-6 border-0 shadow-lg">
            <TrendingUp className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">Revenue Growth</h3>
            <p className="text-gray-600">Average 23% increase in revenue within 6 months</p>
          </Card>
          
          <Card className="text-center p-6 border-0 shadow-lg">
            <Shield className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">Enterprise Security</h3>
            <p className="text-gray-600">SOC 2 Type II certified with end-to-end encryption</p>
          </Card>
          
          <Card className="text-center p-6 border-0 shadow-lg">
            <BarChart3 className="h-12 w-12 text-purple-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">Advanced Analytics</h3>
            <p className="text-gray-600">Real-time insights and predictive analytics</p>
          </Card>
        </div>
      </div>
    </section>
  );
}
