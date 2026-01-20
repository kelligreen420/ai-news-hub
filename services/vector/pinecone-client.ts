// services/vector/pinecone-client.ts

import { Pinecone } from '@pinecone-database/pinecone';
import { OpenAI } from 'openai';

export interface VectorMetadata {
  type: string;
  title: string;
  summary: string;
  categories: string[];
  publishedAt: string;
  importance: number;
  sourceUrl: string;
  sourceName?: string;
}

export interface SearchResult {
  id: string;
  score: number;
  metadata: VectorMetadata;
}

export class VectorStore {
  private pinecone: Pinecone;
  private openai: OpenAI;
  private indexName: string;

  constructor() {
    this.pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY!
    });
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.indexName = process.env.PINECONE_INDEX_NAME || 'ai-news-hub';
  }

  async createEmbedding(text: string): Promise<number[]> {
    // Truncate text if too long
    const truncatedText = text.length > 8000 
      ? text.substring(0, 8000) 
      : text;
    
    const response = await this.openai.embeddings.create({
      model: 'text-embedding-3-large',
      input: truncatedText,
      dimensions: 1536
    });
    
    return response.data[0].embedding;
  }

  async upsert(item: {
    id: string;
    values: number[];
    metadata: VectorMetadata;
  }): Promise<void> {
    const index = this.pinecone.index(this.indexName);
    
    await index.upsert([{
      id: item.id,
      values: item.values,
      metadata: item.metadata as Record<string, any>
    }]);
    
    console.log(`[Vector] Upserted: ${item.id}`);
  }

  async upsertBatch(items: Array<{
    id: string;
    values: number[];
    metadata: VectorMetadata;
  }>): Promise<void> {
    const index = this.pinecone.index(this.indexName);
    
    // Batch in groups of 100
    for (let i = 0; i < items.length; i += 100) {
      const batch = items.slice(i, i + 100);
      await index.upsert(batch.map(item => ({
        id: item.id,
        values: item.values,
        metadata: item.metadata as Record<string, any>
      })));
    }
    
    console.log(`[Vector] Upserted batch of ${items.length} items`);
  }

  async query(options: {
    query: string;
    topK?: number;
    filter?: Record<string, any>;
    minScore?: number;
  }): Promise<SearchResult[]> {
    const embedding = await this.createEmbedding(options.query);
    const index = this.pinecone.index(this.indexName);

    const results = await index.query({
      vector: embedding,
      topK: options.topK || 10,
      filter: options.filter,
      includeMetadata: true
    });

    return results.matches
      ?.filter(m => m.score && m.score >= (options.minScore || 0.7))
      .map(m => ({
        id: m.id,
        score: m.score!,
        metadata: m.metadata as unknown as VectorMetadata
      })) || [];
  }

  async hybridSearch(options: {
    query: string;
    categories?: string[];
    dateRange?: { start: Date; end: Date };
    types?: string[];
    topK?: number;
    minScore?: number;
  }): Promise<SearchResult[]> {
    const filter: Record<string, any> = {};

    if (options.categories?.length) {
      filter.categories = { $in: options.categories };
    }

    if (options.types?.length) {
      filter.type = { $in: options.types };
    }

    if (options.dateRange) {
      filter.publishedAt = {
        $gte: options.dateRange.start.toISOString(),
        $lte: options.dateRange.end.toISOString()
      };
    }

    return this.query({
      query: options.query,
      topK: options.topK || 10,
      filter: Object.keys(filter).length > 0 ? filter : undefined,
      minScore: options.minScore
    });
  }

  async delete(ids: string[]): Promise<void> {
    const index = this.pinecone.index(this.indexName);
    await index.deleteMany(ids);
    console.log(`[Vector] Deleted ${ids.length} items`);
  }

  async deleteByFilter(filter: Record<string, any>): Promise<void> {
    const index = this.pinecone.index(this.indexName);
    await index.deleteMany({ filter });
    console.log(`[Vector] Deleted items by filter`);
  }

  async getStats(): Promise<{
    totalVectors: number;
    dimension: number;
  }> {
    const index = this.pinecone.index(this.indexName);
    const stats = await index.describeIndexStats();
    
    return {
      totalVectors: stats.totalRecordCount || 0,
      dimension: stats.dimension || 1536
    };
  }
}
