// app/(main)/search/page.tsx

import { RAGChat } from '@/components/search/RAGChat';

export const metadata = {
  title: 'Ask AI | AI News Hub',
  description: 'Ask questions about AI news and get intelligent answers powered by RAG.'
};

export default function SearchPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <RAGChat />
    </div>
  );
}
