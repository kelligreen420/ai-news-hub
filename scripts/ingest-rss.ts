// scripts/ingest-rss.ts
// Standalone RSS ingestion script - fetches AI news directly into database

import Parser from 'rss-parser';
import { createHash } from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const parser = new Parser({
    customFields: {
        item: [
            ['media:content', 'mediaContent'],
            ['content:encoded', 'contentEncoded'],
            ['dc:creator', 'creator']
        ]
    }
});

interface RSSSource {
    name: string;
    url: string;
    category: string;
    company: string;
}

// AI News RSS feeds - prioritized high-quality sources
const RSS_SOURCES: RSSSource[] = [
    // Major AI Companies
    { name: 'OpenAI Blog', url: 'https://openai.com/blog/rss.xml', category: 'official', company: 'OpenAI' },
    { name: 'Anthropic News', url: 'https://www.anthropic.com/news/rss.xml', category: 'official', company: 'Anthropic' },
    { name: 'Google AI Blog', url: 'https://blog.google/technology/ai/rss/', category: 'official', company: 'Google' },
    { name: 'DeepMind Blog', url: 'https://deepmind.google/blog/rss.xml', category: 'official', company: 'Google DeepMind' },
    { name: 'Meta AI Blog', url: 'https://ai.meta.com/blog/rss/', category: 'official', company: 'Meta' },

    // Tech News
    { name: 'The Verge AI', url: 'https://www.theverge.com/ai-artificial-intelligence/rss/index.xml', category: 'news', company: 'The Verge' },
    { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/technology-lab', category: 'news', company: 'Ars Technica' },
    { name: 'MIT Tech Review AI', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed', category: 'news', company: 'MIT Tech Review' },
    { name: 'VentureBeat AI', url: 'https://venturebeat.com/category/ai/feed/', category: 'news', company: 'VentureBeat' },
    { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', category: 'news', company: 'TechCrunch' },

    // Research
    { name: 'arXiv AI', url: 'http://export.arxiv.org/rss/cs.AI', category: 'research', company: 'arXiv' },
    { name: 'arXiv ML', url: 'http://export.arxiv.org/rss/cs.LG', category: 'research', company: 'arXiv' },
];

function generateSourceId(sourceName: string, identifier: string | undefined): string {
    const hash = createHash('md5')
        .update(`${sourceName}_${identifier || Date.now()}`)
        .digest('hex');
    return `rss_${hash}`;
}

function extractImageUrl(item: any): string | null {
    if (item.mediaContent?.['$']?.url) return item.mediaContent['$'].url;
    if (item.enclosure?.url) return item.enclosure.url;
    const content = item.contentEncoded || item.content || '';
    const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
    return imgMatch ? imgMatch[1] : null;
}

function stripHtml(html: string): string {
    return html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function categorizeArticle(title: string, content: string): string[] {
    const text = `${title} ${content}`.toLowerCase();
    const categories: string[] = [];

    if (text.includes('gpt') || text.includes('llm') || text.includes('language model') || text.includes('claude') || text.includes('gemini')) {
        categories.push('LLM');
    }
    if (text.includes('research') || text.includes('paper') || text.includes('arxiv') || text.includes('study')) {
        categories.push('Research');
    }
    if (text.includes('safety') || text.includes('alignment') || text.includes('ethics') || text.includes('regulation')) {
        categories.push('AI Safety');
    }
    if (text.includes('gpu') || text.includes('nvidia') || text.includes('chip') || text.includes('hardware')) {
        categories.push('Hardware');
    }
    if (text.includes('open source') || text.includes('github') || text.includes('hugging face')) {
        categories.push('Open Source');
    }

    if (categories.length === 0) {
        categories.push('Industry News');
    }

    return categories;
}

async function fetchSource(source: RSSSource): Promise<number> {
    console.log(`[RSS] Fetching: ${source.name}...`);

    try {
        const feed = await parser.parseURL(source.url);
        const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
        let inserted = 0;

        for (const item of feed.items.slice(0, 10)) { // Max 10 per source
            const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();

            // Only process recent items
            if (pubDate < twoDaysAgo) continue;

            const sourceId = generateSourceId(source.name, item.link || item.guid);

            // Check if already exists
            const existing = await prisma.contentItem.findUnique({
                where: { sourceId }
            });

            if (existing) continue;

            const title = item.title || 'Untitled';
            const rawContent = (item as any).contentEncoded || item.content || item.contentSnippet || '';
            const summary = stripHtml(rawContent).slice(0, 500) || item.contentSnippet || title;
            const categories = categorizeArticle(title, rawContent);

            await prisma.contentItem.create({
                data: {
                    sourceId,
                    type: 'rss_article',
                    sourceName: source.name,
                    sourceCategory: source.category,
                    sourceCompany: source.company,
                    title,
                    summary,
                    fullContent: stripHtml(rawContent),
                    sourceUrl: item.link,
                    imageUrl: extractImageUrl(item),
                    publishedAt: pubDate,
                    categories,
                    technicalLevel: source.category === 'research' ? 'advanced' : 'intermediate',
                    importance: source.category === 'official' ? 8 : 6,
                    relatedTopics: categories,
                }
            });

            inserted++;
        }

        console.log(`[RSS] ✓ ${source.name}: ${inserted} new articles`);
        return inserted;
    } catch (error) {
        console.error(`[RSS] ✗ ${source.name}: ${error instanceof Error ? error.message : 'Failed'}`);
        return 0;
    }
}

async function main() {
    console.log('='.repeat(50));
    console.log('AI News Hub - RSS Ingestion');
    console.log('='.repeat(50));
    console.log(`Started at: ${new Date().toISOString()}`);
    console.log(`Sources: ${RSS_SOURCES.length}`);
    console.log('');

    let totalInserted = 0;

    for (const source of RSS_SOURCES) {
        const count = await fetchSource(source);
        totalInserted += count;

        // Small delay between sources
        await new Promise(r => setTimeout(r, 500));
    }

    console.log('');
    console.log('='.repeat(50));
    console.log(`✓ Ingestion complete: ${totalInserted} new articles`);

    const totalCount = await prisma.contentItem.count();
    console.log(`Total articles in database: ${totalCount}`);
    console.log('='.repeat(50));
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
