
import { ArrowRight, Calendar, MessageSquare, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PartnershipCTA() {
  return (
    <section className="py-20 bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold mb-4">
            Ready to Partner with Us?
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Join hundreds of successful restaurants that have transformed their operations 
            with our enterprise platform. Let's discuss how we can help you scale.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <Card className="bg-gray-800 border-gray-700 text-center p-6">
            <CardHeader>
              <Calendar className="h-12 w-12 text-blue-400 mx-auto mb-4" />
              <CardTitle className="text-white">Schedule Demo</CardTitle>
              <CardDescription className="text-gray-400">
                Book a personalized demo with our solutions experts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                Book Demo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-center p-6">
            <CardHeader>
              <MessageSquare className="h-12 w-12 text-green-400 mx-auto mb-4" />
              <CardTitle className="text-white">Start Conversation</CardTitle>
              <CardDescription className="text-gray-400">
                Chat with our partnership team about your requirements
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-green-600 hover:bg-green-700">
                Chat Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-center p-6">
            <CardHeader>
              <Phone className="h-12 w-12 text-purple-400 mx-auto mb-4" />
              <CardTitle className="text-white">Enterprise Sales</CardTitle>
              <CardDescription className="text-gray-400">
                Speak directly with our enterprise sales team
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-purple-600 hover:bg-purple-700">
                Call Sales
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-2xl p-8 text-center border border-gray-700">
          <h3 className="text-2xl font-bold mb-4">Enterprise Partnership Benefits</h3>
          <div className="grid md:grid-cols-3 gap-8 text-left">
            <div>
              <h4 className="font-semibold mb-2 text-blue-400">Dedicated Support</h4>
              <p className="text-gray-300 text-sm">24/7 premium support with dedicated account management and priority response times.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-2 text-green-400">Custom Solutions</h4>
              <p className="text-gray-300 text-sm">Tailored integrations and custom features to meet your specific business requirements.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-2 text-purple-400">Volume Pricing</h4>
              <p className="text-gray-300 text-sm">Competitive enterprise pricing with flexible terms and volume discounts.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
