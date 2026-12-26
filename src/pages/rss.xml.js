import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
  const posts = (await getCollection('writing', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.published.valueOf() - a.data.published.valueOf(),
  );
  return rss({
    title: 'Daniel Olaleye, writing',
    description: 'Posts on AI agents, guardrails and production systems.',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.tagline ? `${post.data.tagline} ${post.data.summary}` : post.data.summary,
      pubDate: post.data.published,
      link: `/writing/${post.id}`,
    })),
  });
}
