// components/layout/Sidebar.tsx

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, Mic, Search, Bookmark, 
  TrendingUp, Building2, FlaskConical,
  Cpu, MessageSquare, Globe, Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

const mainNavItems = [
  { icon: Home, label: 'Home', href: '/' },
  { icon: Mic, label: 'Podcast', href: '/podcast' },
  { icon: Search, label: 'Ask AI', href: '/search' },
  { icon: Bookmark, label: 'Saved', href: '/bookmarks' },
];

const categoryItems = [
  { icon: Sparkles, label: 'Large Language Models', href: '/categories/large-language-models' },
  { icon: Building2, label: 'Industry News', href: '/categories/industry-news' },
  { icon: FlaskConical, label: 'Research', href: '/categories/research' },
  { icon: Cpu, label: 'Hardware', href: '/categories/hardware' },
  { icon: MessageSquare, label: 'AI Safety', href: '/categories/ai-safety' },
  { icon: Globe, label: 'Open Source', href: '/categories/open-source' },
];

const sourceItems = [
  { label: 'Google', color: 'bg-blue-500' },
  { label: 'OpenAI', color: 'bg-green-500' },
  { label: 'Anthropic', color: 'bg-orange-500' },
  { label: 'Meta', color: 'bg-indigo-500' },
  { label: 'Hugging Face', color: 'bg-yellow-500' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:block w-64 shrink-0 border-r border-gray-200 dark:border-gray-800 h-[calc(100vh-64px)] sticky top-16 overflow-y-auto">
      <div className="p-4 space-y-6">
        {/* Main Navigation */}
        <nav className="space-y-1">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
                  isActive
                    ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Trending */}
        <div>
          <div className="flex items-center gap-2 px-3 mb-2">
            <TrendingUp className="w-4 h-4 text-gray-400" />
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Trending
            </span>
          </div>
          <div className="space-y-1 text-sm">
            <Link
              href="/search?q=GPT-5"
              className="block px-3 py-1.5 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 truncate"
            >
              #GPT-5
            </Link>
            <Link
              href="/search?q=Claude+4"
              className="block px-3 py-1.5 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 truncate"
            >
              #Claude4
            </Link>
            <Link
              href="/search?q=AI+Agents"
              className="block px-3 py-1.5 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 truncate"
            >
              #AIAgents
            </Link>
          </div>
        </div>

        {/* Categories */}
        <div>
          <span className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Categories
          </span>
          <nav className="mt-2 space-y-1">
            {categoryItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                    isActive
                      ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sources */}
        <div>
          <span className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Top Sources
          </span>
          <div className="mt-2 space-y-1">
            {sourceItems.map((item) => (
              <Link
                key={item.label}
                href={`/sources/${item.label.toLowerCase().replace(' ', '-')}`}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <span className={`w-2 h-2 rounded-full ${item.color}`} />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
