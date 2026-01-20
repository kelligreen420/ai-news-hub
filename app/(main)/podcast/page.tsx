// app/(main)/podcast/page.tsx

import { Suspense } from 'react';
import { prisma } from '@/lib/db/client';
import { PodcastPlayer } from '@/components/podcast/PodcastPlayer';
import { DigestList } from '@/components/podcast/DigestList';

export const metadata = {
  title: 'Daily Podcasts | AI News Hub',
  description: 'Listen to AI-generated daily news digests covering the latest in artificial intelligence.'
};

export default async function PodcastPage() {
  const latestDigest = await prisma.dailyDigest.findFirst({
    orderBy: { date: 'desc' },
    include: {
      items: {
        select: {
          id: true,
          title: true,
          summary: true,
          sourceName: true,
          importance: true
        },
        orderBy: { importance: 'desc' }
      }
    }
  });

  const pastDigests = await prisma.dailyDigest.findMany({
    orderBy: { date: 'desc' },
    take: 10,
    skip: latestDigest ? 1 : 0,
    select: {
      id: true,
      date: true,
      title: true,
      audioUrl: true,
      itemCount: true
    }
  });

  return (
    <div className="space-y-8">
      <div className="text-center py-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Daily AI News Podcasts
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          AI-generated audio digests of the most important developments in artificial intelligence
        </p>
      </div>

      {/* Latest Episode */}
      {latestDigest && latestDigest.audioUrl && (
        <div className="max-w-2xl mx-auto">
          <PodcastPlayer
            title={latestDigest.title}
            date={latestDigest.date.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
            audioUrl={latestDigest.audioUrl}
            itemCount={latestDigest.itemCount}
          />

          {/* Episode Stories */}
          <div className="mt-8 bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Stories in this episode
            </h2>
            <div className="space-y-4">
              {latestDigest.items.map((item, index) => (
                <a
                  key={item.id}
                  href={`/article/${item.id}`}
                  className="block p-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 text-sm font-medium flex items-center justify-center">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {item.sourceName}
                      </p>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Past Episodes */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Past Episodes
        </h2>
        <Suspense fallback={<div className="h-64 skeleton rounded-xl" />}>
          <DigestList digests={pastDigests.map(d => ({
            id: d.id,
            date: d.date.toISOString(),
            title: d.title,
            audioUrl: d.audioUrl,
            itemCount: d.itemCount
          }))} />
        </Suspense>
      </div>
    </div>
  );
}
