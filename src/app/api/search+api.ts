import { facets, parseSearch, quickFilters, SearchInputError } from '@/domain/search';
import { ApiError, errorResponse, json, readObject } from '@/server/http';
import { requireSession } from '@/server/identity';
import { rankedStays } from '@/server/rank';
import { contentClient } from '@/server/sanity';

function whitelist<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > allowed.length || value.some((item) => !allowed.includes(item))) {
    throw new ApiError(400, 'The search filters are invalid.');
  }
  return [...new Set(value)] as T[];
}

export async function POST(request: Request) {
  try {
    await requireSession(request);
    const body = await readObject(request);
    if (typeof body.query !== 'string' || body.query.length > 280) throw new ApiError(400, 'Describe the stay in 280 characters or fewer.');
    const filters = whitelist(body.filters, quickFilters);
    const ignored = whitelist(body.ignored, facets);
    const client = contentClient();
    const places = body.query.trim() ? await client.fetch<string[]>(
      'array::unique(array::compact(*[_type == "property"].city + *[_type == "property"].region + *[_type == "property"].location))',
      {}, { signal: request.signal },
    ) : [];
    const constraints = parseSearch(body.query, places, filters, ignored);
    return json(await rankedStays(client, constraints, places, body.query, request.signal));
  } catch (error) {
    if (error instanceof SearchInputError) return json({ error: error.message }, 400);
    return errorResponse(error, 'Could not search Roam’s catalog. Try again.');
  }
}
