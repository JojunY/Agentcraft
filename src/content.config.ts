import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const chapters = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/chapters' }),
  schema: z.object({
    title: z.string(),
    num: z.string().nullable(),
    part: z.string(),
    order: z.number(),
  }),
});

export const collections = { chapters };
