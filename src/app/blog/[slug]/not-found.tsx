import Link from 'next/link';

export default function BlogPostNotFound() {
  return <main className="flex min-h-screen items-center justify-center bg-void px-6 text-center"><div><p className="mb-3 text-sm font-semibold text-blue-400">404</p><h1 className="mb-4 text-3xl font-bold text-white">게시글을 찾을 수 없습니다</h1><p className="mb-7 text-gray-400">삭제되었거나 주소가 변경된 글입니다.</p><Link href="/blog" className="metro-btn-primary px-6 py-3">블로그로 돌아가기</Link></div></main>;
}
