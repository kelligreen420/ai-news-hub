// app/(main)/bookmarks/page.tsx

import { Bookmark } from 'lucide-react';

export const metadata = {
    title: 'Saved Articles | AI News Hub',
    description: 'Your bookmarked AI news articles',
};

export default function BookmarksPage() {
    return (
        <div className="space-y-6">
            <div className="text-center py-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    Saved Articles
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                    Your bookmarked articles will appear here
                </p>
            </div>

            <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-xl">
                <Bookmark className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    No saved articles yet
                </h2>
                <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                    Sign in to save articles and access them later. Click the bookmark icon on any article to save it.
                </p>
                <button className="mt-6 px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:opacity-90 transition-opacity">
                    Sign in to get started
                </button>
            </div>
        </div>
    );
}
