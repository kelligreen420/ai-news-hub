// components/search/FilterPanel.tsx

'use client';

import { useState } from 'react';
import { ChevronDown, X, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FeedFilters {
  categories: string[];
  sources: string[];
  technicalLevel: string | null;
  timeRange: '24h' | '7d' | '30d' | 'all';
}

interface FilterPanelProps {
  filters: FeedFilters;
  onChange: (filters: FeedFilters) => void;
  compact?: boolean;
}

const CATEGORIES = [
  'Large Language Models',
  'Computer Vision',
  'Robotics',
  'AI Safety',
  'Industry News',
  'Research',
  'Product Launch',
  'Open Source',
  'Funding',
  'Regulation',
  'Ethics',
  'Agents',
  'Hardware'
];

const SOURCES = [
  'Google',
  'OpenAI',
  'Anthropic',
  'Meta',
  'Microsoft',
  'NVIDIA',
  'Hugging Face',
  'arXiv',
  'MIT Tech Review',
  'The Verge'
];

const TIME_RANGES = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' }
];

const TECHNICAL_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' }
];

export function FilterPanel({ filters, onChange, compact = false }: FilterPanelProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>('time');

  const toggleCategory = (category: string) => {
    const newCategories = filters.categories.includes(category)
      ? filters.categories.filter(c => c !== category)
      : [...filters.categories, category];
    onChange({ ...filters, categories: newCategories });
  };

  const toggleSource = (source: string) => {
    const newSources = filters.sources.includes(source)
      ? filters.sources.filter(s => s !== source)
      : [...filters.sources, source];
    onChange({ ...filters, sources: newSources });
  };

  const setTimeRange = (timeRange: FeedFilters['timeRange']) => {
    onChange({ ...filters, timeRange });
  };

  const setTechnicalLevel = (level: string | null) => {
    onChange({ ...filters, technicalLevel: level });
  };

  const clearFilters = () => {
    onChange({
      categories: [],
      sources: [],
      technicalLevel: null,
      timeRange: '7d'
    });
  };

  const hasActiveFilters = 
    filters.categories.length > 0 || 
    filters.sources.length > 0 || 
    filters.technicalLevel !== null ||
    filters.timeRange !== '7d';

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Active Filters */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-500">Active Filters</span>
          <button
            onClick={clearFilters}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Time Range */}
      <div>
        <button
          onClick={() => setExpandedSection(expandedSection === 'time' ? null : 'time')}
          className="flex items-center justify-between w-full text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Time Range
          <ChevronDown className={cn(
            "w-4 h-4 transition-transform",
            expandedSection === 'time' && "rotate-180"
          )} />
        </button>
        {expandedSection === 'time' && (
          <div className="mt-2 space-y-1">
            {TIME_RANGES.map(range => (
              <button
                key={range.value}
                onClick={() => setTimeRange(range.value as FeedFilters['timeRange'])}
                className={cn(
                  "block w-full text-left px-3 py-2 text-sm rounded-lg transition-colors",
                  filters.timeRange === range.value
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                )}
              >
                {range.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Technical Level */}
      <div>
        <button
          onClick={() => setExpandedSection(expandedSection === 'level' ? null : 'level')}
          className="flex items-center justify-between w-full text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Technical Level
          <ChevronDown className={cn(
            "w-4 h-4 transition-transform",
            expandedSection === 'level' && "rotate-180"
          )} />
        </button>
        {expandedSection === 'level' && (
          <div className="mt-2 space-y-1">
            <button
              onClick={() => setTechnicalLevel(null)}
              className={cn(
                "block w-full text-left px-3 py-2 text-sm rounded-lg transition-colors",
                filters.technicalLevel === null
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              )}
            >
              All Levels
            </button>
            {TECHNICAL_LEVELS.map(level => (
              <button
                key={level.value}
                onClick={() => setTechnicalLevel(level.value)}
                className={cn(
                  "block w-full text-left px-3 py-2 text-sm rounded-lg transition-colors",
                  filters.technicalLevel === level.value
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                )}
              >
                {level.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Categories */}
      <div>
        <button
          onClick={() => setExpandedSection(expandedSection === 'categories' ? null : 'categories')}
          className="flex items-center justify-between w-full text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Categories
          {filters.categories.length > 0 && (
            <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 px-2 py-0.5 rounded-full">
              {filters.categories.length}
            </span>
          )}
          <ChevronDown className={cn(
            "w-4 h-4 transition-transform",
            expandedSection === 'categories' && "rotate-180"
          )} />
        </button>
        {expandedSection === 'categories' && (
          <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
            {CATEGORIES.map(category => (
              <label
                key={category}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={filters.categories.includes(category)}
                  onChange={() => toggleCategory(category)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {category}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Sources */}
      <div>
        <button
          onClick={() => setExpandedSection(expandedSection === 'sources' ? null : 'sources')}
          className="flex items-center justify-between w-full text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          Sources
          {filters.sources.length > 0 && (
            <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 px-2 py-0.5 rounded-full">
              {filters.sources.length}
            </span>
          )}
          <ChevronDown className={cn(
            "w-4 h-4 transition-transform",
            expandedSection === 'sources' && "rotate-180"
          )} />
        </button>
        {expandedSection === 'sources' && (
          <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
            {SOURCES.map(source => (
              <label
                key={source}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={filters.sources.includes(source)}
                  onChange={() => toggleSource(source)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {source}
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (compact) {
    return (
      <>
        <button
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300"
        >
          <Filter className="w-4 h-4" />
          Filters
          {hasActiveFilters && (
            <span className="w-2 h-2 bg-blue-600 rounded-full" />
          )}
        </button>

        {/* Mobile Filter Modal */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setMobileOpen(false)}>
            <div 
              className="absolute right-0 top-0 bottom-0 w-80 bg-white dark:bg-gray-900 p-6 overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Filters</h2>
                <button onClick={() => setMobileOpen(false)}>
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <FilterContent />
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Filters</h2>
      <FilterContent />
    </div>
  );
}
