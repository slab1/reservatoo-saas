
import { useEffect, useRef, useState } from 'react';
import { RestaurantLocation } from '@/api/types';

interface RestaurantLocationMapProps {
  location: RestaurantLocation;
  height?: string;
  showPopup?: boolean;
}

export function RestaurantLocationMap({ 
  location, 
  height = '300px', 
  showPopup = true 
}: RestaurantLocationMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const [mapboxLoaded, setMapboxLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const loadMapbox = async () => {
      try {
        const [mapboxgl] = await Promise.all([
          import('mapbox-gl'),
          import('mapbox-gl/dist/mapbox-gl.css')
        ]);
        
        if (!mapContainer.current || !location) return;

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
          center: [-74.5, 40], // Default center (New York area)
          zoom: 14
        });

        // Add navigation controls
        map.current.addControl(new mapboxgl.default.NavigationControl(), 'top-right');

        // Geocode address to get coordinates
        const geocodeAddress = async () => {
          const address = `${location.address}, ${location.city}, ${location.state} ${location.zip}`;
          
          try {
            const response = await fetch(
              `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(address)}.json?access_token=${token}`
            );
            const data = await response.json();
            
            if (data.features && data.features.length > 0) {
              const [lng, lat] = data.features[0].center;
              
              // Update map center
              map.current?.setCenter([lng, lat]);
              
              // Add marker
              const marker = new mapboxgl.default.Marker()
                .setLngLat([lng, lat])
                .addTo(map.current);

              // Add popup if enabled
              if (showPopup) {
                const popup = new mapboxgl.default.Popup()
                  .setHTML(`
                    <div class="p-3">
                      <h3 class="font-semibold mb-2">${location.address}</h3>
                      <p class="text-sm text-gray-600 mb-2">${location.city}, ${location.state} ${location.zip}</p>
                      ${location.phone ? `<p class="text-sm"><strong>Phone:</strong> ${location.phone}</p>` : ''}
                      ${location.email ? `<p class="text-sm"><strong>Email:</strong> ${location.email}</p>` : ''}
                      <div class="mt-2">
                        <a 
                          href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          class="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Get Directions →
                        </a>
                      </div>
                    </div>
                  `);
                
                marker.setPopup(popup);
              }
            }
          } catch (error) {
            console.error('Error geocoding address:', error);
          }
        };

        geocodeAddress();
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
  }, [location, showPopup]);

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
    <div 
      ref={mapContainer} 
      style={{ height }} 
      className="w-full rounded-lg border"
    />
  );
}
