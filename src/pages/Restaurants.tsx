import { useRestaurantsPage } from "@/hooks/pages/useRestaurantsPage";
import { RestaurantsPageLayout } from "@/components/restaurants/RestaurantsPageLayout";
import { SEO } from "@/components/seo/SEO";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { EnhancedLoadingSpinner } from "@/components/ui/enhanced-loading-spinner";

export default function Restaurants() {
  const page = useRestaurantsPage();

  // Centralized loading/error for initial fetch — preserves previous Q3 polished states
  if (page.isLoading && !page.restaurantData) {
    return (
      <div className="min-h-screen bg-background">
        <SEO
          title="Browse Restaurants — Reservatoo"
          description="Search and filter restaurants by cuisine, price, rating, and location. Book instantly with real-time availability."
          canonical="/restaurants"
        />
        <div className="container mx-auto px-4 py-12">
          <EnhancedLoadingSpinner text="Loading restaurants..." size="lg" />
        </div>
      </div>
    );
  }

  if (page.error && !page.restaurantData) {
    return (
      <div className="min-h-screen bg-background">
        <SEO
          title="Browse Restaurants — Reservatoo"
          description="Search and filter restaurants by cuisine, price, rating, and location. Book instantly with real-time availability."
          canonical="/restaurants"
        />
        <div className="container mx-auto px-4 py-12">
          <ErrorDisplay
            message={page.error instanceof Error ? page.error.message : "Unable to load restaurants"}
            onRetry={page.handleRetry}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Browse Restaurants — Reservatoo"
        description="Search and filter restaurants by cuisine, price, rating, and location. Book instantly with real-time availability."
        canonical="/restaurants"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Browse Restaurants",
          url: "https://reservatoo-saas.lovable.app/restaurants",
          description: "Search and filter restaurants by cuisine, price, rating, and location.",
          isPartOf: {
            "@type": "WebSite",
            name: "Reservatoo",
            url: "https://reservatoo-saas.lovable.app/",
          },
        }}
      />
      <RestaurantsPageLayout {...page} />
    </div>
  );
}
