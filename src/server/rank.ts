import { placeName, type Constraints } from '@/domain/search';
import type { Stay } from '@/domain/stays';
import { chooseRentalCategory, hasSubjectiveIntent } from './gemini';
import { ApiError } from './http';
import { contentClient, stayFields } from './sanity';

export const stayFilter = `*[
  _type == "property" && defined(title)
  && (count($categories) == 0 || category in $categories)
  && ($minPrice == null || price >= $minPrice)
  && ($maxPrice == null || price < $maxPrice || ($upperInclusive && price == $maxPrice))
  && ($guests == null || capacity >= $guests)
  && ($pets == null || coalesce(allowsPets, false) == $pets)
  && count($amenities[!(@ in coalesce(^.amenities, []))]) == 0
  && count($excludedAmenities[@ in coalesce(^.amenities, [])]) == 0
  && (count($places) == 0 || lower(city) in $places || lower(region) in $places || lower(location) in $places)
  && ($arrival == null || count(coalesce(blockedDates, [])[start < $departure && end > $arrival]) == 0)
]`;

export function planRank(constraints: Constraints, places: string[]) {
  const { dates, intent, ...hard } = constraints;
  const explicitPlaces = places.filter((place) => hard.places.includes(placeName(place))).map((place) => place.toLowerCase());
  const order = intent ? ' | score(text::semanticSimilarity($semantic)) | order(_score desc, rating desc, _id asc)'
    : ' | order(rating desc, _id asc)';
  return {
    groq: stayFilter + order + '[0...100]' + stayFields,
    params: {
      ...hard,
      places: explicitPlaces.length ? explicitPlaces : hard.places,
      arrival: dates?.start ?? null,
      departure: dates?.end ?? null,
      ...(intent ? { semantic: intent } : {}),
    },
  };
}

export async function rankedStays(client: ReturnType<typeof contentClient>, parsed: Constraints, places: string[], query: string, signal: AbortSignal) {
  let constraints = parsed;
  const ambiguous = parsed.categories.length > 1 && !/\b(?:or|and|either)\b/i.test(query);

  if (parsed.intent || ambiguous) {
    try {
      if (ambiguous) {
        const category = await chooseRentalCategory(query, parsed.categories, signal);
        if (!category) throw new ApiError(400, 'Choose a property type in the filters so Roam can narrow your search.');
        constraints = { ...constraints, categories: [category] };
      }
      if (constraints.intent && !await hasSubjectiveIntent(constraints.intent, signal)) {
        constraints = { ...constraints, intent: '' };
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(502, 'Roam could not interpret the stay description. Try again or use the filters.');
    }
  }

  const { groq, params } = planRank(constraints, places);
  try {
    const stays = await client.fetch<Stay[]>(groq, params, { signal });
    return { stays, constraints };
  } catch {
    throw new ApiError(502, constraints.intent ? 'Roam could not rank eligible stays. Dataset Embeddings may be unavailable.' : 'Roam could not match stays against the catalog.');
  }
}
