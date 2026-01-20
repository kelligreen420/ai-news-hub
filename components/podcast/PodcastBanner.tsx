// components/podcast/PodcastBanner.tsx

import Link from 'next/link';
import { Mic, Play, ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/db/client';

export async function PodcastBanner() {
  const latestDigest = await prisma.dailyDigest.findFirst({
    orderBy: { date: 'desc' },
    select: {
      id: true,
      title: true,
      date: true,
      audioUrl: true,
      itemCount: true
    }
  });

  if (!latestDigest || !latestDigest.audioUrl) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
            <Mic className="w-6 h-6" />
          </div>
          <div>
            <p className="text-blue-100 text-sm">Latest Episode</p>
            <h3 className="font-semibold text-lg">{latestDigest.title}</h3>
            <p className="text-blue-100 text-sm">{latestDigest.itemCount} stories</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/podcast"
            className="flex items-center gap-2 px-4 py-2 bg-white text-blue-600 rounded-full font-medium hover:bg-blue-50 transition-colors"
          >
            <Play className="w-4 h-4" />
            Listen Now
          </Link>
          <Link
            href="/podcast"
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
