import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const postSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  heroImage: z.string().optional(),
  category: z.string(),
  tags: z.array(z.string()).default([]),
  destination: z.string().optional(),
});

const go = defineCollection({
  loader: glob({ base: './src/content/go', pattern: '**/*.{md,mdx}' }),
  schema: postSchema,
});

const eatDrink = defineCollection({
  loader: glob({ base: './src/content/eat-drink', pattern: '**/*.{md,mdx}' }),
  schema: postSchema,
});

const live = defineCollection({
  loader: glob({ base: './src/content/live', pattern: '**/*.{md,mdx}' }),
  schema: postSchema,
});

const think = defineCollection({
  loader: glob({ base: './src/content/think', pattern: '**/*.{md,mdx}' }),
  schema: postSchema,
});

const productSchema = z
  .object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    type: z.enum(['digital', 'affiliate']),
    price: z.string().optional(),
    // affiliate: the external link to send buyers to
    checkoutUrl: z.string().optional(),
    // digital: the Stripe Price ID (price_...) created in the Stripe dashboard
    stripePriceId: z.string().optional(),
    // digital: where the paid file lives, handed to the buyer after a verified Stripe payment
    downloadUrl: z.string().optional(),
    image: z.string().optional(),
    badge: z.string().optional(),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
  })
  .refine(data => data.type !== 'affiliate' || !!data.checkoutUrl, {
    message: 'Affiliate products require a checkoutUrl.',
  })
  .refine(data => data.type !== 'digital' || !!data.stripePriceId, {
    message: 'Digital products require a stripePriceId.',
  })
  .refine(data => data.type !== 'digital' || !!data.downloadUrl, {
    message: 'Digital products require a downloadUrl.',
  });

const shop = defineCollection({
  loader: glob({ base: './src/content/shop', pattern: '**/*.{md,mdx}' }),
  schema: productSchema,
});

export const collections = { go, 'eat-drink': eatDrink, live, think, shop };
