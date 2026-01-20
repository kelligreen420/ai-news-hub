// app/(main)/page.tsx

import { Suspense } from 'react';
import { ArticleFeed } from '@/components/articles/ArticleFeed';
import { PodcastBanner } from '@/components/podcast/PodcastBanner';

export default function HomePage() {
  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center py-8">
        <h1 className="text-4xl font-bold gradient-text mb-4">
          AI News Hub
        </h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg max-w-2xl mx-auto">
          Your daily intelligence on artificial intelligence. Curated news, research papers, 
          and insights from the world of AI.
        </p>
      </div>

      {/* Latest Podcast Banner */}
      <Suspense fallback={<div className="h-32 skeleton rounded-xl" />}>
        <PodcastBanner />
      </Suspense>

      {/* Article Feed */}
      <Suspense fallback={<ArticleFeedSkeleton />}>
        <ArticleFeed />
      </Suspense>
    </div>
  );
}

function ArticleFeedSkeleton() {
  return (
    <div className="space-y-6">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="bg-white dark:bg-gray-900 rounded-xl p-6 animate-pulse">
          <div className="flex gap-6">
            <div className="w-48 h-32 skeleton rounded-lg" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-24 skeleton rounded" />
              <div className="h-6 w-3/4 skeleton rounded" />
              <div className="h-4 w-full skeleton rounded" />
              <div className="h-4 w-2/3 skeleton rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
