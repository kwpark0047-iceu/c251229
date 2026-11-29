import type { MetadataRoute } from 'next';
import { getNaverBlogFeed, getPostUrl } from '@/lib/naver-blog';
import { indexPublicPages, origin, publicPages } from './seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexPublicPages) return [];
  const feed = await getNaverBlogFeed();
  const pages: MetadataRoute.Sitemap = Object.keys(publicPages).map((path) => ({
    url: new URL(path, origin).href,
    changeFrequency: path === '/blog' ? 'daily' : 'monthly',
    priority: path === '/' ? 1 : 0.8,
  }));
  const posts: MetadataRoute.Sitemap = (feed?.posts ?? [])
    .filter((post) => post.isIndexable)
    .map((post) => ({ url: new URL(getPostUrl(post), origin).href, lastModified: new Date(post.publishedAt), changeFrequency: 'monthly', priority: 0.7 }));
  return [...pages, ...posts];
}
