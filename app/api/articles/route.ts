// app/api/articles/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/client';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const cursor = searchParams.get('cursor');
  const limit = parseInt(searchParams.get('limit') || '20');
  const timeRange = searchParams.get('timeRange') || '7d';
  const categories = searchParams.get('categories')?.split(',').filter(Boolean);
  const sources = searchParams.get('sources')?.split(',').filter(Boolean);
  const technicalLevel = searchParams.get('technicalLevel');

  // Calculate date filter
  const dateMap: Record<string, number> = {
    '24h': 24,
    '7d': 24 * 7,
    '30d': 24 * 30,
    'all': 24 * 365 * 10 // 10 years as "all"
  };
  const hoursBack = dateMap[timeRange] || 24 * 7;
  const dateFilter = new Date(Date.now() - hoursBack * 60 * 60 * 1000);

  // Build where clause
  const where: any = {
    publishedAt: { gte: dateFilter }
  };

  if (categories?.length) {
    where.categories = { hasSome: categories };
  }

  if (sources?.length) {
    where.OR = sources.map(source => ({
      sourceName: { contains: source, mode: 'insensitive' }
    }));
  }

  if (technicalLevel) {
    where.technicalLevel = technicalLevel;
  }

  try {
    // Fetch articles
    const articles = await prisma.contentItem.findMany({
      where,
      orderBy: [
        { importance: 'desc' },
        { publishedAt: 'desc' }
      ],
      take: limit + 1,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1
      }),
      select: {
        id: true,
        title: true,
        summary: true,
        imageUrl: true,
        sourceUrl: true,
        sourceName: true,
        sourceCategory: true,
        publishedAt: true,
        importance: true,
        categories: true,
        technicalLevel: true,
        _count: {
          select: { comments: true }
        }
      }
    });

    const hasMore = articles.length > limit;
    const items = hasMore ? articles.slice(0, -1) : articles;

    return NextResponse.json({
      articles: items.map(a => ({
        id: a.id,
        title: a.title,
        summary: a.summary,
        imageUrl: a.imageUrl,
        sourceUrl: a.sourceUrl,
        sourceName: a.sourceName,
        sourceCategory: a.sourceCategory,
        publishedAt: a.publishedAt.toISOString(),
        importance: a.importance,
        categories: a.categories,
        technicalLevel: a.technicalLevel,
        commentCount: a._count.comments
      })),
      nextCursor: hasMore ? items[items.length - 1].id : null,
      hasMore
    });
  } catch (error) {
    console.error('Error fetching articles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch articles' },
      { status: 500 }
    );
  }
}
