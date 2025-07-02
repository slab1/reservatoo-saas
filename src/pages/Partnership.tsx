
import { PartnershipHero } from "@/components/partnership/PartnershipHero";
import { BusinessFeatures } from "@/components/partnership/BusinessFeatures";
import { PerformanceScalability } from "@/components/partnership/PerformanceScalability";
import { PartnershipCTA } from "@/components/partnership/PartnershipCTA";

export default function Partnership() {
  return (
    <div className="min-h-screen">
      <PartnershipHero />
      <BusinessFeatures />
      <PerformanceScalability />
      <PartnershipCTA />
    </div>
  );
}
