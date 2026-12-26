import type { Policy, Stay, StayPhoto } from './stays';

const photo = (image: number, alt: string): StayPhoto => ({ image, alt });

export const samplePhotos = {
  cabin: photo(require('../../assets/stays/cabin.jpg'), 'Wooden cabin on a forested slope'),
  interior: photo(require('../../assets/stays/cabin-interior.jpg'), 'Cabin living room with a stone fireplace'),
  villa: photo(require('../../assets/stays/villa.jpg'), 'Modern villa and outdoor swimming pool'),
  redwoods: photo(require('../../assets/stays/redwoods.jpg'), 'A-frame cabin among tall trees'),
  wineCountry: photo(require('../../assets/stays/wine-country.jpg'), 'Modern white home with palms and a pool'),
  beach: photo(require('../../assets/stays/beach.jpg'), 'Thatched bungalow above turquoise water'),
  city: photo(require('../../assets/stays/city.jpg'), 'Bright city apartment with a blue sofa'),
  onboarding: photo(require('../../assets/stays/onboarding.jpg'), 'Cabin reflected in a snowy lakeside landscape'),
};

const cancellation: Policy = {
  id: 'sample-cancellation',
  title: 'Free cancellation',
  topic: 'cancellation',
  text: 'Full refund up to 7 days before check-in.',
};

function samplePolicies(allowsPets: boolean): Policy[] {
  return [
    cancellation,
    {
      id: 'sample-pets', title: 'Pet policy', topic: 'pets',
      text: allowsPets ? 'Up to two dogs are welcome. Please keep pets off the beds.' : 'Pets are not permitted at this stay.',
    },
    { id: 'sample-check-in', title: 'Check-in', topic: 'check-in', text: 'Check-in is available after 3:00 PM local time.' },
    { id: 'sample-check-out', title: 'Check-out', topic: 'check-out', text: 'Check out by 11:00 AM local time.' },
    { id: 'sample-rules', title: 'House rules', topic: 'house-rules', text: 'Please observe quiet hours from 10:00 PM to 8:00 AM. No parties or smoking indoors.' },
  ];
}

type SampleDetails = Omit<Stay, 'policies'>;
const sample = (stay: SampleDetails): Stay => ({ ...stay, policies: samplePolicies(stay.allowsPets) });

export const sampleStays = [
  sample({
    id: 'arrowhead', title: 'Modern Cabin with Hot Tub', location: 'Lake Arrowhead, CA', region: 'California',
    description: 'A quiet cedar cabin among the pines, with a private hot tub and evenings by the fire.',
    category: 'Cabins', price: 289, capacity: 4, rating: 4.9, reviewCount: 342, allowsPets: true,
    blockedDates: [{ start: '2027-07-15', end: '2027-07-18' }],
    amenities: ['hotTub', 'wifi', 'forest'], photos: [samplePhotos.cabin, samplePhotos.interior], host: { name: 'Alex', superhost: true },
  }),
  sample({
    id: 'malibu', title: 'Oceanview Villa with Private Pool', location: 'Malibu, CA', region: 'California',
    description: 'An airy coastal villa for slow mornings and swimming by the ocean.',
    category: 'Villas', price: 412, capacity: 6, rating: 4.8, reviewCount: 128, allowsPets: false,
    amenities: ['pool', 'ocean', 'wifi'], photos: [samplePhotos.villa], host: { name: 'Maya', superhost: true },
  }),
  sample({
    id: 'redwoods', title: 'A-Frame in the Redwoods', location: 'Monte Rio, CA', region: 'California',
    description: 'A secluded, cozy A-frame with a fireplace and trails under the redwoods.',
    category: 'Cabins', price: 236, capacity: 2, rating: 4.9, reviewCount: 96, allowsPets: true,
    amenities: ['fireplace', 'forest', 'kitchen'], photos: [samplePhotos.redwoods], host: { name: 'Noah', superhost: false },
  }),
  sample({
    id: 'wine-country', title: 'Designer Home in Wine Country', location: 'Healdsburg, CA', region: 'California',
    description: 'Bright open rooms, a sunny patio, and a private pool close to vineyards.',
    category: 'Villas', price: 345, capacity: 6, rating: 4.7, reviewCount: 201, allowsPets: false,
    amenities: ['pool', 'wifi', 'kitchen'], photos: [samplePhotos.wineCountry], host: { name: 'Lena', superhost: true },
  }),
  sample({
    id: 'beach', title: 'Waterfront Bungalow', location: 'Bocas del Toro, Panama', region: 'Panama',
    description: 'A laid-back beach bungalow with a deck above the water.',
    category: 'Beach', price: 197, capacity: 2, rating: 4.8, reviewCount: 84, allowsPets: false,
    amenities: ['ocean', 'kitchen'], photos: [samplePhotos.beach], host: { name: 'Rosa', superhost: false },
  }),
  sample({
    id: 'city', title: 'Light-Filled Brooklyn Loft', location: 'Brooklyn, NY', region: 'New York',
    description: 'A cozy city loft with huge windows, a kitchen, and coffee shops nearby.',
    category: 'City', price: 220, capacity: 3, rating: 4.8, reviewCount: 107, allowsPets: true,
    amenities: ['wifi', 'kitchen'], photos: [samplePhotos.city], host: { name: 'Sam', superhost: true },
  }),
] satisfies Stay[];
