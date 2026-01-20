// services/rag/query-engine.ts

import Anthropic from '@anthropic-ai/sdk';
import { VectorStore } from '../vector/pinecone-client';
import { prisma } from '@/lib/db/client';

interface RAGResponse {
  answer: string;
  sources: Array<{
    id: string;
    title: string;
    sourceUrl: string;
    relevance: number;
    sourceName: string;
  }>;
  suggestedQueries: string[];
}

interface QueryOptions {
  categories?: string[];
  dateRange?: { start: Date; end: Date };
  maxSources?: number;
  types?: string[];
}

export class RAGQueryEngine {
  private anthropic: Anthropic;
  private vectorStore: VectorStore;

  constructor() {
    this.anthropic = new Anthropic();
    this.vectorStore = new VectorStore();
  }

  async query(userQuery: string, options?: QueryOptions): Promise<RAGResponse> {
    console.log(`[RAG] Processing query: ${userQuery}`);
    
    // Step 1: Query expansion for better retrieval
    const expandedQueries = await this.expandQuery(userQuery);
    
    // Step 2: Retrieve relevant documents from multiple queries
    const allResults: Map<string, { score: number; metadata: any }> = new Map();
    
    for (const query of [userQuery, ...expandedQueries]) {
      const results = await this.vectorStore.hybridSearch({
        query,
        categories: options?.categories,
        dateRange: options?.dateRange,
        types: options?.types,
        topK: 10,
        minScore: 0.65
      });
      
      for (const result of results) {
        const existing = allResults.get(result.id);
        if (!existing || existing.score < result.score) {
          allResults.set(result.id, {
            score: result.score,
            metadata: result.metadata
          });
        }
      }
    }

    console.log(`[RAG] Found ${allResults.size} unique results`);

    // Step 3: Fetch full content for top results
    const topResults = Array.from(allResults.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, options?.maxSources || 5);

    if (topResults.length === 0) {
      return {
        answer: "I couldn't find any relevant articles matching your query in our recent AI news database. Try rephrasing your question or asking about a different topic.",
        sources: [],
        suggestedQueries: await this.generateSuggestedQueries(userQuery)
      };
    }

    const fullContent = await prisma.contentItem.findMany({
      where: {
        id: { in: topResults.map(([id]) => id) }
      }
    });

    // Step 4: Generate response with context
    const context = fullContent.map(item => `
---
Title: ${item.title}
Source: ${item.sourceName}
Date: ${item.publishedAt.toISOString().split('T')[0]}
Summary: ${item.summary}
Key Points: ${(item.keyPoints as string[]).join('; ')}
Categories: ${item.categories.join(', ')}
Content: ${item.fullContent?.substring(0, 2000) || item.summary}
---
`).join('\n');

    const response = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: `You are an AI news expert assistant for AI News Hub. Answer questions based on the provided context from recent AI news articles and research. 

Guidelines:
- Be accurate and cite specific articles when relevant
- Acknowledge if information is uncertain or missing
- Provide helpful context and analysis
- Keep responses conversational but informative
- If asked about something not in the context, say so clearly`,
      messages: [{
        role: 'user',
        content: `Context from recent AI news:
${context}

User Question: ${userQuery}

Please provide a comprehensive answer based on the context above. End your response with 2-3 relevant follow-up questions the user might find interesting (prefix each with "- ").`
      }]
    });

    const answerText = response.content[0].type === 'text' 
      ? response.content[0].text 
      : '';

    // Extract suggested queries from response
    const suggestedQueries = this.extractSuggestedQueries(answerText);
    const mainAnswer = answerText.split(/follow-up questions?:?/i)[0].trim();

    return {
      answer: mainAnswer,
      sources: topResults.map(([id, data]) => {
        const item = fullContent.find(c => c.id === id);
        return {
          id,
          title: item?.title || data.metadata.title,
          sourceUrl: item?.sourceUrl || data.metadata.sourceUrl,
          relevance: Math.round(data.score * 100),
          sourceName: item?.sourceName || data.metadata.sourceName || 'Unknown'
        };
      }),
      suggestedQueries
    };
  }

  private async expandQuery(query: string): Promise<string[]> {
    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 300,
        messages: [{
          role: 'user',
          content: `Generate 3 alternative search queries to find relevant AI news articles for this question. Focus on different aspects or phrasings.

Question: "${query}"

Return only the queries, one per line, no numbering or extra text.`
        }]
      });

      const text = response.content[0].type === 'text' 
        ? response.content[0].text 
        : '';
      
      return text
        .split('\n')
        .map(q => q.trim())
        .filter(q => q.length > 5 && q.length < 200)
        .slice(0, 3);
    } catch (error) {
      console.error('[RAG] Error expanding query:', error);
      return [];
    }
  }

  private extractSuggestedQueries(text: string): string[] {
    const lines = text.split('\n');
    const suggestions: string[] = [];
    
    let inSuggestions = false;
    for (const line of lines) {
      if (line.toLowerCase().includes('follow-up') || 
          line.toLowerCase().includes('you might') ||
          line.toLowerCase().includes('suggested')) {
        inSuggestions = true;
        continue;
      }
      
      if (inSuggestions && line.trim().startsWith('-')) {
        const cleaned = line.replace(/^-\s*/, '').trim();
        const question = cleaned.replace(/[?]+$/, '').trim() + '?';
        if (question.length > 10 && question.length < 150) {
          suggestions.push(question);
        }
      }
    }
    
    return suggestions.slice(0, 3);
  }

  private async generateSuggestedQueries(originalQuery: string): Promise<string[]> {
    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 200,
        messages: [{
          role: 'user',
          content: `The user asked about "${originalQuery}" but we couldn't find relevant results. Suggest 3 related AI news topics they might be interested in instead.

Return only the suggestions as questions, one per line, starting with "-".`
        }]
      });

      const text = response.content[0].type === 'text' 
        ? response.content[0].text 
        : '';
      
      return text
        .split('\n')
        .filter(line => line.trim().startsWith('-'))
        .map(line => line.replace(/^-\s*/, '').trim())
        .filter(q => q.length > 10)
        .slice(0, 3);
    } catch (error) {
      return [
        'What are the latest developments in large language models?',
        'What AI companies have made announcements recently?',
        'What new AI research papers are trending?'
      ];
    }
  }

  async getRelatedArticles(articleId: string, limit: number = 5): Promise<Array<{
    id: string;
    title: string;
    summary: string;
    relevance: number;
  }>> {
    const article = await prisma.contentItem.findUnique({
      where: { id: articleId }
    });

    if (!article) return [];

    const searchText = `${article.title} ${article.summary} ${article.categories.join(' ')}`;
    
    const results = await this.vectorStore.query({
      query: searchText,
      topK: limit + 1,
      minScore: 0.6
    });

    // Filter out the original article
    const filtered = results.filter(r => r.id !== articleId).slice(0, limit);

    const relatedItems = await prisma.contentItem.findMany({
      where: { id: { in: filtered.map(r => r.id) } },
      select: { id: true, title: true, summary: true }
    });

    return filtered.map(r => {
      const item = relatedItems.find(i => i.id === r.id);
      return {
        id: r.id,
        title: item?.title || r.metadata.title,
        summary: item?.summary || r.metadata.summary,
        relevance: Math.round(r.score * 100)
      };
    });
  }
}
