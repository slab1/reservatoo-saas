
import { RestaurantRegistrationForm } from "@/components/restaurant-registration/RestaurantRegistrationForm";

export default function RestaurantRegistration() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="container mx-auto py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Join Our Restaurant Network
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Connect with more customers, streamline your operations, and grow your business
            with our comprehensive restaurant management platform.
          </p>
        </div>
        
        <RestaurantRegistrationForm />
        
        <div className="mt-16 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">
            Why Choose Our Platform?
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📈</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">Increase Revenue</h3>
              <p className="text-gray-600">
                Reach more customers and boost your sales with our marketing tools
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚡</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">Streamline Operations</h3>
              <p className="text-gray-600">
                Manage reservations, inventory, and staff all in one place
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎯</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">Smart Analytics</h3>
              <p className="text-gray-600">
                Make data-driven decisions with detailed insights and reports
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
