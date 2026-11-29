import { getNaverBlogFeed, getPostDescription, getPostUrl } from '@/lib/naver-blog';
import { origin } from '../../seo';

export const revalidate = 3600;

function xml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export async function GET() {
  const feed = await getNaverBlogFeed();
  const items = (feed?.posts ?? []).map((post) => {
    const url = new URL(getPostUrl(post), origin).href;
    return `<item><title>${xml(post.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${xml(getPostDescription(post))}</description><category>${xml(post.category)}</category><pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate></item>`;
  }).join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>위마켓 광고 블로그</title><link>${origin}/blog</link><description>지하철 광고, 옥외광고, 지역 상권과 광고 매체 실무 정보</description><language>ko-KR</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${items}</channel></rss>`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
