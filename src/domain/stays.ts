export const categories = ['Cabins', 'Beach', 'City', 'Villas'] as const;
export type Category = (typeof categories)[number];

export const amenityLabels = {
  hotTub: 'Hot Tub',
  wifi: 'Fast Wi-Fi',
  forest: 'Forest Views',
  pool: 'Pool',
  ocean: 'Ocean View',
  fireplace: 'Fireplace',
  kitchen: 'Kitchen',
} as const;
export type Amenity = keyof typeof amenityLabels;

export const policyTopics = ['cancellation', 'pets', 'check-in', 'check-out', 'house-rules', 'booking'] as const;
export type PolicyTopic = (typeof policyTopics)[number];

export type Policy = { id: string; topic: PolicyTopic; title: string; text: string };
export type StayPhoto = { alt: string; image: number | string };
export type Stay = {
  id: string;
  title: string;
  location: string;
  city?: string;
  region: string;
  category: Category;
  price: number;
  bookingId?: number | null;
  serpApiPropertyToken?: string | null;
  capacity: number;
  rating: number;
  reviewCount: number;
  description: string;
  amenities: Amenity[];
  allowsPets: boolean;
  blockedDates?: { start: string; end: string }[];
  photos: StayPhoto[];
  host: { name: string; superhost: boolean; avatar?: string };
  policies: Policy[];
};

export const money = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
}).format(value);
