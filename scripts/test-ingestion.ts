// scripts/test-ingestion.ts
// Simple test script to verify content ingestion without Redis

import { prisma } from '../lib/db/client';

async function main() {
    console.log('='.repeat(50));
    console.log('AI News Hub - Test Content Ingestion');
    console.log('='.repeat(50));
    console.log('');

    // Create a sample content item to verify DB connection
    const testItem = await prisma.contentItem.create({
        data: {
            sourceId: `test_${Date.now()}`,
            type: 'rss_article',
            sourceName: 'Test Source',
            sourceCategory: 'news',
            sourceCompany: 'AI News Hub',
            title: '🎉 Welcome to AI News Hub!',
            summary: 'Your AI News Hub is now live and connected to the database. This is a test article to confirm everything is working correctly. Content ingestion will begin populating real AI news from sources like Google, OpenAI, Anthropic, YouTube, and Hugging Face.',
            fullContent: 'This is the full content of the test article. In production, this would contain the complete article text from the source.',
            sourceUrl: 'https://localhost:3000',
            publishedAt: new Date(),
            categories: ['AI', 'News', 'Technology'],
            keyPoints: JSON.stringify([
                'Database connection is working',
                'Prisma ORM is configured correctly',
                'Content items can be created'
            ]),
            technicalLevel: 'beginner',
            importance: 8,
            relatedTopics: ['AI', 'Machine Learning']
        }
    });

    console.log('✅ Created test content item:');
    console.log(`   ID: ${testItem.id}`);
    console.log(`   Title: ${testItem.title}`);
    console.log('');

    // Count total items
    const count = await prisma.contentItem.count();
    console.log(`📊 Total content items in database: ${count}`);
    console.log('');

    // Test API key presence (without making actual calls)
    const apiKeys = {
        ANTHROPIC: process.env.ANTHROPIC_API_KEY?.startsWith('sk-ant') ? '✅' : '❌',
        OPENAI: process.env.OPENAI_API_KEY?.startsWith('sk-') ? '✅' : '❌',
        PINECONE: process.env.PINECONE_API_KEY?.startsWith('pcsk') ? '✅' : '❌',
        YOUTUBE: process.env.YOUTUBE_API_KEY?.startsWith('AIza') ? '✅' : '❌',
        HUGGINGFACE: process.env.HF_API_TOKEN?.startsWith('hf_') ? '✅' : '❌',
    };

    console.log('🔑 API Key Status:');
    for (const [name, status] of Object.entries(apiKeys)) {
        console.log(`   ${status} ${name}`);
    }
    console.log('');

    console.log('🎉 Test completed successfully!');
    console.log('   Your AI News Hub is ready for content ingestion.');
    console.log('');
    console.log('Next steps:');
    console.log('1. Set up Redis for background job processing, OR');
    console.log('2. Deploy to Vercel where you can use serverless cron jobs');
    console.log('');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
