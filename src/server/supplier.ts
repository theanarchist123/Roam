import { z } from 'zod';
import { destinations, travelError, type Destination, type OfferCard, type Travel } from '@/domain/offers';
import { ApiError } from './http';

const amount = z.number().nonnegative();
const price = z.object({ total: z.object({ booker_currency: amount }) });
const language = z.record(z.string(), z.string());
const searchRow = z.object({ id: z.number().int(), price, currency: z.object({ booker: z.literal('USD') }) });
const details = z.object({
  id: z.number(), name: language, location: z.object({ address: language.nullish() }),
  description: z.object({ text: language.nullish() }).nullish(),
  rating: z.object({ review_score: z.number().nullish() }).nullish(),
  policies: z.object({ pets: z.object({ allowed: z.enum(['yes', 'no', 'upon_request']).nullish() }).nullish() }).nullish(),
  photos: z.array(z.object({ main_photo: z.boolean().optional(), url: z.object({ large: z.string().url().nullish(), standard: z.string().url().nullish() }) })).nullish(),
});
const availability = z.object({
  id: z.number(), url: z.string().url().nullish(), currency: z.object({ booker: z.literal('USD') }).nullish(),
  products: z.array(z.object({ id: z.string(), number_available: z.number() })).nullish(),
  recommendation: z.object({ products: z.array(z.object({ id: z.string() })), price }).nullish(),
});
const travelSchema = z.object({ start: z.string(), end: z.string(), adults: z.number(), country: z.string() });

export function readTravel(value: unknown) {
  const parsed = travelSchema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, 'Enter dates, adults and your country.');
  const issue = travelError(parsed.data);
  if (issue) throw new ApiError(400, issue);
  return parsed.data;
}

export function supplierId(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) throw new ApiError(400, 'Invalid accommodation.');
  return value;
}

async function call<T>(path: string, body: object, schema: z.ZodType<T>, signal: AbortSignal) {
  const token = process.env.BOOKING_DEMAND_TOKEN;
  const affiliate = process.env.BOOKING_AFFILIATE_ID;
  if (!token || !affiliate) throw new ApiError(503, 'Supplier inventory is not connected.');
  const host = process.env.BOOKING_DEMAND_SANDBOX === 'true' ? 'demandapi-sandbox.booking.com' : 'demandapi.booking.com';
  const response = await fetch('https://' + host + '/3.3/accommodations/' + path, {
    method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    headers: { Authorization: 'Bearer ' + token, 'X-Affiliate-Id': affiliate, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new ApiError(502, 'The accommodation supplier could not process this request.');
  return z.object({ data: z.array(schema) }).parse(await response.json()).data;
}
function params(trip: Travel) {
  return { checkin: trip.start, checkout: trip.end, guests: { number_of_adults: trip.adults, number_of_rooms: 1 },
    booker: { country: trip.country, platform: 'mobile' }, currency: 'USD' };
}
export async function findOffers(destination: Destination, trip: Travel, signal: AbortSignal): Promise<OfferCard[]> {
  const [latitude, longitude] = destinations[destination];
  const hits = await call('search', { ...params(trip), rows: 30, coordinates: { latitude, longitude, radius: 20 } }, searchRow, signal);
  if (!hits.length) return [];
  const rows = await call('details', { accommodations: hits.map(hit => hit.id), languages: ['en-gb'], extras: ['photos', 'description', 'policies'] }, details, signal);
  const byId = new Map(rows.map(row => [row.id, row]));
  return hits.flatMap(hit => {
    const row = byId.get(hit.id);
    if (!row?.name['en-gb']) return [];
    const photos = [...(row.photos || [])].sort((a,b) => Number(Boolean(b.main_photo)) - Number(Boolean(a.main_photo)))
      .flatMap(photo => photo.url.large || photo.url.standard || []);
    return [{ id: hit.id, total: hit.price.total.booker_currency, name: row.name['en-gb'],
      address: row.location.address?.['en-gb'] || destination, photos,
      description: row.description?.text?.['en-gb'] || '', score: row.rating?.review_score ?? undefined,
      pets: row.policies?.pets?.allowed ?? undefined }];
  });
}
export async function getQuote(id: number, trip: Travel, signal: AbortSignal) {
  const rows = await call('availability', { ...params(trip), accommodations: [id] }, availability, signal);
  const row = rows.find(item => item.id === id);
  const recommended = row?.recommendation;
  if (!row || !recommended?.products.length || !recommended.products.every(item => row.products?.some(product => product.id === item.id && product.number_available > 0))) {
    throw new ApiError(409, 'This stay is unavailable for those dates and guests.');
  }
  if (!row.url || !row.currency) throw new ApiError(502, 'The supplier did not return a bookable price and link.');
  const url = new URL(row.url);
  if (url.protocol !== 'https:' || !(url.hostname === 'booking.com' || url.hostname.endsWith('.booking.com'))) throw new ApiError(502, 'The supplier did not return a valid booking link.');
  return { total: recommended.price.total.booker_currency, url: url.href };
}
