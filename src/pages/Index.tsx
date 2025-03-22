import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { Footer } from '@/components/Footer';
import { RestaurantCard } from '@/components/RestaurantCard';
import restaurantApi from '@/api/restaurant';
import { ChevronRight, Star, Utensils, Calendar, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

function StepCard({ 
  number, 
  title, 
  description, 
  icon 
}: { 
  number: number; 
  title: string; 
  description: string; 
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center p-6">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 relative">
        {icon}
        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-white text-sm flex items-center justify-center font-medium">
          {number}
        </span>
      </div>
      <h3 className="text-xl font-medium mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}

const Index = () => {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    restaurantApi.getAll()
      .then((data) => {
        setRestaurants(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error: {error}</p>;

  const featuredRestaurants = restaurants.slice(0, 3);
  const topRatedRestaurants = [...restaurants].sort((a, b) => b.rating - a.rating).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow">
        <Hero />
        <section className="py-16 md:py-24 bg-accent/30">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold mb-3">Featured Restaurants</h2>
                <p className="text-muted-foreground max-w-2xl">Discover our handpicked selection of exceptional dining experiences</p>
              </div>
              <Button onClick={() => navigate('/restaurants')} className="inline-flex items-center mt-4 md:mt-0 text-primary font-medium">
                View all restaurants <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredRestaurants.map((restaurant, index) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} featured={index === 0} />
              ))}
            </div>
          </div>
        </section>
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">How It Works</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">Book your table in three simple steps and enjoy a seamless dining experience</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <StepCard number={1} title="Find a Restaurant" description="Browse restaurants by location, cuisine, or availability." icon={<Utensils className="w-6 h-6" />} />
              <StepCard number={2} title="Make a Reservation" description="Select date, time, and party size for your dining experience." icon={<Calendar className="w-6 h-6" />} />
              <StepCard number={3} title="Enjoy Your Meal" description="Receive confirmation instantly. No more waiting on hold." icon={<ThumbsUp className="w-6 h-6" />} />
            </div>
          </div>
        </section>
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <Star className="w-5 h-5 text-yellow-400" />
                  <h2 className="text-3xl md:text-4xl font-bold">Top-Rated Dining</h2>
                </div>
                <p className="text-muted-foreground max-w-2xl">Explore the highest-rated restaurants loved by our community</p>
              </div>
              <Button onClick={() => navigate('/restaurants')} className="inline-flex items-center mt-4 md:mt-0 text-primary font-medium">
                Explore all <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {topRatedRestaurants.map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} />
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
