import { amenityLabels, type Stay } from './stays';

export type Sort = 'Best match' | 'Lowest price' | 'Top rated';
export type Filter = 'Cabins' | 'Under $300' | 'Pet Friendly' | 'Quiet';
export const filters: Filter[] = ['Cabins', 'Under $300', 'Pet Friendly', 'Quiet'];
export const sorts: Sort[] = ['Best match', 'Lowest price', 'Top rated'];

function match(stay: Stay, query: string) {
  const text = [stay.title, stay.location, stay.region, stay.category, stay.description, ...stay.amenities.map((item) => amenityLabels[item])].join(' ').toLowerCase();
  const words = query.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const ignore = new Set(['the', 'for', 'and', 'with', 'friendly', 'under', 'night', 'per']);
  return words.filter((word) => !ignore.has(word)).reduce((score, word) => score + Number(text.includes(word)), 0);
}

export function filterCatalog(stays: Stay[], query: string, active: Filter[], sort: Sort) {
  return stays
    .filter((stay) => !active.includes('Cabins') || stay.category === 'Cabins')
    .filter((stay) => !active.includes('Under $300') || stay.price < 300)
    .filter((stay) => !active.includes('Pet Friendly') || stay.allowsPets)
    .filter((stay) => !active.includes('Quiet') || /quiet|secluded|cozy/i.test(stay.description))
    .map((stay) => ({ stay, score: match(stay, query) }))
    .filter(({ score }) => !query.trim() || score > 0)
    .sort((a, b) => {
      if (sort === 'Lowest price') return a.stay.price - b.stay.price;
      if (sort === 'Top rated') return b.stay.rating - a.stay.rating || b.stay.reviewCount - a.stay.reviewCount;
      return b.score - a.score;
    })
    .map(({ stay }) => stay);
}
