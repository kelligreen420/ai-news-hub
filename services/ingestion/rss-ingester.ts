// services/ingestion/rss-ingester.ts

import Parser from 'rss-parser';
import { createHash } from 'crypto';
import { prisma } from '@/lib/db/client';
import { ContentQueue } from '../queue/content-queue';

interface RSSSource {
  name: string;
  url: string;
  category: 'official' | 'news' | 'blog' | 'research';
  company: string;
  priority: number;
  requiresFullFetch: boolean;
}

const RSS_SOURCES: RSSSource[] = [
  // Official Company Blogs
  {
    name: 'Google AI Blog',
    url: 'https://blog.google/technology/ai/rss/',
    category: 'official',
    company: 'Google',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'OpenAI Blog',
    url: 'https://openai.com/blog/rss.xml',
    category: 'official',
    company: 'OpenAI',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'Anthropic News',
    url: 'https://www.anthropic.com/news/rss.xml',
    category: 'official',
    company: 'Anthropic',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'Meta AI Blog',
    url: 'https://ai.meta.com/blog/rss/',
    category: 'official',
    company: 'Meta',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'Microsoft AI Blog',
    url: 'https://blogs.microsoft.com/ai/feed/',
    category: 'official',
    company: 'Microsoft',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'NVIDIA AI Blog',
    url: 'https://blogs.nvidia.com/ai/feed/',
    category: 'official',
    company: 'NVIDIA',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'DeepMind Blog',
    url: 'https://deepmind.google/blog/rss.xml',
    category: 'official',
    company: 'Google DeepMind',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'AWS Machine Learning Blog',
    url: 'https://aws.amazon.com/blogs/machine-learning/feed/',
    category: 'official',
    company: 'Amazon',
    priority: 2,
    requiresFullFetch: true
  },
  
  // News Sources
  {
    name: 'The Verge AI',
    url: 'https://www.theverge.com/ai-artificial-intelligence/rss/index.xml',
    category: 'news',
    company: 'The Verge',
    priority: 2,
    requiresFullFetch: true
  },
  {
    name: 'Ars Technica AI',
    url: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
    category: 'news',
    company: 'Ars Technica',
    priority: 2,
    requiresFullFetch: true
  },
  {
    name: 'MIT Technology Review AI',
    url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed',
    category: 'news',
    company: 'MIT Tech Review',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'VentureBeat AI',
    url: 'https://venturebeat.com/category/ai/feed/',
    category: 'news',
    company: 'VentureBeat',
    priority: 2,
    requiresFullFetch: true
  },
  {
    name: 'TechCrunch AI',
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    category: 'news',
    company: 'TechCrunch',
    priority: 2,
    requiresFullFetch: true
  },
  {
    name: 'Wired AI',
    url: 'https://www.wired.com/feed/tag/ai/latest/rss',
    category: 'news',
    company: 'Wired',
    priority: 2,
    requiresFullFetch: true
  },
  
  // Research
  {
    name: 'arXiv AI',
    url: 'http://export.arxiv.org/rss/cs.AI',
    category: 'research',
    company: 'arXiv',
    priority: 2,
    requiresFullFetch: false
  },
  {
    name: 'arXiv ML',
    url: 'http://export.arxiv.org/rss/cs.LG',
    category: 'research',
    company: 'arXiv',
    priority: 2,
    requiresFullFetch: false
  },
  {
    name: 'arXiv CL',
    url: 'http://export.arxiv.org/rss/cs.CL',
    category: 'research',
    company: 'arXiv',
    priority: 2,
    requiresFullFetch: false
  },
  
  // Newsletters & Blogs
  {
    name: 'The Batch (Andrew Ng)',
    url: 'https://www.deeplearning.ai/the-batch/feed/',
    category: 'blog',
    company: 'DeepLearning.AI',
    priority: 1,
    requiresFullFetch: true
  },
  {
    name: 'Import AI',
    url: 'https://importai.substack.com/feed',
    category: 'blog',
    company: 'Import AI',
    priority: 1,
    requiresFullFetch: false
  },
  {
    name: 'The AI Index',
    url: 'https://aiindex.stanford.edu/feed/',
    category: 'research',
    company: 'Stanford',
    priority: 1,
    requiresFullFetch: true
  }
];

export class RSSIngester {
  private parser: Parser;
  private queue: ContentQueue;

  constructor() {
    this.parser = new Parser({
      customFields: {
        item: [
          ['media:content', 'mediaContent'],
          ['content:encoded', 'contentEncoded'],
          ['dc:creator', 'creator']
        ]
      }
    });
    this.queue = new ContentQueue();
  }

  async fetchAllSources(): Promise<void> {
    console.log(`[RSS] Starting fetch of ${RSS_SOURCES.length} sources`);
    
    for (const source of RSS_SOURCES) {
      try {
        await this.fetchSource(source);
      } catch (error) {
        console.error(`[RSS] Error fetching ${source.name}:`, error);
      }
      
      // Rate limiting between sources
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('[RSS] Completed fetching all sources');
  }

  private async fetchSource(source: RSSSource): Promise<void> {
    console.log(`[RSS] Fetching: ${source.name}`);
    
    const feed = await this.parser.parseURL(source.url);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    let processedCount = 0;

    for (const item of feed.items) {
      const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
      
      // Only process items from last 24 hours
      if (pubDate < oneDayAgo) continue;

      const sourceId = this.generateSourceId(source.name, item.link || item.guid);
      
      const existing = await prisma.contentItem.findUnique({
        where: { sourceId }
      });

      if (existing) continue;

      // Get content - either full fetch or from RSS
      let fullContent: string | null = null;
      
      if (source.requiresFullFetch && item.link) {
        try {
          fullContent = await this.fetchFullArticle(item.link);
        } catch (e) {
          console.log(`[RSS] Could not fetch full article: ${item.link}`);
        }
      }
      
      // Fallback to RSS content
      if (!fullContent) {
        fullContent = (item as any).contentEncoded || item.content || item.contentSnippet || '';
      }

      await this.queue.add({
        type: 'rss_article',
        sourceId,
        sourceName: source.name,
        sourceCategory: source.category,
        sourceCompany: source.company,
        priority: source.priority,
        data: {
          title: item.title,
          description: item.contentSnippet || item.content,
          fullContent,
          publishedAt: item.pubDate,
          sourceUrl: item.link,
          author: (item as any).creator || item.author,
          categories: item.categories || [],
          imageUrl: this.extractImageUrl(item)
        }
      });
      
      processedCount++;
    }
    
    console.log(`[RSS] Queued ${processedCount} items from ${source.name}`);
  }

  private async fetchFullArticle(url: string): Promise<string | null> {
    // Simple fetch without browser - for server-rendered content
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AINewsHub/1.0; +https://ainewshub.com)',
          'Accept': 'text/html,application/xhtml+xml'
        }
      });
      
      if (!response.ok) return null;
      
      const html = await response.text();
      
      // Simple content extraction using regex
      // In production, use a proper HTML parser
      const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
      const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
      
      let content = articleMatch?.[1] || mainMatch?.[1] || '';
      
      // Strip HTML tags
      content = content
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      
      return content.length > 100 ? content : null;
    } catch (error) {
      return null;
    }
  }

  private generateSourceId(sourceName: string, identifier: string | undefined): string {
    const hash = createHash('md5')
      .update(`${sourceName}_${identifier || Date.now()}`)
      .digest('hex');
    return `rss_${hash}`;
  }

  private extractImageUrl(item: any): string | null {
    // Check media:content
    if (item.mediaContent?.['$']?.url) {
      return item.mediaContent['$'].url;
    }
    
    // Check enclosure
    if (item.enclosure?.url) {
      return item.enclosure.url;
    }
    
    // Try to extract from content
    const content = item.contentEncoded || item.content || '';
    const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
    
    return imgMatch ? imgMatch[1] : null;
  }
}
