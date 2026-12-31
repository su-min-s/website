import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// tools/check.mjs explains mistakes in plain words before the build gets here.
const team = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './content/team' }),
  schema: z.object({
    name: z.string(),
    status: z.enum(['current', 'alumni']),
    years: z.string(),
    role: z.string().optional(),
    degree: z.string().optional(),
    email: z.string().optional(),
    linkedin: z.string().optional(),
    photo: z.string().optional(),
    note: z.string().optional(),
    now: z.string().optional(),
  }),
});

const news = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    cover: z.string().optional(),
    photos: z.array(z.string()).default([]),
  }),
});

const research = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './content/research' }),
  schema: z.object({ title: z.string(), order: z.number(), image: z.string(), summary: z.string() }),
});

const pages = defineCollection({
  loader: glob({ pattern: '[^_]*.md', base: './content/pages' }),
  schema: z.object({ title: z.string(), photo: z.string().optional(), photos: z.array(z.string()).default([]) }),
});

export const collections = { team, news, research, pages };
