// services/ingestion/huggingface-ingester.ts

import { prisma } from '@/lib/db/client';
import { ContentQueue } from '../queue/content-queue';

interface HFPaper {
  id: string;
  title: string;
  summary: string;
  authors: Array<{ name: string }>;
  publishedAt: string;
  upvotes: number;
  numComments: number;
}

interface HFModel {
  _id: string;
  id: string;
  author: string;
  downloads: number;
  likes: number;
  tags: string[];
  lastModified: string;
  pipeline_tag?: string;
}

export class HuggingFaceIngester {
  private baseUrl = 'https://huggingface.co';
  private apiUrl = 'https://huggingface.co/api';
  private queue: ContentQueue;

  constructor() {
    this.queue = new ContentQueue();
  }

  async fetchDailyPapers(): Promise<void> {
    console.log('[HuggingFace] Fetching daily papers...');
    
    try {
      // Fetch from HF Daily Papers endpoint
      const response = await fetch(`${this.apiUrl}/daily_papers`, {
        headers: {
          'Authorization': `Bearer ${process.env.HF_API_TOKEN}`
        }
      });

      if (!response.ok) {
        throw new Error(`HF API error: ${response.status}`);
      }

      const papers: HFPaper[] = await response.json();
      console.log(`[HuggingFace] Found ${papers.length} daily papers`);

      for (const paper of papers) {
        const sourceId = `hf_paper_${paper.id}`;
        
        const existing = await prisma.contentItem.findUnique({
          where: { sourceId }
        });

        if (existing) {
          console.log(`[HuggingFace] Skipping existing paper: ${paper.id}`);
          continue;
        }

        // Fetch full paper content if available from arXiv
        let fullContent: string | null = null;
        try {
          const arxivId = this.extractArxivId(paper.id);
          if (arxivId) {
            fullContent = await this.fetchArxivAbstract(arxivId);
          }
        } catch (e) {
          console.log(`[HuggingFace] Could not fetch full content for ${paper.id}`);
        }

        await this.queue.add({
          type: 'huggingface_paper',
          sourceId,
          sourceName: 'Hugging Face Daily Papers',
          sourceCategory: 'research',
          priority: paper.upvotes > 50 ? 1 : 2,
          data: {
            title: paper.title,
            summary: paper.summary,
            fullContent,
            authors: paper.authors?.map(a => a.name) || [],
            publishedAt: paper.publishedAt,
            upvotes: paper.upvotes,
            comments: paper.numComments,
            sourceUrl: `${this.baseUrl}/papers/${paper.id}`
          }
        });
        
        console.log(`[HuggingFace] Queued paper: ${paper.title}`);
      }
    } catch (error) {
      console.error('[HuggingFace] Error fetching daily papers:', error);
    }
  }

  async fetchTrendingModels(): Promise<void> {
    console.log('[HuggingFace] Fetching trending models...');
    
    try {
      const response = await fetch(
        `${this.apiUrl}/models?sort=trending&limit=30`,
        {
          headers: {
            'Authorization': `Bearer ${process.env.HF_API_TOKEN}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HF API error: ${response.status}`);
      }

      const models: HFModel[] = await response.json();

      // Filter for significant new models (high downloads/likes)
      const significantModels = models.filter(m => 
        m.downloads > 1000 || m.likes > 100
      );
      
      console.log(`[HuggingFace] Found ${significantModels.length} significant trending models`);

      for (const model of significantModels) {
        const sourceId = `hf_model_${model.id.replace('/', '_')}`;
        
        const existing = await prisma.contentItem.findUnique({
          where: { sourceId }
        });

        // Only add if new or significantly updated
        if (existing) {
          const existingDownloads = (existing.metadata as any)?.downloads || 0;
          const downloadIncrease = model.downloads - existingDownloads;
          
          if (downloadIncrease < 5000) {
            continue;
          }
        }

        // Fetch model card
        let modelCard: string | null = null;
        try {
          const cardResponse = await fetch(
            `${this.baseUrl}/${model.id}/raw/main/README.md`
          );
          if (cardResponse.ok) {
            modelCard = await cardResponse.text();
            // Truncate if too long
            if (modelCard.length > 10000) {
              modelCard = modelCard.substring(0, 10000) + '...';
            }
          }
        } catch (e) {
          console.log(`[HuggingFace] Could not fetch model card for ${model.id}`);
        }

        await this.queue.add({
          type: 'huggingface_model',
          sourceId,
          sourceName: 'Hugging Face Models',
          sourceCategory: 'models',
          priority: model.downloads > 10000 ? 1 : 2,
          data: {
            modelId: model.id,
            author: model.author,
            downloads: model.downloads,
            likes: model.likes,
            tags: model.tags,
            pipelineTag: model.pipeline_tag,
            modelCard,
            lastModified: model.lastModified,
            sourceUrl: `${this.baseUrl}/${model.id}`,
            title: `New Trending Model: ${model.id}`
          }
        });
        
        console.log(`[HuggingFace] Queued model: ${model.id}`);
      }
    } catch (error) {
      console.error('[HuggingFace] Error fetching trending models:', error);
    }
  }

  async fetchSpaces(): Promise<void> {
    console.log('[HuggingFace] Fetching trending spaces...');
    
    try {
      const response = await fetch(
        `${this.apiUrl}/spaces?sort=trending&limit=20`,
        {
          headers: {
            'Authorization': `Bearer ${process.env.HF_API_TOKEN}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HF API error: ${response.status}`);
      }

      const spaces = await response.json();
      console.log(`[HuggingFace] Found ${spaces.length} trending spaces`);

      for (const space of spaces) {
        const sourceId = `hf_space_${space.id.replace('/', '_')}`;
        
        const existing = await prisma.contentItem.findUnique({
          where: { sourceId }
        });

        if (existing) continue;

        await this.queue.add({
          type: 'huggingface_space',
          sourceId,
          sourceName: 'Hugging Face Spaces',
          sourceCategory: 'demos',
          priority: space.likes > 50 ? 1 : 2,
          data: {
            spaceId: space.id,
            author: space.author,
            likes: space.likes,
            sdk: space.sdk,
            sourceUrl: `${this.baseUrl}/spaces/${space.id}`,
            title: `New Trending Space: ${space.id}`
          }
        });
      }
    } catch (error) {
      console.error('[HuggingFace] Error fetching spaces:', error);
    }
  }

  private extractArxivId(paperId: string): string | null {
    const match = paperId.match(/(\d{4}\.\d{4,5})/);
    return match ? match[1] : null;
  }

  private async fetchArxivAbstract(arxivId: string): Promise<string> {
    const response = await fetch(
      `http://export.arxiv.org/api/query?id_list=${arxivId}`
    );
    const xml = await response.text();
    
    // Parse XML and extract abstract
    const abstractMatch = xml.match(/<summary>([\s\S]*?)<\/summary>/);
    return abstractMatch ? abstractMatch[1].trim() : '';
  }
}
