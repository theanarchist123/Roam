import { createReadStream } from 'node:fs';
import { getCliClient } from 'sanity/cli';

const policy = {
  title: 'Flexible sample cancellation',
  topic: 'cancellation',
  text: 'Full refund up to 7 days before check-in.',
};
const fixtures = [
  {
    title: 'Modern Cabin with Hot Tub', city: 'Lake Arrowhead', region: 'California', location: 'Lake Arrowhead, CA',
    category: 'Cabins', price: 289, capacity: 4, allowsPets: true, amenities: ['hotTub', 'wifi', 'forest'],
    description: 'A quiet cabin among the pines with a private hot tub and room for a small family.',
    rankingDescription: 'Peaceful and secluded with soft morning light and a deck under the trees.',
    rating: 4.9, reviewCount: 342, host: 'Alex', file: 'cabin.jpg', alt: 'Wooden cabin on a forested hillside',
  },
  {
    title: 'A-Frame in the Redwoods', city: 'Monte Rio', region: 'California', location: 'Monte Rio, CA',
    category: 'Cabins', price: 236, capacity: 2, allowsPets: true, amenities: ['forest', 'fireplace'],
    description: 'A cozy hideaway under the redwoods with a fireplace and hiking trails nearby.',
    rankingDescription: 'A forest escape with a quiet porch and evenings by the fire.',
    rating: 4.9, reviewCount: 96, host: 'Noah', file: 'redwoods.jpg', alt: 'A-frame cabin among trees',
  },
  {
    title: 'Oceanview Villa with Private Pool', city: 'Malibu', region: 'California', location: 'Malibu, CA',
    category: 'Villas', price: 412, capacity: 6, allowsPets: false, amenities: ['pool', 'ocean', 'wifi'],
    description: 'A coastal villa for swimming and slow mornings overlooking the water.',
    rankingDescription: 'Sunny pool terrace and wide ocean views for an airy, relaxed escape.',
    rating: 4.8, reviewCount: 128, host: 'Maya', file: 'villa.jpg', alt: 'Modern villa beside a swimming pool',
  },
];

if (!process.env.SANITY_STUDIO_PROJECT_ID || !process.env.SANITY_STUDIO_DATASET) {
  throw new Error('Set SANITY_STUDIO_PROJECT_ID and SANITY_STUDIO_DATASET to the intended seed dataset.');
}

const client = getCliClient({ apiVersion: '2026-06-01', useCdn: false, perspective: 'published' });

async function find(type, field, value) {
  return client.fetch('*[_type == $type && (($field == "title" && title == $value) || ($field == "name" && name == $value))][0]._id', { type, field, value });
}

async function findOrCreate(type, field, doc) {
  return await find(type, field, doc[field]) || (await client.create({ _type: type, ...doc }))._id;
}

const policyId = await findOrCreate('policy', 'title', policy);
for (const { file, alt, host, ...data } of fixtures) {
  if (await find('property', 'title', data.title)) {
    console.log('Already present:', data.title);
    continue;
  }
  const hostId = await findOrCreate('host', 'name', { name: host, superhost: true });
  const asset = await client.assets.upload('image', createReadStream(new URL('../../assets/stays/' + file, import.meta.url)), { filename: file });
  await client.create({
    _type: 'property',
    ...data,
    host: { _type: 'reference', _ref: hostId },
    policies: [{ _key: 'cancellation', _type: 'reference', _ref: policyId }],
    photos: [{ _key: 'cover', _type: 'image', alt, asset: { _type: 'reference', _ref: asset._id } }],
  });
  console.log('Created:', data.title);
}
