export interface Restaurant {
  id: string;
  name: string;
  imageUrl: string;
  cuisine: string;
  price: string;
  rating: number;
  location: string;
  description: string;
  openingHours: {
    days: string;
    hours: string;
  }[];
  features: string[];
}

export const restaurants: Restaurant[] = [
  {
    id: "rest-1",
    name: "Olivia's Bistro",
    imageUrl:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070&auto=format&fit=crop",
    cuisine: "Mediterranean",
    price: "$$$",
    rating: 4.8,
    location: "Downtown",
    description:
      "Olivia's Bistro offers a refined Mediterranean experience with locally-sourced ingredients and an extensive wine selection. Our seasonal menu is crafted to deliver authentic flavors in a warm, elegant atmosphere.",
    openingHours: [
      { days: "Monday - Thursday", hours: "11:00 AM - 10:00 PM" },
      { days: "Friday - Saturday", hours: "11:00 AM - 11:00 PM" },
      { days: "Sunday", hours: "10:00 AM - 9:00 PM" },
    ],
    features: [
      "Outdoor Seating",
      "Wine Bar",
      "Private Dining",
      "Vegetarian Options",
    ],
  },
  {
    id: "rest-2",
    name: "Sakura Japanese",
    imageUrl:
      "https://images.unsplash.com/photo-1526069631228-723c945bea6b?q=80&w=1973&auto=format&fit=crop",
    cuisine: "Japanese",
    price: "$$$$",
    rating: 4.9,
    location: "Marina District",
    description:
      "Experience authentic Japanese cuisine at Sakura. Our master chefs prepare the finest sushi, sashimi, and traditional hot dishes using premium ingredients imported directly from Japan.",
    openingHours: [
      { days: "Monday - Thursday", hours: "12:00 PM - 10:00 PM" },
      { days: "Friday - Saturday", hours: "12:00 PM - 11:00 PM" },
      { days: "Sunday", hours: "1:00 PM - 9:00 PM" },
    ],
    features: ["Sushi Bar", "Sake Selection", "Teppanyaki", "Vegan Options"],
  },
  {
    id: "rest-3",
    name: "Rustic Table",
    imageUrl:
      "https://images.unsplash.com/photo-1592861956120-e524fc739696?q=80&w=2070&auto=format&fit=crop",
    cuisine: "Farm-to-Table",
    price: "$$",
    rating: 4.7,
    location: "Highland Park",
    description:
      "Rustic Table celebrates the bounty of local farms with seasonal, hearty dishes. Our casual yet refined atmosphere pairs perfectly with our menu of comfort foods elevated with expert technique and thoughtful presentation.",
    openingHours: [
      { days: "Tuesday - Friday", hours: "5:00 PM - 10:00 PM" },
      {
        days: "Saturday - Sunday",
        hours: "10:00 AM - 2:00 PM, 5:00 PM - 10:00 PM",
      },
      { days: "Monday", hours: "Closed" },
    ],
    features: [
      "Local Ingredients",
      "Craft Beer",
      "Weekend Brunch",
      "Kid-Friendly",
    ],
  },
  {
    id: "rest-4",
    name: "Spice Fusion",
    imageUrl:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=2070&auto=format&fit=crop",
    cuisine: "Indian",
    price: "$$",
    rating: 4.5,
    location: "Central District",
    description:
      "Spice Fusion brings together traditional Indian recipes with modern cooking techniques. Our dishes balance bold spices and fresh ingredients to create memorable dining experiences in a contemporary setting.",
    openingHours: [
      { days: "Monday - Thursday", hours: "11:30 AM - 9:30 PM" },
      { days: "Friday - Saturday", hours: "11:30 AM - 10:30 PM" },
      { days: "Sunday", hours: "12:00 PM - 9:00 PM" },
    ],
    features: [
      "Tandoori Oven",
      "Curry Specialties",
      "Cocktail Menu",
      "Catering Available",
    ],
  },
  {
    id: "rest-5",
    name: "Trattoria Milano",
    imageUrl:
      "https://images.unsplash.com/photo-1579027989536-b7b1f875659b?q=80&w=2070&auto=format&fit=crop",
    cuisine: "Italian",
    price: "$$$",
    rating: 4.6,
    location: "Little Italy",
    description:
      "Family-owned for three generations, Trattoria Milano serves authentic Northern Italian cuisine. Our handmade pastas, wood-fired pizzas, and classic entrées transport diners to the heart of Italy.",
    openingHours: [
      { days: "Tuesday - Thursday", hours: "5:00 PM - 9:30 PM" },
      { days: "Friday - Saturday", hours: "5:00 PM - 10:30 PM" },
      { days: "Sunday", hours: "4:00 PM - 9:00 PM" },
      { days: "Monday", hours: "Closed" },
    ],
    features: [
      "Handmade Pasta",
      "Wine Pairing",
      "Private Events",
      "Gluten-Free Options",
    ],
  },
  {
    id: "rest-6",
    name: "Coastal Grill",
    imageUrl:
      "https://images.unsplash.com/photo-1560624657-2c1167578089?q=80&w=2070&auto=format&fit=crop",
    cuisine: "Seafood",
    price: "$$$$",
    rating: 4.7,
    location: "Waterfront",
    description:
      "Coastal Grill showcases the finest seafood available, with daily deliveries from local fishermen. Our chefs highlight natural flavors with minimal preparation, allowing the quality of our ingredients to shine through.",
    openingHours: [
      { days: "Monday - Thursday", hours: "5:00 PM - 10:00 PM" },
      { days: "Friday - Sunday", hours: "12:00 PM - 10:30 PM" },
    ],
    features: [
      "Ocean View",
      "Raw Bar",
      "Sustainable Seafood",
      "Chef's Tasting Menu",
    ],
  },
];
