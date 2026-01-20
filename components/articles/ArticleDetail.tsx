// components/articles/ArticleDetail.tsx

'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { formatDistanceToNow, format } from 'date-fns';
import { 
  Bookmark, Share2, ExternalLink, 
  Clock, TrendingUp, ArrowLeft,
  Building2, User, Cpu, Bot
} from 'lucide-react';
import { SourceBadge } from './SourceBadge';
import { cn } from '@/lib/utils';

interface ArticleDetailProps {
  article: {
    id: string;
    title: string;
    summary: string;
    fullContent: string | null;
    imageUrl: string | null;
    sourceUrl: string | null;
    sourceName: string;
    sourceCategory: string;
    publishedAt: string;
    keyPoints: string[];
    categories: string[];
    technicalLevel: string;
    entities: {
      companies: string[];
      people: string[];
      technologies: string[];
      models: string[];
    };
    importance: number;
    commentCount: number;
    bookmarkCount: number;
  };
}

export function ArticleDetail({ article }: ArticleDetailProps) {
  const [bookmarked, setBookmarked] = useState(false);

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: article.title,
        text: article.summary,
        url: window.location.href
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      // Could show a toast here
    }
  };

  const handleBookmark = async () => {
    setBookmarked(!bookmarked);
    // API call to save bookmark
  };

  return (
    <article className="animate-fade-in">
      {/* Back Button */}
      <Link 
        href="/"
        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to feed
      </Link>

      {/* Header */}
      <header className="mb-8">
        {/* Meta Info */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <SourceBadge 
            name={article.sourceName} 
            category={article.sourceCategory}
            size="md"
          />
          <span className="text-gray-500 flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {format(new Date(article.publishedAt), 'MMM d, yyyy')}
          </span>
          {article.importance >= 8 && (
            <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
              <TrendingUp className="w-4 h-4" />
              Trending
            </span>
          )}
        </div>

        {/* Title */}
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4">
          {article.title}
        </h1>

        {/* Summary */}
        <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
          {article.summary}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-4 pb-6 border-b border-gray-200 dark:border-gray-800">
          <button
            onClick={handleBookmark}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg transition-colors",
              bookmarked 
                ? "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300"
                : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
            )}
          >
            <Bookmark className={cn("w-4 h-4", bookmarked && "fill-current")} />
            {bookmarked ? 'Saved' : 'Save'}
          </button>
          <button
            onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>
          {article.sourceUrl && (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors ml-auto"
            >
              Read Original
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </header>

      {/* Featured Image */}
      {article.imageUrl && (
        <div className="relative w-full h-64 md:h-96 mb-8 rounded-xl overflow-hidden">
          <Image
            src={article.imageUrl}
            alt={article.title}
            fill
            className="object-cover"
            priority
          />
        </div>
      )}

      {/* Two Column Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content */}
        <div className="flex-1">
          {/* Key Points */}
          {article.keyPoints.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 mb-8">
              <h2 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
                Key Takeaways
              </h2>
              <ul className="space-y-3">
                {article.keyPoints.map((point, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-medium flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="text-gray-700 dark:text-gray-300">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Full Content */}
          {article.fullContent && (
            <div className="article-content">
              {article.fullContent.split('\n\n').map((paragraph, index) => (
                <p key={index} className="mb-4 text-gray-700 dark:text-gray-300 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:w-80 shrink-0">
          <div className="sticky top-24 space-y-6">
            {/* Categories */}
            <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                Categories
              </h3>
              <div className="flex flex-wrap gap-2">
                {article.categories.map(category => (
                  <Link
                    key={category}
                    href={`/categories/${encodeURIComponent(category.toLowerCase().replace(/\s+/g, '-'))}`}
                    className="text-sm px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {category}
                  </Link>
                ))}
              </div>
            </div>

            {/* Entities */}
            {(article.entities.companies.length > 0 || 
              article.entities.people.length > 0 || 
              article.entities.technologies.length > 0 ||
              article.entities.models.length > 0) && (
              <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                  Mentioned In This Article
                </h3>
                <div className="space-y-4">
                  {article.entities.companies.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <Building2 className="w-4 h-4" />
                        Companies
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {article.entities.companies.map(company => (
                          <span key={company} className="text-sm text-gray-700 dark:text-gray-300">
                            {company}{article.entities.companies.indexOf(company) < article.entities.companies.length - 1 ? ',' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {article.entities.people.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <User className="w-4 h-4" />
                        People
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {article.entities.people.map(person => (
                          <span key={person} className="text-sm text-gray-700 dark:text-gray-300">
                            {person}{article.entities.people.indexOf(person) < article.entities.people.length - 1 ? ',' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {article.entities.technologies.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <Cpu className="w-4 h-4" />
                        Technologies
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {article.entities.technologies.map(tech => (
                          <span key={tech} className="text-sm text-gray-700 dark:text-gray-300">
                            {tech}{article.entities.technologies.indexOf(tech) < article.entities.technologies.length - 1 ? ',' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {article.entities.models.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <Bot className="w-4 h-4" />
                        AI Models
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {article.entities.models.map(model => (
                          <span key={model} className="text-sm text-gray-700 dark:text-gray-300">
                            {model}{article.entities.models.indexOf(model) < article.entities.models.length - 1 ? ',' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Technical Level */}
            <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Technical Level
              </h3>
              <span className={cn(
                "inline-block px-3 py-1 rounded-full text-sm font-medium",
                article.technicalLevel === 'beginner' && "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
                article.technicalLevel === 'intermediate' && "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
                article.technicalLevel === 'advanced' && "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              )}>
                {article.technicalLevel.charAt(0).toUpperCase() + article.technicalLevel.slice(1)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
