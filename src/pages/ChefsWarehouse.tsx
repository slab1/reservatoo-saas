 import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChefHat, Search, Filter, ShoppingBag, Clock, MapPin, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuCheckboxItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { ChefWaitlistForm } from "@/components/waitlist/ChefWaitlistForm";

const specialties = [
  "Italian", "French", "Japanese", "Mediterranean", "Pastry", 
  "Vegan", "Seafood", "Molecular", "BBQ", "Farm-to-Table"
];

interface Chef {
  id: string;
  name: string;
  image: string | null;
  specialty: string;
  years_experience: number;
  location: string;
  hourly_rate: number;
  bio: string | null;
  available_dates: string[] | null;
  signature_dishes: string[] | null;
  languages: string[] | null;
  created_at: string;
  updated_at: string;
}

function ChefCard({ chef }: { chef: Chef }) {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const handleChefSuccess = () => {
    setTimeout(() => setIsDialogOpen(false), 3000);
  };
  
  const handleBookChef = () => {
    if (!user) {
      toast.error("Please log in to book a chef", {
        action: {
          label: "Log in",
          onClick: () => window.location.href = "/login"
        }
      });
      return;
    }
    
    setIsDialogOpen(true);
  };
  
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <div className="aspect-[4/3] relative overflow-hidden">
        <img 
          src={chef.image || "https://placehold.co/600x400?text=No+Image"} 
          alt={chef.name} 
          className="w-full h-full object-cover transition-transform hover:scale-105 duration-500"
        />
        <Badge className="absolute top-3 right-3 bg-black/70 hover:bg-black/70">
          ${chef.hourly_rate}/hr
        </Badge>
      </div>
      
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{chef.name}</CardTitle>
            <CardDescription className="flex items-center mt-1">
              <ChefHat className="mr-2 h-4 w-4" />
              {chef.specialty} Cuisine
            </CardDescription>
          </div>
          <Avatar>
            <AvatarImage src={chef.image || undefined} />
            <AvatarFallback>{chef.name.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
          </Avatar>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        <div className="space-y-2 text-sm">
          <div className="flex items-start">
            <Clock className="h-4 w-4 mr-2 mt-0.5 text-muted-foreground" />
            <div>{chef.years_experience} years of experience</div>
          </div>
          <div className="flex items-start">
            <MapPin className="h-4 w-4 mr-2 mt-0.5 text-muted-foreground" />
            <div>{chef.location}</div>
          </div>
        </div>
        
        <div className="mt-3">
          <h4 className="text-sm font-medium mb-2">Signature Dishes:</h4>
          <div className="flex flex-wrap gap-1">
            {chef.signature_dishes && chef.signature_dishes.map((dish: string) => (
              <Badge key={dish} variant="secondary" className="font-normal">
                {dish}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
      
      <CardFooter>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full" onClick={handleBookChef}>Book Chef</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <ChefWaitlistForm 
              chefId={chef.id} 
              chefName={chef.name} 
              onSuccess={handleChefSuccess}
            />
          </DialogContent>
        </Dialog>
      </CardFooter>
    </Card>
  );
}

export default function ChefsWarehouse() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [filteredChefs, setFilteredChefs] = useState<Chef[]>([]);

  const { data: chefs, isLoading, error } = useQuery({
    queryKey: ["chefs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chefs')
        .select('*');
      
      if (error) {
        console.error("Error fetching chefs:", error);
        throw error;
      }
      
      return data as Chef[];
    }
  });

const applyFilters = useCallback((data: Chef[]) => {
  let filtered = [...data];

  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    filtered = filtered.filter(
      (chef) =>
        chef.name.toLowerCase().includes(term) ||
        chef.specialty.toLowerCase().includes(term) ||
        chef.signature_dishes?.some((dish: string) =>
          dish.toLowerCase().includes(term)
        )
    );
  }

  if (selectedSpecialties.length > 0) {
    filtered = filtered.filter((chef) =>
      selectedSpecialties.includes(chef.specialty)
    );
  }

  setFilteredChefs(filtered);
}, [searchTerm, selectedSpecialties]);

useEffect(() => {
  if (!chefs) return;

  applyFilters(chefs);
}, [chefs, searchTerm, selectedSpecialties, applyFilters]);

  const toggleSpecialty = (specialty: string) => {
    setSelectedSpecialties(prev => 
      prev.includes(specialty) 
        ? prev.filter(s => s !== specialty)
        : [...prev, specialty]
    );
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedSpecialties([]);
    if (chefs) setFilteredChefs(chefs);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="bg-card border rounded-xl p-6 max-w-md">
          <ChefHat className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-center mb-2">Error Loading Chefs</h2>
          <p className="text-muted-foreground text-center mb-4">
            We couldn't load the chef profiles. Please try again later.
          </p>
          <Button className="w-full" onClick={() => window.location.reload()}>
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="relative bg-gradient-to-r from-primary to-primary-dark h-64 flex items-center">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold text-white mb-4">
              Chefs Warehouse
            </h1>
            <p className="text-xl text-white/90 mb-6">
              Hire professional chefs to cook in your home or at your event
            </p>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-8">
        <div className="bg-card shadow-sm rounded-xl -mt-16 mb-8 p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by chef name, cuisine or signature dish..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            
            <div className="flex gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    Specialty
                    {selectedSpecialties.length > 0 && (
                      <Badge variant="secondary" className="ml-1">
                        {selectedSpecialties.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {specialties.map((specialty) => (
                    <DropdownMenuCheckboxItem
                      key={specialty}
                      checked={selectedSpecialties.includes(specialty)}
                      onCheckedChange={() => toggleSpecialty(specialty)}
                    >
                      {specialty}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {(searchTerm || selectedSpecialties.length > 0) && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="all" className="mb-8">
          <TabsList>
            <TabsTrigger value="all">All Chefs</TabsTrigger>
            <TabsTrigger value="available">Available Now</TabsTrigger>
            <TabsTrigger value="featured">Featured</TabsTrigger>
            <TabsTrigger value="new">Newly Added</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-6">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <Skeleton className="aspect-[4/3] w-full" />
                    <CardHeader className="pb-3">
                      <Skeleton className="h-6 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent className="pb-3">
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                    <CardFooter>
                      <Skeleton className="h-10 w-full" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : filteredChefs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredChefs.map((chef) => (
                  <ChefCard key={chef.id} chef={chef} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="bg-muted inline-flex rounded-full p-6 mb-4">
                  <ChefHat className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No chefs found</h3>
                <p className="text-muted-foreground mb-4">
                  We couldn't find any chefs matching your criteria.
                </p>
                <Button onClick={clearFilters}>Clear Filters</Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="available" className="mt-6">
            {!isLoading && chefs && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {chefs
                  .filter(chef => chef.available_dates && chef.available_dates.length > 0)
                  .slice(0, 4)
                  .map((chef) => (
                    <ChefCard key={chef.id} chef={chef} />
                  ))
                }
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="featured" className="mt-6">
            {!isLoading && chefs && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {chefs
                  .filter(chef => chef.specialty === 'Mediterranean' || chef.specialty === 'Japanese')
                  .slice(0, 4)
                  .map((chef) => (
                    <ChefCard key={chef.id} chef={chef} />
                  ))
                }
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="new" className="mt-6">
            {!isLoading && chefs && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...chefs]
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .slice(0, 2)
                  .map((chef) => (
                    <ChefCard key={chef.id} chef={chef} />
                  ))
                }
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        <div className="bg-card border rounded-xl p-6 mb-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-2xl font-bold mb-4">How It Works</h2>
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">1</div>
                  <div>
                    <h3 className="font-medium">Browse and Select</h3>
                    <p className="text-muted-foreground">Browse our curated selection of professional chefs and find the perfect match for your event or private dining experience.</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">2</div>
                  <div>
                    <h3 className="font-medium">Book Your Date</h3>
                    <p className="text-muted-foreground">Choose your preferred date and time, discuss menu preferences, and finalize the details directly with your chef.</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">3</div>
                  <div>
                    <h3 className="font-medium">Enjoy Your Experience</h3>
                    <p className="text-muted-foreground">Your chef will arrive with all necessary ingredients and equipment, prepare a delicious meal, and handle cleanup.</p>
                  </div>
                </div>
              </div>
              
              <Button className="mt-6">
                Learn More
              </Button>
            </div>
            
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1577106263724-2c8e03bfe9cf?q=80&w=2070" 
                alt="Chef cooking" 
                className="rounded-lg shadow-md"
              />
              <div className="absolute -bottom-4 -right-4 bg-card border shadow-lg rounded-lg p-4 max-w-xs">
                <div className="flex items-center gap-3 mb-2">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src="https://images.unsplash.com/photo-1583394293214-28ded15ee548?q=80&w=1000" />
                    <AvatarFallback>OM</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">Olivia Martinez</p>
                    <p className="text-sm text-muted-foreground">Mediterranean Chef</p>
                  </div>
                </div>
                <p className="text-sm">"I love bringing restaurant-quality experiences directly to people's homes. It creates a personal connection you can't get anywhere else."</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <ChefHat className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Experienced Professionals</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">All our chefs are vetted professionals with restaurant experience, culinary degrees, and a passion for creating exceptional dining experiences.</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <ShoppingBag className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Ingredients Included</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Your chef will bring all the fresh, high-quality ingredients needed for your menu. Special dietary needs and preferences are accommodated.</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <ExternalLink className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Flexible Booking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">From intimate dinners to large events, our chefs are available for various occasions. Book in advance or find last-minute availability.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
