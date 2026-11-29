import { describe, expect, it } from 'vitest';
import { getPostDescription, getPostUrl, parseNaverBlogFeed } from './naver-blog';

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss><channel><title><![CDATA[위마켓 광고]]></title><description><![CDATA[광고 실무 정보]]></description>
<item><title><![CDATA[강남역 지하철 광고 집행 사례]]></title><link>https://blog.naver.com/kwpark0098/224471652733</link><pubDate>Tue, 10 Nov 2026 14:33:30 +0900</pubDate><category><![CDATA[지하철광고]]></category><description><![CDATA[강남역 유동인구와 타깃 고객을 분석하여 지하철 광고 매체를 선정한 실제 집행 사례입니다. 광고 위치와 시즌, 업종 적합성을 함께 검토해 효율적인 옥외광고 운영 기준을 정리했습니다.]]></description></item>
<item><title><![CDATA[짧은 소식입니다]]></title><link>https://blog.naver.com/kwpark0098/224471631604</link><pubDate>Tue, 10 Nov 2026 14:18:15 +0900</pubDate><category><![CDATA[소식]]></category><description><![CDATA[짧은 글]]></description></item>
</channel></rss>`;

describe('Naver blog SEO feed', () => {
  it('creates stable internal slugs and indexability signals', () => {
    const feed = parseNaverBlogFeed(rss);
    expect(feed.posts).toHaveLength(2);
    expect(feed.posts[0].slug).toMatch(/^224471652733-/);
    expect(getPostUrl(feed.posts[0])).toContain('/blog/224471652733-');
    expect(feed.posts[0].keywords).toContain('지하철 광고');
    expect(feed.posts[0].isIndexable).toBe(true);
    expect(feed.posts[1].isIndexable).toBe(false);
  });

  it('builds a useful fallback description for short RSS content', () => {
    const post = parseNaverBlogFeed(rss).posts[1];
    expect(getPostDescription(post).length).toBeGreaterThanOrEqual(70);
    expect(getPostDescription(post)).toContain(post.title);
  });
});
