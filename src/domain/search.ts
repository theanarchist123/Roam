import { amenityLabels, money, type Amenity, type Category, type Stay } from './stays';

export const quickFilters = ['Cabins', 'Under $300', 'Pet Friendly', 'Quiet'] as const;
export type Filter = (typeof quickFilters)[number];
export const sorts = ['Best match', 'Lowest price', 'Top rated'] as const;
export type Sort = (typeof sorts)[number];
export const facets = ['category', 'price', 'guests', 'dates', 'pets', 'amenities', 'place', 'intent'] as const;
export type Facet = (typeof facets)[number];

export type DateRange = { start: string; end: string };
export type Constraints = {
  categories: Category[];
  minPrice: number | null;
  maxPrice: number | null;
  upperInclusive: boolean;
  guests: number | null;
  dates: DateRange | null;
  pets: boolean | null;
  amenities: Amenity[];
  excludedAmenities: Amenity[];
  places: string[];
  intent: string;
};

const categoryPatterns: Record<Category, RegExp> = {
  Cabins: /\b(?:cabins?|chalets?|a[- ]frames?)\b/,
  Beach: /\b(?:beach(?:front)?|seaside)\b/,
  City: /\b(?:city|apartments?|lofts?)\b/,
  Villas: /\bvillas?\b/,
};
const amenityPatterns: Record<Amenity, RegExp> = {
  hotTub: /\bhot[- ]tub\b/,
  wifi: /\b(?:fast )?wi[- ]?fi\b/,
  forest: /\bforest views?\b/,
  pool: /\b(?:private |swimming )?pool\b/,
  ocean: /\bocean views?\b/,
  fireplace: /\bfireplaces?\b/,
  kitchen: /\b(?:full )?kitchen\b/,
};
const petsAllowed = /\b(?:pet|dog)[ -]friendly\b|\b(?:allows?|accepts?) pets\b|\bwith (?:my |our |a |two )?(?:dogs?|pets?)\b/;
const petsExcluded = /\bno[- ]pets\b|\bpets (?:are )?not allowed\b|\bnot (?:pet|dog)[ -]friendly\b/;
const numeric = '(\\d[\\d,]*(?:\\.\\d{1,2})?)';
const priceRange = new RegExp('\\$' + numeric + '\\s*(?:to|[-–])\\s*\\$?' + numeric);
const upperPrice = new RegExp('\\b(under|below|less than|up to|at most|max(?:imum)?(?: of)?|no more than)\\s*(?:usd\\s*)?\\$?' + numeric + '\\b');
const lowerPrice = new RegExp('\\b(?:at least|starting at|from)\\s*\\$' + numeric);
const nightlyPrice = new RegExp('\\$' + numeric + '\\s*(?:/\\s*night|per night|a night)\\b');
const guestCount = /\b(\d+)\s+(?:guests?|adults?|people|travelers?)\b|\bfor\s+(\d+)(?=\s+(?:with|in|under|near)\b|[,.!?]|$)/;
const isoDate = /\b\d{4}-\d{2}-\d{2}\b/g;
const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const month = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const day = '\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?';
const namedRange = new RegExp('\\b' + month + day + '\\s*(?:to|through|until|[-–])\\s*(?:' + month + ')?' + day + '\\b');

export class SearchInputError extends Error {}

function amount(value?: string) {
  return value ? Number(value.replaceAll(',', '')) : null;
}

function dateString(year: number, monthName: string, date: string) {
  return [year, String(months.findIndex((name) => name.startsWith(monthName)) + 1).padStart(2, '0'), date.padStart(2, '0')].join('-');
}

function dateIsValid(value: string) {
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function readDates(query: string, now: Date) {
  const iso = query.match(isoDate) ?? [];
  const named = namedRange.exec(query);
  if (!iso.length && !named) return { dates: null, phrase: '' };

  let [start, end] = iso;
  if (!iso.length && named) {
    const [, firstMonth, firstDay, firstYear, lastMonth, lastDay, lastYear] = named;
    let year = Number(firstYear ?? lastYear ?? now.getUTCFullYear());
    start = dateString(year, firstMonth, firstDay);
    if (!firstYear && !lastYear && start < now.toISOString().slice(0, 10)) start = dateString(++year, firstMonth, firstDay);
    end = dateString(Number(lastYear ?? year), lastMonth ?? firstMonth, lastDay);
    if (!lastYear && lastMonth && end.slice(5, 7) < start.slice(5, 7)) end = dateString(year + 1, lastMonth, lastDay);
  }
  if (iso.length > 2 || !start || !end || !dateIsValid(start) || !dateIsValid(end) || start >= end) {
    throw new SearchInputError('Enter a valid date range, for example 2027-07-15 to 2027-07-18.');
  }
  return { dates: { start, end }, phrase: named?.[0] ?? '' };
}

export function placeName(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function findPlaces(query: string, places: string[]) {
  const text = ' ' + placeName(query) + ' ';
  const known = [...new Set(places.map(placeName).filter(Boolean))].filter((place) => text.includes(' ' + place + ' '));
  if (known.length) return known.filter((place) => !known.some((other) => other !== place && (' ' + other + ' ').includes(' ' + place + ' ')));

  const explicit = /\b(?:in|near|around)\s+([\p{L}][\p{L}\s-]*?)(?=\s+(?:with|under|for|from|between|on|and|less|at|that|by)\b|[.,!?$\d]|$)/iu.exec(query)?.[1]?.trim();
  return explicit && !/^(?:a |an |the |quiet\b|summer\b|winter\b|spring\b|fall\b|autumn\b)/i.test(explicit) ? [placeName(explicit)] : [];
}

export function parseSearch(query: string, places: string[], filters: Filter[] = [], ignored: Facet[] = [], now = new Date()): Constraints {
  const text = query.toLowerCase().normalize('NFKC').trim();
  const range = priceRange.exec(text);
  const upper = upperPrice.exec(text);
  const lower = lowerPrice.exec(text);
  const nightly = nightlyPrice.exec(text);
  const guests = guestCount.exec(text);
  const count = Number(guests?.[1] ?? guests?.[2]);
  if (!ignored.includes('guests') && guests && (count < 1 || count > 99)) throw new SearchInputError('Enter between 1 and 99 guests.');
  if (!ignored.includes('price') && /[€£₹¥]|\b(?:eur|gbp|inr|cad|aud)\s*\d/.test(text)) throw new SearchInputError('Enter nightly prices in US dollars.');

  const minPrice = amount(range?.[1] ?? lower?.[1]);
  let maxPrice = amount(range?.[2] ?? upper?.[2] ?? nightly?.[1]);
  let upperInclusive = !upper || !/^(under|below|less than)$/.test(upper[1]);
  if (filters.includes('Under $300') && (maxPrice === null || maxPrice >= 300)) {
    maxPrice = 300;
    upperInclusive = false;
  }
  if (!ignored.includes('price') && minPrice !== null && maxPrice !== null && (minPrice > maxPrice || (minPrice === maxPrice && !upperInclusive))) {
    throw new SearchInputError('The minimum price must be below the maximum price.');
  }

  const categories = (Object.keys(categoryPatterns) as Category[]).filter((value) => categoryPatterns[value].test(text));
  const matches = (Object.keys(amenityPatterns) as Amenity[]).filter((value) => amenityPatterns[value].test(text));
  const negative = matches.filter((value) => new RegExp('\\b(?:no|without)\\s+(?:a\\s+)?' + amenityPatterns[value].source).test(text));
  const matchedPlaces = findPlaces(text, places);
  const dates = ignored.includes('dates') ? { dates: null, phrase: '' } : readDates(text, now);

  let intent = text;
  for (const phrase of [range?.[0], upper?.[0], lower?.[0], nightly?.[0], guests?.[0], dates.phrase]) {
    if (phrase) intent = intent.replace(phrase, ' ');
  }
  for (const place of matchedPlaces) {
    const escaped = place.split(' ').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[ ,.-]+');
    intent = intent.replace(new RegExp('\\b' + escaped + '\\b', 'giu'), ' ');
  }
  for (const pattern of [...Object.values(categoryPatterns), ...Object.values(amenityPatterns), petsAllowed, petsExcluded, isoDate]) {
    intent = intent.replace(pattern, ' ');
  }
  intent = intent.replace(/\b(?:a|an|the|stay|stays|rentals?|room|in|near|around|from|to|and|or|with|without|no|for|find|me|please|want|looking|at|usd|night|per)\b/g, ' ')
    .replace(/[^\p{L}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (filters.includes('Quiet') && !/\bquiet\b/.test(intent)) intent = (intent + ' quiet').trim();

  return {
    categories: ignored.includes('category') ? [] : filters.includes('Cabins') ? ['Cabins'] : categories,
    minPrice: ignored.includes('price') ? null : minPrice,
    maxPrice: ignored.includes('price') ? null : maxPrice,
    upperInclusive,
    guests: ignored.includes('guests') ? null : count || null,
    dates: dates.dates,
    pets: ignored.includes('pets') ? null : filters.includes('Pet Friendly') ? true : petsExcluded.test(text) ? false : petsAllowed.test(text) ? true : null,
    amenities: ignored.includes('amenities') ? [] : matches.filter((amenity) => !negative.includes(amenity)),
    excludedAmenities: ignored.includes('amenities') ? [] : negative,
    places: ignored.includes('place') ? [] : matchedPlaces,
    intent: ignored.includes('intent') ? '' : intent,
  };
}

export function stayPlaces(stay: Stay) {
  return [stay.city ?? stay.location.split(',')[0], stay.location, stay.region];
}

export function matchesConstraints(stay: Stay, search: Constraints) {
  if (search.categories.length && !search.categories.includes(stay.category)) return false;
  if (search.minPrice !== null && stay.price < search.minPrice) return false;
  if (search.maxPrice !== null && (search.upperInclusive ? stay.price > search.maxPrice : stay.price >= search.maxPrice)) return false;
  if (search.guests !== null && stay.capacity < search.guests) return false;
  if (search.pets !== null && stay.allowsPets !== search.pets) return false;
  if (search.amenities.some((amenity) => !stay.amenities.includes(amenity))) return false;
  if (search.excludedAmenities.some((amenity) => stay.amenities.includes(amenity))) return false;
  if (search.places.length && !stayPlaces(stay).map(placeName).some((place) => search.places.includes(place))) return false;
  const dates = search.dates;
  return !dates || !stay.blockedDates?.some(({ start, end }) => start < dates.end && end > dates.start);
}

export function describeConstraints(search: Constraints): { facet: Facet; label: string }[] {
  const chips: { facet: Facet; label: string }[] = [];
  if (search.categories.length) chips.push({ facet: 'category', label: search.categories.join(' / ') });
  if (search.maxPrice !== null || search.minPrice !== null) {
    const lower = search.minPrice === null ? '' : 'From ' + money(search.minPrice);
    const upper = search.maxPrice === null ? '' : (search.upperInclusive ? 'Up to ' : 'Under ') + money(search.maxPrice);
    chips.push({ facet: 'price', label: [lower, upper].filter(Boolean).join(' · ') });
  }
  if (search.guests !== null) chips.push({ facet: 'guests', label: search.guests + '+ guests' });
  if (search.dates) chips.push({ facet: 'dates', label: search.dates.start + ' → ' + search.dates.end });
  if (search.pets !== null) chips.push({ facet: 'pets', label: search.pets ? 'Pet Friendly' : 'No pets' });
  if (search.amenities.length || search.excludedAmenities.length) {
    const labels = [
      ...search.amenities.map((amenity) => amenityLabels[amenity]),
      ...search.excludedAmenities.map((amenity) => 'No ' + amenityLabels[amenity]),
    ];
    chips.push({ facet: 'amenities', label: labels.join(' · ') });
  }
  if (search.places.length) chips.push({ facet: 'place', label: search.places.join(' / ') });
  if (search.intent) chips.push({ facet: 'intent', label: search.intent });
  return chips;
}

export function demoRank(stays: Stay[], constraints: Constraints) {
  const terms = constraints.intent.split(' ').filter((word) => word.length >= 3);
  const score = (stay: Stay) => terms.reduce((total, term) => total + Number(stay.description.toLowerCase().includes(term)), 0);
  return stays.filter((stay) => matchesConstraints(stay, constraints)).sort((first, second) => score(second) - score(first));
}

export function sortResults(stays: Stay[], sort: Sort) {
  if (sort === 'Lowest price') return [...stays].sort((first, second) => first.price - second.price);
  if (sort === 'Top rated') return [...stays].sort((first, second) => second.rating - first.rating || second.reviewCount - first.reviewCount);
  return stays;
}
