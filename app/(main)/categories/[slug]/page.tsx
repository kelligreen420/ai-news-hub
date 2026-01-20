// app/(main)/categories/[slug]/page.tsx

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db/client';
import { ArticleCard } from '@/components/articles/ArticleCard';

// Map URL slugs to actual category values
const categoryMap: Record<string, { name: string; dbCategories: string[] }> = {
    'large-language-models': { name: 'Large Language Models', dbCategories: ['LLM', 'LLMs', 'Large Language Models', 'GPT', 'Claude', 'Gemini'] },
    'industry-news': { name: 'Industry News', dbCategories: ['Industry', 'Industry News', 'Business', 'Company'] },
    'research': { name: 'Research', dbCategories: ['Research', 'Paper', 'Papers', 'Academic', 'arXiv'] },
    'hardware': { name: 'Hardware', dbCategories: ['Hardware', 'GPU', 'Chips', 'NVIDIA', 'TPU'] },
    'ai-safety': { name: 'AI Safety', dbCategories: ['Safety', 'AI Safety', 'Alignment', 'Ethics'] },
    'open-source': { name: 'Open Source', dbCategories: ['Open Source', 'OpenSource', 'Hugging Face', 'GitHub'] },
};

export async function generateStaticParams() {
    return Object.keys(categoryMap).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
    const category = categoryMap[params.slug];
    if (!category) return { title: 'Category Not Found' };

    return {
        title: `${category.name} | AI News Hub`,
        description: `Latest AI news and updates in ${category.name}`,
    };
}

export default async function CategoryPage({ params }: { params: { slug: string } }) {
    const category = categoryMap[params.slug];

    if (!category) {
        notFound();
    }

    const articles = await prisma.contentItem.findMany({
        where: {
            OR: [
                { categories: { hasSome: category.dbCategories } },
                { relatedTopics: { hasSome: category.dbCategories } },
            ],
        },
        orderBy: { publishedAt: 'desc' },
        take: 50,
    });

    return (
        <div className="space-y-6">
            <div className="text-center py-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {category.name}
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    {articles.length} articles in this category
                </p>
            </div>

            {articles.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-xl">
                    <p className="text-gray-500 dark:text-gray-400">
                        No articles found in this category yet.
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
