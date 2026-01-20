// components/podcast/DigestList.tsx

'use client';

import { useState } from 'react';
import { Play, Calendar, FileAudio } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Digest {
  id: string;
  date: string;
  title: string;
  audioUrl: string | null;
  itemCount: number;
}

interface DigestListProps {
  digests: Digest[];
}

export function DigestList({ digests }: DigestListProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (digests.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <FileAudio className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <p>No past episodes available yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {digests.map((digest) => (
        <div
          key={digest.id}
          className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {digest.audioUrl ? (
                <button
                  onClick={() => setPlayingId(playingId === digest.id ? null : digest.id)}
                  className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white hover:opacity-90 transition-opacity"
                >
                  <Play className="w-5 h-5 ml-0.5" />
                </button>
              ) : (
                <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                  <FileAudio className="w-5 h-5 text-gray-400" />
                </div>
              )}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">
                  {digest.title}
                </h3>
                <div className="flex items-center gap-3 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDistanceToNow(new Date(digest.date), { addSuffix: true })}
                  </span>
                  <span>•</span>
                  <span>{digest.itemCount} stories</span>
                </div>
              </div>
            </div>
            
            {digest.audioUrl && (
              <a
                href={digest.audioUrl}
                download
                className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Download
              </a>
            )}
          </div>

          {/* Inline Player */}
          {playingId === digest.id && digest.audioUrl && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <audio
                src={digest.audioUrl}
                controls
                autoPlay
                className="w-full"
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
