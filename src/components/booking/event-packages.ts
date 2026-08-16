export interface EventPackage {
  id: string;
  name: string;
  tier: 'essential' | 'premium' | 'luxury';
  pricePerPerson: number;
  description: string;
  features: string[];
  popular?: boolean;
  services: {
    privateSpace: boolean;
    customMenu: boolean;
    audioVisual: boolean;
    decorations: boolean;
    entertainment: boolean;
  };
}

export const defaultPackages: EventPackage[] = [
  {
    id: 'essential',
    name: 'Essential',
    tier: 'essential',
    pricePerPerson: 35,
    description: 'Perfect for casual gatherings and simple celebrations',
    features: [
      'Reserved seating area',
      'Standard menu selections',
      'Dedicated server',
      'Basic table setup',
    ],
    services: {
      privateSpace: false,
      customMenu: false,
      audioVisual: false,
      decorations: false,
      entertainment: false,
    },
  },
  {
    id: 'premium',
    name: 'Premium',
    tier: 'premium',
    pricePerPerson: 65,
    description: 'Ideal for birthdays, anniversaries, and corporate dinners',
    popular: true,
    features: [
      'Private dining space',
      'Custom prix-fixe menu',
      'A/V equipment included',
      'Elegant table décor',
      'Dedicated event coordinator',
      'Complimentary champagne toast',
    ],
    services: {
      privateSpace: true,
      customMenu: true,
      audioVisual: true,
      decorations: true,
      entertainment: false,
    },
  },
  {
    id: 'luxury',
    name: 'Grand Luxury',
    tier: 'luxury',
    pricePerPerson: 120,
    description: 'The ultimate experience for weddings and galas',
    features: [
      'Exclusive venue buyout',
      'Chef\'s tasting menu',
      'Full A/V & lighting design',
      'Premium floral arrangements',
      'Live entertainment coordination',
      'Sommelier wine pairing',
      'Photography coordination',
      'Valet parking arrangement',
    ],
    services: {
      privateSpace: true,
      customMenu: true,
      audioVisual: true,
      decorations: true,
      entertainment: true,
    },
  },
];
