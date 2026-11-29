export const NAVER_BLOG_URL = 'https://blog.naver.com/kwpark0098';
const NAVER_RSS_URL = 'https://rss.blog.naver.com/kwpark0098.xml';

export type NaverBlogPost = {
  id: string;
  slug: string;
  title: string;
  link: string;
  publishedAt: string;
  category: string;
  excerpt: string;
  content: string;
  keywords: string[];
  isIndexable: boolean;
};

export type NaverBlogFeed = {
  title: string;
  description: string;
  posts: NaverBlogPost[];
};

function decodeEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'");
}

function tagValue(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  if (!match) return '';

  const value = match[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1');
  return decodeEntities(value).trim();
}

function plainText(value: string): string {
  return decodeEntities(value.replace(/<[^>]*>/g, ' '))
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(value: string, maxLength = 180): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}…`;
}

function createSlug(id: string, title: string): string {
  const phrase = title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^0-9a-z가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  return `${id}-${phrase || 'wemarket-ad'}`;
}

function extractKeywords(title: string, category: string, content: string): string[] {
  const source = `${title} ${category} ${content}`.toLowerCase();
  const candidates = [
    ['지하철 광고', /지하철|역사|강남역|둔촌동역/],
    ['옥외광고', /옥외|전광판|조명광고|래핑광고|엔스퀘어/],
    ['광고 매체', /광고|매체|프로모션/],
    ['지역 상권', /상권|인허가|의원|병원|매장/],
    ['소상공인 마케팅', /소상공인|매장|프랜차이즈/],
    ['위마켓 광고', /위마켓|wemarket/],
  ] as const;
  const matched = candidates.filter(([, pattern]) => pattern.test(source)).map(([keyword]) => keyword);
  return [...new Set([matched[0] || '광고 마케팅', ...matched, category])].slice(0, 6);
}

export function getPostUrl(post: Pick<NaverBlogPost, 'slug'>): string {
  return `/blog/${post.slug}`;
}

export function getPostDescription(post: Pick<NaverBlogPost, 'content' | 'title' | 'category'>): string {
  const base = post.content.length >= 70
    ? post.content
    : `${post.title}에 관한 ${post.category} 현장 정보입니다. 지하철 광고와 옥외광고 기획, 매체 선정 및 지역 마케팅 실무에 필요한 핵심 내용을 확인해 보세요.`;
  return truncate(base, 118);
}

export function parseNaverBlogFeed(xml: string): NaverBlogFeed {
  const channel = tagValue(xml, 'channel') || xml;
  const posts = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)]
    .map((match) => {
      const item = match[1];
      const link = tagValue(item, 'link');
      const title = plainText(tagValue(item, 'title'));
      const category = plainText(tagValue(item, 'category')) || '위마켓 소식';
      const content = plainText(tagValue(item, 'description'));
      const id = link.match(/\/([0-9]{10,})(?:\?|$)/)?.[1] || '';

      return {
        id,
        slug: createSlug(id || 'post', title),
        title,
        link: link.startsWith('https://blog.naver.com/kwpark0098/') ? link : NAVER_BLOG_URL,
        publishedAt: tagValue(item, 'pubDate'),
        category,
        excerpt: truncate(content) || '네이버 블로그에서 자세한 내용을 확인해 보세요.',
        content,
        keywords: extractKeywords(title, category, content),
        isIndexable: Boolean(id) && title.length >= 8 && content.length >= 80,
      };
    })
    .filter((post) => post.title && post.id);

  return {
    title: plainText(tagValue(channel, 'title')) || '위마켓 광고 블로그',
    description: plainText(tagValue(channel, 'description')),
    posts,
  };
}

export async function getNaverBlogPost(slug: string): Promise<NaverBlogPost | null> {
  const feed = await getNaverBlogFeed();
  return feed?.posts.find((post) => post.slug === slug) ?? null;
}

export async function getNaverBlogFeed(): Promise<NaverBlogFeed | null> {
  try {
    const response = await fetch(NAVER_RSS_URL, {
      next: { revalidate: 3600 },
      headers: { Accept: 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8' },
    });

    if (!response.ok) return null;
    return parseNaverBlogFeed(await response.text());
  } catch {
    return null;
  }
}
