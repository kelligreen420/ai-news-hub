// app/(main)/article/[id]/page.tsx

import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { prisma } from '@/lib/db/client';
import { ArticleDetail } from '@/components/articles/ArticleDetail';
import { CommentSection } from '@/components/community/CommentSection';
import { RelatedArticles } from '@/components/articles/RelatedArticles';

interface PageProps {
  params: { id: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const article = await prisma.contentItem.findUnique({
    where: { id: params.id },
    select: { title: true, summary: true, imageUrl: true }
  });

  if (!article) {
    return { title: 'Article Not Found' };
  }

  return {
    title: `${article.title} | AI News Hub`,
    description: article.summary,
    openGraph: {
      title: article.title,
      description: article.summary,
      images: article.imageUrl ? [article.imageUrl] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const article = await prisma.contentItem.findUnique({
    where: { id: params.id },
    include: {
      _count: {
        select: { comments: true, bookmarks: true }
      }
    }
  });

  if (!article) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto">
      <ArticleDetail article={{
        id: article.id,
        title: article.title,
        summary: article.summary,
        fullContent: article.fullContent,
        imageUrl: article.imageUrl,
        sourceUrl: article.sourceUrl,
        sourceName: article.sourceName,
        sourceCategory: article.sourceCategory,
        publishedAt: article.publishedAt.toISOString(),
        keyPoints: article.keyPoints as string[],
        categories: article.categories,
        technicalLevel: article.technicalLevel,
        entities: article.entities as any,
        importance: article.importance,
        commentCount: article._count.comments,
        bookmarkCount: article._count.bookmarks
      }} />

      <div className="mt-12">
        <RelatedArticles articleId={article.id} />
      </div>

      <CommentSection articleId={article.id} />
    </div>
  );
}
