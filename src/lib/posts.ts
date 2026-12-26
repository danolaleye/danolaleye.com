import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'writing'>;

/** Published posts, newest first. */
export async function publishedPosts(): Promise<Post[]> {
  return (await getCollection('writing', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.published.valueOf() - a.data.published.valueOf(),
  );
}

/** Minutes to read at about 230 words a minute, never less than 1. */
export function readingMinutes(body = ''): number {
  const words = body.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}

// Dates in front matter are calendar days, so format them in UTC to avoid slipping a day.
const longDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' });
export const formatDate = (d: Date) => longDate.format(d);
export const formatShortDate = (d: Date) => shortDate.format(d);
const mediumDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
export const formatMediumDate = (d: Date) => mediumDate.format(d);

/** Fixed topics. Add one here (and to the schema in content.config.ts) before using it on a post. */
export const TOPICS = {
  'ai-agents': 'AI agents',
  security: 'Security',
  performance: 'Performance',
  reliability: 'Reliability',
  go: 'Go',
} as const;
export type Topic = keyof typeof TOPICS;

/** The topic filter appears on the Writing page once there are this many posts. */
export const FILTER_AT = 6;

/** Topics in use, with how many published posts each has, most used first. */
export function topicCounts(posts: Post[]): { topic: Topic; label: string; count: number }[] {
  const counts = new Map<Topic, number>();
  for (const p of posts) for (const t of p.data.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .map(([topic, count]) => ({ topic, label: TOPICS[topic], count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
