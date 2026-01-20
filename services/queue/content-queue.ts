// services/queue/content-queue.ts

import { Redis } from 'ioredis';

export interface QueueItem {
  id: string;
  type: string;
  sourceId: string;
  sourceName: string;
  sourceCategory: string;
  sourceCompany?: string;
  priority: number;
  data: Record<string, any>;
  addedAt: Date;
}

export class ContentQueue {
  private redis: Redis;
  private queueKey = 'content:queue';
  private processingKey = 'content:processing';

  constructor() {
    this.redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  }

  async add(item: Omit<QueueItem, 'id' | 'addedAt'>): Promise<string> {
    const id = `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const queueItem: QueueItem = {
      ...item,
      id,
      addedAt: new Date()
    };

    // Add to Redis sorted set with priority as score
    // Higher priority = lower score = processed first
    const score = (10 - item.priority) + (Date.now() / 1e15); // Add timestamp fraction for FIFO within priority
    
    await this.redis.zadd(
      this.queueKey, 
      score,
      JSON.stringify(queueItem)
    );

    console.log(`[Queue] Added item: ${id} (priority: ${item.priority})`);
    return id;
  }

  async getUnprocessed(limit: number = 10): Promise<QueueItem[]> {
    // Get lowest scoring items (highest priority)
    const items = await this.redis.zrange(this.queueKey, 0, limit - 1);
    return items.map(item => JSON.parse(item));
  }

  async markProcessing(id: string): Promise<void> {
    const items = await this.redis.zrange(this.queueKey, 0, -1);
    
    for (const item of items) {
      const parsed = JSON.parse(item);
      if (parsed.id === id) {
        // Move to processing set
        await this.redis.zrem(this.queueKey, item);
        await this.redis.hset(this.processingKey, id, item);
        break;
      }
    }
  }

  async markProcessed(id: string): Promise<void> {
    // Remove from processing set
    await this.redis.hdel(this.processingKey, id);
    console.log(`[Queue] Processed item: ${id}`);
  }

  async markFailed(id: string, error: string): Promise<void> {
    const item = await this.redis.hget(this.processingKey, id);
    
    if (item) {
      const parsed = JSON.parse(item);
      parsed.error = error;
      parsed.failedAt = new Date().toISOString();
      
      // Move to failed queue
      await this.redis.hdel(this.processingKey, id);
      await this.redis.hset('content:failed', id, JSON.stringify(parsed));
    }
    
    console.log(`[Queue] Failed item: ${id} - ${error}`);
  }

  async retryFailed(): Promise<number> {
    const failed = await this.redis.hgetall('content:failed');
    let retried = 0;
    
    for (const [id, item] of Object.entries(failed)) {
      const parsed = JSON.parse(item);
      delete parsed.error;
      delete parsed.failedAt;
      
      const score = (10 - parsed.priority) + (Date.now() / 1e15);
      await this.redis.zadd(this.queueKey, score, JSON.stringify(parsed));
      await this.redis.hdel('content:failed', id);
      retried++;
    }
    
    return retried;
  }

  async getQueueStats(): Promise<{
    pending: number;
    processing: number;
    failed: number;
    byType: Record<string, number>;
    byPriority: Record<number, number>;
  }> {
    const pending = await this.redis.zcard(this.queueKey);
    const processing = await this.redis.hlen(this.processingKey);
    const failed = await this.redis.hlen('content:failed');
    
    const items = await this.redis.zrange(this.queueKey, 0, -1);
    const parsed = items.map(item => JSON.parse(item) as QueueItem);

    const byType: Record<string, number> = {};
    const byPriority: Record<number, number> = {};

    for (const item of parsed) {
      byType[item.type] = (byType[item.type] || 0) + 1;
      byPriority[item.priority] = (byPriority[item.priority] || 0) + 1;
    }

    return {
      pending,
      processing,
      failed,
      byType,
      byPriority
    };
  }

  async clear(): Promise<void> {
    await this.redis.del(this.queueKey);
    await this.redis.del(this.processingKey);
    await this.redis.del('content:failed');
    console.log('[Queue] Cleared all queues');
  }

  async disconnect(): Promise<void> {
    await this.redis.quit();
  }
}
