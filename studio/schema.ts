import { defineArrayMember, defineField, defineType } from 'sanity';
import { propertyTokenPattern } from '../src/domain/offers';
import { amenityLabels, categories, policyTopics } from '../src/domain/stays';

const host = defineType({
  name: 'host', title: 'Host', type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'avatar', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'superhost', type: 'boolean', initialValue: false }),
  ],
});

const policy = defineType({
  name: 'policy', title: 'Policy', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({
      name: 'topic', type: 'string', options: { list: [...policyTopics] }, validation: (rule) => rule.required(),
    }),
    defineField({ name: 'text', type: 'text', validation: (rule) => rule.required() }),
    defineField({ name: 'appliesToAllStays', title: 'Applies to all stays', type: 'boolean', initialValue: false }),
  ],
});

const houseRule = defineType({
  name: 'houseRule', title: 'House rule', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'text', type: 'text', validation: (rule) => rule.required() }),
  ],
});

const property = defineType({
  name: 'property', title: 'Property', type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'location', title: 'Display location', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'city', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'region', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'category', type: 'string', options: { list: [...categories] }, validation: (rule) => rule.required() }),
    defineField({ name: 'price', title: 'Nightly price (USD)', type: 'number', validation: (rule) => rule.required().positive() }),
    defineField({ name: 'bookingId', title: 'Booking.com accommodation ID', type: 'number', validation: rule => rule.integer().positive() }),
    defineField({
      name: 'serpApiPropertyToken', title: 'SerpApi property token', type: 'string',
      description: 'Use the property_token from the Google Hotels vacation rental result.',
      validation: rule => rule.regex(propertyTokenPattern),
    }),
    defineField({ name: 'capacity', title: 'Guest capacity', type: 'number', validation: (rule) => rule.required().integer().min(1) }),
    defineField({ name: 'rating', type: 'number', validation: (rule) => rule.min(0).max(5) }),
    defineField({ name: 'reviewCount', type: 'number', validation: (rule) => rule.integer().min(0) }),
    defineField({ name: 'description', type: 'text', validation: (rule) => rule.required() }),
    defineField({
      name: 'rankingDescription', title: 'Extra search context', type: 'text',
      description: 'Describe atmosphere and setting in natural language. Dataset Embeddings uses text carried by this property.',
    }),
    defineField({
      name: 'amenities', type: 'array', of: [defineArrayMember({ type: 'string' })],
      options: { list: Object.entries(amenityLabels).map(([value, title]) => ({ title, value })) },
      validation: (rule) => rule.unique(),
    }),
    defineField({ name: 'allowsPets', type: 'boolean', initialValue: false }),
    defineField({
      name: 'blockedDates', type: 'array',
      of: [defineArrayMember({
        type: 'object',
        fields: [
          defineField({ name: 'start', type: 'date', validation: (rule) => rule.required() }),
          defineField({ name: 'end', title: 'End (exclusive)', type: 'date', validation: (rule) => rule.required().custom((value, context) => {
            const start = (context.parent as { start?: string } | undefined)?.start;
            return !value || !start || value > start || 'End must be after start.';
          }) }),
        ],
      })],
    }),
    defineField({
      name: 'photos', type: 'array',
      of: [defineArrayMember({
        type: 'image', options: { hotspot: true },
        fields: [defineField({ name: 'alt', type: 'string', validation: (rule) => rule.required() })],
      })],
    }),
    defineField({ name: 'host', type: 'reference', to: [{ type: 'host' }], validation: (rule) => rule.required() }),
    defineField({ name: 'policies', type: 'array', of: [defineArrayMember({ type: 'reference', to: [{ type: 'policy' }] })] }),
    defineField({ name: 'houseRules', type: 'array', of: [defineArrayMember({ type: 'reference', to: [{ type: 'houseRule' }] })] }),
  ],
});

export const schemas = [property, host, policy, houseRule];
