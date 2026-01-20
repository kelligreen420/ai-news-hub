// components/community/CommentSection.tsx

'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, ChevronDown, ChevronUp, Reply, Flag, ThumbsUp, ThumbsDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    avatar: string | null;
  };
  voteCount: number;
  userVote: number | null;
  replies: Comment[];
  replyCount: number;
}

interface CommentSectionProps {
  articleId: string;
}

export function CommentSection({ articleId }: CommentSectionProps) {
  const { data: session } = useSession();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'top' | 'new'>('top');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [articleId, sortBy]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/comments?articleId=${articleId}&sortBy=${sortBy}`
      );
      const data = await response.json();
      setComments(data.comments || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (content: string, parentId?: string) => {
    if (!content.trim() || submitting) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId, content, parentId })
      });

      if (response.ok) {
        await fetchComments();
        setNewComment('');
        setReplyingTo(null);
      }
    } catch (error) {
      console.error('Error submitting comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleReplies = (commentId: string) => {
    setExpandedReplies(prev => {
      const next = new Set(prev);
      if (next.has(commentId)) {
        next.delete(commentId);
      } else {
        next.add(commentId);
      }
      return next;
    });
  };

  const renderComment = (comment: Comment, depth = 0) => (
    <div 
      key={comment.id}
      className={cn(
        depth > 0 && "ml-8 border-l-2 border-gray-100 dark:border-gray-800 pl-4"
      )}
    >
      <div className="py-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          {comment.user.avatar ? (
            <img 
              src={comment.user.avatar} 
              alt={comment.user.name || 'User'}
              className="w-8 h-8 rounded-full"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-medium">
              {(comment.user.name || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <span className="font-medium text-gray-900 dark:text-white">
              {comment.user.name || 'Anonymous'}
            </span>
            <span className="text-gray-400 text-sm ml-2">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>

        {/* Content */}
        <p className="text-gray-700 dark:text-gray-300 mb-3 whitespace-pre-wrap">
          {comment.content}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <button className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
              <ThumbsUp className="w-4 h-4" />
            </button>
            <span className="text-sm text-gray-500">{comment.voteCount}</span>
            <button className="p-1 text-gray-400 hover:text-red-600 transition-colors">
              <ThumbsDown className="w-4 h-4" />
            </button>
          </div>
          
          {session && (
            <button
              onClick={() => setReplyingTo(
                replyingTo === comment.id ? null : comment.id
              )}
              className="flex items-center gap-1 text-gray-500 hover:text-blue-600 text-sm transition-colors"
            >
              <Reply className="w-4 h-4" />
              Reply
            </button>
          )}

          {comment.replyCount > 0 && (
            <button
              onClick={() => toggleReplies(comment.id)}
              className="flex items-center gap-1 text-gray-500 hover:text-blue-600 text-sm transition-colors"
            >
              {expandedReplies.has(comment.id) ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              {comment.replyCount} {comment.replyCount === 1 ? 'reply' : 'replies'}
            </button>
          )}

          <button className="text-gray-400 hover:text-red-500 text-sm transition-colors ml-auto">
            <Flag className="w-4 h-4" />
          </button>
        </div>

        {/* Reply Form */}
        {replyingTo === comment.id && (
          <div className="mt-4">
            <ReplyForm
              onSubmit={(content) => handleSubmitComment(content, comment.id)}
              onCancel={() => setReplyingTo(null)}
              placeholder={`Reply to ${comment.user.name || 'Anonymous'}...`}
              submitting={submitting}
            />
          </div>
        )}
      </div>

      {/* Replies */}
      {expandedReplies.has(comment.id) && comment.replies.length > 0 && (
        <div className="space-y-0">
          {comment.replies.map(reply => renderComment(reply, depth + 1))}
        </div>
      )}
    </div>
  );

  return (
    <section id="comments" className="mt-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <MessageCircle className="w-6 h-6" />
          Discussion
          <span className="text-lg font-normal text-gray-500">
            ({comments.length})
          </span>
        </h2>
        
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'top' | 'new')}
          className="px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm border-0 focus:ring-2 focus:ring-blue-500 text-gray-700 dark:text-gray-300"
        >
          <option value="top">Top</option>
          <option value="new">Newest</option>
        </select>
      </div>

      {/* New Comment Form */}
      {session ? (
        <div className="mb-8">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            className="w-full px-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl border-0 focus:ring-2 focus:ring-blue-500 resize-none text-gray-900 dark:text-white placeholder-gray-500"
            rows={3}
          />
          <div className="flex justify-end mt-2">
            <button
              onClick={() => handleSubmitComment(newComment)}
              disabled={!newComment.trim() || submitting}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-8 p-4 bg-gray-100 dark:bg-gray-800 rounded-xl text-center">
          <p className="text-gray-600 dark:text-gray-400">
            <a href="/api/auth/signin" className="text-blue-600 hover:underline">Sign in</a>
            {' '}to join the discussion
          </p>
        </div>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full" />
                <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
              </div>
              <div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded mb-2" />
              <div className="h-4 w-2/3 bg-gray-200 dark:bg-gray-700 rounded" />
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No comments yet. Be the first to share your thoughts!</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {comments.map(comment => renderComment(comment))}
        </div>
      )}
    </section>
  );
}

// Reply Form Component
function ReplyForm({ 
  onSubmit, 
  onCancel, 
  placeholder,
  submitting 
}: { 
  onSubmit: (content: string) => void;
  onCancel: () => void;
  placeholder: string;
  submitting: boolean;
}) {
  const [content, setContent] = useState('');

  return (
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 resize-none text-sm text-gray-900 dark:text-white placeholder-gray-500"
        rows={2}
        autoFocus
      />
      <div className="flex justify-end gap-2 mt-2">
        <button
          onClick={onCancel}
          className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            onSubmit(content);
            setContent('');
          }}
          disabled={!content.trim() || submitting}
          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Reply
        </button>
      </div>
    </div>
  );
}
