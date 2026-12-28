import type { OfferCard, OfferEditorial, OfferResults } from '@/domain/offers';
import { contentClient } from './sanity';

type EditorialRow = OfferEditorial & { serpApiPropertyToken: string };
const editorialQuery = `*[_type == "property" && serpApiPropertyToken in $ids && defined(title)]
  | order(_id asc) {
    "id": _id, serpApiPropertyToken, title, description, category,
    "amenities": coalesce(amenities, []),
    "policies": array::compact(
      coalesce(policies[]->{"id": _id, topic, title, text}, []) +
      coalesce(houseRules[]->{"id": _id, "topic": "house-rules", title, text}, [])
    )
  }`;

export async function withOfferEditorial(offers: OfferCard[], signal: AbortSignal): Promise<OfferResults> {
  if (!offers.length) return { offers };
  try {
    const rows = await contentClient().fetch<EditorialRow[]>(editorialQuery, {
      ids: offers.map(({ id }) => id),
    }, { signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]) });
    const byToken = new Map<string, OfferEditorial>();
    for (const { serpApiPropertyToken, ...editorial } of rows) {
      if (!byToken.has(serpApiPropertyToken)) byToken.set(serpApiPropertyToken, editorial);
    }
    return { offers: offers.map(offer => {
      const editorial = byToken.get(offer.id);
      return editorial ? { ...offer, editorial } : offer;
    }) };
  } catch (error) {
    if (signal.aborted) throw error;
    return { offers, editorialUnavailable: true };
  }
}
