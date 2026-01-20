// services/scheduler/cron-manager.ts

import cron from 'node-cron';
import { prisma } from '@/lib/db/client';
import { YouTubeIngester } from '../ingestion/youtube-ingester';
import { HuggingFaceIngester } from '../ingestion/huggingface-ingester';
import { RSSIngester } from '../ingestion/rss-ingester';
import { ContentProcessor } from '../processing/content-processor';
import { NotebookLMIntegration } from '../processing/notebooklm-integration';
import { ContentQueue } from '../queue/content-queue';

interface JobDefinition {
  name: string;
  schedule: string;
  handler: () => Promise<void>;
  enabled: boolean;
}

export class CronManager {
  private jobs: Map<string, cron.ScheduledTask> = new Map();
  
  private readonly jobDefinitions: JobDefinition[] = [
    {
      name: 'youtube-ingestion',
      schedule: '0 */2 * * *', // Every 2 hours
      handler: async () => {
        const ingester = new YouTubeIngester();
        await ingester.fetchRecentVideos(2);
      },
      enabled: true
    },
    {
      name: 'huggingface-papers',
      schedule: '0 6,12,18 * * *', // 6am, 12pm, 6pm
      handler: async () => {
        const ingester = new HuggingFaceIngester();
        await ingester.fetchDailyPapers();
      },
      enabled: true
    },
    {
      name: 'huggingface-models',
      schedule: '0 */4 * * *', // Every 4 hours
      handler: async () => {
        const ingester = new HuggingFaceIngester();
        await ingester.fetchTrendingModels();
      },
      enabled: true
    },
    {
      name: 'rss-ingestion',
      schedule: '*/30 * * * *', // Every 30 minutes
      handler: async () => {
        const ingester = new RSSIngester();
        await ingester.fetchAllSources();
      },
      enabled: true
    },
    {
      name: 'content-processing',
      schedule: '*/5 * * * *', // Every 5 minutes
      handler: async () => {
        const queue = new ContentQueue();
        const processor = new ContentProcessor();
        
        const items = await queue.getUnprocessed(10);
        console.log(`[CronJob] Processing ${items.length} items`);
        
        for (const item of items) {
          try {
            await queue.markProcessing(item.id);
            await processor.processItem(item);
            await queue.markProcessed(item.id);
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            await queue.markFailed(item.id, errorMessage);
          }
        }
        
        await queue.disconnect();
      },
      enabled: true
    },
    {
      name: 'daily-podcast',
      schedule: '0 6 * * *', // 6am daily
      handler: async () => {
        const notebookLM = new NotebookLMIntegration();
        await notebookLM.generateDailyPodcast(new Date());
      },
      enabled: true
    },
    {
      name: 'cleanup-old-content',
      schedule: '0 3 * * 0', // 3am on Sundays
      handler: async () => {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        
        const deleted = await prisma.contentItem.deleteMany({
          where: {
            publishedAt: { lt: thirtyDaysAgo },
            importance: { lt: 7 }
          }
        });
        
        console.log(`[CronJob] Cleaned up ${deleted.count} old content items`);
      },
      enabled: true
    },
    {
      name: 'retry-failed',
      schedule: '0 */6 * * *', // Every 6 hours
      handler: async () => {
        const queue = new ContentQueue();
        const retried = await queue.retryFailed();
        console.log(`[CronJob] Retried ${retried} failed items`);
        await queue.disconnect();
      },
      enabled: true
    }
  ];

  async startAll(): Promise<void> {
    console.log('[CronManager] Starting all scheduled jobs...');
    
    for (const job of this.jobDefinitions) {
      if (!job.enabled) {
        console.log(`[CronManager] Skipping disabled job: ${job.name}`);
        continue;
      }
      
      const task = cron.schedule(job.schedule, async () => {
        console.log(`[CronJob] Starting: ${job.name}`);
        const startTime = Date.now();
        
        await prisma.cronJob.upsert({
          where: { name: job.name },
          create: {
            name: job.name,
            schedule: job.schedule,
            status: 'running',
            lastRun: new Date()
          },
          update: {
            status: 'running',
            lastRun: new Date()
          }
        });

        try {
          await job.handler();
          
          const duration = Date.now() - startTime;
          await prisma.cronJob.update({
            where: { name: job.name },
            data: {
              status: 'idle',
              lastError: null,
              nextRun: this.getNextRun(job.schedule)
            }
          });
          
          console.log(`[CronJob] Completed: ${job.name} (${duration}ms)`);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          
          await prisma.cronJob.update({
            where: { name: job.name },
            data: {
              status: 'error',
              lastError: errorMessage
            }
          });
          
          console.error(`[CronJob] Error in ${job.name}:`, error);
        }
      });

      this.jobs.set(job.name, task);
      
      // Initialize job record
      await prisma.cronJob.upsert({
        where: { name: job.name },
        create: {
          name: job.name,
          schedule: job.schedule,
          status: 'idle',
          nextRun: this.getNextRun(job.schedule)
        },
        update: {
          schedule: job.schedule,
          nextRun: this.getNextRun(job.schedule)
        }
      });
      
      console.log(`[CronManager] Scheduled: ${job.name} (${job.schedule})`);
    }
    
    console.log(`[CronManager] Started ${this.jobs.size} jobs`);
  }

  async runJob(name: string): Promise<void> {
    const job = this.jobDefinitions.find(j => j.name === name);
    if (!job) {
      throw new Error(`Job not found: ${name}`);
    }
    
    console.log(`[CronManager] Manually running job: ${name}`);
    await job.handler();
  }

  stopAll(): void {
    for (const [name, task] of this.jobs) {
      task.stop();
      console.log(`[CronManager] Stopped: ${name}`);
    }
    this.jobs.clear();
    console.log('[CronManager] All jobs stopped');
  }

  stopJob(name: string): void {
    const task = this.jobs.get(name);
    if (task) {
      task.stop();
      this.jobs.delete(name);
      console.log(`[CronManager] Stopped: ${name}`);
    }
  }

  getStatus(): Array<{
    name: string;
    schedule: string;
    enabled: boolean;
    running: boolean;
  }> {
    return this.jobDefinitions.map(job => ({
      name: job.name,
      schedule: job.schedule,
      enabled: job.enabled,
      running: this.jobs.has(job.name)
    }));
  }

  private getNextRun(schedule: string): Date {
    // Parse cron schedule to calculate next run
    // This is a simplified implementation
    const parts = schedule.split(' ');
    const now = new Date();
    
    // For simple schedules, just return approximate next run
    if (parts[0].startsWith('*/')) {
      const minutes = parseInt(parts[0].slice(2));
      return new Date(now.getTime() + minutes * 60 * 1000);
    }
    
    if (parts[1].startsWith('*/')) {
      const hours = parseInt(parts[1].slice(2));
      return new Date(now.getTime() + hours * 60 * 60 * 1000);
    }
    
    // Default: 1 hour from now
    return new Date(now.getTime() + 60 * 60 * 1000);
  }
}

// Export singleton instance
export const cronManager = new CronManager();
