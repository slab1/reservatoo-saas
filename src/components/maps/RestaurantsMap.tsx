
import { useEffect, useRef, useState } from 'react';
import { Restaurant } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface RestaurantsMapProps {
  restaurants: Restaurant[];
  onRestaurantClick?: (restaurant: Restaurant) => void;
  height?: string;
}

export function RestaurantsMap({ 
  restaurants, 
  onRestaurantClick, 
  height = '400px' 
}: RestaurantsMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [mapboxLoaded, setMapboxLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    // Dynamically import mapbox-gl to avoid SSR issues
    const loadMapbox = async () => {
      try {
        const [mapboxgl] = await Promise.all([
          import('mapbox-gl'),
          import('mapbox-gl/dist/mapbox-gl.css')
        ]);
        
        if (!mapContainer.current) return;

        // Get token from localStorage
        const token = localStorage.getItem('mapbox_token');
        if (!token) {
          setLoadError('Mapbox token not found');
          return;
        }

        // Set access token
        mapboxgl.default.accessToken = token;

        // Initialize map
        map.current = new mapboxgl.default.Map({
          container: mapContainer.current,
          style: 'mapbox://styles/mapbox/light-v11',
          center: [-74.5, 40], // Default center
          zoom: 10
        });

        // Add navigation controls
        map.current.addControl(new mapboxgl.default.NavigationControl(), 'top-right');

        // Add markers for each restaurant
        const addRestaurantMarkers = async () => {
          for (const restaurant of restaurants) {
            if (!restaurant.locations || restaurant.locations.length === 0) continue;

            for (const location of restaurant.locations) {
              const address = `${location.address}, ${location.city}, ${location.state} ${location.zip}`;
              
              try {
                const response = await fetch(
                  `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${token}`
                );
                const data = await response.json();
                
                if (data.features && data.features.length > 0) {
                  const [lng, lat] = data.features[0].center;
                  
                  // Create custom marker element
                  const markerElement = document.createElement('div');
                  markerElement.className = 'restaurant-marker';
                  markerElement.style.cssText = `
                    background-color: #3b82f6;
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    cursor: pointer;
                    border: 2px solid white;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: bold;
                    font-size: 12px;
                  `;
                  markerElement.textContent = restaurant.name.charAt(0);
                  
                  // Add click handler
                  markerElement.addEventListener('click', () => {
                    setSelectedRestaurant(restaurant);
                    if (onRestaurantClick) {
                      onRestaurantClick(restaurant);
                    }
                  });

                  // Add marker to map
                  new mapboxgl.default.Marker(markerElement)
                    .setLngLat([lng, lat])
                    .addTo(map.current);
                }
              } catch (error) {
                console.error('Error geocoding restaurant address:', error);
              }
            }
          }
        };

        addRestaurantMarkers();
        setMapboxLoaded(true);
      } catch (error) {
        console.error('Error loading mapbox:', error);
        setLoadError('Failed to load map');
      }
    };

    loadMapbox();

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, [restaurants, onRestaurantClick]);

  if (loadError) {
    return (
      <div 
        style={{ height }} 
        className="w-full rounded-lg border flex items-center justify-center bg-muted"
      >
        <p className="text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  if (!mapboxLoaded) {
    return (
      <div 
        style={{ height }} 
        className="w-full rounded-lg border flex items-center justify-center bg-muted"
      >
        <p className="text-muted-foreground">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={mapContainer} 
        style={{ height }} 
        className="w-full rounded-lg border"
      />
      
      {selectedRestaurant && (
        <Card className="absolute top-4 left-4 w-80 z-10">
          <CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold">{selectedRestaurant.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedRestaurant.cuisine}</p>
                <p className="text-sm">{selectedRestaurant.price}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedRestaurant(null)}
              >
                ×
              </Button>
            </div>
            {selectedRestaurant.locations && selectedRestaurant.locations[0] && (
              <div className="mt-2">
                <p className="text-sm">
                  {(() => {
                    const loc = selectedRestaurant.locations[0];
                    const address = loc.address;
                    const street = typeof address === 'object' ? (address as any)?.street || '' : String(address || '');
                    const city = typeof address === 'object' ? (address as any)?.city || '' : (loc as any).city || '';
                    const state = typeof address === 'object' ? (address as any)?.state || '' : (loc as any).state || '';
                    return (
                      <>
                        {street}<br />
                        {city}{state ? `, ${state}` : ''}
                      </>
                    );
                  })()}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => onRestaurantClick?.(selectedRestaurant)}
                >
                  View Details
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
