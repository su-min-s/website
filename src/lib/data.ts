import { readFileSync } from 'node:fs';
import { getCollection, type CollectionEntry } from 'astro:content';
import { parse } from 'yaml';

export interface Paper {
  title: string;
  authors: string;
  journal: string;
  details?: string;
  year: number;
  link: string;
  figure?: string;
  figure_link?: string;
  note?: string;
  tags?: string[];
}

export interface Resource {
  title: string;
  text: string;
  image: string;
  links: { label: string; url: string }[];
}

export const papers = (): Paper[] => parse(readFileSync('content/publications.yaml', 'utf8'));
export const resources = (): Resource[] => parse(readFileSync('content/resources.yaml', 'utf8'));

export const slug = (text: string) =>
  text.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Titles and authors may contain <sup>, <sub>, <em> and <i>. Anything else is shown as typed. */
export const safe = (text: string) =>
  text
    .replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/&lt;(\/?(?:sup|sub|em|i))&gt;/g, '<$1>');

/** "2026-09-03-some-title" lives at /some-title/, as on the old site. */
export const newsAddress = (post: CollectionEntry<'news'>) => `/${post.id.replace(/^\d{4}-\d{2}-\d{2}-/, '')}/`;

export const longDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export const newsPosts = async () =>
  (await getCollection('news')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));

export const researchTopics = async () => (await getCollection('research')).sort((a, b) => a.data.order - b.data.order);

/** Every "2024.4" in a years text, as months, so they can be compared. */
const months = (years: string) =>
  [...years.matchAll(/(\d{4})(?:\s*\.\s*(\d{1,2}))?/g)].map((m) => Number(m[1]) * 12 + Number(m[2] ?? 12));

const rank = (role = '') => {
  const order = [/postdoc/i, /graduate \(phd\)|ph\.?d|doctoral/i, /master/i, /undergraduate/i];
  const n = order.findIndex((r) => r.test(role));
  return n < 0 ? (/graduate/i.test(role) ? 2 : -1) : n;
};

/** Current: postdocs, then graduate students, then undergraduates, longest-serving first. Alumni: latest leavers first. */
export async function people() {
  const all = await getCollection('team');
  const surname = (p: CollectionEntry<'team'>) => p.data.name.split(' ').at(-1)!;
  const since = (p: CollectionEntry<'team'>) => months(p.data.years).at(-1) ?? 0;
  const from = (p: CollectionEntry<'team'>) => months(p.data.years)[0] ?? 0;
  return {
    current: all
      .filter((p) => p.data.status === 'current')
      .sort((a, b) => rank(a.data.role) - rank(b.data.role) || since(a) - since(b) || surname(a).localeCompare(surname(b))),
    alumni: all
      .filter((p) => p.data.status === 'alumni')
      .sort((a, b) => since(b) - since(a) || from(a) - from(b) || surname(a).localeCompare(surname(b))),
  };
}
