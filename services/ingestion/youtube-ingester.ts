// services/ingestion/youtube-ingester.ts

import { google } from 'googleapis';
import { YoutubeTranscript } from 'youtube-transcript';
import { ContentQueue } from '../queue/content-queue';
import { prisma } from '@/lib/db/client';

interface YouTubeChannel {
  id: string;
  name: string;
  category: 'official' | 'creator' | 'news';
  priority: number;
}

const AI_CHANNELS: YouTubeChannel[] = [
  { id: 'UCbfYPyITQ-7l4upoX8nvctg', name: 'Two Minute Papers', category: 'creator', priority: 1 },
  { id: 'UCWN3xxRkmTPphiiT85lBiTA', name: 'Yannic Kilcher', category: 'creator', priority: 1 },
  { id: 'UCZHmQk67mSJgfCCTn7xBfew', name: 'Sentdex', category: 'creator', priority: 2 },
  { id: 'UC4JX40jDee_tINbkjycV4Sg', name: 'Google DeepMind', category: 'official', priority: 1 },
  { id: 'UCBcRF18a7Qf58cCRy5xuWwQ', name: 'OpenAI', category: 'official', priority: 1 },
  { id: 'UCxqAWLTk1CmBvZFPzeOMThw', name: 'Anthropic', category: 'official', priority: 1 },
  { id: 'UC-8QAzbLcRglXeN_MY9blyw', name: 'Ben Thompson', category: 'news', priority: 2 },
  { id: 'UCMLtBahI5DMrt0NPvDSoIRQ', name: 'Machine Learning Street Talk', category: 'creator', priority: 1 },
  { id: 'UCfzlCWGWYyIQ0aLC5w48gBQ', name: 'Andrej Karpathy', category: 'creator', priority: 1 },
  { id: 'UCddiUEpeqJcYeBxX1IVBKvQ', name: 'The AI Breakdown', category: 'news', priority: 1 },
  { id: 'UCZgt6AzoyjslHTC9dz0UoTw', name: 'Bycloud', category: 'creator', priority: 2 },
  { id: 'UCbRP3c757lWg9M-U7TyEkXA', name: 'Lex Clips', category: 'news', priority: 2 },
];

export class YouTubeIngester {
  private youtube;
  private queue: ContentQueue;
  
  constructor() {
    this.youtube = google.youtube({
      version: 'v3',
      auth: process.env.YOUTUBE_API_KEY
    });
    this.queue = new ContentQueue();
  }

  async fetchRecentVideos(hoursBack: number = 24): Promise<void> {
    const publishedAfter = new Date(
      Date.now() - hoursBack * 60 * 60 * 1000
    ).toISOString();

    console.log(`[YouTube] Fetching videos published after ${publishedAfter}`);

    for (const channel of AI_CHANNELS) {
      try {
        console.log(`[YouTube] Processing channel: ${channel.name}`);
        
        const response = await this.youtube.search.list({
          part: ['snippet'],
          channelId: channel.id,
          order: 'date',
          publishedAfter,
          maxResults: 10,
          type: ['video']
        });

        for (const item of response.data.items || []) {
          const videoId = item.id?.videoId;
          if (!videoId) continue;

          // Check if already processed
          const existing = await prisma.contentItem.findUnique({
            where: { sourceId: `youtube_${videoId}` }
          });
          
          if (existing) {
            console.log(`[YouTube] Skipping existing video: ${videoId}`);
            continue;
          }

          // Fetch full video details
          const videoDetails = await this.youtube.videos.list({
            part: ['contentDetails', 'statistics', 'snippet'],
            id: [videoId]
          });

          const video = videoDetails.data.items?.[0];
          if (!video) continue;

          // Extract transcript
          let transcript: string | null = null;
          try {
            const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
            transcript = transcriptItems.map(t => t.text).join(' ');
            console.log(`[YouTube] Extracted transcript for ${videoId} (${transcript.length} chars)`);
          } catch (e) {
            console.log(`[YouTube] No transcript available for ${videoId}`);
          }

          // Queue for processing
          await this.queue.add({
            type: 'youtube_video',
            sourceId: `youtube_${videoId}`,
            sourceName: channel.name,
            sourceCategory: channel.category,
            priority: channel.priority,
            data: {
              title: video.snippet?.title,
              description: video.snippet?.description,
              publishedAt: video.snippet?.publishedAt,
              duration: video.contentDetails?.duration,
              viewCount: video.statistics?.viewCount,
              thumbnailUrl: video.snippet?.thumbnails?.maxres?.url 
                || video.snippet?.thumbnails?.high?.url,
              transcript,
              channelTitle: video.snippet?.channelTitle,
              tags: video.snippet?.tags || [],
              sourceUrl: `https://www.youtube.com/watch?v=${videoId}`
            }
          });
          
          console.log(`[YouTube] Queued video: ${video.snippet?.title}`);
        }
      } catch (error) {
        console.error(`[YouTube] Error fetching from ${channel.name}:`, error);
      }
    }
  }

  async fetchChannelInfo(channelId: string): Promise<{
    name: string;
    subscriberCount: number;
    videoCount: number;
  } | null> {
    try {
      const response = await this.youtube.channels.list({
        part: ['snippet', 'statistics'],
        id: [channelId]
      });

      const channel = response.data.items?.[0];
      if (!channel) return null;

      return {
        name: channel.snippet?.title || '',
        subscriberCount: parseInt(channel.statistics?.subscriberCount || '0', 10),
        videoCount: parseInt(channel.statistics?.videoCount || '0', 10)
      };
    } catch (error) {
      console.error(`[YouTube] Error fetching channel info:`, error);
      return null;
    }
  }
}
