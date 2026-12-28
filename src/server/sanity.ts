import { createClient } from '@sanity/client';

import { ApiError } from './http';

export const sanityApiVersion = '2026-06-01';

export function contentClient() {
  const projectId = process.env.SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET;
  if (!projectId || !dataset) throw new ApiError(503, 'Roam’s live catalog is unavailable.');
  return createClient({
    projectId,
    dataset,
    apiVersion: sanityApiVersion,
    token: process.env.SANITY_READ_TOKEN || undefined,
    useCdn: false,
    perspective: 'published',
  });
}

export const stayFields = `{
  "id": _id, title, location, region, category, price, capacity, serpApiPropertyToken,
  "rating": coalesce(rating, 0), "reviewCount": coalesce(reviewCount, 0),
  description, "amenities": coalesce(amenities, []), "allowsPets": coalesce(allowsPets, false),
  "photos": coalesce(photos[defined(asset->url)]{alt, "image": asset->url}, []),
  "host": coalesce(host->{name, "avatar": avatar.asset->url, "superhost": coalesce(superhost, false)}, {"name": "Roam", "superhost": false}),
  "policies": array::compact(coalesce(policies[]->{"id": _id, topic, title, text}, []) + coalesce(houseRules[]->{"id": _id, "topic": "house-rules", title, text}, []))
}`;
