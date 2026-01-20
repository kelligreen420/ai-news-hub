// components/search/RAGChat.tsx

'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, ExternalLink, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{
    id: string;
    title: string;
    sourceUrl: string;
    relevance: number;
    sourceName: string;
  }>;
  suggestedQueries?: string[];
  loading?: boolean;
}

export function RAGChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (query: string) => {
    if (!query.trim() || loading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query
    };

    const loadingMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      loading: true
    };

    setMessages(prev => [...prev, userMessage, loadingMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });

      const data = await response.json();

      setMessages(prev => prev.map(msg => 
        msg.id === loadingMessage.id
          ? {
              ...msg,
              content: data.answer,
              sources: data.sources,
              suggestedQueries: data.suggestedQueries,
              loading: false
            }
          : msg
      ));
    } catch (error) {
      setMessages(prev => prev.map(msg =>
        msg.id === loadingMessage.id
          ? {
              ...msg,
              content: 'Sorry, I encountered an error. Please try again.',
              loading: false
            }
          : msg
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestedQuery = (query: string) => {
    handleSubmit(query);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-t-2xl p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="w-6 h-6" />
          <h2 className="text-xl font-semibold">AI News Assistant</h2>
        </div>
        <p className="text-blue-100 text-sm">
          Ask questions about recent AI developments, research papers, and industry news.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50 dark:bg-gray-900">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-2">
              What would you like to know?
            </h3>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {[
                "What's new with GPT-5?",
                "Latest breakthroughs in robotics",
                "Compare Claude and GPT-4",
                "Recent AI safety research"
              ].map(suggestion => (
                <button
                  key={suggestion}
                  onClick={() => handleSubmit(suggestion)}
                  className="px-4 py-2 bg-white dark:bg-gray-800 rounded-full text-sm text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900 hover:text-blue-600 transition-colors border border-gray-200 dark:border-gray-700"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(message => (
          <div
            key={message.id}
            className={cn(
              "flex gap-4",
              message.role === 'user' && "justify-end"
            )}
          >
            {message.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
            )}
            
            <div className={cn(
              "max-w-2xl",
              message.role === 'user' && "bg-blue-600 text-white rounded-2xl rounded-br-md px-4 py-3",
              message.role === 'assistant' && "space-y-4"
            )}>
              {message.loading ? (
                <div className="flex items-center gap-2 text-gray-500 bg-white dark:bg-gray-800 rounded-2xl rounded-tl-md px-4 py-3">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Searching AI news...
                </div>
              ) : (
                <>
                  <div className={cn(
                    message.role === 'assistant' && "bg-white dark:bg-gray-800 rounded-2xl rounded-tl-md px-4 py-3 shadow-sm"
                  )}>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>

                  {/* Sources */}
                  {message.sources && message.sources.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
                      <h4 className="text-sm font-medium text-gray-500 mb-3">Sources</h4>
                      <div className="space-y-2">
                        {message.sources.map(source => (
                          <a
                            key={source.id}
                            href={source.sourceUrl || `/article/${source.id}`}
                            target={source.sourceUrl ? "_blank" : "_self"}
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group"
                          >
                            <div className="flex-1 min-w-0">
                              <span className="text-sm text-gray-700 dark:text-gray-300 group-hover:text-blue-600 block truncate">
                                {source.title}
                              </span>
                              <span className="text-xs text-gray-400">
                                {source.sourceName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 ml-2">
                              <span className="text-xs text-gray-400">
                                {source.relevance}%
                              </span>
                              <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-blue-600" />
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggested Queries */}
                  {message.suggestedQueries && message.suggestedQueries.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {message.suggestedQueries.map((query, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestedQuery(query)}
                          className="px-3 py-1.5 bg-white dark:bg-gray-800 rounded-full text-sm text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900 hover:text-blue-600 transition-colors border border-gray-200 dark:border-gray-700 shadow-sm"
                        >
                          {query}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {message.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center shrink-0">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  You
                </span>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 rounded-b-2xl">
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(input);
          }}
          className="flex gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about AI news..."
            className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-xl border-0 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white placeholder-gray-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
