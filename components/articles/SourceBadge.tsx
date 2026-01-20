// components/articles/SourceBadge.tsx

import { cn } from '@/lib/utils';

interface SourceBadgeProps {
  name: string;
  category: string;
  size?: 'sm' | 'md';
}

const categoryColors: Record<string, string> = {
  official: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  news: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  research: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  blog: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  models: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  demos: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
  creator: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
};

export function SourceBadge({ name, category, size = 'sm' }: SourceBadgeProps) {
  const colorClass = categoryColors[category] || 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
  
  return (
    <span 
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        colorClass,
        size === 'sm' ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"
      )}
    >
      {name}
    </span>
  );
}
