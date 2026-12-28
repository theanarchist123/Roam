import { destinations, type Destination } from '@/domain/offers';
import { ApiError, errorResponse, json, readObject } from '@/server/http';
import { requireSession } from '@/server/identity';
import { withOfferEditorial } from '@/server/offer-editorial';
import { findOffers, readTravel } from '@/server/supplier';

export async function POST(request: Request) {
  try {
    await requireSession(request);
    const body = await readObject(request);
    if (typeof body.destination !== 'string' || !Object.hasOwn(destinations, body.destination)) throw new ApiError(400, 'Select a destination.');
    const offers = await findOffers(body.destination as Destination, readTravel(body.travel), request.signal);
    return json(await withOfferEditorial(offers, request.signal));
  } catch (error) { return errorResponse(error, 'Could not retrieve supplier listings. Try again.'); }
}
