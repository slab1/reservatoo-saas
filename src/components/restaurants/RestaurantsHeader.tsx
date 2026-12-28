
import * as React from "react";

export const RestaurantsHeader = React.forwardRef<HTMLDivElement>(
  (_, ref) => (
    <div ref={ref} className="text-center max-w-3xl mx-auto mb-8 md:mb-12">
      <h1 className="text-3xl md:text-4xl font-display font-bold mb-4">
        Discover Restaurants
      </h1>
      <p className="text-lg md:text-xl text-muted-foreground">
        Find and book the perfect restaurant for any occasion
      </p>
    </div>
  )
);
RestaurantsHeader.displayName = "RestaurantsHeader";
