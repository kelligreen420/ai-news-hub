// components/articles/ArticleCard.tsx

'use client';

import Link from 'next/link';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import { Bookmark, MessageCircle, ExternalLink, TrendingUp } from 'lucide-react';
import { SourceBadge } from './SourceBadge';
import { cn } from '@/lib/utils';

interface ArticleCardProps {
  article: {
    id: string;
    title: string;
    summary: string;
    imageUrl: string | null;
    sourceUrl: string | null;
    sourceName: string;
    sourceCategory: string;
    publishedAt: string;
    importance: number;
    categories: string[];
    technicalLevel: string;
    commentCount: number;
  };
  priority?: boolean;
}

export function ArticleCard({ article, priority = false }: ArticleCardProps) {
  const isHighImportance = article.importance >= 8;

  return (
    <article 
      className={cn(
        "group bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 transition-all duration-200",
        "hover:shadow-lg hover:border-blue-200 dark:hover:border-blue-800",
        isHighImportance && "border-l-4 border-l-amber-500"
      )}
    >
      <div className="flex flex-col md:flex-row">
        {/* Thumbnail */}
        {article.imageUrl && (
          <div className="md:w-48 lg:w-56 shrink-0">
            <Link href={`/article/${article.id}`}>
              <div className="relative h-48 md:h-full min-h-[140px] overflow-hidden rounded-t-xl md:rounded-l-xl md:rounded-tr-none">
                <Image
                  src={article.imageUrl}
                  alt={article.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  priority={priority}
                  sizes="(max-width: 768px) 100vw, 224px"
                />
              </div>
            </Link>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 p-5">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <SourceBadge 
              name={article.sourceName} 
              category={article.sourceCategory}
            />
            <span className="text-gray-400 text-sm">
              {formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })}
            </span>
            {isHighImportance && (
              <span className="inline-flex items-center gap-1 text-amber-600 text-sm font-medium">
                <TrendingUp className="w-4 h-4" />
                Trending
              </span>
            )}
          </div>

          {/* Title */}
          <Link href={`/article/${article.id}`}>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
              {article.title}
            </h2>
          </Link>

          {/* Summary */}
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-2">
            {article.summary}
          </p>

          {/* Categories */}
          <div className="flex flex-wrap gap-2 mb-4">
            {article.categories.slice(0, 3).map(category => (
              <Link
                key={category}
                href={`/categories/${encodeURIComponent(category.toLowerCase().replace(/\s+/g, '-'))}`}
                className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {category}
              </Link>
            ))}
            <span className={cn(
              "text-xs px-2 py-1 rounded-full",
              article.technicalLevel === 'beginner' && "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
              article.technicalLevel === 'intermediate' && "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
              article.technicalLevel === 'advanced' && "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
            )}>
              {article.technicalLevel}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href={`/article/${article.id}#comments`}
                className="flex items-center gap-1 text-gray-500 hover:text-blue-600 text-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {article.commentCount}
              </Link>
              <button className="flex items-center gap-1 text-gray-500 hover:text-amber-500 text-sm transition-colors">
                <Bookmark className="w-4 h-4" />
                Save
              </button>
            </div>
            
            {article.sourceUrl && (
              <a
                href={article.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-gray-500 hover:text-blue-600 text-sm transition-colors"
              >
                Read original
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
