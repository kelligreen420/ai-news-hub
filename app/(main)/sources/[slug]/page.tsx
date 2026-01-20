// app/(main)/sources/[slug]/page.tsx

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db/client';
import { ArticleCard } from '@/components/articles/ArticleCard';

// Map URL slugs to source names
const sourceMap: Record<string, { name: string; companies: string[] }> = {
    'google': { name: 'Google', companies: ['Google', 'Google AI', 'Google DeepMind', 'DeepMind'] },
    'openai': { name: 'OpenAI', companies: ['OpenAI'] },
    'anthropic': { name: 'Anthropic', companies: ['Anthropic'] },
    'meta': { name: 'Meta', companies: ['Meta', 'Meta AI', 'Facebook'] },
    'hugging-face': { name: 'Hugging Face', companies: ['Hugging Face', 'HuggingFace'] },
    'microsoft': { name: 'Microsoft', companies: ['Microsoft', 'Microsoft AI'] },
    'nvidia': { name: 'NVIDIA', companies: ['NVIDIA', 'Nvidia'] },
};

export async function generateStaticParams() {
    return Object.keys(sourceMap).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
    const source = sourceMap[params.slug];
    if (!source) return { title: 'Source Not Found' };

    return {
        title: `${source.name} News | AI News Hub`,
        description: `Latest AI news and updates from ${source.name}`,
    };
}

export default async function SourcePage({ params }: { params: { slug: string } }) {
    const source = sourceMap[params.slug];

    if (!source) {
        notFound();
    }

    const articles = await prisma.contentItem.findMany({
        where: {
            OR: [
                { sourceCompany: { in: source.companies } },
                { sourceName: { contains: source.name, mode: 'insensitive' } },
            ],
        },
        orderBy: { publishedAt: 'desc' },
        take: 50,
    });

    return (
        <div className="space-y-6">
            <div className="text-center py-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {source.name}
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    {articles.length} articles from this source
                </p>
            </div>

            {articles.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-xl">
                    <p className="text-gray-500 dark:text-gray-400">
                        No articles from {source.name} yet.
                    </p>
                    <p className="text-sm text-gray-400 mt-2">
                        Content will appear here once ingestion runs.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {articles.map((article) => (
                        <ArticleCard
                            key={article.id}
                            article={{
                                id: article.id,
                                title: article.title,
                                summary: article.summary,
                                sourceName: article.sourceName,
                                sourceCategory: article.sourceCategory,
                                publishedAt: article.publishedAt.toISOString(),
                                imageUrl: article.imageUrl,
                                sourceUrl: article.sourceUrl,
                                categories: article.categories,
                                technicalLevel: article.technicalLevel,
                                importance: article.importance ?? 5,
                                commentCount: 0,
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
