import { z } from 'zod';
import { offerCurrency, propertyTokenPattern, travelError, type Destination, type OfferCard, type Quote, type Travel } from '@/domain/offers';
import { ApiError } from './http';

const travelSchema = z.object({ start: z.string(), end: z.string(), adults: z.number(), country: z.string() });
const tokenSchema = z.string().regex(propertyTokenPattern);
const amount = z.number().nonnegative().optional().catch(undefined);
const rate = z.object({
  extracted_after_taxes_fees: amount,
  extracted_lowest: amount,
  extracted_display_price: amount,
  extracted_before_taxes_fees: amount,
}).nullish().catch(undefined);
const property = z.object({
  property_token: tokenSchema,
  name: z.string().trim().min(1),
  address: z.string().nullish(),
  description: z.string().nullish(),
  overall_rating: z.number().min(0).max(5).optional().catch(undefined),
  rate_per_night: rate,
  total_rate: rate,
  images: z.array(z.object({ original_image: z.string().nullish(), thumbnail: z.string().nullish() })).nullish().catch(undefined),
  amenities: z.array(z.string()).nullish().catch(undefined),
});
const sellerPrice = z.object({
  source: z.string().trim().min(1).max(100),
  link: z.string(),
  num_guests: z.number().int().positive().optional(),
  total_rate: rate,
});
const envelope = z.object({
  error: z.string().optional(),
  search_metadata: z.object({ status: z.string() }).optional(),
  properties: z.array(z.unknown()).optional(),
  property_token: z.string().optional(),
  prices: z.array(z.unknown()).optional(),
});

export function readTravel(value: unknown) {
  const parsed = travelSchema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, 'Enter dates, adults and your country.');
  const issue = travelError(parsed.data);
  if (issue) throw new ApiError(400, issue);
  return parsed.data;
}

export function supplierId(value: unknown) {
  const parsed = tokenSchema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, 'Invalid accommodation.');
  return parsed.data;
}

function httpsUrl(value?: string | null) {
  if (!value) return;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/\.$/, '');
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        /\.(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(host) && !/\.(local|localhost|internal|home\.arpa)$/.test(host) &&
        host !== 'serpapi.com' && !host.endsWith('.serpapi.com')) return url;
  } catch {
    return;
  }
}

function sellerUrl(value: string) {
  const url = httpsUrl(value);
  if (!url) return;
  const host = url.hostname.replace(/\.$/, '');
  if (host === 'google.com' || host.endsWith('.google.com')) {
    if (!['google.com', 'www.google.com'].includes(host) || !/^\/travel\/(?:lodging\/)?clk\/?$/.test(url.pathname) ||
        !httpsUrl(url.searchParams.get('pcurl'))) return;
  }
  return url.href;
}

function rateAmount(value: z.output<typeof rate>) {
  return value?.extracted_after_taxes_fees ?? value?.extracted_lowest ?? value?.extracted_display_price ?? value?.extracted_before_taxes_fees;
}

async function call(params: Record<string, string>, signal?: AbortSignal) {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  if (!apiKey) throw new ApiError(503, 'Live stay search is unavailable. Roam has not been connected to SerpApi.');
  const url = new URL('https://serpapi.com/search.json');
  url.search = new URLSearchParams({ engine: 'google_hotels', ...params, api_key: apiKey }).toString();
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(url, {
    redirect: 'error',
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (response.status === 429) throw new ApiError(429, 'Live stay search has reached its provider limit. Try again later.');
  if (response.status === 401 || response.status === 403) throw new ApiError(503, 'Roam’s SerpApi credentials were rejected.');
  if (!response.ok) throw new ApiError(502, 'Google Hotels could not process your request. Try again.');
  const result = envelope.safeParse(await response.json());
  if (!result.success || result.data.search_metadata?.status !== 'Success') {
    throw new ApiError(502, 'Google Hotels did not complete your request. Try again.');
  }
  if (result.data.error) {
    if (result.data.error === "Google hasn't returned any results for this query.") return {};
    throw new ApiError(502, 'Google Hotels did not complete your request. Try again.');
  }
  return result.data;
}

function tripParams(trip: Travel) {
  return {
    check_in_date: trip.start, check_out_date: trip.end, adults: String(trip.adults), gl: trip.country,
    hl: 'en', currency: offerCurrency, vacation_rentals: 'true',
  };
}

const pendingSearches = new Map<string, ReturnType<typeof call>>();

export async function findOffers(destination: Destination, trip: Travel, signal: AbortSignal): Promise<OfferCard[]> {
  signal.throwIfAborted();
  const params = { q: destination, ...tripParams(trip) };
  const key = JSON.stringify(params);
  let pending = pendingSearches.get(key);
  if (!pending) {
    // One caller leaving the page should not cancel a search other callers are using.
    pending = call(params).finally(() => pendingSearches.delete(key));
    pendingSearches.set(key, pending);
  }
  const result = await pending;
  signal.throwIfAborted();
  const offers = new Map<string, OfferCard>();
  for (const entry of result.properties ?? []) {
    const parsed = property.safeParse(entry);
    if (!parsed.success) continue;
    const row = parsed.data;
    if (offers.has(row.property_token)) continue;
    const photos = (row.images ?? []).flatMap(image => {
      const photo = httpsUrl(image.original_image) ?? httpsUrl(image.thumbnail);
      return photo ? [photo.href] : [];
    });
    const amenities = row.amenities ?? [];
    offers.set(row.property_token, {
      id: row.property_token, name: row.name, address: row.address || destination, description: row.description ?? '',
      photos: [...new Set(photos)].slice(0, 8), amenities, score: row.overall_rating,
      pets: amenities.some(amenity => /^(pet[ -]friendly|pets allowed)$/i.test(amenity.trim())) ? 'yes' : undefined,
      total: rateAmount(row.total_rate), nightly: rateAmount(row.rate_per_night),
    });
  }
  if (result.properties?.length && !offers.size) throw new ApiError(502, 'Google Hotels returned unusable listings. Try again.');
  return [...offers.values()];
}

export async function getQuote(id: string, trip: Travel, signal: AbortSignal): Promise<Quote> {
  const result = await call({ ...tripParams(trip), property_token: id, no_cache: 'true' }, signal);
  if (result.property_token && result.property_token !== id) throw new ApiError(502, 'Google Hotels returned a different property.');
  const offers = (result.prices ?? []).flatMap((entry): Quote[] => {
    const parsed = sellerPrice.safeParse(entry);
    if (!parsed.success) return [];
    const { source, link, num_guests, total_rate } = parsed.data;
    const url = sellerUrl(link);
    const total = rateAmount(total_rate);
    if (!url || total === undefined || (num_guests !== undefined && num_guests < trip.adults)) return [];
    return [{ seller: source, url, total }];
  });
  const quote = offers.sort((a, b) => a.total - b.total)[0];
  if (!quote) throw new ApiError(409, 'No seller returned a checkout offer for those dates and guests.');
  return quote;
}
