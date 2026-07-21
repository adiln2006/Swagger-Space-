import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Reply, Trash2, AtSign, CornerDownRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useToast } from './Toast';
import api from '../../services/api';

export interface CommentItem {
  _id: string;
  content: string;
  parentComment?: string;
  createdAt: string;
  user?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  mentions?: Array<{
    _id: string;
    name: string;
  }>;
}

interface CommentsPanelProps {
  apiId: string;
}

export const CommentsPanel: React.FC<CommentsPanelProps> = ({ apiId }) => {
  const { user } = useAuthStore();
  const { toast } = useToast();

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const [workspaceUsers, setWorkspaceUsers] = useState<Array<{ _id: string; name: string }>>([]);
  const [showMentionMenu, setShowMentionMenu] = useState(false);
  const [showReplyMentionMenu, setShowReplyMentionMenu] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Helper to determine if actively typing an @mention tag
  const isTypingMention = (text: string) => {
    const parts = text.split(/\s+/);
    const lastWord = parts[parts.length - 1] || '';
    return lastWord.startsWith('@') && lastWord.length <= 25;
  };

  // Helper to extract current search query after @
  const getMentionQuery = (text: string) => {
    const parts = text.split(/\s+/);
    const lastWord = parts[parts.length - 1] || '';
    return lastWord.startsWith('@') ? lastWord.slice(1).toLowerCase() : '';
  };

  // Fetch comments and team members
  const fetchComments = async () => {
    try {
      setIsLoading(true);
      const res = await api.get(`/apis/${apiId}/comments`);
      setComments(res.data.comments || []);
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setWorkspaceUsers(res.data.users || []);
    } catch (err) {
      console.error('Error fetching team members:', err);
    }
  };

  useEffect(() => {
    if (apiId) {
      fetchComments();
      fetchUsers();
    }
  }, [apiId]);

  // Extract user IDs when text contains @UserName
  const extractMentionedUserIds = (text: string) => {
    const mentionedIds: string[] = [];
    workspaceUsers.forEach((u) => {
      if (text.toLowerCase().includes(`@${u.name.toLowerCase()}`)) {
        if (!mentionedIds.includes(u._id)) {
          mentionedIds.push(u._id);
        }
      }
    });
    return mentionedIds;
  };

  const handlePostComment = async (e: React.FormEvent, parentId: string | null = null) => {
    e.preventDefault();
    const content = parentId ? replyText : newCommentText;
    if (!content.trim()) return;

    try {
      setIsSubmitting(true);
      const mentions = extractMentionedUserIds(content);

      await api.post(`/apis/${apiId}/comments`, {
        content: content.trim(),
        parentComment: parentId,
        mentions,
      });

      toast('Comment posted successfully', 'success');
      if (parentId) {
        setReplyText('');
        setReplyParentId(null);
        setShowReplyMentionMenu(false);
      } else {
        setNewCommentText('');
        setShowMentionMenu(false);
      }
      fetchComments();
    } catch (err: any) {
      console.error('Error posting comment:', err);
      toast(err?.response?.data?.message || 'Failed to post comment', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await api.delete(`/comments/${commentId}`);
      toast('Comment deleted', 'info');
      fetchComments();
    } catch (err: any) {
      console.error('Error deleting comment:', err);
      toast(err?.response?.data?.message || 'Failed to delete comment', 'error');
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Filtered team members based on active @query
  const mainQuery = getMentionQuery(newCommentText);
  const mainFilteredUsers = workspaceUsers.filter((u) =>
    u.name.toLowerCase().includes(mainQuery)
  );

  const replyQuery = getMentionQuery(replyText);
  const replyFilteredUsers = workspaceUsers.filter((u) =>
    u.name.toLowerCase().includes(replyQuery)
  );

  // Separate top-level comments (newest first) and nested replies (chronological)
  const rootComments = comments
    .filter((c) => !c.parentComment)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getReplies = (parentId: string) =>
    comments
      .filter((c) => c.parentComment === parentId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-brand-600 dark:text-brand-400" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">API Discussion & Team Comments</h3>
        </div>
        <span className="text-xs text-slate-400 font-semibold">{comments.length} comments</span>
      </div>

      {/* Main Comment Input Form */}
      <form onSubmit={(e) => handlePostComment(e, null)} className="flex flex-col gap-3">
        <div className="relative">
          <textarea
            rows={3}
            placeholder="Write a comment or ask a question about this API spec... (Type @ to tag a team member)"
            value={newCommentText}
            onChange={(e) => {
              const val = e.target.value;
              setNewCommentText(val);
              setShowMentionMenu(isTypingMention(val));
            }}
            className="w-full p-4 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
          />

          {/* Main Mention dropdown popup */}
          {showMentionMenu && mainFilteredUsers.length > 0 && (
            <div className="absolute left-4 bottom-12 z-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 flex flex-col gap-1 max-h-40 overflow-y-auto min-w-[180px]">
              <span className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase">Tag Team Member</span>
              {mainFilteredUsers.map((u) => (
                <button
                  key={u._id}
                  type="button"
                  onClick={() => {
                    setNewCommentText((prev) => {
                      const lastAtIndex = prev.lastIndexOf('@');
                      const base = lastAtIndex >= 0 ? prev.slice(0, lastAtIndex) : prev;
                      return `${base}@${u.name} `;
                    });
                    setShowMentionMenu(false);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 text-left"
                >
                  <AtSign className="h-3.5 w-3.5 text-brand-600" />
                  <span>{u.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !newCommentText.trim()}
            className="flex items-center gap-2 px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-500/10 transition-all disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Post Comment</span>
          </button>
        </div>
      </form>

      {/* Discussion Threads List */}
      {isLoading ? (
        <div className="flex items-center justify-center p-8">
          <div className="h-6 w-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : rootComments.length === 0 ? (
        <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center gap-2">
          <MessageSquare className="h-8 w-8 text-slate-300" />
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">No discussion comments yet</span>
          <p className="text-xs text-slate-400">Start a conversation with your team members regarding this spec.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {rootComments.map((comment) => {
            const replies = getReplies(comment._id);
            const canDelete = Boolean(user?.id && comment.user?._id && user.id === comment.user._id);
            const authorName = comment.user?.name || 'Unknown User';
            const authorRole = comment.user?.role || 'User';

            return (
              <div
                key={comment._id}
                className="p-5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-3 shadow-soft"
              >
                {/* Author Bar */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-full bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 font-extrabold text-xs flex items-center justify-center border border-brand-200">
                      {authorName.charAt(0)}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{authorName}</span>
                        <span className="text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded border border-slate-200/50">
                          {authorRole}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">{formatDate(comment.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setReplyParentId(replyParentId === comment._id ? null : comment._id);
                        setShowReplyMentionMenu(false);
                      }}
                      className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-600 px-2.5 py-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Reply className="h-3.5 w-3.5" />
                      <span>Reply</span>
                    </button>

                    {canDelete && (
                      <button
                        onClick={() => handleDeleteComment(comment._id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Comment Text */}
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans pl-10">
                  {comment.content}
                </p>

                {/* Reply Form */}
                {replyParentId === comment._id && (
                  <form
                    onSubmit={(e) => handlePostComment(e, comment._id)}
                    className="flex flex-col gap-2 ml-10 mt-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700 relative"
                  >
                    <div className="relative">
                      <textarea
                        rows={2}
                        placeholder={`Reply to ${authorName}... (Type @ to tag a team member)`}
                        value={replyText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReplyText(val);
                          setShowReplyMentionMenu(isTypingMention(val));
                        }}
                        className="w-full p-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none"
                      />

                      {/* Reply Mention Dropdown popup */}
                      {showReplyMentionMenu && replyFilteredUsers.length > 0 && (
                        <div className="absolute left-2 bottom-12 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 flex flex-col gap-1 max-h-40 overflow-y-auto min-w-[180px]">
                          <span className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase">Tag Team Member</span>
                          {replyFilteredUsers.map((u) => (
                            <button
                              key={u._id}
                              type="button"
                              onClick={() => {
                                setReplyText((prev) => {
                                  const lastAtIndex = prev.lastIndexOf('@');
                                  const base = lastAtIndex >= 0 ? prev.slice(0, lastAtIndex) : prev;
                                  return `${base}@${u.name} `;
                                });
                                setShowReplyMentionMenu(false);
                              }}
                              className="flex items-center gap-2 px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 text-left"
                            >
                              <AtSign className="h-3.5 w-3.5 text-brand-600" />
                              <span>{u.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyParentId(null);
                          setShowReplyMentionMenu(false);
                        }}
                        className="px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-200/50 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting || !replyText.trim()}
                        className="px-4 py-1 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-lg"
                      >
                        Send Reply
                      </button>
                    </div>
                  </form>
                )}

                {/* Nested Replies */}
                {replies.length > 0 && (
                  <div className="flex flex-col gap-3 ml-10 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {replies.map((reply) => {
                      const canDeleteReply = Boolean(user?.id && reply.user?._id && user.id === reply.user._id);
                      const replyAuthorName = reply.user?.name || 'Unknown User';

                      return (
                        <div key={reply._id} className="flex items-start gap-2.5">
                          <CornerDownRight className="h-4 w-4 text-slate-400 mt-1 flex-shrink-0" />
                          <div className="flex-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">{replyAuthorName}</span>
                                <span className="text-[10px] text-slate-400">{formatDate(reply.createdAt)}</span>
                              </div>
                              {canDeleteReply && (
                                <button
                                  onClick={() => handleDeleteComment(reply._id)}
                                  className="p-1 rounded text-slate-400 hover:text-red-500"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
                              {reply.content}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
