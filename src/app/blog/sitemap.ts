import type { MetadataRoute } from 'next';
import { getNaverBlogFeed, getPostUrl } from '@/lib/naver-blog';
import { indexPublicPages, origin } from '../seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexPublicPages) return [];
  const feed = await getNaverBlogFeed();
  return (feed?.posts ?? [])
    .filter((post) => post.isIndexable)
    .map((post) => ({
      url: new URL(getPostUrl(post), origin).href,
      lastModified: new Date(post.publishedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }));
}
