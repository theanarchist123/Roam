import type { Stay } from './stays';

export const destinations = {
  Goa: [15.50, 73.82], Mumbai: [19.08, 72.88], Bengaluru: [12.97, 77.59],
  Delhi: [28.61, 77.21], London: [51.51, -0.13], Paris: [48.86, 2.35],
  Amsterdam: [52.37, 4.90], 'New York': [40.71, -74.01],
} as const;

export type Destination = keyof typeof destinations;
export const offerCurrency = 'USD';
export const propertyTokenPattern = /^[A-Za-z0-9_-]{1,510}={0,2}$/;
export type Travel = { start: string; end: string; adults: number; country: string };
export type OfferEditorial = Pick<Stay, 'id' | 'title' | 'description' | 'category' | 'amenities' | 'policies'>;
export type OfferCard = {
  id: string; name: string; address: string; photos: string[]; total?: number; nightly?: number; description: string;
  amenities: string[];
  score?: number; pets?: 'yes' | 'no' | 'upon_request'; editorial?: OfferEditorial;
};
export type OfferResults = { offers: OfferCard[]; editorialUnavailable?: boolean };
export type Quote = { total: number; url: string; seller: string };

const offerPrice = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: offerCurrency, minimumFractionDigits: 0, maximumFractionDigits: 2,
});
export const formatOfferPrice = (amount: number) => offerPrice.format(amount);

export function defaultTravel(): Travel {
  const day = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const locale = Intl.DateTimeFormat().resolvedOptions().locale;
  const region = /^[a-z]{2,8}(?:-[a-z]{4})?-([a-z]{2})(?:-|$)/i.exec(locale)?.[1];
  return { start: day(7), end: day(8), adults: 2, country: region?.toLowerCase() || 'us' };
}

export function nights({ start, end }: Travel) {
  return (Date.parse(end) - Date.parse(start)) / 86400000;
}

export function travelError(travel: Travel) {
  for (const date of [travel.start, travel.end]) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date) return 'Enter both dates as YYYY-MM-DD.';
  }
  if (travel.start < new Date().toISOString().slice(0, 10) || nights(travel) < 1 || nights(travel) > 90 ||
      Date.parse(travel.end) > Date.now() + 500 * 86400000) return 'Choose 1 to 90 nights within the next 500 days.';
  if (!Number.isInteger(travel.adults) || travel.adults < 1 || travel.adults > 30) return 'Choose between 1 and 30 adults.';
  if (!/^[a-z]{2}$/.test(travel.country)) return 'Enter your two letter country code.';
  return null;
}
