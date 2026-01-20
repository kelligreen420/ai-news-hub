// services/processing/content-processor.ts

import Anthropic from '@anthropic-ai/sdk';
import { prisma } from '@/lib/db/client';
import { VectorStore } from '../vector/pinecone-client';
import { QueueItem } from '../queue/content-queue';

interface ProcessedContent {
  summary: string;
  keyPoints: string[];
  technicalLevel: 'beginner' | 'intermediate' | 'advanced';
  categories: string[];
  entities: {
    companies: string[];
    people: string[];
    technologies: string[];
    models: string[];
  };
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  importance: number;
  relatedTopics: string[];
}

export class ContentProcessor {
  private anthropic: Anthropic;
  private vectorStore: VectorStore;

  constructor() {
    this.anthropic = new Anthropic();
    this.vectorStore = new VectorStore();
  }

  async processItem(item: QueueItem): Promise<void> {
    console.log(`[Processor] Processing: ${item.sourceId}`);

    try {
      // Step 1: Extract and clean content
      const rawContent = this.extractContent(item);
      
      // Step 2: Generate AI analysis
      const analysis = await this.analyzeContent(rawContent, item);
      
      // Step 3: Generate embeddings for RAG
      const embedding = await this.generateEmbedding(rawContent, analysis);
      
      // Step 4: Store in database
      const contentItem = await this.storeContent(item, analysis, embedding);
      
      // Step 5: Queue for daily digest if important
      await this.queueForDigest(contentItem);
      
      console.log(`[Processor] Completed: ${item.sourceId}`);
    } catch (error) {
      console.error(`[Processor] Error processing ${item.sourceId}:`, error);
      throw error;
    }
  }

  private extractContent(item: QueueItem): string {
    const data = item.data;
    
    switch (item.type) {
      case 'youtube_video':
        return `
Title: ${data.title}
Channel: ${data.channelTitle}
Description: ${data.description}
Transcript: ${data.transcript || 'No transcript available'}
        `.trim();
      
      case 'huggingface_paper':
        return `
Title: ${data.title}
Authors: ${data.authors?.join(', ')}
Summary: ${data.summary}
Full Content: ${data.fullContent || data.summary}
        `.trim();
      
      case 'huggingface_model':
        return `
Model: ${data.modelId}
Author: ${data.author}
Type: ${data.pipelineTag}
Tags: ${data.tags?.join(', ')}
Downloads: ${data.downloads}
Likes: ${data.likes}
Model Card: ${data.modelCard || 'No model card available'}
        `.trim();

      case 'huggingface_space':
        return `
Space: ${data.spaceId}
Author: ${data.author}
SDK: ${data.sdk}
Likes: ${data.likes}
        `.trim();
      
      case 'rss_article':
        return `
Title: ${data.title}
Source: ${item.sourceName}
Author: ${data.author || 'Unknown'}
Content: ${data.fullContent || data.description}
        `.trim();
      
      default:
        return JSON.stringify(data);
    }
  }

  private async analyzeContent(
    content: string, 
    item: QueueItem
  ): Promise<ProcessedContent> {
    // Truncate content if too long
    const truncatedContent = content.length > 15000 
      ? content.substring(0, 15000) + '...'
      : content;

    const response = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      messages: [{
        role: 'user',
        content: `Analyze this AI-related content and provide a structured analysis.

Content:
${truncatedContent}

Provide your analysis in the following JSON format (return ONLY valid JSON, no markdown):
{
  "summary": "A concise 2-3 sentence summary suitable for a news feed",
  "keyPoints": ["Array of 3-5 key takeaways"],
  "technicalLevel": "beginner|intermediate|advanced",
  "categories": ["Array of relevant categories from: Large Language Models, Computer Vision, Robotics, AI Safety, Industry News, Research, Product Launch, Open Source, Funding, Regulation, Ethics, Multimodal, Audio/Speech, Reinforcement Learning, Agents, Hardware"],
  "entities": {
    "companies": ["Companies mentioned"],
    "people": ["People mentioned"],
    "technologies": ["Technologies/frameworks mentioned"],
    "models": ["AI models mentioned"]
  },
  "sentiment": "positive|neutral|negative|mixed",
  "importance": 1-10 (10 being groundbreaking news),
  "relatedTopics": ["Related topics for cross-linking"]
}`
      }]
    });

    const text = response.content[0].type === 'text' 
      ? response.content[0].text 
      : '';
    
    try {
      // Clean the response - remove any markdown formatting
      const cleanedText = text
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      
      return JSON.parse(cleanedText);
    } catch (e) {
      console.error('[Processor] Failed to parse AI response:', e);
      // Return fallback
      return {
        summary: content.substring(0, 300),
        keyPoints: [],
        technicalLevel: 'intermediate',
        categories: [item.sourceCategory],
        entities: { companies: [], people: [], technologies: [], models: [] },
        sentiment: 'neutral',
        importance: 5,
        relatedTopics: []
      };
    }
  }

  private async generateEmbedding(
    content: string, 
    analysis: ProcessedContent
  ): Promise<number[]> {
    // Create embedding text combining content and analysis
    const embeddingText = `
${analysis.summary}
${analysis.keyPoints.join('. ')}
Categories: ${analysis.categories.join(', ')}
Technologies: ${analysis.entities.technologies.join(', ')}
Models: ${analysis.entities.models.join(', ')}
Companies: ${analysis.entities.companies.join(', ')}
    `.trim();

    return await this.vectorStore.createEmbedding(embeddingText);
  }

  private async storeContent(
    item: QueueItem,
    analysis: ProcessedContent,
    embedding: number[]
  ): Promise<any> {
    // Store in PostgreSQL
    const contentItem = await prisma.contentItem.create({
      data: {
        sourceId: item.sourceId,
        type: item.type,
        sourceName: item.sourceName,
        sourceCategory: item.sourceCategory,
        sourceCompany: item.sourceCompany,
        title: item.data.title || `${item.type}: ${item.sourceId}`,
        summary: analysis.summary,
        fullContent: this.extractContent(item),
        sourceUrl: item.data.sourceUrl,
        imageUrl: item.data.imageUrl || item.data.thumbnailUrl,
        publishedAt: new Date(item.data.publishedAt || Date.now()),
        processedAt: new Date(),
        
        // Analysis fields
        keyPoints: analysis.keyPoints,
        technicalLevel: analysis.technicalLevel,
        categories: analysis.categories,
        entities: analysis.entities,
        sentiment: analysis.sentiment,
        importance: analysis.importance,
        relatedTopics: analysis.relatedTopics,
        
        // Metadata
        metadata: {
          original: item.data,
          processingVersion: '1.0'
        }
      }
    });

    // Store in vector database for RAG
    await this.vectorStore.upsert({
      id: contentItem.id,
      values: embedding,
      metadata: {
        type: item.type,
        title: item.data.title || '',
        summary: analysis.summary,
        categories: analysis.categories,
        publishedAt: contentItem.publishedAt.toISOString(),
        importance: analysis.importance,
        sourceUrl: item.data.sourceUrl || '',
        sourceName: item.sourceName
      }
    });

    return contentItem;
  }

  private async queueForDigest(contentItem: any): Promise<void> {
    // Add to daily digest queue if importance >= 6
    if (contentItem.importance >= 6) {
      await prisma.digestQueue.create({
        data: {
          contentItemId: contentItem.id,
          digestDate: this.getDigestDate(),
          priority: contentItem.importance,
          included: false
        }
      });
      console.log(`[Processor] Queued for digest: ${contentItem.id}`);
    }
  }

  private getDigestDate(): Date {
    const now = new Date();
    // If after 6 PM, schedule for next day
    if (now.getHours() >= 18) {
      now.setDate(now.getDate() + 1);
    }
    now.setHours(6, 0, 0, 0);
    return now;
  }
}
