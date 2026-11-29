import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, ExternalLink, Home, Train } from 'lucide-react';
import { notFound } from 'next/navigation';
import ThemeToggle from '@/components/ThemeToggle';
import {
  getNaverBlogFeed,
  getNaverBlogPost,
  getPostDescription,
  getPostUrl,
  type NaverBlogPost,
} from '@/lib/naver-blog';
import { indexPublicPages, origin } from '../../seo';

type PageProps = { params: Promise<{ slug: string }> };

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul',
});

function isoDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function displayDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function seoTitle(post: NaverBlogPost): string {
  const title = post.title.replace(/[.。]+$/, '').trim();
  return `${title.length > 38 ? `${title.slice(0, 38).trim()}…` : title} | 위마켓 광고`;
}

export async function generateStaticParams() {
  const feed = await getNaverBlogFeed();
  return (feed?.posts ?? []).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNaverBlogPost(slug);
  if (!post) return {};

  const title = seoTitle(post);
  const description = getPostDescription(post);
  const url = new URL(getPostUrl(post), origin).href;
  const image = new URL('/wemarket-ad-share.png', origin).href;
  const index = indexPublicPages && post.isIndexable;

  return {
    title,
    description,
    keywords: post.keywords,
    authors: [{ name: '박강원', url: 'https://blog.naver.com/kwpark0098' }],
    alternates: { canonical: url },
    robots: { index, follow: indexPublicPages },
    openGraph: {
      type: 'article', locale: 'ko_KR', siteName: '위마켓 광고',
      title, description, url, images: [{ url: image, width: 1200, height: 630, alt: `${post.title} - 위마켓 광고` }],
      publishedTime: isoDate(post.publishedAt),
      modifiedTime: isoDate(post.publishedAt),
      authors: ['박강원'],
      tags: post.keywords,
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

function articleSchema(post: NaverBlogPost): string {
  const url = new URL(getPostUrl(post), origin).href;
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting', '@id': `${url}#article`,
        headline: post.title, description: getPostDescription(post), url,
        mainEntityOfPage: { '@id': `${url}#webpage` },
        image: new URL('/wemarket-ad-share.png', origin).href,
        datePublished: isoDate(post.publishedAt), dateModified: isoDate(post.publishedAt),
        author: { '@type': 'Person', name: '박강원', url: 'https://blog.naver.com/kwpark0098' },
        publisher: { '@type': 'Organization', name: '위마켓 광고', url: origin },
        articleSection: post.category, keywords: post.keywords.join(', '), inLanguage: 'ko-KR',
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '위마켓 광고', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: '블로그', item: `${origin}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
      {
        '@type': 'WebPage', '@id': `${url}#webpage`, name: post.title, url,
        breadcrumb: { '@id': `${url}#breadcrumb` }, inLanguage: 'ko-KR',
      },
    ],
  }).replace(/</g, '\\u003c');
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const [post, feed] = await Promise.all([getNaverBlogPost(slug), getNaverBlogFeed()]);
  if (!post) notFound();

  const related = (feed?.posts ?? [])
    .filter((candidate) => candidate.slug !== post.slug && candidate.category === post.category)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-void">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: articleSchema(post) }} />
      <nav className="header-blur sticky top-0 z-50 border-b border-white/5">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-6">
          <Link href="/" className="group flex items-center gap-3" aria-label="위마켓 광고 홈">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500">
              <Train className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <span className="font-display text-xl text-white">WE MARKET</span>
          </Link>
          <div className="flex items-center gap-3"><ThemeToggle /><Link href="/contact" className="metro-btn-ghost px-4 py-2 text-sm">광고 상담</Link></div>
        </div>
      </nav>

      <main className="px-5 pb-24 pt-12 md:px-6 md:pt-16">
        <article className="mx-auto max-w-4xl">
          <nav aria-label="현재 위치" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-gray-400">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-white"><Home className="h-3.5 w-3.5" aria-hidden="true" /> 홈</Link>
            <span aria-hidden="true">/</span><Link href="/blog" className="hover:text-white">블로그</Link>
            <span aria-hidden="true">/</span><span className="text-gray-300">{post.category}</span>
          </nav>

          <header className="mb-10 border-b border-white/10 pb-10">
            <span className="mb-5 inline-flex rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-sm font-semibold text-blue-400">{post.category}</span>
            <h1 className="mb-6 text-3xl font-black leading-tight text-white md:text-5xl">{post.title}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-400">
              <span>작성자 박강원</span>
              <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4" aria-hidden="true" /><time dateTime={isoDate(post.publishedAt)}>{displayDate(post.publishedAt)}</time></span>
            </div>
          </header>

          <section aria-labelledby="summary-heading" className="glass-card mb-10 p-7 md:p-10">
            <h2 id="summary-heading" className="mb-5 text-2xl font-bold text-white">핵심 내용</h2>
            <p className="whitespace-pre-line text-base leading-8 text-gray-300 md:text-lg">{post.content || post.excerpt}</p>
          </section>

          <section aria-labelledby="keywords-heading" className="mb-10">
            <h2 id="keywords-heading" className="mb-4 text-xl font-bold text-white">관련 주제</h2>
            <div className="flex flex-wrap gap-2">{post.keywords.map((keyword) => <span key={keyword} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-gray-300">{keyword}</span>)}</div>
          </section>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-6 md:flex md:items-center md:justify-between md:gap-8">
            <div><h2 className="mb-2 text-xl font-bold text-white">원문과 상세 자료 확인</h2><p className="text-sm leading-6 text-gray-300">전체 이미지와 원문 자료는 네이버 블로그에서 확인할 수 있습니다.</p></div>
            <a href={post.link} target="_blank" rel="noopener noreferrer" className="metro-btn-primary mt-5 inline-flex items-center gap-2 px-5 py-3 text-sm md:mt-0">네이버 원문 보기 <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
          </div>

          {related.length > 0 && <section aria-labelledby="related-heading" className="mt-14"><h2 id="related-heading" className="mb-6 text-2xl font-bold text-white">같은 주제의 글</h2><div className="grid gap-4 md:grid-cols-3">{related.map((item) => <Link key={item.slug} href={getPostUrl(item)} className="glass-card p-5"><span className="mb-2 block text-xs font-semibold text-blue-400">{item.category}</span><h3 className="font-bold leading-6 text-white">{item.title}</h3></Link>)}</div></section>}
        </article>
      </main>
    </div>
  );
}
