// components/articles/ArticleFeed.tsx

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useInView } from 'react-intersection-observer';
import { ArticleCard } from './ArticleCard';
import { FilterPanel } from '../search/FilterPanel';

interface Article {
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
}

interface FeedFilters {
  categories: string[];
  sources: string[];
  technicalLevel: string | null;
  timeRange: '24h' | '7d' | '30d' | 'all';
}

export function ArticleFeed() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [filters, setFilters] = useState<FeedFilters>({
    categories: [],
    sources: [],
    technicalLevel: null,
    timeRange: '7d'
  });

  const { ref, inView } = useInView({
    threshold: 0,
    rootMargin: '100px'
  });

  const fetchArticles = useCallback(async (reset = false) => {
    if (!reset && !hasMore) return;
    
    setLoading(true);
    
    try {
      const params = new URLSearchParams({
        ...(reset ? {} : cursor ? { cursor } : {}),
        limit: '20',
        timeRange: filters.timeRange,
        ...(filters.categories.length && { categories: filters.categories.join(',') }),
        ...(filters.sources.length && { sources: filters.sources.join(',') }),
        ...(filters.technicalLevel && { technicalLevel: filters.technicalLevel })
      });

      const response = await fetch(`/api/articles?${params}`);
      const data = await response.json();

      if (reset) {
        setArticles(data.articles);
      } else {
        setArticles(prev => [...prev, ...data.articles]);
      }
      
      setCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error('Error fetching articles:', error);
    } finally {
      setLoading(false);
    }
  }, [cursor, hasMore, filters]);

  useEffect(() => {
    setCursor(null);
    setHasMore(true);
    fetchArticles(true);
  }, [filters]);

  useEffect(() => {
    if (inView && !loading && hasMore) {
      fetchArticles();
    }
  }, [inView, loading, hasMore]);

  return (
    <div className="flex gap-8">
      {/* Filter Sidebar - Desktop */}
      <aside className="w-64 shrink-0 hidden xl:block">
        <div className="sticky top-24">
          <FilterPanel 
            filters={filters}
            onChange={setFilters}
          />
        </div>
      </aside>

      {/* Article Feed */}
      <main className="flex-1 min-w-0">
        {/* Mobile Filter Toggle */}
        <div className="xl:hidden mb-4">
          <FilterPanel 
            filters={filters}
            onChange={setFilters}
            compact
          />
        </div>

        <div className="space-y-6">
          {articles.map((article, index) => (
            <ArticleCard 
              key={article.id} 
              article={article}
              priority={index < 3}
            />
          ))}
          
          {/* Infinite scroll trigger */}
          <div ref={ref} className="h-20 flex items-center justify-center">
            {loading && (
              <div className="flex items-center gap-2 text-gray-500">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.1s]" />
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]" />
              </div>
            )}
            {!loading && !hasMore && articles.length > 0 && (
              <p className="text-gray-500 text-sm">You've reached the end</p>
            )}
            {!loading && articles.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500">No articles found matching your filters.</p>
                <button
                  onClick={() => setFilters({
                    categories: [],
                    sources: [],
                    technicalLevel: null,
                    timeRange: '7d'
                  })}
                  className="mt-2 text-blue-600 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
