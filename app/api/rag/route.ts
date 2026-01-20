// app/api/rag/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { RAGQueryEngine } from '@/services/rag/query-engine';

export async function POST(request: NextRequest) {
  // For now, allow unauthenticated requests
  // In production, you'd want to require auth
  // const session = await getServerSession();
  // if (!session) {
  //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // }

  try {
    const { query, categories, dateRange } = await request.json();

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Query is required' },
        { status: 400 }
      );
    }

    if (query.length > 1000) {
      return NextResponse.json(
        { error: 'Query is too long' },
        { status: 400 }
      );
    }

    const engine = new RAGQueryEngine();
    
    const result = await engine.query(query, {
      categories,
      dateRange: dateRange ? {
        start: new Date(dateRange.start),
        end: new Date(dateRange.end)
      } : undefined
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('RAG query error:', error);
    return NextResponse.json(
      { error: 'Failed to process query' },
      { status: 500 }
    );
  }
}
