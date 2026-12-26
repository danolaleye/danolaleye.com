import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    year: z.number(),
    order: z.number(),
    role: z.string(),
    stack: z.array(z.string()),
    facts: z.array(z.string()).max(3),
    diagram: z.enum(['factory', 'mcp', 'reads']).optional(),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    /** Optional one-liner in Daniel's voice, shown under the title and in lists. */
    tagline: z.string().optional(),
    summary: z.string(),
    published: z.coerce.date(),
    /** Set when a published post is meaningfully changed. */
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.enum(['ai-agents', 'security', 'performance', 'reliability', 'go'])).default([]),
  }),
});

export const collections = { work, writing };
